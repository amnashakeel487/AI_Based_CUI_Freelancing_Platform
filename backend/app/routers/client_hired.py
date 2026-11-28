"""
Hired freelancers endpoint — client-facing.

GET /api/v1/client/hired-freelancers/

Returns a paginated list of accepted proposals on the authenticated client's
projects, together with the freelancer's public profile data and project info.

Data sources:
  - bids (status = 'accepted')       → agreed_amount, delivery_days, accepted_at
  - projects                         → title, status, budget, budget_min
  - profiles + freelancer_profiles   → freelancer public info (name, headline, avatar)
  - freelancer_skills                → skills for each freelancer (batch, no N+1)

Security:
  - Only authenticated clients may call this endpoint.
  - Ownership enforced: projects are filtered by client_id = user.user_id;
    bids are then filtered to those projects — the frontend never supplies a
    client_id.
  - Only public freelancer fields are returned (no email, phone, approval details).

Filters (all optional):
  - search         : substring on freelancer name or project title
  - project_status : filter by project status
  - sort           : newest | oldest (by bid accepted_at / bids.updated_at)

Pagination: page, page_size (max 50).
"""
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from supabase import Client

from app.db import get_supabase
from app.deps import CurrentUser, get_current_user
from app.schemas.freelancer_public import (
    FreelancerSkillPublic,
    HiredFreelancerItem,
    HiredFreelancerListResponse,
)

router = APIRouter(prefix="/client/hired-freelancers", tags=["Client — Hired Freelancers"])

PROJECT_STATUSES = {"open", "in_progress", "submitted", "completed", "cancelled"}


@router.get("/", response_model=HiredFreelancerListResponse)
async def list_hired_freelancers(
    search: Optional[str] = Query(None, description="Substring search on freelancer name or project title"),
    project_status: Optional[str] = Query(None, description="Filter by project status"),
    sort: Optional[str] = Query("newest", description="newest | oldest"),
    page: int = Query(1, ge=1),
    page_size: int = Query(15, ge=1, le=50),
    user: CurrentUser = Depends(get_current_user),
    supabase: Client = Depends(get_supabase),
) -> HiredFreelancerListResponse:
    """
    Return accepted proposals (hired freelancers) for the authenticated client.

    Uses three queries total:
      1. Fetch the client's project IDs.
      2. Fetch accepted bids + their projects + freelancer profile join.
      3. Batch-fetch skills for all freelancers on the page.
    """
    if user.role != "client":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only clients can view their hired freelancers.",
        )

    # ── 1. Get project IDs owned by this client ───────────────────────────────
    proj_q = (
        supabase.table("projects")
        .select("id, title, status, budget, budget_min")
        .eq("client_id", user.user_id)  # ownership enforced server-side
    )
    if project_status and project_status in PROJECT_STATUSES:
        proj_q = proj_q.eq("status", project_status)

    proj_resp = proj_q.execute()
    project_rows = proj_resp.data or []

    if not project_rows:
        return HiredFreelancerListResponse(
            items=[], total=0, page=page, page_size=page_size, pages=1,
            total_hired=0, active_count=0, completed_count=0,
        )

    project_map = {r["id"]: r for r in project_rows}
    owned_ids   = list(project_map.keys())

    # ── 2. Fetch accepted bids for those projects ─────────────────────────────
    # Join bids → profiles (freelancer) for name and avatar.
    # Note: bids.freelancer_id references freelancer_profiles(user_id), and
    # freelancer_profiles.user_id references profiles(id).  We need a join path.
    # supabase-py supports FK joins: bids → freelancer_profiles → profiles.
    bids_resp = (
        supabase.table("bids")
        .select(
            "id, project_id, freelancer_id, amount, delivery_days, updated_at, "
            "freelancer_profiles!bids_freelancer_id_fkey("
            "  user_id, "
            "  profiles!freelancer_profiles_user_id_fkey(full_name, headline, avatar_url)"
            ")"
        )
        .in_("project_id", owned_ids)
        .eq("status", "accepted")
        .order("updated_at", desc=(sort != "oldest"))
        .execute()
    )
    bid_rows = bids_resp.data or []

    # ── 3. Post-query search (name or project title) ──────────────────────────
    if search and search.strip():
        s = search.strip().lower()
        filtered = []
        for b in bid_rows:
            fl_name = (
                (b.get("freelancer_profiles") or {})
                .get("profiles", {})
                .get("full_name") or ""
            ).lower()
            proj_title = (project_map.get(b["project_id"]) or {}).get("title", "").lower()
            if s in fl_name or s in proj_title:
                filtered.append(b)
        bid_rows = filtered

    # ── 4. Summary counts (over the full unfiltered result) ───────────────────
    total_hired   = len(bid_rows)
    active_count  = sum(
        1 for b in bid_rows
        if (project_map.get(b["project_id"]) or {}).get("status") == "in_progress"
    )
    completed_count = sum(
        1 for b in bid_rows
        if (project_map.get(b["project_id"]) or {}).get("status") == "completed"
    )

    # ── 5. Paginate ───────────────────────────────────────────────────────────
    total  = len(bid_rows)
    pages  = max(1, -(-total // page_size))
    start  = (page - 1) * page_size
    page_rows = bid_rows[start: start + page_size]

    # ── 6. Batch-fetch skills (single query, no N+1) ──────────────────────────
    freelancer_ids = list({b["freelancer_id"] for b in page_rows})
    skills_map: dict[str, list] = {fid: [] for fid in freelancer_ids}
    if freelancer_ids:
        sk_resp = (
            supabase.table("freelancer_skills")
            .select("freelancer_id, level, skills(name)")
            .in_("freelancer_id", freelancer_ids)
            .execute()
        )
        for sk in (sk_resp.data or []):
            fid  = sk["freelancer_id"]
            name = (sk.get("skills") or {}).get("name")
            if name:
                skills_map[fid].append(FreelancerSkillPublic(name=name, level=sk["level"]))

    # ── 7. Build response items ───────────────────────────────────────────────
    items: list[HiredFreelancerItem] = []
    for b in page_rows:
        fp      = b.get("freelancer_profiles") or {}
        profile = fp.get("profiles") or {}
        proj    = project_map.get(b["project_id"]) or {}

        items.append(HiredFreelancerItem(
            bid_id         = b["id"],
            agreed_amount  = float(b.get("amount") or 0),
            delivery_days  = int(b.get("delivery_days") or 0),
            accepted_at    = b.get("updated_at"),   # set by trigger on status change
            project_id     = b["project_id"],
            project_title  = proj.get("title", ""),
            project_status = proj.get("status", ""),
            project_budget     = proj.get("budget"),
            project_budget_min = proj.get("budget_min"),
            freelancer_id  = b["freelancer_id"],
            freelancer_name       = profile.get("full_name") or "Freelancer",
            freelancer_headline   = profile.get("headline"),
            freelancer_avatar_url = profile.get("avatar_url"),
            freelancer_skills     = skills_map.get(b["freelancer_id"], []),
        ))

    return HiredFreelancerListResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        pages=pages,
        total_hired=total_hired,
        active_count=active_count,
        completed_count=completed_count,
    )


# ── Workspace endpoints ───────────────────────────────────────────────────────

from app.schemas.contract import (
    ClientWorkspace,
    MilestoneItem,
    ActivityItem,
    SubmissionItem,
    SubmissionReviewRequest,
)


def _verify_client_owns_project(project_id: str, client_id: str, supabase: Client) -> dict:
    """
    Verify the authenticated client owns this project.
    Returns the project row or raises 403/404.
    Never trusts a client_id supplied by the frontend.
    """
    resp = (
        supabase.table("projects")
        .select("id, title, description, status, deadline, budget, budget_min, client_id, category_id")
        .eq("id", project_id)
        .single()
        .execute()
    )
    if not resp.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found.")
    if resp.data["client_id"] != client_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN,
                            detail="You do not own this project.")
    return resp.data


def _get_accepted_bid_for_project(project_id: str, supabase: Client) -> dict:
    """Return the single accepted bid for a project (enforced by unique index)."""
    resp = (
        supabase.table("bids")
        .select(
            "id, freelancer_id, amount, delivery_days, "
            "freelancer_profiles!bids_freelancer_id_fkey("
            "  profiles!freelancer_profiles_user_id_fkey(full_name, headline, avatar_url)"
            ")"
        )
        .eq("project_id", project_id)
        .eq("status", "accepted")
        .single()
        .execute()
    )
    if not resp.data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No accepted proposal found for this project.",
        )
    return resp.data


@router.get("/{project_id}/workspace", response_model=ClientWorkspace)
async def get_client_workspace(
    project_id: str,
    user: CurrentUser = Depends(get_current_user),
    supabase: Client = Depends(get_supabase),
) -> ClientWorkspace:
    """
    Return the full project workspace for a client.

    Security:
    - Clients: verified as project owner via client_id == user.user_id.
    - Approved freelancers: verified as the accepted freelancer on this project.
    - Any other role or unowned project returns 403/404.
    - Private information (other clients' data, other freelancers) never returned.
    """
    if user.role == "client":
        proj = _verify_client_owns_project(project_id, user.user_id, supabase)
    elif user.role == "freelancer":
        # Freelancer must have an accepted bid on this project
        bid_check = (
            supabase.table("bids")
            .select("id")
            .eq("project_id", project_id)
            .eq("freelancer_id", user.user_id)
            .eq("status", "accepted")
            .execute()
        )
        if not bid_check.data:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have an accepted proposal on this project.",
            )
        proj_resp = (
            supabase.table("projects")
            .select("id, title, description, status, deadline, budget, budget_min, client_id, category_id")
            .eq("id", project_id)
            .single()
            .execute()
        )
        if not proj_resp.data:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found.")
        proj = proj_resp.data
    else:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN,
                            detail="Only clients and freelancers can access a project workspace.")

    # Get accepted bid + freelancer public info
    bid = _get_accepted_bid_for_project(project_id, supabase)
    fp      = bid.get("freelancer_profiles") or {}
    profile = fp.get("profiles") or {}

    # Category name
    category_name = None
    if proj.get("category_id"):
        cat_resp = (
            supabase.table("categories")
            .select("name")
            .eq("id", proj["category_id"])
            .single()
            .execute()
        )
        if cat_resp.data:
            category_name = cat_resp.data["name"]

    # Skills
    sk_resp = (
        supabase.table("project_skills")
        .select("skills(name)")
        .eq("project_id", project_id)
        .execute()
    )
    skills = [
        (r.get("skills") or {}).get("name")
        for r in (sk_resp.data or [])
        if (r.get("skills") or {}).get("name")
    ]

    # Milestones
    mil_resp = (
        supabase.table("milestones")
        .select("*")
        .eq("project_id", project_id)
        .order("position")
        .execute()
    )
    milestones = mil_resp.data or []
    done  = sum(1 for m in milestones if m.get("done"))
    total = len(milestones)
    progress = round((done / total) * 100) if total else 0

    # Submissions
    sub_resp = (
        supabase.table("submissions")
        .select("*")
        .eq("project_id", project_id)
        .order("created_at", desc=True)
        .execute()
    )
    submissions = sub_resp.data or []

    # Activity log
    act_resp = (
        supabase.table("activity_log")
        .select("id, project_id, actor_id, text, created_at")
        .eq("project_id", project_id)
        .order("created_at", desc=True)
        .limit(50)
        .execute()
    )
    activity_rows = act_resp.data or []
    if activity_rows:
        actor_ids = list({r["actor_id"] for r in activity_rows if r.get("actor_id")})
        if actor_ids:
            names_resp = (
                supabase.table("profiles")
                .select("id, full_name")
                .in_("id", actor_ids)
                .execute()
            )
            name_map = {p["id"]: p["full_name"] for p in (names_resp.data or [])}
        else:
            name_map = {}
        for r in activity_rows:
            r["actor_name"] = name_map.get(r.get("actor_id"))

    return ClientWorkspace(
        project_id=project_id,
        title=proj["title"],
        description=proj.get("description"),
        status=proj["status"],
        deadline=proj.get("deadline"),
        category=category_name,
        budget=proj.get("budget"),
        budget_min=proj.get("budget_min"),
        skills=skills,
        freelancer_id=bid["freelancer_id"],
        freelancer_name=profile.get("full_name") or "Freelancer",
        freelancer_headline=profile.get("headline"),
        freelancer_avatar_url=profile.get("avatar_url"),
        bid_id=bid["id"],
        agreed_amount=float(bid.get("amount") or 0),
        delivery_days=int(bid.get("delivery_days") or 0),
        milestones_done=done,
        milestones_total=total,
        progress=progress,
        milestones=[MilestoneItem(**m) for m in milestones],
        submissions=[SubmissionItem(**s) for s in submissions],
        activity=[ActivityItem(**a) for a in activity_rows],
    )


@router.post("/{project_id}/submissions/{submission_id}/review", response_model=SubmissionItem)
async def review_submission(
    project_id: str,
    submission_id: str,
    body: SubmissionReviewRequest,
    user: CurrentUser = Depends(get_current_user),
    supabase: Client = Depends(get_supabase),
) -> SubmissionItem:
    """
    Client approves or requests revision on a freelancer's submission.

    Security:
    - Only the client who owns the project may review submissions.
    - Ownership verified server-side: client_id == user.user_id.

    State transitions:
    - approved:           submission.status → 'approved', project.status → 'completed'
    - revision_requested: submission.status → 'revision_requested', project.status → 'in_progress'
    """
    if user.role != "client":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN,
                            detail="Only clients can review submissions.")

    # Verify ownership
    _verify_client_owns_project(project_id, user.user_id, supabase)

    # Load submission
    sub_resp = (
        supabase.table("submissions")
        .select("id, project_id, status, freelancer_id")
        .eq("id", submission_id)
        .eq("project_id", project_id)
        .single()
        .execute()
    )
    if not sub_resp.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Submission not found.")

    sub = sub_resp.data
    if sub["status"] != "pending":
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Cannot review a submission with status '{sub['status']}'.",
        )

    # Update submission
    updated_sub = (
        supabase.table("submissions")
        .update({"status": body.decision})
        .eq("id", submission_id)
        .execute()
    )

    # Update project status
    new_proj_status = "completed" if body.decision == "approved" else "in_progress"
    supabase.table("projects").update({"status": new_proj_status}).eq("id", project_id).execute()

    # Activity log
    action_text = (
        "Client approved the submitted work. Project marked as completed."
        if body.decision == "approved"
        else "Client requested revisions on the submitted work."
    )
    supabase.table("activity_log").insert({
        "project_id": project_id,
        "actor_id":   user.user_id,
        "text":       action_text,
    }).execute()

    # Notify freelancer
    supabase.table("notifications").insert({
        "user_id": sub["freelancer_id"],
        "type":    "submission_review",
        "body":    action_text,
    }).execute()

    return SubmissionItem(**updated_sub.data[0])
