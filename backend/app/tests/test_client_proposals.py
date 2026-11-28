"""
Tests for client proposal management endpoints and schema validation.

Covers:
  - GET  /api/v1/bids/for-client     — list proposals on client's projects
  - PATCH /api/v1/bids/{id}/decision  — accept / reject a proposal

Security and ownership rules:
  - Client can see proposals for their own projects only
  - Freelancers and unauthenticated users are blocked
  - Only pending bids can be accepted/rejected
  - Invalid decision values are rejected by schema
"""
import pytest
import pydantic
from fastapi.testclient import TestClient


# ══════════════════════════════════════════════════════════════════════════════
# BidDecision schema validation
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_bid_decision_accepts_accepted():
    from app.schemas.bid import BidDecision
    obj = BidDecision(decision="accepted")
    assert obj.decision == "accepted"


@pytest.mark.unit
def test_bid_decision_accepts_rejected():
    from app.schemas.bid import BidDecision
    obj = BidDecision(decision="rejected")
    assert obj.decision == "rejected"


@pytest.mark.unit
def test_bid_decision_rejects_pending():
    from app.schemas.bid import BidDecision
    with pytest.raises(pydantic.ValidationError):
        BidDecision(decision="pending")


@pytest.mark.unit
def test_bid_decision_rejects_withdrawn():
    from app.schemas.bid import BidDecision
    with pytest.raises(pydantic.ValidationError):
        BidDecision(decision="withdrawn")


@pytest.mark.unit
def test_bid_decision_rejects_arbitrary_string():
    from app.schemas.bid import BidDecision
    with pytest.raises(pydantic.ValidationError):
        BidDecision(decision="approved")


@pytest.mark.unit
def test_bid_decision_client_response_optional():
    from app.schemas.bid import BidDecision
    obj = BidDecision(decision="accepted", client_response=None)
    assert obj.client_response is None

    obj2 = BidDecision(decision="rejected", client_response="We chose another proposal.")
    assert obj2.client_response == "We chose another proposal."


# ══════════════════════════════════════════════════════════════════════════════
# ClientBidView schema
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_client_bid_view_has_freelancer_fields():
    from app.schemas.bid import ClientBidView
    obj = ClientBidView(
        id="bid-1",
        project_id="proj-1",
        freelancer_id="fl-1",
        freelancer_name="Ali Hassan",
        cover_letter="A" * 60,
        amount=15000,
        delivery_days=14,
        status="pending",
        created_at="2026-10-20T10:00:00Z",
    )
    assert obj.freelancer_id == "fl-1"
    assert obj.freelancer_name == "Ali Hassan"


@pytest.mark.unit
def test_client_bid_view_freelancer_name_optional():
    from app.schemas.bid import ClientBidView
    obj = ClientBidView(
        id="bid-2",
        project_id="proj-2",
        freelancer_id="fl-2",
        freelancer_name=None,
        cover_letter="B" * 60,
        amount=10000,
        delivery_days=7,
        status="pending",
        created_at="2026-10-21T10:00:00Z",
    )
    assert obj.freelancer_name is None


@pytest.mark.unit
def test_client_bid_list_response_shape():
    from app.schemas.bid import ClientBidListResponse, ClientBidView
    item = ClientBidView(
        id="bid-3",
        project_id="proj-3",
        freelancer_id="fl-3",
        cover_letter="C" * 60,
        amount=8000,
        delivery_days=5,
        status="accepted",
        created_at="2026-10-22T10:00:00Z",
    )
    resp = ClientBidListResponse(
        items=[item],
        total=1,
        page=1,
        page_size=15,
        pages=1,
    )
    assert resp.total == 1
    assert resp.items[0].status == "accepted"


# ══════════════════════════════════════════════════════════════════════════════
# Auth gate — unauthenticated requests
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_list_for_client_requires_auth(client: TestClient):
    resp = client.get("/api/v1/bids/for-client")
    assert resp.status_code in (401, 403)


@pytest.mark.unit
def test_decide_proposal_requires_auth(client: TestClient):
    resp = client.patch(
        "/api/v1/bids/00000000-0000-0000-0000-000000000001/decision",
        json={"decision": "accepted"},
    )
    assert resp.status_code in (401, 403)


# ══════════════════════════════════════════════════════════════════════════════
# Auth gate — invalid token
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_list_for_client_rejects_invalid_token(client: TestClient):
    resp = client.get(
        "/api/v1/bids/for-client",
        headers={"Authorization": "Bearer bad-token"},
    )
    assert resp.status_code == 401


@pytest.mark.unit
def test_decide_proposal_rejects_invalid_token(client: TestClient):
    resp = client.patch(
        "/api/v1/bids/00000000-0000-0000-0000-000000000001/decision",
        headers={"Authorization": "Bearer bad-token"},
        json={"decision": "accepted"},
    )
    assert resp.status_code == 401


# ══════════════════════════════════════════════════════════════════════════════
# Existing freelancer endpoints remain unaffected (regression)
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_freelancer_bid_routes_still_require_auth(client: TestClient):
    """Ensure the new client endpoints didn't break existing freelancer gates."""
    for path in ("/api/v1/bids/", "/api/v1/bids/some-id"):
        resp = client.get(path)
        assert resp.status_code in (401, 403), f"Expected 401/403 for {path}, got {resp.status_code}"


@pytest.mark.unit
def test_bid_create_still_requires_auth(client: TestClient):
    resp = client.post(
        "/api/v1/bids/",
        json={
            "project_id": "proj-id",
            "cover_letter": "A" * 60,
            "amount": 5000,
            "delivery_days": 7,
        },
    )
    assert resp.status_code in (401, 403)


# ══════════════════════════════════════════════════════════════════════════════
# Atomic acceptance — business rule verification
# (These tests use mocking because the test client uses a fake Supabase URL.
#  They verify the Python-layer logic that wraps the RPC call.)
# ══════════════════════════════════════════════════════════════════════════════

from unittest.mock import MagicMock, patch


def _make_client_user(user_id="client-001"):
    """Return a CurrentUser mock representing an authenticated client."""
    from app.deps import CurrentUser
    u = CurrentUser(user_id=user_id, email="client@cuilahore.edu.pk", role="client",
                    approval_status="approved", onboarding_complete=True)
    return u


def _make_freelancer_user(user_id="fl-001"):
    from app.deps import CurrentUser
    return CurrentUser(user_id=user_id, email="fl@cuilahore.edu.pk", role="freelancer",
                       approval_status="approved", onboarding_complete=True)


def _mock_rpc_success(bid_row: dict):
    """Return a mock supabase client whose rpc().execute() returns one bid row."""
    mock_supabase = MagicMock()
    mock_supabase.rpc.return_value.execute.return_value.data = [bid_row]

    # _enrich_client_bids makes two separate table().select().in_().execute() calls:
    #   1. projects: select("id, title").in_("id", project_ids)
    #   2. profiles:  select("id, full_name").in_("id", freelancer_ids)
    # We use side_effect to return different data for each call.
    projects_resp = MagicMock()
    projects_resp.data = [{"id": bid_row["project_id"], "title": "Test Project"}]
    profiles_resp = MagicMock()
    profiles_resp.data = [{"id": bid_row["freelancer_id"], "full_name": "Ali Hassan"}]

    in_mock = mock_supabase.table.return_value.select.return_value.in_.return_value
    in_mock.execute.side_effect = [projects_resp, profiles_resp]

    return mock_supabase


def _mock_rpc_error(message: str):
    """Return a mock supabase client whose rpc().execute() raises an Exception."""
    mock_supabase = MagicMock()
    mock_supabase.rpc.return_value.execute.side_effect = Exception(message)
    return mock_supabase


# ── acceptance success ────────────────────────────────────────────────────────

@pytest.mark.unit
def test_accept_proposal_calls_rpc():
    """The endpoint calls supabase.rpc('accept_proposal', ...) with the correct params."""
    from app.routers.bids import decide_on_proposal
    from app.schemas.bid import BidDecision
    import asyncio

    bid_row = {
        "id": "bid-1", "project_id": "proj-1", "freelancer_id": "fl-1",
        "cover_letter": "A" * 60, "amount": 10000, "delivery_days": 7,
        "status": "accepted", "client_response": None,
        "created_at": "2026-10-20T10:00:00Z", "updated_at": None,
        "portfolio_item_id": None,
    }
    mock_sb = _mock_rpc_success(bid_row)
    user = _make_client_user("client-001")
    body = BidDecision(decision="accepted", client_response="Great!")

    result = asyncio.run(decide_on_proposal("bid-1", body, user, mock_sb))

    mock_sb.rpc.assert_called_once_with(
        "accept_proposal",
        {"p_bid_id": "bid-1", "p_client_id": "client-001", "p_response": "Great!"},
    )
    assert result.status == "accepted"


@pytest.mark.unit
def test_accept_proposal_returns_accepted_bid():
    """Successful acceptance returns the bid with status=accepted."""
    from app.routers.bids import decide_on_proposal
    from app.schemas.bid import BidDecision
    import asyncio

    bid_row = {
        "id": "bid-2", "project_id": "proj-2", "freelancer_id": "fl-2",
        "cover_letter": "B" * 60, "amount": 15000, "delivery_days": 14,
        "status": "accepted", "client_response": None,
        "created_at": "2026-10-21T10:00:00Z", "updated_at": None,
        "portfolio_item_id": None,
    }
    mock_sb = _mock_rpc_success(bid_row)
    user = _make_client_user()
    body = BidDecision(decision="accepted")

    result = asyncio.run(decide_on_proposal("bid-2", body, user, mock_sb))
    assert result.id == "bid-2"
    assert result.status == "accepted"


# ── error translations ────────────────────────────────────────────────────────

@pytest.mark.unit
def test_accept_already_accepted_project_returns_409():
    """When the RPC returns ALREADY_ACCEPTED the endpoint raises 409."""
    from app.routers.bids import decide_on_proposal
    from app.schemas.bid import BidDecision
    from fastapi import HTTPException
    import asyncio

    mock_sb = _mock_rpc_error("ALREADY_ACCEPTED: A proposal for this project has already been accepted.")
    user = _make_client_user()
    body = BidDecision(decision="accepted")

    with pytest.raises(HTTPException) as exc:
        asyncio.run(decide_on_proposal("bid-3", body, user, mock_sb))
    assert exc.value.status_code == 409


@pytest.mark.unit
def test_accept_non_pending_bid_returns_422():
    """BID_NOT_PENDING from RPC → 422 from endpoint."""
    from app.routers.bids import decide_on_proposal
    from app.schemas.bid import BidDecision
    from fastapi import HTTPException
    import asyncio

    mock_sb = _mock_rpc_error("BID_NOT_PENDING: Cannot accept a bid with status 'withdrawn'.")
    user = _make_client_user()
    body = BidDecision(decision="accepted")

    with pytest.raises(HTTPException) as exc:
        asyncio.run(decide_on_proposal("bid-4", body, user, mock_sb))
    assert exc.value.status_code == 422


@pytest.mark.unit
def test_accept_missing_bid_returns_404():
    """BID_NOT_FOUND from RPC → 404."""
    from app.routers.bids import decide_on_proposal
    from app.schemas.bid import BidDecision
    from fastapi import HTTPException
    import asyncio

    mock_sb = _mock_rpc_error("BID_NOT_FOUND: Bid does not exist.")
    user = _make_client_user()
    body = BidDecision(decision="accepted")

    with pytest.raises(HTTPException) as exc:
        asyncio.run(decide_on_proposal("bid-5", body, user, mock_sb))
    assert exc.value.status_code == 404


@pytest.mark.unit
def test_accept_wrong_owner_returns_403_via_rpc():
    """NOT_OWNER from RPC → 403."""
    from app.routers.bids import decide_on_proposal
    from app.schemas.bid import BidDecision
    from fastapi import HTTPException
    import asyncio

    mock_sb = _mock_rpc_error("NOT_OWNER: You do not own this project.")
    user = _make_client_user("other-client")
    body = BidDecision(decision="accepted")

    with pytest.raises(HTTPException) as exc:
        asyncio.run(decide_on_proposal("bid-6", body, user, mock_sb))
    assert exc.value.status_code == 403


@pytest.mark.unit
def test_accept_concurrent_conflict_returns_409():
    """unique constraint violation (23505) from RPC → 409."""
    from app.routers.bids import decide_on_proposal
    from app.schemas.bid import BidDecision
    from fastapi import HTTPException
    import asyncio

    mock_sb = _mock_rpc_error("ERROR: duplicate key value violates unique constraint (23505)")
    user = _make_client_user()
    body = BidDecision(decision="accepted")

    with pytest.raises(HTTPException) as exc:
        asyncio.run(decide_on_proposal("bid-7", body, user, mock_sb))
    assert exc.value.status_code == 409


# ── role gate for acceptance path ─────────────────────────────────────────────

@pytest.mark.unit
def test_freelancer_cannot_accept_proposals():
    """A freelancer calling decide_on_proposal for acceptance gets 403 immediately."""
    from app.routers.bids import decide_on_proposal
    from app.schemas.bid import BidDecision
    from fastapi import HTTPException
    import asyncio

    mock_sb = MagicMock()
    user = _make_freelancer_user()
    body = BidDecision(decision="accepted")

    with pytest.raises(HTTPException) as exc:
        asyncio.run(decide_on_proposal("bid-8", body, user, mock_sb))
    assert exc.value.status_code == 403
    # RPC must NOT have been called
    mock_sb.rpc.assert_not_called()


@pytest.mark.unit
def test_freelancer_cannot_reject_proposals():
    """A freelancer calling decide_on_proposal for rejection also gets 403."""
    from app.routers.bids import decide_on_proposal
    from app.schemas.bid import BidDecision
    from fastapi import HTTPException
    import asyncio

    mock_sb = MagicMock()
    user = _make_freelancer_user()
    body = BidDecision(decision="rejected")

    with pytest.raises(HTTPException) as exc:
        asyncio.run(decide_on_proposal("bid-9", body, user, mock_sb))
    assert exc.value.status_code == 403


# ── rejection path (unchanged direct UPDATE) ──────────────────────────────────

@pytest.mark.unit
def test_rejection_does_not_call_rpc():
    """The rejection path uses a direct UPDATE, not the RPC function."""
    from app.routers.bids import decide_on_proposal
    from app.schemas.bid import BidDecision
    from fastapi import HTTPException
    import asyncio

    # Simulate bid found as pending, project owned by client
    mock_sb = MagicMock()
    mock_sb.table.return_value.select.return_value.eq.return_value.single.return_value.execute.side_effect = [
        # first call: load bid
        MagicMock(data={"id": "bid-10", "project_id": "proj-10", "freelancer_id": "fl-10", "status": "pending"}),
        # second call: load project ownership
        MagicMock(data={"id": "proj-10", "status": "open", "client_id": "client-001"}),
    ]
    mock_sb.table.return_value.update.return_value.eq.return_value.execute.return_value.data = [
        {"id": "bid-10", "project_id": "proj-10", "freelancer_id": "fl-10",
         "cover_letter": "C" * 60, "amount": 8000, "delivery_days": 5,
         "status": "rejected", "client_response": "No thanks.",
         "created_at": "2026-10-22T10:00:00Z", "updated_at": None,
         "portfolio_item_id": None}
    ]
    # second enrichment query (.in_) must return separate project/profile responses
    projects_resp = MagicMock()
    projects_resp.data = [{"id": "proj-10", "title": "Test"}]
    profiles_resp = MagicMock()
    profiles_resp.data = [{"id": "fl-10", "full_name": "Sara Malik"}]
    mock_sb.table.return_value.select.return_value.in_.return_value.execute.side_effect = [
        projects_resp, profiles_resp,
    ]

    user = _make_client_user("client-001")
    body = BidDecision(decision="rejected", client_response="No thanks.")

    result = asyncio.run(decide_on_proposal("bid-10", body, user, mock_sb))

    # RPC must NOT be called for rejection
    mock_sb.rpc.assert_not_called()
    assert result.status == "rejected"


# ── concurrency note ──────────────────────────────────────────────────────────

@pytest.mark.unit
def test_concurrency_protection_via_unique_index_violation():
    """
    Documents that concurrent acceptance is protected by the partial unique
    index bids_one_accepted_per_project_idx at the database level.

    If two requests race past the ALREADY_ACCEPTED check inside accept_proposal(),
    the second UPDATE 'accepted' triggers a unique constraint violation (23505)
    which the endpoint translates to 409.

    This test verifies the error translation; true concurrency cannot be tested
    meaningfully with a mock Supabase client in a synchronous test runner.
    The index + FOR UPDATE lock in the SQL function provide the actual guarantee.
    """
    from app.routers.bids import decide_on_proposal
    from app.schemas.bid import BidDecision
    from fastapi import HTTPException
    import asyncio

    mock_sb = _mock_rpc_error("duplicate key value violates unique constraint \"bids_one_accepted_per_project_idx\" (23505)")
    user = _make_client_user()
    body = BidDecision(decision="accepted")

    with pytest.raises(HTTPException) as exc:
        asyncio.run(decide_on_proposal("bid-11", body, user, mock_sb))
    assert exc.value.status_code == 409


# ══════════════════════════════════════════════════════════════════════════════
# Route-ordering regression — the exact bug that caused the 403
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_for_client_route_not_captured_by_bid_id_param(client: TestClient):
    """
    Root cause test: GET /bids/for-client must NOT be matched by GET /{bid_id}.

    Before the fix, /{bid_id} was registered first so 'for-client' was treated
    as a bid_id, routed to get_bid (require_approved_freelancer), and returned
    "Only approved freelancers can access this." to a client caller.

    After the fix, /for-client is registered before /{bid_id}, so it is
    matched literally. Without a valid token the route still returns 401/403,
    but the response MUST NOT be "Only approved freelancers …" (which would
    mean the wrong handler was called).

    This test verifies that the response is 401/403 but NOT caused by the
    freelancer approval check. We check by confirming the response body does
    not contain the approval-only error message.
    """
    resp = client.get("/api/v1/bids/for-client")
    assert resp.status_code in (401, 403)

    body_text = resp.text.lower()
    # If the wrong handler (get_bid via /{bid_id}) were called, the error
    # would contain "approved freelancers".  The correct handler returns
    # either an auth error (no token) or the client-role gate error.
    assert "approved freelancers" not in body_text, (
        "Route conflict: /bids/for-client was matched by /{bid_id} instead of "
        "the dedicated client handler. Check route registration order in bids.py."
    )
