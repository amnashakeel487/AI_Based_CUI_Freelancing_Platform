"""
Client Payments & Transactions — read-only view of transactions where
the authenticated client is the payer.

GET /api/v1/client/payments/summary       — summary card data
GET /api/v1/client/payments/transactions  — paginated transaction list
GET /api/v1/client/payments/transactions/{id} — single transaction detail

Security:
  - Only authenticated clients may call these endpoints (role check).
  - Ownership enforced: transactions filtered by payer_id = user.user_id.
  - A client cannot access another client's transactions by changing IDs.
  - Payment status is READ-ONLY; no mutation is exposed.

No payment gateway integration: the transactions table is a manual admin
ledger. The gateway integration path is documented in the final report.
"""
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from supabase import Client

from app.db import get_supabase
from app.deps import CurrentUser, get_current_user
from app.schemas.transaction import PaymentSummary, TransactionItem

router = APIRouter(prefix="/client/payments", tags=["Client — Payments"])

STATUS_LABELS = {
    "held_in_escrow": "Pending Release",
    "released":       "Paid",
    "refunded":       "Refunded",
}


def _build_items(rows: list, payee_map: dict, project_map: dict) -> list[TransactionItem]:
    return [
        TransactionItem(
            id=r["id"],
            project_id=r.get("project_id"),
            project_title=project_map.get(r.get("project_id")),
            payer_id=r.get("payer_id"),
            payee_id=r.get("payee_id"),
            payee_name=payee_map.get(r.get("payee_id")),
            amount=float(r["amount"]),
            status=r["status"],
            created_at=r["created_at"],
            released_at=r.get("released_at"),
        )
        for r in rows
    ]


def _load_names(ids: list, supabase: Client) -> dict:
    if not ids:
        return {}
    resp = supabase.table("profiles").select("id, full_name").in_("id", ids).execute()
    return {r["id"]: r["full_name"] for r in (resp.data or [])}


def _load_project_titles(ids: list, supabase: Client) -> dict:
    if not ids:
        return {}
    resp = supabase.table("projects").select("id, title").in_("id", ids).execute()
    return {r["id"]: r["title"] for r in (resp.data or [])}


@router.get("/summary", response_model=PaymentSummary)
async def get_payment_summary(
    user: CurrentUser = Depends(get_current_user),
    supabase: Client = Depends(get_supabase),
) -> PaymentSummary:
    """
    Return payment summary for the authenticated client.
    Only reads transactions where payer_id = user.user_id.
    """
    if user.role != "client":
        raise HTTPException(status_code=403, detail="Only clients can view payment summaries.")

    resp = (
        supabase.table("transactions")
        .select("*")
        .eq("payer_id", user.user_id)      # ownership enforced server-side
        .order("created_at", desc=True)
        .execute()
    )
    rows = resp.data or []

    released  = sum(float(r["amount"]) for r in rows if r["status"] == "released")
    held      = sum(float(r["amount"]) for r in rows if r["status"] == "held_in_escrow")
    refunded  = sum(float(r["amount"]) for r in rows if r["status"] == "refunded")

    # Enrich recent (up to 10)
    recent_rows = rows[:10]
    proj_ids  = list({r.get("project_id") for r in recent_rows if r.get("project_id")})
    payee_ids = list({r.get("payee_id")   for r in recent_rows if r.get("payee_id")})
    project_map = _load_project_titles(proj_ids, supabase)
    payee_map   = _load_names(payee_ids, supabase)
    recent = _build_items(recent_rows, payee_map, project_map)

    return PaymentSummary(
        total_paid=released,
        held_in_escrow=held,
        total_refunded=refunded,
        transaction_count=len(rows),
        recent_transactions=recent,
    )


@router.get("/transactions", response_model=List[TransactionItem])
async def list_client_transactions(
    status_filter: Optional[str] = Query(None, alias="status"),
    sort: Optional[str] = Query("newest"),   # newest | oldest | amount_high | amount_low
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    user: CurrentUser = Depends(get_current_user),
    supabase: Client = Depends(get_supabase),
) -> List[TransactionItem]:
    """
    Return paginated transactions where the client is the payer.
    Status filter: held_in_escrow | released | refunded.
    """
    if user.role != "client":
        raise HTTPException(status_code=403, detail="Only clients can view their transactions.")

    query = (
        supabase.table("transactions")
        .select("*")
        .eq("payer_id", user.user_id)
    )
    if status_filter:
        query = query.eq("status", status_filter)

    if sort == "oldest":
        query = query.order("created_at", desc=False)
    elif sort == "amount_high":
        query = query.order("amount", desc=True)
    elif sort == "amount_low":
        query = query.order("amount", desc=False)
    else:
        query = query.order("created_at", desc=True)

    resp = query.execute()
    rows = resp.data or []

    # Paginate in Python (small dataset)
    total  = len(rows)
    start  = (page - 1) * page_size
    page_rows = rows[start: start + page_size]

    proj_ids  = list({r.get("project_id") for r in page_rows if r.get("project_id")})
    payee_ids = list({r.get("payee_id")   for r in page_rows if r.get("payee_id")})
    project_map = _load_project_titles(proj_ids, supabase)
    payee_map   = _load_names(payee_ids, supabase)

    return _build_items(page_rows, payee_map, project_map)


@router.get("/transactions/{transaction_id}", response_model=TransactionItem)
async def get_client_transaction(
    transaction_id: str,
    user: CurrentUser = Depends(get_current_user),
    supabase: Client = Depends(get_supabase),
) -> TransactionItem:
    """
    Return a single transaction.
    Ownership verified: payer_id must equal user.user_id.
    A client cannot access another client's transaction by guessing IDs.
    """
    if user.role != "client":
        raise HTTPException(status_code=403, detail="Only clients can view transaction details.")

    resp = (
        supabase.table("transactions")
        .select("*")
        .eq("id", transaction_id)
        .eq("payer_id", user.user_id)      # ownership enforced
        .maybe_single()
        .execute()
    )
    if not resp.data:
        raise HTTPException(status_code=404, detail="Transaction not found or access denied.")

    r = resp.data
    project_map = _load_project_titles(
        [r["project_id"]] if r.get("project_id") else [], supabase
    )
    payee_map = _load_names(
        [r["payee_id"]] if r.get("payee_id") else [], supabase
    )
    return _build_items([r], payee_map, project_map)[0]
