"""Complaint endpoints — support requests for both freelancers and clients."""
from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from supabase import Client

from app.db import get_supabase
from app.deps import CurrentUser, get_current_user, require_approved_freelancer
from app.schemas.complaint import ComplaintCreate, ComplaintItem

router = APIRouter(prefix="/complaints", tags=["Complaints"])


def _enrich(rows: list, supabase: Client) -> list[dict]:
    """Attach project title."""
    if not rows:
        return []
    project_ids = list({r.get("project_id") for r in rows if r.get("project_id")})
    if not project_ids:
        return [{**r, "project_title": None} for r in rows]
    titles_resp = (
        supabase.table("projects")
        .select("id, title")
        .in_("id", project_ids)
        .execute()
    )
    title_map = {p["id"]: p["title"] for p in (titles_resp.data or [])}
    return [{**r, "project_title": title_map.get(r.get("project_id"))} for r in rows]


@router.get("/", response_model=List[ComplaintItem])
async def list_my_complaints(
    user: CurrentUser = Depends(require_approved_freelancer),
    supabase: Client = Depends(get_supabase),
):
    """Return all complaints filed by the current freelancer."""
    resp = (
        supabase.table("complaints")
        .select("*")
        .eq("user_id", user.user_id)
        .order("created_at", desc=True)
        .execute()
    )
    rows = resp.data or []
    enriched = _enrich(rows, supabase)
    return [
        ComplaintItem(
            id=r["id"],
            subject=r["subject"],
            description=r["description"],
            project_id=r.get("project_id"),
            project_title=r.get("project_title"),
            status=r["status"],
            created_at=r["created_at"],
        )
        for r in enriched
    ]


@router.post("/", response_model=ComplaintItem, status_code=201)
async def create_complaint(
    body: ComplaintCreate,
    user: CurrentUser = Depends(require_approved_freelancer),
    supabase: Client = Depends(get_supabase),
):
    """File a new complaint."""
    resp = supabase.table("complaints").insert({
        "user_id": user.user_id,
        "subject": body.subject,
        "description": body.description,
        "project_id": body.project_id,
        "status": "open",
    }).execute()

    row = resp.data[0]
    enriched = _enrich([row], supabase)[0]
    return ComplaintItem(
        id=enriched["id"],
        subject=enriched["subject"],
        description=enriched["description"],
        project_id=enriched.get("project_id"),
        project_title=enriched.get("project_title"),
        status=enriched["status"],
        created_at=enriched["created_at"],
    )


# ── Client support-request endpoints ──────────────────────────────────────────
# Clients use the same `complaints` table but via dedicated endpoints that
# enforce role == 'client' and optionally verify project ownership.
# Category is encoded as "[Category] Subject" in the subject column so no
# migration is needed.

@router.get("/client", response_model=List[ComplaintItem])
async def list_client_support_requests(
    user: CurrentUser = Depends(get_current_user),
    supabase: Client = Depends(get_supabase),
):
    """
    Return all support requests submitted by the authenticated client.
    Security: role == 'client' + user_id = user.user_id filter.
    """
    if user.role != "client":
        raise HTTPException(status_code=403, detail="Only clients can view client support requests.")

    resp = (
        supabase.table("complaints")
        .select("*")
        .eq("user_id", user.user_id)
        .order("created_at", desc=True)
        .execute()
    )
    rows = resp.data or []
    enriched = _enrich(rows, supabase)
    return [
        ComplaintItem(
            id=r["id"],
            subject=r["subject"],
            description=r["description"],
            project_id=r.get("project_id"),
            project_title=r.get("project_title"),
            status=r["status"],
            created_at=r["created_at"],
        )
        for r in enriched
    ]


@router.post("/client", response_model=ComplaintItem, status_code=201)
async def create_client_support_request(
    body: ComplaintCreate,
    user: CurrentUser = Depends(get_current_user),
    supabase: Client = Depends(get_supabase),
):
    """
    Submit a new support request as a client.

    Security:
    - role == 'client' enforced server-side.
    - user_id comes from the authenticated token, never from the request body.
    - If project_id is supplied, ownership (client_id == user.user_id) is verified.
    - Category is encoded as a [Tag] prefix in the subject column.
    """
    if user.role != "client":
        raise HTTPException(status_code=403, detail="Only clients can submit client support requests.")

    # Verify project ownership if a project_id was supplied
    if body.project_id:
        proj_resp = (
            supabase.table("projects")
            .select("id, client_id")
            .eq("id", body.project_id)
            .single()
            .execute()
        )
        if not proj_resp.data:
            raise HTTPException(status_code=404, detail="Project not found.")
        if proj_resp.data["client_id"] != user.user_id:
            raise HTTPException(status_code=403,
                                detail="You do not own this project.")

    # Encode category as a [Tag] prefix in the subject column (no migration needed)
    subject_stored = (
        f"[{body.category.strip()}] {body.subject}" if body.category and body.category.strip()
        else body.subject
    )

    resp = supabase.table("complaints").insert({
        "user_id":     user.user_id,
        "subject":     subject_stored,
        "description": body.description,
        "project_id":  body.project_id,
        "status":      "open",
    }).execute()

    row = resp.data[0]
    enriched = _enrich([row], supabase)[0]
    return ComplaintItem(
        id=enriched["id"],
        subject=enriched["subject"],
        description=enriched["description"],
        project_id=enriched.get("project_id"),
        project_title=enriched.get("project_title"),
        status=enriched["status"],
        created_at=enriched["created_at"],
    )
