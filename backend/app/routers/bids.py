"""Bid (proposal) endpoints for freelancers and clients.

IMPORTANT — route ordering:
  Literal-path routes (/for-client, /{bid_id}/decision) MUST be registered
  before parameterised catch-alls (/{bid_id}).  FastAPI/Starlette matches
  routes in declaration order; if /{bid_id} appears first, GET /for-client
  would be caught by it and routed to `get_bid`, which uses
  require_approved_freelancer and returns "Only approved freelancers can
  access this." for client callers.

  Order: POST /  →  GET /  →  GET /for-client  →  PATCH /{bid_id}/decision
         →  GET /{bid_id}  →  PUT /{bid_id}  →  POST /{bid_id}/withdraw
"""
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from supabase import Client

from app.db import get_supabase
from app.deps import CurrentUser, get_current_user, require_approved_freelancer
from app.schemas.bid import BidCreate, BidDecision, BidResponse, BidUpdate, ClientBidListResponse, ClientBidView

router = APIRouter(prefix="/bids", tags=["Bids"])


# ── shared helpers ────────────────────────────────────────────────────────────

def _enrich_bids(rows: list, supabase: Client) -> list[dict]:
    """Attach project title to each bid row (freelancer-facing)."""
    if not rows:
        return []
    project_ids = list({r["project_id"] for r in rows})
    titles_resp = (
        supabase.table("projects")
        .select("id, title")
        .in_("id", project_ids)
        .execute()
    )
    title_map = {r["id"]: r["title"] for r in (titles_resp.data or [])}
    return [{**row, "project_title": title_map.get(row["project_id"])} for row in rows]


def _enrich_client_bids(rows: list, supabase: Client) -> list[dict]:
    """Attach project title and freelancer name to each bid row (client-facing)."""
    if not rows:
        return []
    project_ids  = list({r["project_id"]  for r in rows})
    freelancer_ids = list({r["freelancer_id"] for r in rows})

    titles_resp = (
        supabase.table("projects")
        .select("id, title")
        .in_("id", project_ids)
        .execute()
    )
    title_map = {r["id"]: r["title"] for r in (titles_resp.data or [])}

    names_resp = (
        supabase.table("profiles")
        .select("id, full_name")
        .in_("id", freelancer_ids)
        .execute()
    )
    name_map = {r["id"]: r["full_name"] for r in (names_resp.data or [])}

    return [
        {
            **row,
            "project_title":   title_map.get(row["project_id"]),
            "freelancer_name": name_map.get(row["freelancer_id"]),
        }
        for row in rows
    ]


# ── Freelancer: create bid ────────────────────────────────────────────────────

@router.post("/", response_model=BidResponse, status_code=201)
async def create_bid(
    body: BidCreate,
    user: CurrentUser = Depends(require_approved_freelancer),
    supabase: Client = Depends(get_supabase),
):
    """Submit a proposal on an open project (approved freelancers only)."""
    proj_resp = (
        supabase.table("projects")
        .select("id, status")
        .eq("id", body.project_id)
        .single()
        .execute()
    )
    if not proj_resp.data:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Project not found.")
    if proj_resp.data["status"] != "open":
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            detail={"detail": "This project is no longer accepting proposals.", "code": "PROJECT_CLOSED"},
        )

    existing = (
        supabase.table("bids")
        .select("id")
        .eq("project_id", body.project_id)
        .eq("freelancer_id", user.user_id)
        .execute()
    )
    if existing.data:
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            detail={"detail": "You have already submitted a proposal for this project.", "code": "DUPLICATE_BID"},
        )

    resp = supabase.table("bids").insert({
        "project_id":       body.project_id,
        "freelancer_id":    user.user_id,
        "cover_letter":     body.cover_letter,
        "amount":           body.amount,
        "delivery_days":    body.delivery_days,
        "portfolio_item_id": body.portfolio_item_id,
        "status":           "pending",
    }).execute()

    enriched = _enrich_bids([resp.data[0]], supabase)

    # Notify the project owner (client) that a new proposal was received
    try:
        project_title = enriched[0].get("project_title") or "your project"
        client_resp = (
            supabase.table("projects")
            .select("client_id")
            .eq("id", body.project_id)
            .single()
            .execute()
        )
        if client_resp.data:
            supabase.table("notifications").insert({
                "user_id": client_resp.data["client_id"],
                "type":    "new_proposal",
                "body":    f"A new proposal was submitted for '{project_title}'.",
                "read":    False,
            }).execute()
    except Exception:
        pass   # notification failure must never block bid creation

    return BidResponse(**enriched[0])


# ── Freelancer: list own bids ─────────────────────────────────────────────────

@router.get("/", response_model=List[BidResponse])
async def list_my_bids(
    bid_status: Optional[str] = Query(None, alias="status"),
    user: CurrentUser = Depends(require_approved_freelancer),
    supabase: Client = Depends(get_supabase),
):
    """Return all bids submitted by the current freelancer, newest first."""
    query = (
        supabase.table("bids")
        .select("*")
        .eq("freelancer_id", user.user_id)
        .order("created_at", desc=True)
    )
    if bid_status:
        query = query.eq("status", bid_status)

    resp = query.execute()
    enriched = _enrich_bids(resp.data or [], supabase)
    return [BidResponse(**r) for r in enriched]


# ── Client: list received proposals ──────────────────────────────────────────
# MUST come before GET /{bid_id} so "for-client" is matched literally,
# not captured as a bid_id parameter.

@router.get("/for-client", response_model=ClientBidListResponse)
async def list_proposals_for_client(
    project_id: Optional[str] = Query(None, description="Filter to a single project"),
    bid_status: Optional[str] = Query(None, alias="status"),
    q: Optional[str] = Query(None, description="Search freelancer name (prefix)"),
    sort: Optional[str] = Query("newest"),   # newest | oldest
    page: int = Query(1, ge=1),
    page_size: int = Query(15, ge=1, le=50),
    user: CurrentUser = Depends(get_current_user),   # any authenticated user
    supabase: Client = Depends(get_supabase),
):
    """
    Return all proposals received on the client's own projects.

    Security:
    - Uses get_current_user (not require_approved_freelancer) so clients can call it.
    - Role gate inside the handler: returns 403 if role != 'client'.
    - Ownership enforced: projects are filtered by client_id = user.user_id.
    """
    if user.role != "client":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only clients can view received proposals.",
        )

    if project_id:
        ownership = (
            supabase.table("projects")
            .select("id")
            .eq("id", project_id)
            .eq("client_id", user.user_id)
            .execute()
        )
        if not ownership.data:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Project not found or not owned by you.",
            )
        owned_ids = [project_id]
    else:
        proj_resp = (
            supabase.table("projects")
            .select("id")
            .eq("client_id", user.user_id)
            .execute()
        )
        owned_ids = [r["id"] for r in (proj_resp.data or [])]

    if not owned_ids:
        return ClientBidListResponse(items=[], total=0, page=page, page_size=page_size, pages=1)

    query = (
        supabase.table("bids")
        .select("*")
        .in_("project_id", owned_ids)
        .order("created_at", desc=(sort != "oldest"))
    )
    if bid_status:
        query = query.eq("status", bid_status)

    resp  = query.execute()
    rows  = resp.data or []
    enriched = _enrich_client_bids(rows, supabase)

    if q and q.strip():
        q_lower = q.strip().lower()
        enriched = [
            r for r in enriched
            if q_lower in (r.get("freelancer_name") or "").lower()
        ]

    total = len(enriched)
    pages = max(1, -(-total // page_size))
    start = (page - 1) * page_size

    return ClientBidListResponse(
        items=[ClientBidView(**r) for r in enriched[start: start + page_size]],
        total=total,
        page=page,
        page_size=page_size,
        pages=pages,
    )


# ── Client: accept or reject a proposal ──────────────────────────────────────
# Also a literal path segment (/{bid_id}/decision); kept here (before the
# plain /{bid_id} GET) for the same route-ordering reason.

@router.patch("/{bid_id}/decision", response_model=ClientBidView)
async def decide_on_proposal(
    bid_id: str,
    body: BidDecision,
    user: CurrentUser = Depends(get_current_user),
    supabase: Client = Depends(get_supabase),
):
    """
    Client accepts or rejects a proposal.

    Acceptance is routed through the atomic PostgreSQL RPC accept_proposal()
    which locks the project row, accepts the target bid, auto-rejects all
    other pending bids, and moves the project to in_progress — all in one
    transaction.

    Rejection uses a direct UPDATE (no cascading changes required).
    """
    if user.role != "client":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only clients can accept or reject proposals.",
        )

    if body.decision == "accepted":
        try:
            rpc_resp = supabase.rpc(
                "accept_proposal",
                {
                    "p_bid_id":    bid_id,
                    "p_client_id": user.user_id,
                    "p_response":  body.client_response,
                },
            ).execute()
        except Exception as exc:
            msg = str(exc)
            if "BID_NOT_FOUND"    in msg: raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Bid not found.")
            if "NOT_OWNER"        in msg: raise HTTPException(status.HTTP_403_FORBIDDEN, detail="You do not own this project.")
            if "ALREADY_ACCEPTED" in msg: raise HTTPException(status.HTTP_409_CONFLICT, detail="A proposal for this project has already been accepted.")
            if "BID_NOT_PENDING"  in msg: raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Only pending proposals can be accepted.")
            if "unique" in msg.lower() or "23505" in msg:
                raise HTTPException(status.HTTP_409_CONFLICT, detail="A proposal for this project has already been accepted (concurrent request).")
            raise HTTPException(status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"Database error: {msg}")

        rows = rpc_resp.data or []
        if not rows:
            raise HTTPException(status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Acceptance succeeded but returned no data.")
        enriched = _enrich_client_bids(rows, supabase)
        return ClientBidView(**enriched[0])

    # Rejection path
    bid_resp = (
        supabase.table("bids")
        .select("id, project_id, freelancer_id, status")
        .eq("id", bid_id)
        .single()
        .execute()
    )
    if not bid_resp.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Bid not found.")
    bid = bid_resp.data

    proj_resp = (
        supabase.table("projects")
        .select("id, status, client_id")
        .eq("id", bid["project_id"])
        .single()
        .execute()
    )
    if not proj_resp.data or proj_resp.data["client_id"] != user.user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You do not own the project this proposal was submitted for.")

    if bid["status"] != "pending":
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Cannot reject a bid with status '{bid['status']}'. Only pending bids can be rejected.",
        )

    updated_resp = (
        supabase.table("bids")
        .update({"status": "rejected", "client_response": body.client_response})
        .eq("id", bid_id)
        .execute()
    )
    enriched = _enrich_client_bids(updated_resp.data, supabase)
    return ClientBidView(**enriched[0])


# ── Freelancer: get / edit / withdraw a single bid ───────────────────────────
# These MUST come after all literal-path routes above.

@router.get("/{bid_id}", response_model=BidResponse)
async def get_bid(
    bid_id: str,
    user: CurrentUser = Depends(require_approved_freelancer),
    supabase: Client = Depends(get_supabase),
):
    """Get a single bid (ownership enforced; approved freelancers only)."""
    resp = (
        supabase.table("bids")
        .select("*")
        .eq("id", bid_id)
        .eq("freelancer_id", user.user_id)
        .single()
        .execute()
    )
    if not resp.data:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Bid not found.")
    enriched = _enrich_bids([resp.data], supabase)
    return BidResponse(**enriched[0])


@router.put("/{bid_id}", response_model=BidResponse)
async def update_bid(
    bid_id: str,
    body: BidUpdate,
    user: CurrentUser = Depends(require_approved_freelancer),
    supabase: Client = Depends(get_supabase),
):
    """Edit a pending bid (approved freelancers only)."""
    resp = (
        supabase.table("bids")
        .select("id, status, freelancer_id")
        .eq("id", bid_id)
        .eq("freelancer_id", user.user_id)
        .single()
        .execute()
    )
    if not resp.data:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Bid not found.")
    if resp.data["status"] != "pending":
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            detail={"detail": "Only pending bids can be edited.", "code": "BID_NOT_PENDING"},
        )

    updates = body.model_dump(exclude_unset=True)
    if not updates:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, detail="No fields to update.")

    updated = (
        supabase.table("bids")
        .update(updates)
        .eq("id", bid_id)
        .eq("freelancer_id", user.user_id)
        .execute()
    )
    enriched = _enrich_bids(updated.data, supabase)
    return BidResponse(**enriched[0])


@router.post("/{bid_id}/withdraw", response_model=BidResponse)
async def withdraw_bid(
    bid_id: str,
    user: CurrentUser = Depends(require_approved_freelancer),
    supabase: Client = Depends(get_supabase),
):
    """Withdraw a pending bid (approved freelancers only)."""
    resp = (
        supabase.table("bids")
        .select("id, status, freelancer_id")
        .eq("id", bid_id)
        .eq("freelancer_id", user.user_id)
        .single()
        .execute()
    )
    if not resp.data:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Bid not found.")
    if resp.data["status"] != "pending":
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            detail={"detail": "Only pending bids can be withdrawn.", "code": "BID_NOT_PENDING"},
        )

    updated = (
        supabase.table("bids")
        .update({"status": "withdrawn"})
        .eq("id", bid_id)
        .eq("freelancer_id", user.user_id)
        .execute()
    )
    enriched = _enrich_bids(updated.data, supabase)
    return BidResponse(**enriched[0])
