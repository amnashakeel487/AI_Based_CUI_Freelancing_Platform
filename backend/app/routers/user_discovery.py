"""
User discovery endpoints — public profiles for clients.

GET /api/v1/users/clients/           — paginated list of clients with public profiles
GET /api/v1/users/clients/{user_id}  — single client public profile

Access rules:
  - Any authenticated user may call these endpoints.
  - Only fields that are explicitly public are returned — full_name, headline,
    bio, avatar_url, city.  Email, phone, role internals and approval data
    are never selected.
  - The calling user is excluded from their own listing so they never appear
    in self-discovery results.
  - Profile existence check: returns 404 for unknown user_id.
  - Role gate: /users/clients only returns users with role = 'client'.
"""
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from supabase import Client

from app.db import get_supabase
from app.deps import CurrentUser, get_current_user
from app.schemas.freelancer_public import ClientDiscoveryResponse, ClientPublicCard

router = APIRouter(prefix="/users", tags=["User Discovery"])

_PUBLIC_FIELDS = "id, full_name, headline, bio, avatar_url, city, role"


@router.get("/clients/", response_model=ClientDiscoveryResponse)
async def list_public_clients(
    search: Optional[str] = Query(None, description="Search by full_name or headline"),
    sort: Optional[str]   = Query("newest", description="newest | name"),
    page: int             = Query(1, ge=1),
    page_size: int        = Query(12, ge=1, le=50),
    user: CurrentUser     = Depends(get_current_user),
    supabase: Client      = Depends(get_supabase),
) -> ClientDiscoveryResponse:
    """
    Return a paginated list of users with role = 'client'.

    Security:
      - Any authenticated user (client or freelancer) may call this.
      - The calling user is excluded from results.
      - Only public fields are selected — no email, phone, or account internals.
    """
    query = (
        supabase.table("profiles")
        .select(_PUBLIC_FIELDS)
        .eq("role", "client")
        .neq("id", user.user_id)        # exclude self
    )

    if sort == "name":
        query = query.order("full_name", desc=False)
    else:
        query = query.order("created_at", desc=True)

    resp  = query.execute()
    rows  = resp.data or []

    # Post-query search (ilike on joined columns is awkward via PostgREST)
    if search and search.strip():
        s = search.strip().lower()
        rows = [
            r for r in rows
            if s in (r.get("full_name") or "").lower()
            or s in (r.get("headline") or "").lower()
        ]

    total = len(rows)
    pages = max(1, -(-total // page_size))
    start = (page - 1) * page_size

    return ClientDiscoveryResponse(
        items=[ClientPublicCard(**r) for r in rows[start: start + page_size]],
        total=total,
        page=page,
        page_size=page_size,
        pages=pages,
    )


@router.get("/clients/{user_id}", response_model=ClientPublicCard)
async def get_public_client_profile(
    user_id: str,
    _user: CurrentUser = Depends(get_current_user),
    supabase: Client   = Depends(get_supabase),
) -> ClientPublicCard:
    """
    Return a single client's public profile.

    Security:
      - Any authenticated user may view a client's public profile.
      - 404 if the user_id does not exist or is not a client.
      - Only public fields returned.
    """
    resp = (
        supabase.table("profiles")
        .select(_PUBLIC_FIELDS)
        .eq("id", user_id)
        .eq("role", "client")
        .maybe_single()
        .execute()
    )
    if not resp.data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Client profile not found.",
        )
    return ClientPublicCard(**resp.data)
