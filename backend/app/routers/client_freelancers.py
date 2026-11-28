"""
Client-facing freelancer discovery endpoint.

GET /api/v1/client/freelancers

Returns a paginated list of publicly visible (approved, onboarding complete)
freelancer profiles. Only safe public fields are exposed — no email, phone,
approval details, or private account information.

Access rules:
  - Any authenticated user may call this endpoint (freelancers looking at peers
    is acceptable; the data is the same as what an approved freelancer profile
    page shows publicly).
  - Only freelancers whose approval_status = 'approved' AND
    onboarding_complete = TRUE are returned. The RLS policy "Approved profiles
    are public" already enforces this at the DB layer, but we also apply the
    filter explicitly for clarity and defence-in-depth.

Filtering (all optional):
  - search  : substring match on full_name or headline
  - skill   : exact skill name (case-insensitive) — returns only freelancers
              who have that skill in their freelancer_skills
  - experience_level : one of Beginner / Intermediate / Advanced
  - availability     : substring match on availability text
  - sort    : newest | rating (default: newest)
  - page, page_size

Avoids N+1 queries by fetching skills for the entire result page in one batch.
"""
from typing import List, Optional

from fastapi import APIRouter, Depends, Query
from supabase import Client

from app.db import get_supabase
from app.deps import CurrentUser, get_current_user
from app.schemas.freelancer_public import (
    FreelancerDiscoveryResponse,
    FreelancerPublicCard,
    FreelancerSkillPublic,
)

router = APIRouter(prefix="/client/freelancers", tags=["Client — Freelancer Discovery"])


@router.get("/", response_model=FreelancerDiscoveryResponse)
async def discover_freelancers(
    search: Optional[str] = Query(None, description="Search full name or headline"),
    skill: Optional[str] = Query(None, description="Filter by skill name (case-insensitive)"),
    experience_level: Optional[str] = Query(None, description="Beginner | Intermediate | Advanced"),
    availability: Optional[str] = Query(None, description="Substring match on availability text"),
    sort: Optional[str] = Query("newest", description="newest | rating"),
    page: int = Query(1, ge=1),
    page_size: int = Query(12, ge=1, le=50),
    _user: CurrentUser = Depends(get_current_user),  # auth required, any role
    supabase: Client = Depends(get_supabase),
) -> FreelancerDiscoveryResponse:
    """
    Return a paginated list of publicly visible freelancers.

    Ownership / security notes:
    - _user is required for authentication but its identity is never used to
      filter results — all approved freelancers are visible to all authenticated users.
    - Sensitive fields (email, phone, approval_status details, rejection_reason,
      approved_by, is_premium internals) are never selected.
    """

    # ── 1. Build base query ───────────────────────────────────────────────────
    # Join profiles ← freelancer_profiles on profiles.id = freelancer_profiles.user_id
    # Only approved, onboarding-complete freelancers.
    query = (
        supabase.table("freelancer_profiles")
        .select(
            "user_id, experience_level, availability, budget_pref, work_mode, "
            "avg_rating, profile_completion, "
            "profiles!freelancer_profiles_user_id_fkey("
            "  id, full_name, headline, bio, avatar_url, city"
            ")"
        )
        .eq("approval_status", "approved")
        .eq("onboarding_complete", True)
    )

    # ── 2. Apply skill filter (pre-query) ─────────────────────────────────────
    # If a skill filter is requested, first collect the freelancer_ids that have it.
    # We then filter the main query by those IDs.
    skill_freelancer_ids: Optional[list] = None
    if skill and skill.strip():
        skill_resp = (
            supabase.table("freelancer_skills")
            .select("freelancer_id, skills!inner(name)")
            .ilike("skills.name", f"%{skill.strip()}%")
            .execute()
        )
        skill_freelancer_ids = [r["freelancer_id"] for r in (skill_resp.data or [])]
        if not skill_freelancer_ids:
            # No freelancer has this skill → early return empty
            return FreelancerDiscoveryResponse(
                items=[], total=0, page=page, page_size=page_size, pages=1
            )
        query = query.in_("user_id", skill_freelancer_ids)

    # ── 3. Experience level filter ────────────────────────────────────────────
    if experience_level:
        query = query.eq("experience_level", experience_level)

    # ── 4. Availability filter ────────────────────────────────────────────────
    if availability and availability.strip():
        query = query.ilike("availability", f"%{availability.strip()}%")

    # ── 5. Sorting ────────────────────────────────────────────────────────────
    if sort == "rating":
        query = query.order("avg_rating", desc=True)
    else:  # newest
        query = query.order("created_at", desc=True)

    resp = query.execute()
    rows = resp.data or []

    # ── 6. Post-query name/headline search ────────────────────────────────────
    # PostgREST doesn't easily support ilike on a foreign-key join column,
    # so we do it in Python after fetching. The result set is small (approved
    # freelancers on a university platform) so this is acceptable.
    if search and search.strip():
        s = search.strip().lower()
        rows = [
            r for r in rows
            if s in (r.get("profiles", {}).get("full_name") or "").lower()
            or s in (r.get("profiles", {}).get("headline") or "").lower()
        ]

    # ── 7. Paginate ───────────────────────────────────────────────────────────
    total = len(rows)
    pages = max(1, -(-total // page_size))  # ceiling division
    start = (page - 1) * page_size
    page_rows = rows[start: start + page_size]

    # ── 8. Batch-fetch skills for this page (single query, no N+1) ───────────
    page_ids = [r["user_id"] for r in page_rows]
    skills_map: dict[str, list] = {pid: [] for pid in page_ids}
    if page_ids:
        sk_resp = (
            supabase.table("freelancer_skills")
            .select("freelancer_id, level, skills(name)")
            .in_("freelancer_id", page_ids)
            .execute()
        )
        for sk in (sk_resp.data or []):
            fid = sk["freelancer_id"]
            name = (sk.get("skills") or {}).get("name")
            if name:
                skills_map[fid].append(FreelancerSkillPublic(name=name, level=sk["level"]))

    # ── 9. Build response items ───────────────────────────────────────────────
    items: list[FreelancerPublicCard] = []
    for r in page_rows:
        p = r.get("profiles") or {}
        items.append(FreelancerPublicCard(
            id=r["user_id"],
            full_name=p.get("full_name", ""),
            headline=p.get("headline"),
            bio=p.get("bio"),
            avatar_url=p.get("avatar_url"),
            city=p.get("city"),
            experience_level=r.get("experience_level"),
            availability=r.get("availability"),
            budget_pref=r.get("budget_pref"),
            work_mode=r.get("work_mode"),
            avg_rating=float(r.get("avg_rating") or 0),
            profile_completion=int(r.get("profile_completion") or 0),
            skills=skills_map.get(r["user_id"], []),
        ))

    return FreelancerDiscoveryResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        pages=pages,
    )
