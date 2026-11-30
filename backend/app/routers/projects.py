"""Projects browse, detail, save/unsave endpoints."""
import re
from typing import List, Optional
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, Query, status
from supabase import Client

from app.db import get_supabase
from app.deps import CurrentUser, get_current_user, require_approved_freelancer
from app.schemas.project import (
    CategoryItem,
    ClientProjectListResponse,
    ProjectCreate,
    ProjectCreateResponse,
    ProjectDetail,
    ProjectListItem,
    ProjectListResponse,
    ProjectStatusUpdate,
    SavedProjectResponse,
)

router = APIRouter(prefix="/projects", tags=["Projects"])


def _attach_skills(project_ids: list, supabase: Client) -> dict[str, list]:
    """Return a dict of project_id → [skill_name, …] for a batch of projects."""
    if not project_ids:
        return {}
    resp = (
        supabase.table("project_skills")
        .select("project_id, skills(name)")
        .in_("project_id", project_ids)
        .execute()
    )
    mapping: dict[str, list] = {pid: [] for pid in project_ids}
    for row in resp.data or []:
        pid = row["project_id"]
        name = row.get("skills", {}).get("name")
        if name:
            mapping[pid].append(name)
    return mapping


def _get_saved_ids(user_id: str, supabase: Client) -> set[str]:
    resp = (
        supabase.table("saved_projects")
        .select("project_id")
        .eq("freelancer_id", user_id)
        .execute()
    )
    return {r["project_id"] for r in (resp.data or [])}


@router.get("/categories", response_model=List[CategoryItem])
async def list_categories(
    _user: CurrentUser = Depends(get_current_user),   # auth only, no approval needed
    supabase: Client = Depends(get_supabase),
):
    """Return all project categories."""
    resp = supabase.table("categories").select("id, name").order("name").execute()
    return resp.data or []


# ── Helpers ────────────────────────────────────────────────────────────────────

def _resolve_or_create_skill(supabase: Client, name: str) -> str:
    """Return the UUID for a skill name, creating it if it doesn't exist."""
    name = name.strip()
    resp = (
        supabase.table("skills")
        .select("id")
        .ilike("name", name)
        .limit(1)
        .execute()
    )
    if resp.data:
        return resp.data[0]["id"]
    result = supabase.table("skills").insert({"name": name}).execute()
    if result.data:
        return result.data[0]["id"]
    # Race condition — fetch again
    retry = supabase.table("skills").select("id").ilike("name", name).limit(1).execute()
    return retry.data[0]["id"]


@router.post("/", response_model=ProjectCreateResponse, status_code=201)
async def create_project(
    body: ProjectCreate,
    user: CurrentUser = Depends(get_current_user),
    supabase: Client = Depends(get_supabase),
):
    """
    Create a new project. Accessible to authenticated clients only.
    Returns the new project id so the frontend can navigate to its detail page.
    """
    if user.role != "client":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only clients can post projects.",
        )

    # Resolve category id
    category_id = None
    if body.category:
        cat_resp = (
            supabase.table("categories")
            .select("id")
            .eq("name", body.category)
            .limit(1)
            .execute()
        )
        if cat_resp.data:
            category_id = cat_resp.data[0]["id"]

    # Insert project row
    insert_data = {
        "client_id": user.user_id,
        "title": body.title,
        "description": body.description,
        "requirements": body.requirements or [],
        "budget": body.budget_max,          # max is the headline figure
        "budget_min": body.budget_min,       # store min separately
        "project_type": body.project_type,
        "status": "open",
    }
    if category_id:
        insert_data["category_id"] = category_id
    if body.deadline:
        insert_data["deadline"] = body.deadline

    proj_resp = supabase.table("projects").insert(insert_data).execute()
    if not proj_resp.data:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to create project.",
        )
    project_id = proj_resp.data[0]["id"]

    # Attach skills
    for skill_name in (body.skills or []):
        skill_id = _resolve_or_create_skill(supabase, skill_name)
        supabase.table("project_skills").upsert({
            "project_id": project_id,
            "skill_id": skill_id,
        }).execute()

    return ProjectCreateResponse(id=project_id)


@router.post("/requirements-upload-url")
async def get_requirements_upload_url(
    filename: str = Query("requirements.pdf"),
    user: CurrentUser = Depends(get_current_user),
    supabase: Client = Depends(get_supabase),
):
    """
    Return a signed upload URL (and a download URL) for an optional
    client project requirements document in the 'deliverables' bucket.
    """
    if user.role != "client":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only clients can upload project requirements.",
        )

    safe_name = re.sub(r"[^A-Za-z0-9._-]", "_", filename.strip()) or "requirements.pdf"
    path = f"project-requirements/{user.user_id}/{uuid4().hex}_{safe_name}"
    result = supabase.storage.from_("deliverables").create_signed_upload_url(path)

    download_url = None
    try:
        signed = supabase.storage.from_("deliverables").create_signed_url(path, 60 * 60 * 24 * 30)
        download_url = signed.get("signedURL") if isinstance(signed, dict) else None
    except Exception:
        download_url = None

    return {
        "upload_url": result["signedURL"],
        "path": path,
        "download_url": download_url,
    }


def _build_project_item(r: dict, skills_map: dict, proposal_counts: dict) -> ProjectListItem:
    """Build a ProjectListItem from a raw DB row."""
    return ProjectListItem(
        id=r["id"],
        title=r["title"],
        description=r["description"],
        category=r.get("categories", {}).get("name") if r.get("categories") else None,
        budget=r["budget"],
        budget_min=r.get("budget_min"),
        project_type=r["project_type"],
        deadline=r.get("deadline"),
        status=r["status"],
        client_id=r.get("client_id"),
        client_name=r.get("profiles", {}).get("full_name") if r.get("profiles") else None,
        skills=skills_map.get(r["id"], []),
        saved=False,
        proposal_count=proposal_counts.get(r["id"], 0),
    )


def _get_proposal_counts(project_ids: list, supabase: Client) -> dict[str, int]:
    """Return a dict of project_id → bid count."""
    if not project_ids:
        return {}
    resp = (
        supabase.table("bids")
        .select("project_id")
        .in_("project_id", project_ids)
        .execute()
    )
    counts: dict[str, int] = {pid: 0 for pid in project_ids}
    for row in resp.data or []:
        pid = row["project_id"]
        counts[pid] = counts.get(pid, 0) + 1
    return counts


@router.get("/mine", response_model=ClientProjectListResponse)
async def list_my_projects(
    q: Optional[str] = Query(None, description="Search by title"),
    status_filter: Optional[str] = Query(None, alias="status"),
    category: Optional[str] = Query(None),
    sort: Optional[str] = Query("newest"),   # newest | oldest | budget_high | budget_low
    page: int = Query(1, ge=1),
    page_size: int = Query(12, ge=1, le=50),
    user: CurrentUser = Depends(get_current_user),
    supabase: Client = Depends(get_supabase),
):
    """
    Return all projects posted by the authenticated client.
    Ownership is enforced by filtering on client_id = user.user_id — the
    frontend never supplies the client ID.
    """
    if user.role != "client":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only clients can list their projects.",
        )

    query = (
        supabase.table("projects")
        .select(
            "id, title, description, requirements, budget, budget_min, "
            "project_type, deadline, status, client_id, created_at, "
            "categories(name), profiles!projects_client_id_fkey(full_name)"
        )
        .eq("client_id", user.user_id)   # ownership enforced server-side
    )

    if q and q.strip():
        query = query.ilike("title", f"%{q.strip()}%")

    if status_filter:
        query = query.eq("status", status_filter)

    if category:
        cat_resp = (
            supabase.table("categories")
            .select("id")
            .eq("name", category)
            .limit(1)
            .execute()
        )
        if cat_resp.data:
            query = query.eq("category_id", cat_resp.data[0]["id"])

    # Sorting
    if sort == "oldest":
        query = query.order("created_at", desc=False)
    elif sort == "budget_high":
        query = query.order("budget", desc=True)
    elif sort == "budget_low":
        query = query.order("budget", desc=False)
    else:  # newest (default)
        query = query.order("created_at", desc=True)

    resp = query.execute()
    rows = resp.data or []

    project_ids = [r["id"] for r in rows]
    skills_map = _attach_skills(project_ids, supabase)
    proposal_counts = _get_proposal_counts(project_ids, supabase)

    items = [_build_project_item(r, skills_map, proposal_counts) for r in rows]

    total = len(items)
    pages = max(1, -(-total // page_size))
    start = (page - 1) * page_size

    return ClientProjectListResponse(
        items=items[start: start + page_size],
        total=total,
        page=page,
        page_size=page_size,
        pages=pages,
    )


@router.patch("/{project_id}/status", response_model=ProjectListItem)
async def update_project_status(
    project_id: str,
    body: ProjectStatusUpdate,
    user: CurrentUser = Depends(get_current_user),
    supabase: Client = Depends(get_supabase),
):
    """
    Update a project's status. Currently clients may only cancel open projects.
    Ownership is verified server-side — a client cannot cancel another client's project.
    """
    if user.role != "client":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only clients can update project status.",
        )

    # Fetch and verify ownership
    proj_resp = (
        supabase.table("projects")
        .select("id, client_id, status")
        .eq("id", project_id)
        .single()
        .execute()
    )
    if not proj_resp.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found.")

    proj = proj_resp.data
    if proj["client_id"] != user.user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not your project.")

    if proj["status"] not in ("open",):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Cannot cancel a project with status '{proj['status']}'.",
        )

    # Apply update
    supabase.table("projects").update({"status": body.status}).eq("id", project_id).execute()

    # Return updated item
    updated_resp = (
        supabase.table("projects")
        .select(
            "id, title, description, requirements, budget, budget_min, "
            "project_type, deadline, status, client_id, created_at, "
            "categories(name), profiles!projects_client_id_fkey(full_name)"
        )
        .eq("id", project_id)
        .single()
        .execute()
    )
    r = updated_resp.data
    skills_map = _attach_skills([project_id], supabase)
    counts = _get_proposal_counts([project_id], supabase)
    return _build_project_item(r, skills_map, counts)


@router.get("/", response_model=ProjectListResponse)
async def browse_projects(
    q: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    skill: Optional[str] = Query(None),
    min_budget: Optional[float] = Query(None),
    deadline_before: Optional[str] = Query(None),
    project_type: Optional[str] = Query(None),
    sort: Optional[str] = Query("created_at"),   # created_at | budget | deadline
    page: int = Query(1, ge=1),
    page_size: int = Query(9, ge=1, le=50),
    user: CurrentUser = Depends(require_approved_freelancer),
    supabase: Client = Depends(get_supabase),
):
    """Browse open projects with server-side filtering, sorting and pagination."""
    query = (
        supabase.table("projects")
        .select(
            "id, title, description, requirements, budget, budget_min, project_type, deadline, status, "
            "client_id, created_at, categories(name), profiles!projects_client_id_fkey(full_name)"
        )
        .eq("status", "open")
    )

    # Text search
    if q and q.strip():
        query = query.ilike("title", f"%{q.strip()}%")

    # Category filter
    if category:
        cat_resp = (
            supabase.table("categories")
            .select("id")
            .eq("name", category)
            .limit(1)
            .execute()
        )
        if cat_resp.data:
            query = query.eq("category_id", cat_resp.data[0]["id"])

    # Budget filter
    if min_budget is not None:
        query = query.gte("budget", min_budget)

    # Deadline filter
    if deadline_before:
        query = query.lte("deadline", deadline_before)

    # Project type filter
    if project_type:
        query = query.eq("project_type", project_type)

    # Sorting
    if sort == "budget":
        query = query.order("budget", desc=True)
    elif sort == "deadline":
        query = query.order("deadline")
    else:
        query = query.order("created_at", desc=True)

    resp = query.execute()
    rows = resp.data or []

    # Attach skills
    project_ids = [r["id"] for r in rows]
    skills_map = _attach_skills(project_ids, supabase)
    saved_ids = _get_saved_ids(user.user_id, supabase)
    proposal_counts = _get_proposal_counts(project_ids, supabase)

    # Skill filter (post-query since it's on a join)
    if skill:
        rows = [r for r in rows if skill in skills_map.get(r["id"], [])]

    # Build response items
    items = []
    for r in rows:
        items.append(ProjectListItem(
            id=r["id"],
            title=r["title"],
            description=r["description"],
            category=r.get("categories", {}).get("name") if r.get("categories") else None,
            budget=r["budget"],
            budget_min=r.get("budget_min"),
            project_type=r["project_type"],
            deadline=r.get("deadline"),
            status=r["status"],
            client_id=r.get("client_id"),
            client_name=r.get("profiles", {}).get("full_name") if r.get("profiles") else None,
            skills=skills_map.get(r["id"], []),
            saved=r["id"] in saved_ids,
            proposal_count=proposal_counts.get(r["id"], 0),
        ))

    total = len(items)
    pages = max(1, -(-total // page_size))  # ceiling division
    start = (page - 1) * page_size
    page_items = items[start: start + page_size]

    return ProjectListResponse(
        items=page_items,
        total=total,
        page=page,
        page_size=page_size,
        pages=pages,
    )


@router.get("/{project_id}", response_model=ProjectDetail)
async def get_project(
    project_id: str,
    user: CurrentUser = Depends(require_approved_freelancer),
    supabase: Client = Depends(get_supabase),
):
    """Get full project details."""
    resp = (
        supabase.table("projects")
        .select(
            "id, title, description, requirements, budget, budget_min, project_type, deadline, "
            "status, client_id, categories(name), "
            "profiles!projects_client_id_fkey(full_name)"
        )
        .eq("id", project_id)
        .single()
        .execute()
    )
    if not resp.data:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Project not found.")

    r = resp.data
    skills_map = _attach_skills([project_id], supabase)
    saved_ids = _get_saved_ids(user.user_id, supabase)

    return ProjectDetail(
        id=r["id"],
        title=r["title"],
        description=r["description"],
        requirements=r.get("requirements") or [],
        category=r.get("categories", {}).get("name") if r.get("categories") else None,
        budget=r["budget"],
        budget_min=r.get("budget_min"),
        project_type=r["project_type"],
        deadline=r.get("deadline"),
        status=r["status"],
        client_id=r.get("client_id"),
        client_name=r.get("profiles", {}).get("full_name") if r.get("profiles") else None,
        skills=skills_map.get(project_id, []),
        saved=project_id in saved_ids,
    )


@router.post("/{project_id}/save", response_model=SavedProjectResponse)
async def save_project(
    project_id: str,
    user: CurrentUser = Depends(require_approved_freelancer),
    supabase: Client = Depends(get_supabase),
):
    """Bookmark a project (idempotent)."""
    supabase.table("saved_projects").upsert({
        "freelancer_id": user.user_id,
        "project_id": project_id,
    }).execute()
    return SavedProjectResponse(saved=True, project_id=project_id)


@router.delete("/{project_id}/save", response_model=SavedProjectResponse)
async def unsave_project(
    project_id: str,
    user: CurrentUser = Depends(require_approved_freelancer),
    supabase: Client = Depends(get_supabase),
):
    """Remove a bookmark (idempotent)."""
    supabase.table("saved_projects").delete().eq(
        "freelancer_id", user.user_id
    ).eq("project_id", project_id).execute()
    return SavedProjectResponse(saved=False, project_id=project_id)
