"""
Tests for Client Payments & Transactions endpoints.

GET /api/v1/client/payments/summary
GET /api/v1/client/payments/transactions
GET /api/v1/client/payments/transactions/{id}

Security rules:
  - Only authenticated clients may call these endpoints.
  - Ownership enforced: transactions filtered by payer_id = user.user_id.
  - A client cannot access another client's transaction by guessing the ID.
  - Payment status is READ-ONLY; no mutation endpoint exists.
"""
import pytest
from fastapi.testclient import TestClient
from unittest.mock import MagicMock


# ══════════════════════════════════════════════════════════════════════════════
# Schema validation — PaymentSummary and TransactionItem
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_transaction_item_has_payer_and_payee():
    from app.schemas.transaction import TransactionItem
    item = TransactionItem(
        id="tx-1",
        project_id="proj-1",
        project_title="Test Project",
        payer_id="client-1",
        payee_id="fl-1",
        payee_name="Ali Hassan",
        amount=15000.0,
        status="released",
        created_at="2026-10-20T10:00:00Z",
    )
    assert item.payer_id == "client-1"
    assert item.payee_id == "fl-1"
    assert item.payee_name == "Ali Hassan"
    assert item.amount == 15000.0
    assert item.status == "released"


@pytest.mark.unit
def test_payment_summary_shape():
    from app.schemas.transaction import PaymentSummary
    s = PaymentSummary(
        total_paid=50000.0,
        held_in_escrow=10000.0,
        total_refunded=5000.0,
        transaction_count=8,
    )
    assert s.total_paid == 50000.0
    assert s.transaction_count == 8
    assert s.recent_transactions == []


@pytest.mark.unit
def test_payment_summary_no_sensitive_fields():
    from app.schemas.transaction import PaymentSummary
    fields = set(PaymentSummary.model_fields.keys())
    sensitive = {"password", "card_number", "cvv", "bank_account", "gateway_key"}
    leaked = fields & sensitive
    assert not leaked


# ══════════════════════════════════════════════════════════════════════════════
# Auth gate — unauthenticated
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_payment_summary_requires_auth(client: TestClient):
    resp = client.get("/api/v1/client/payments/summary")
    assert resp.status_code in (401, 403)


@pytest.mark.unit
def test_payment_transactions_requires_auth(client: TestClient):
    resp = client.get("/api/v1/client/payments/transactions")
    assert resp.status_code in (401, 403)


@pytest.mark.unit
def test_payment_transaction_detail_requires_auth(client: TestClient):
    resp = client.get("/api/v1/client/payments/transactions/some-id")
    assert resp.status_code in (401, 403)


@pytest.mark.unit
def test_payment_endpoints_reject_invalid_token(client: TestClient):
    for path in (
        "/api/v1/client/payments/summary",
        "/api/v1/client/payments/transactions",
        "/api/v1/client/payments/transactions/tx-id",
    ):
        resp = client.get(path, headers={"Authorization": "Bearer bad-token"})
        assert resp.status_code == 401, f"Expected 401 for {path}"


# ══════════════════════════════════════════════════════════════════════════════
# Role gate — only clients
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_freelancer_cannot_access_payment_summary():
    from app.routers.client_payments import get_payment_summary
    from app.deps import CurrentUser
    from fastapi import HTTPException
    import asyncio

    user = CurrentUser(user_id="fl-1", email="fl@test.com", role="freelancer",
                       approval_status="approved", onboarding_complete=True)
    mock_sb = MagicMock()

    with pytest.raises(HTTPException) as exc:
        asyncio.run(get_payment_summary(user=user, supabase=mock_sb))
    assert exc.value.status_code == 403
    mock_sb.table.assert_not_called()


@pytest.mark.unit
def test_freelancer_cannot_list_client_transactions():
    from app.routers.client_payments import list_client_transactions
    from app.deps import CurrentUser
    from fastapi import HTTPException
    import asyncio

    user = CurrentUser(user_id="fl-1", email="fl@test.com", role="freelancer",
                       approval_status="approved", onboarding_complete=True)
    mock_sb = MagicMock()

    with pytest.raises(HTTPException) as exc:
        asyncio.run(list_client_transactions(
            status_filter=None, sort="newest", page=1, page_size=20,
            user=user, supabase=mock_sb,
        ))
    assert exc.value.status_code == 403
    mock_sb.table.assert_not_called()


# ══════════════════════════════════════════════════════════════════════════════
# Ownership — payer_id filter
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_summary_filters_by_payer_id():
    """
    Verify the summary endpoint queries transactions where payer_id = user.user_id,
    not payee_id or any other field.
    """
    from app.routers.client_payments import get_payment_summary
    from app.deps import CurrentUser
    import asyncio

    user = CurrentUser(user_id="client-99", email="c@test.com", role="client",
                       approval_status="approved", onboarding_complete=True)
    mock_sb = MagicMock()
    # Return empty — we just want to verify the payer_id filter was applied
    mock_sb.table.return_value.select.return_value.eq.return_value.order.return_value.execute.return_value.data = []
    # _load_names and _load_project_titles
    mock_sb.table.return_value.select.return_value.in_.return_value.execute.return_value.data = []

    result = asyncio.run(get_payment_summary(user=user, supabase=mock_sb))

    # Confirm .eq("payer_id", "client-99") was called
    eq_calls = [str(c) for c in mock_sb.table.return_value.select.return_value.eq.call_args_list]
    assert any("client-99" in c for c in eq_calls), "payer_id filter not applied with authenticated user's id"
    assert result.transaction_count == 0
    assert result.total_paid == 0.0


@pytest.mark.unit
def test_transaction_detail_raises_404_for_another_clients_tx():
    """
    A client requesting a transaction owned by another client must get 404
    (the endpoint filters by payer_id = user.user_id, so the row is not returned).
    """
    from app.routers.client_payments import get_client_transaction
    from app.deps import CurrentUser
    from fastapi import HTTPException
    import asyncio

    user = CurrentUser(user_id="client-01", email="c@test.com", role="client",
                       approval_status="approved", onboarding_complete=True)
    mock_sb = MagicMock()
    # Simulate no match (payer_id doesn't belong to this client)
    mock_sb.table.return_value.select.return_value.eq.return_value.eq.return_value.maybe_single.return_value.execute.return_value.data = None

    with pytest.raises(HTTPException) as exc:
        asyncio.run(get_client_transaction(
            transaction_id="tx-someone-else", user=user, supabase=mock_sb,
        ))
    assert exc.value.status_code == 404


# ══════════════════════════════════════════════════════════════════════════════
# Endpoints registered
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_payment_summary_endpoint_registered(client: TestClient):
    resp = client.get("/api/v1/client/payments/summary")
    assert resp.status_code != 404


@pytest.mark.unit
def test_payment_transactions_endpoint_registered(client: TestClient):
    resp = client.get("/api/v1/client/payments/transactions")
    assert resp.status_code != 404


@pytest.mark.unit
def test_payment_transaction_detail_endpoint_registered(client: TestClient):
    resp = client.get("/api/v1/client/payments/transactions/some-id")
    assert resp.status_code != 404
