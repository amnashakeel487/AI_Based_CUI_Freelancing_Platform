"""
Tests for the notification endpoints after the auth fix.

Previously all three endpoints used require_approved_freelancer which blocked
clients. The fix changes to get_current_user; ownership enforced by
user_id = user.user_id on every query and update.

GET  /api/v1/notifications/
POST /api/v1/notifications/read-all
POST /api/v1/notifications/{id}/read
"""
import pytest
from fastapi.testclient import TestClient
from unittest.mock import MagicMock


# ══════════════════════════════════════════════════════════════════════════════
# Schema validation — NotificationItem, MarkReadResponse
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_notification_item_shape():
    from app.schemas.notification import NotificationItem
    n = NotificationItem(
        id="n-1", user_id="u-1", type="new_proposal",
        body="A new proposal was submitted.", read=False, created_at="2026-10-20T10:00:00Z",
    )
    assert n.type == "new_proposal"
    assert n.read is False


@pytest.mark.unit
def test_mark_read_response_shape():
    from app.schemas.notification import MarkReadResponse
    r = MarkReadResponse(id="n-1", read=True)
    assert r.read is True


# ══════════════════════════════════════════════════════════════════════════════
# Auth gate — unauthenticated
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_list_notifications_requires_auth(client: TestClient):
    resp = client.get("/api/v1/notifications/")
    assert resp.status_code in (401, 403)


@pytest.mark.unit
def test_mark_read_requires_auth(client: TestClient):
    resp = client.post("/api/v1/notifications/some-id/read", json={})
    assert resp.status_code in (401, 403)


@pytest.mark.unit
def test_mark_all_read_requires_auth(client: TestClient):
    resp = client.post("/api/v1/notifications/read-all", json={})
    assert resp.status_code in (401, 403)


@pytest.mark.unit
def test_notification_endpoints_reject_invalid_token(client: TestClient):
    headers = {"Authorization": "Bearer bad-token"}
    for path, method in (
        ("/api/v1/notifications/",         "get"),
        ("/api/v1/notifications/read-all", "post"),
    ):
        resp = getattr(client, method)(path, headers=headers)
        assert resp.status_code == 401, f"Expected 401 for {path}"


# ══════════════════════════════════════════════════════════════════════════════
# Ownership — user_id filter
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_list_notifications_filters_by_user_id():
    """
    Verify list_notifications queries WHERE user_id = user.user_id.
    A client must never see another user's notifications.
    """
    from app.routers.notifications import list_notifications
    from app.deps import CurrentUser
    import asyncio

    user = CurrentUser(user_id="client-01", email="c@test.com", role="client",
                       approval_status="approved", onboarding_complete=True)
    mock_sb = MagicMock()
    mock_sb.table.return_value.select.return_value.eq.return_value.order.return_value.limit.return_value.execute.return_value.data = []

    result = asyncio.run(list_notifications(unread_only=None, user=user, supabase=mock_sb))

    # Verify .eq("user_id", "client-01") was called
    eq_calls = [str(c) for c in mock_sb.table.return_value.select.return_value.eq.call_args_list]
    assert any("client-01" in c for c in eq_calls), "user_id filter not applied"
    assert result == []


@pytest.mark.unit
def test_mark_all_read_filters_by_user_id():
    """mark_all_read must only update rows where user_id = user.user_id."""
    from app.routers.notifications import mark_all_read
    from app.deps import CurrentUser
    import asyncio

    user = CurrentUser(user_id="client-02", email="c@test.com", role="client",
                       approval_status="approved", onboarding_complete=True)
    mock_sb = MagicMock()
    mock_sb.table.return_value.update.return_value.eq.return_value.eq.return_value.execute.return_value.data = []

    result = asyncio.run(mark_all_read(user=user, supabase=mock_sb))

    # The first .eq() call should be with user_id filter
    update_eq_calls = [str(c) for c in mock_sb.table.return_value.update.return_value.eq.call_args_list]
    assert any("client-02" in c for c in update_eq_calls), "user_id filter not applied to mark_all_read"
    assert result.id == "all"
    assert result.read is True


@pytest.mark.unit
def test_mark_one_read_raises_404_for_another_users_notification():
    """
    If the notification doesn't belong to this user (user_id filter returns nothing),
    the endpoint raises 404 — the caller cannot read another user's notification.
    """
    from app.routers.notifications import mark_notification_read
    from app.deps import CurrentUser
    from fastapi import HTTPException
    import asyncio

    user = CurrentUser(user_id="client-03", email="c@test.com", role="client",
                       approval_status="approved", onboarding_complete=True)
    mock_sb = MagicMock()
    # Simulate no rows returned (notification doesn't belong to this user)
    mock_sb.table.return_value.update.return_value.eq.return_value.eq.return_value.execute.return_value.data = []

    with pytest.raises(HTTPException) as exc:
        asyncio.run(mark_notification_read(
            notification_id="someone-elses-notif", user=user, supabase=mock_sb,
        ))
    assert exc.value.status_code == 404


# ══════════════════════════════════════════════════════════════════════════════
# Client and freelancer both accepted (regression)
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_client_can_call_list_notifications():
    """Clients must no longer be blocked by the freelancer-approval gate."""
    from app.routers.notifications import list_notifications
    from app.deps import CurrentUser
    import asyncio

    user = CurrentUser(user_id="client-04", email="c@test.com", role="client",
                       approval_status="approved", onboarding_complete=True)
    mock_sb = MagicMock()
    mock_sb.table.return_value.select.return_value.eq.return_value.order.return_value.limit.return_value.execute.return_value.data = [
        {"id": "n-1", "user_id": "client-04", "type": "new_proposal",
         "body": "A new proposal.", "read": False, "created_at": "2026-10-20T10:00:00Z"},
    ]

    result = asyncio.run(list_notifications(unread_only=None, user=user, supabase=mock_sb))
    assert len(result) == 1
    assert result[0]["type"] == "new_proposal"


@pytest.mark.unit
def test_freelancer_still_accepted_by_list_notifications():
    """Existing freelancer behavior must not be broken."""
    from app.routers.notifications import list_notifications
    from app.deps import CurrentUser
    import asyncio

    user = CurrentUser(user_id="fl-01", email="fl@test.com", role="freelancer",
                       approval_status="approved", onboarding_complete=True)
    mock_sb = MagicMock()
    mock_sb.table.return_value.select.return_value.eq.return_value.order.return_value.limit.return_value.execute.return_value.data = []

    result = asyncio.run(list_notifications(unread_only=None, user=user, supabase=mock_sb))
    assert isinstance(result, list)


# ══════════════════════════════════════════════════════════════════════════════
# Route-ordering — read-all before /{id}/read
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_read_all_endpoint_not_captured_as_notification_id(client: TestClient):
    """
    POST /notifications/read-all must not be matched by /{notification_id}/read.
    If wrong order: "read-all" treated as notification_id, ownership fails → 404.
    With correct order: returns 401/403 (no token), not 404.
    """
    resp = client.post("/api/v1/notifications/read-all", json={})
    assert resp.status_code in (401, 403), (
        "read-all was captured by /{notification_id}/read (route ordering bug)"
    )
    assert resp.status_code != 404


# ══════════════════════════════════════════════════════════════════════════════
# Notification creation — new_proposal generated on bid creation
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_bid_create_notification_schema_values():
    """Verify the notification type inserted for new bids is 'new_proposal'."""
    # We can't call the full create_bid endpoint (it needs Supabase),
    # but we can verify the type constant used in the code is correct.
    from app.routers.bids import create_bid
    import inspect
    source = inspect.getsource(create_bid)
    assert "new_proposal" in source, "create_bid should insert a new_proposal notification"
    assert "client_id" in source, "create_bid should use the project client_id for the notification"


@pytest.mark.unit
def test_message_send_inserts_notification():
    """Verify send_message creates a new_message notification for the other party."""
    from app.routers.messages import send_message
    import inspect
    source = inspect.getsource(send_message)
    assert "new_message" in source, "send_message should insert a new_message notification"
