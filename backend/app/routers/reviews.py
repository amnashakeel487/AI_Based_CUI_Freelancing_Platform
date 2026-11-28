"""
Review endpoints — read for freelancers, read+write for clients.

ROUTE ORDER (important — same rule as bids.py):
  Literal-path routes must come before /{id} catch-alls.

Freelancer routes (require_approved_freelancer):
  GET  /reviews/summary           — my rating summary
  GET  /reviews/                  — all reviews about me

Client routes (get_current_user + role == 'client'):
  GET  /reviews/client/summary    — reviews I have submitted
  GET  /reviews/client/reviewable — completed projects I can still review
  GET  /reviews/client/submitted  — reviews I have already submitted
  POST /reviews/                  — submit a new review
"""
from fastapi import APIRouter, Depends, HTTPException, status
from supabase import Client

from app.db import get_supabase
from app.deps import CurrentUser, get_current_user, require_approved_freelancer
from app.schemas.review import (
    ClientReviewSummary,
    ReviewableProject,
    ReviewCreate,
    ReviewItem,
    ReviewSummary,
)

router = APIRouter(prefix="/reviews", tags=["Reviews"])


# ── helpers ────────────────────────────────────────────────────────────────────

def _update_freelancer_avg(freelancer_id: str, supabase: Client) -> None:
    """Recompute avg_rating on freelancer_profiles from all reviews."""
    resp = (
        supabase.table("reviews")
        .select("rating")
        .eq("freelancer_id", freelancer_id)
        .execute()
    )
    rows = resp.data or []
    avg = sum(r["rating"] for r in rows) / len(rows) if rows else 0.0
    supabase.table("freelancer_profiles").update(
        {"avg_rating": round(avg, 2)}
    ).eq("user_id", freelancer_id).execute()


# ── Freelancer: read own reviews ────────────────────────────────────────────────

@router.get("/summary", response_model=ReviewSummary)
async def get_review_summary(
    user: CurrentUser = Depends(require_approved_freelancer),
    supabase: Client = Depends(get_supabase),
):
    """Return the freelancer's rating summary: average, breakdown, recent reviews."""
    resp = (
        supabase.table("reviews")
        .select("id, project_id, rating, comment, created_at, projects(title), profiles(full_name)")
        .eq("freelancer_id", user.user_id)
        .order("created_at", desc=True)
        .execute()
    )
    rows = resp.data or []
    total = len(rows)
    avg = sum(r["rating"] for r in rows) / total if total else 0.0
    breakdown = {5: 0, 4: 0, 3: 0, 2: 0, 1: 0}
    for r in rows:
        breakdown[r["rating"]] = breakdown.get(r["rating"], 0) + 1

    review_items = []
    for r in rows[:20]:
        review_items.append(ReviewItem(
            id=r["id"],
            project_id=r["project_id"],
            project_title=r.get("projects", {}).get("title") if r.get("projects") else None,
            rating=r["rating"],
            comment=r.get("comment"),
            client_name=r.get("profiles", {}).get("full_name") if r.get("profiles") else None,
            created_at=r["created_at"],
        ))

    return ReviewSummary(
        avg_rating=round(avg, 2),
        total_reviews=total,
        breakdown=breakdown,
        recent_reviews=review_items,
    )


@router.get("/", response_model=list[ReviewItem])
async def list_reviews(
    user: CurrentUser = Depends(require_approved_freelancer),
    supabase: Client = Depends(get_supabase),
):
    """Return all reviews for the freelancer."""
    resp = (
        supabase.table("reviews")
        .select("id, project_id, rating, comment, created_at, projects(title), profiles(full_name)")
        .eq("freelancer_id", user.user_id)
        .order("created_at", desc=True)
        .execute()
    )
    rows = resp.data or []
    return [
        ReviewItem(
            id=r["id"],
            project_id=r["project_id"],
            project_title=r.get("projects", {}).get("title") if r.get("projects") else None,
            rating=r["rating"],
            comment=r.get("comment"),
            client_name=r.get("profiles", {}).get("full_name") if r.get("profiles") else None,
            created_at=r["created_at"],
        )
        for r in rows
    ]


# ── Client: summary + reviewable + submitted ────────────────────────────────────
# Declared before POST / to avoid any ordering ambiguity.

@router.get("/client/summary", response_model=ClientReviewSummary)
async def get_client_review_summary(
    user: CurrentUser = Depends(get_current_user),
    supabase: Client = Depends(get_supabase),
):
    """
    Return summary of reviews submitted by this client.
    Security: filters by client_id = user.user_id.
    """
    if user.role != "client":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN,
                            detail="Only clients can view client review summaries.")

    resp = (
        supabase.table("reviews")
        .select("id, rating, freelancer_id")
        .eq("client_id", user.user_id)
        .execute()
    )
    rows = resp.data or []
    total = len(rows)
    avg = sum(r["rating"] for r in rows) / total if total else 0.0
    unique_freelancers = len({r["freelancer_id"] for r in rows})

    return ClientReviewSummary(
        total_submitted=total,
        avg_rating_given=round(avg, 2),
        freelancers_reviewed=unique_freelancers,
    )


@router.get("/client/reviewable", response_model=list[ReviewableProject])
async def get_reviewable_projects(
    user: CurrentUser = Depends(get_current_user),
    supabase: Client = Depends(get_supabase),
):
    """
    Return completed projects owned by this client that have no review yet.

    Eligibility rules:
      1. Project status = 'completed'.
      2. client_id = user.user_id (ownership, server-side).
      3. No review row exists for (project_id, freelancer_id) yet.
    """
    if user.role != "client":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN,
                            detail="Only clients can view reviewable projects.")

    # Completed projects owned by this client
    proj_resp = (
        supabase.table("projects")
        .select("id, title, updated_at")
        .eq("client_id", user.user_id)
        .eq("status", "completed")
        .execute()
    )
    projects = proj_resp.data or []
    if not projects:
        return []

    project_ids = [p["id"] for p in projects]
    project_map = {p["id"]: p for p in projects}

    # Accepted bids for those projects (gives us the hired freelancer)
    bids_resp = (
        supabase.table("bids")
        .select("project_id, freelancer_id, amount")
        .in_("project_id", project_ids)
        .eq("status", "accepted")
        .execute()
    )
    bids = bids_resp.data or []
    if not bids:
        return []

    # Existing reviews by this client
    reviewed_resp = (
        supabase.table("reviews")
        .select("project_id")
        .eq("client_id", user.user_id)
        .in_("project_id", project_ids)
        .execute()
    )
    reviewed_project_ids = {r["project_id"] for r in (reviewed_resp.data or [])}

    # Filter to unreviewed bids
    unreviewed_bids = [b for b in bids if b["project_id"] not in reviewed_project_ids]
    if not unreviewed_bids:
        return []

    # Fetch freelancer public info (batch)
    fl_ids = list({b["freelancer_id"] for b in unreviewed_bids})
    fl_resp = (
        supabase.table("profiles")
        .select("id, full_name, avatar_url")
        .in_("id", fl_ids)
        .execute()
    )
    fl_map = {r["id"]: r for r in (fl_resp.data or [])}

    items = []
    for b in unreviewed_bids:
        proj = project_map.get(b["project_id"]) or {}
        fl   = fl_map.get(b["freelancer_id"]) or {}
        items.append(ReviewableProject(
            project_id=b["project_id"],
            project_title=proj.get("title", ""),
            freelancer_id=b["freelancer_id"],
            freelancer_name=fl.get("full_name", "Freelancer"),
            freelancer_avatar_url=fl.get("avatar_url"),
            agreed_amount=float(b["amount"]) if b.get("amount") else None,
            completed_at=proj.get("updated_at"),
        ))
    return items


@router.get("/client/submitted", response_model=list[ReviewItem])
async def get_client_submitted_reviews(
    user: CurrentUser = Depends(get_current_user),
    supabase: Client = Depends(get_supabase),
):
    """
    Return all reviews submitted by this client, newest first.
    Security: filtered by client_id = user.user_id.
    """
    if user.role != "client":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN,
                            detail="Only clients can view their submitted reviews.")

    resp = (
        supabase.table("reviews")
        .select(
            "id, project_id, freelancer_id, rating, comment, created_at, "
            "projects(title), "
            "freelancer_profiles!reviews_freelancer_id_fkey("
            "  profiles!freelancer_profiles_user_id_fkey(full_name, avatar_url)"
            ")"
        )
        .eq("client_id", user.user_id)
        .order("created_at", desc=True)
        .execute()
    )
    rows = resp.data or []

    items = []
    for r in rows:
        fp      = r.get("freelancer_profiles") or {}
        profile = fp.get("profiles") or {}
        items.append(ReviewItem(
            id=r["id"],
            project_id=r["project_id"],
            project_title=r.get("projects", {}).get("title") if r.get("projects") else None,
            rating=r["rating"],
            comment=r.get("comment"),
            freelancer_id=r.get("freelancer_id"),
            freelancer_name=profile.get("full_name"),
            created_at=r["created_at"],
        ))
    return items


# ── Client: submit a review ─────────────────────────────────────────────────────

@router.post("/", response_model=ReviewItem, status_code=201)
async def create_review(
    body: ReviewCreate,
    user: CurrentUser = Depends(get_current_user),
    supabase: Client = Depends(get_supabase),
):
    """
    Submit a review for a completed project.

    Security / eligibility rules:
      1. Caller must be a client.
      2. Project must exist and be owned by this client (client_id = user.user_id).
      3. Project must have status = 'completed'.
      4. The freelancer being reviewed must be the one with the accepted bid.
      5. No prior review for (project_id, freelancer_id) — enforced by DB
         UNIQUE constraint and checked here for a clean 409 error.
      6. Rating must be 1–5 (validated in schema).
    """
    if user.role != "client":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN,
                            detail="Only clients can submit reviews.")

    # Verify project ownership + completed status
    proj_resp = (
        supabase.table("projects")
        .select("id, status, client_id")
        .eq("id", body.project_id)
        .single()
        .execute()
    )
    if not proj_resp.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found.")

    proj = proj_resp.data
    if proj["client_id"] != user.user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN,
                            detail="You do not own this project.")
    if proj["status"] != "completed":
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Project must be completed before you can review. Current status: '{proj['status']}'.",
        )

    # Find the accepted freelancer for this project
    bid_resp = (
        supabase.table("bids")
        .select("freelancer_id")
        .eq("project_id", body.project_id)
        .eq("status", "accepted")
        .execute()
    )
    if not bid_resp.data:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                            detail="No accepted proposal found for this project.")
    freelancer_id = bid_resp.data[0]["freelancer_id"]

    # Duplicate check (belt-and-suspenders over DB UNIQUE constraint)
    existing = (
        supabase.table("reviews")
        .select("id")
        .eq("project_id", body.project_id)
        .eq("freelancer_id", freelancer_id)
        .execute()
    )
    if existing.data:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="You have already reviewed the freelancer for this project.",
        )

    # Insert review
    insert_resp = supabase.table("reviews").insert({
        "project_id":    body.project_id,
        "freelancer_id": freelancer_id,
        "client_id":     user.user_id,
        "rating":        body.rating,
        "comment":       body.comment,
    }).execute()

    if not insert_resp.data:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                            detail="Failed to save review.")

    # Update freelancer's average rating
    _update_freelancer_avg(freelancer_id, supabase)

    row = insert_resp.data[0]

    # Fetch project title + freelancer name for the response
    proj_title_resp = (
        supabase.table("projects").select("title").eq("id", body.project_id).single().execute()
    )
    fl_name_resp = (
        supabase.table("profiles").select("full_name").eq("id", freelancer_id).single().execute()
    )

    return ReviewItem(
        id=row["id"],
        project_id=row["project_id"],
        project_title=proj_title_resp.data.get("title") if proj_title_resp.data else None,
        rating=row["rating"],
        comment=row.get("comment"),
        freelancer_id=freelancer_id,
        freelancer_name=fl_name_resp.data.get("full_name") if fl_name_resp.data else None,
        created_at=row["created_at"],
    )
