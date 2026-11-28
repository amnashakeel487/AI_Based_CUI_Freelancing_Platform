"""
Tests for messaging endpoints.

GET  /api/v1/messages/conversations
GET  /api/v1/messages/conversations/{id}/messages
POST /api/v1/messages/conversations/{id}/messages
POST /api/v1/messages/conversations/{id}/read
POST /api/v1/messages/conversations/for-project/{project_id}

Security rules:
  - Any authenticated user can call conversation/message endpoints (not
    require_approved_freelancer) — the participant check is the gate.
  - Only participants (client_id or freelancer_id == user) may read/send.
  - for-project: only project owner or accepted freelancer may call it.
  - Freelancer with pending/rejected proposal cannot access the conversation.
  - Duplicate conversations for the same project are not created.
"""
import pytest
from fastapi.testclient import TestClient
from unittest.mock import MagicMock


# ══════════════════════════════════════════════════════════════════════════════
# Schema validation — SendMessageRequest
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_send_message_rejects_blank_body():
    from app.schemas.message import SendMessageRequest
    import pydantic
    with pytest.raises(pydantic.ValidationError):
        SendMessageRequest(body="   ")


@pytest.mark.unit
def test_send_message_strips_whitespace():
    from app.schemas.message import SendMessageRequest
    obj = SendMessageRequest(body="  Hello!  ")
    assert obj.body == "Hello!"


@pytest.mark.unit
def test_message_item_is_mine_flag():
    from app.schemas.message import MessageItem
    m = MessageItem(
        id="m-1", conversation_id="c-1", sender_id="user-1",
        body="Hi", created_at="2026-10-20T10:00:00Z", is_mine=True,
    )
    assert m.is_mine is True


# ══════════════════════════════════════════════════════════════════════════════
# Auth gate — unauthenticated
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_list_conversations_requires_auth(client: TestClient):
    resp = client.get("/api/v1/messages/conversations")
    assert resp.status_code in (401, 403)


@pytest.mark.unit
def test_get_messages_requires_auth(client: TestClient):
    resp = client.get("/api/v1/messages/conversations/some-id/messages")
    assert resp.status_code in (401, 403)


@pytest.mark.unit
def test_send_message_requires_auth(client: TestClient):
    resp = client.post(
        "/api/v1/messages/conversations/some-id/messages",
        json={"body": "Hello"},
    )
    assert resp.status_code in (401, 403)


@pytest.mark.unit
def test_mark_read_requires_auth(client: TestClient):
    resp = client.post("/api/v1/messages/conversations/some-id/read", json={})
    assert resp.status_code in (401, 403)


@pytest.mark.unit
def test_for_project_requires_auth(client: TestClient):
    resp = client.post("/api/v1/messages/conversations/for-project/some-id", json={})
    assert resp.status_code in (401, 403)


# ══════════════════════════════════════════════════════════════════════════════
# Auth gate — invalid token
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_get_messages_rejects_invalid_token(client: TestClient):
    resp = client.get(
        "/api/v1/messages/conversations/some-id/messages",
        headers={"Authorization": "Bearer bad-token"},
    )
    assert resp.status_code == 401


@pytest.mark.unit
def test_for_project_rejects_invalid_token(client: TestClient):
    resp = client.post(
        "/api/v1/messages/conversations/for-project/some-id",
        headers={"Authorization": "Bearer bad-token"},
        json={},
    )
    assert resp.status_code == 401


# ══════════════════════════════════════════════════════════════════════════════
# Participant check — _verify_participant
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_verify_participant_raises_404_when_conversation_missing():
    from app.routers.messages import _verify_participant
    from fastapi import HTTPException

    mock_sb = MagicMock()
    mock_sb.table.return_value.select.return_value.eq.return_value.maybe_single.return_value.execute.return_value.data = None

    with pytest.raises(HTTPException) as exc:
        _verify_participant("conv-999", "user-1", mock_sb)
    assert exc.value.status_code == 404


@pytest.mark.unit
def test_verify_participant_raises_403_for_non_participant():
    from app.routers.messages import _verify_participant
    from fastapi import HTTPException

    mock_sb = MagicMock()
    mock_sb.table.return_value.select.return_value.eq.return_value.maybe_single.return_value.execute.return_value.data = {
        "id": "conv-1",
        "client_id": "client-A",
        "freelancer_id": "freelancer-A",
        "project_id": "proj-1",
    }

    # User is neither the client nor the freelancer
    with pytest.raises(HTTPException) as exc:
        _verify_participant("conv-1", "some-other-user", mock_sb)
    assert exc.value.status_code == 403


@pytest.mark.unit
def test_verify_participant_passes_for_client():
    from app.routers.messages import _verify_participant

    mock_sb = MagicMock()
    mock_sb.table.return_value.select.return_value.eq.return_value.maybe_single.return_value.execute.return_value.data = {
        "id": "conv-1",
        "client_id": "client-A",
        "freelancer_id": "freelancer-A",
        "project_id": "proj-1",
    }

    result = _verify_participant("conv-1", "client-A", mock_sb)
    assert result["id"] == "conv-1"


@pytest.mark.unit
def test_verify_participant_passes_for_freelancer():
    from app.routers.messages import _verify_participant

    mock_sb = MagicMock()
    mock_sb.table.return_value.select.return_value.eq.return_value.maybe_single.return_value.execute.return_value.data = {
        "id": "conv-1",
        "client_id": "client-A",
        "freelancer_id": "freelancer-A",
        "project_id": "proj-1",
    }

    result = _verify_participant("conv-1", "freelancer-A", mock_sb)
    assert result["id"] == "conv-1"


# ══════════════════════════════════════════════════════════════════════════════
# for-project: authorization checks
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_for_project_rejects_non_participant():
    """
    A user who is neither the project client nor the accepted freelancer
    should receive 403.
    """
    from app.routers.messages import get_or_create_project_conversation
    from app.deps import CurrentUser
    from fastapi import HTTPException
    import asyncio

    user = CurrentUser(user_id="random-user", email="x@test.com", role="client",
                       approval_status="approved", onboarding_complete=True)
    mock_sb = MagicMock()

    # Project is owned by a DIFFERENT client
    proj_resp = MagicMock()
    proj_resp.data = {
        "id": "proj-1", "title": "Test", "client_id": "other-client",
        "status": "in_progress",
    }
    mock_sb.table.return_value.select.return_value.eq.return_value.single.return_value.execute.return_value = proj_resp

    # Accepted bid belongs to a DIFFERENT freelancer
    bid_resp = MagicMock()
    bid_resp.data = [{"freelancer_id": "other-freelancer"}]
    mock_sb.table.return_value.select.return_value.eq.return_value.eq.return_value.execute.return_value = bid_resp

    with pytest.raises(HTTPException) as exc:
        asyncio.run(get_or_create_project_conversation(
            project_id="proj-1", user=user, supabase=mock_sb
        ))
    assert exc.value.status_code == 403


@pytest.mark.unit
def test_for_project_rejects_when_no_accepted_bid():
    """
    If no proposal has been accepted yet, the endpoint should return 422
    (cannot create a conversation without both parties).
    """
    from app.routers.messages import get_or_create_project_conversation
    from app.deps import CurrentUser
    from fastapi import HTTPException
    import asyncio

    user = CurrentUser(user_id="client-1", email="c@test.com", role="client",
                       approval_status="approved", onboarding_complete=True)
    mock_sb = MagicMock()

    # Project owned by this client
    proj_resp = MagicMock()
    proj_resp.data = {
        "id": "proj-1", "title": "Test", "client_id": "client-1",
        "status": "open",
    }
    mock_sb.table.return_value.select.return_value.eq.return_value.single.return_value.execute.return_value = proj_resp

    # No accepted bids
    bid_resp = MagicMock()
    bid_resp.data = []
    mock_sb.table.return_value.select.return_value.eq.return_value.eq.return_value.execute.return_value = bid_resp

    with pytest.raises(HTTPException) as exc:
        asyncio.run(get_or_create_project_conversation(
            project_id="proj-1", user=user, supabase=mock_sb
        ))
    assert exc.value.status_code == 422


@pytest.mark.unit
def test_for_project_project_not_found_raises_404():
    """If the project doesn't exist, return 404."""
    from app.routers.messages import get_or_create_project_conversation
    from app.deps import CurrentUser
    from fastapi import HTTPException
    import asyncio

    user = CurrentUser(user_id="client-1", email="c@test.com", role="client",
                       approval_status="approved", onboarding_complete=True)
    mock_sb = MagicMock()

    proj_resp = MagicMock()
    proj_resp.data = None
    mock_sb.table.return_value.select.return_value.eq.return_value.single.return_value.execute.return_value = proj_resp

    with pytest.raises(HTTPException) as exc:
        asyncio.run(get_or_create_project_conversation(
            project_id="proj-missing", user=user, supabase=mock_sb
        ))
    assert exc.value.status_code == 404


# ══════════════════════════════════════════════════════════════════════════════
# Endpoints registered
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_for_project_endpoint_registered(client: TestClient):
    resp = client.post(
        "/api/v1/messages/conversations/for-project/some-id",
        json={},
    )
    assert resp.status_code != 404, "for-project endpoint not registered"


@pytest.mark.unit
def test_conversation_messages_endpoint_registered(client: TestClient):
    resp = client.get("/api/v1/messages/conversations/some-id/messages")
    assert resp.status_code != 404


@pytest.mark.unit
def test_send_message_endpoint_registered(client: TestClient):
    resp = client.post(
        "/api/v1/messages/conversations/some-id/messages",
        json={"body": "Hi"},
    )
    assert resp.status_code != 404

# ══════════════════════════════════════════════════════════════════════════════
# H1 Fix — send_message notification behavior
# ══════════════════════════════════════════════════════════════════════════════

def _make_user(uid: str, role: str = "client") -> "CurrentUser":
    from app.deps import CurrentUser
    return CurrentUser(
        user_id=uid, email=f"{uid}@test.com", role=role,
        approval_status="approved", onboarding_complete=True,
    )


def _mock_sb_for_send(conv_data: dict, insert_data: dict):
    """
    Build a MagicMock supabase client wired for a send_message call.

    Call chain inside send_message:
      1. _verify_participant (called twice — once before insert, once in notify block)
         → table("conversations").select(..).eq(..).maybe_single().execute()
      2. table("messages").insert(..).execute()
      3. table("conversations").update(..).eq(..).execute()
      4. (notify) table("conversations").select(..).eq(..).maybe_single().execute()
      5. (notify) table("notifications").insert(..).execute()

    We wire maybe_single so it always returns conv_data for _verify_participant calls.
    We wire messages insert to return insert_data.
    Everything else can be a default MagicMock (non-blocking).
    """
    mock_sb = MagicMock()

    conv_resp = MagicMock()
    conv_resp.data = conv_data

    # _verify_participant uses: table("conversations").select.eq.maybe_single.execute
    mock_sb.table.return_value.select.return_value.eq.return_value.maybe_single.return_value.execute.return_value = conv_resp

    # messages insert: table("messages").insert.execute
    insert_resp = MagicMock()
    insert_resp.data = [insert_data]
    mock_sb.table.return_value.insert.return_value.execute.return_value = insert_resp

    return mock_sb


@pytest.mark.unit
def test_send_message_notifies_freelancer_when_client_sends():
    """
    When the client (client_id) sends a message, the notification must
    go to the other participant (freelancer_id), not back to the sender.
    """
    from app.routers.messages import send_message
    from app.schemas.message import SendMessageRequest
    import asyncio

    conv_data = {
        "id": "conv-1",
        "client_id":    "client-01",
        "freelancer_id": "fl-01",
        "project_id":   "proj-1",
    }
    insert_data = {
        "id": "msg-1", "conversation_id": "conv-1",
        "sender_id": "client-01", "body": "Hello!",
        "created_at": "2026-11-01T10:00:00Z", "read_at": None,
    }

    mock_sb = _mock_sb_for_send(conv_data, insert_data)
    user = _make_user("client-01", "client")
    body = SendMessageRequest(body="Hello!")

    result = asyncio.run(send_message(
        conversation_id="conv-1", body=body, user=user, supabase=mock_sb,
    ))

    # Message was returned correctly
    assert result.id == "msg-1"
    assert result.sender_id == "client-01"
    assert result.is_mine is True

    # Notification was inserted for the freelancer (not the sender)
    notify_calls = mock_sb.table.return_value.insert.call_args_list
    # The first insert is the message itself; the second is the notification
    assert len(notify_calls) >= 2
    notif_payload = notify_calls[-1].args[0]  # last insert call
    assert notif_payload["user_id"] == "fl-01", (
        f"Notification should go to freelancer fl-01, got {notif_payload['user_id']}"
    )
    assert notif_payload["type"] == "new_message"
    assert notif_payload["read"] is False


@pytest.mark.unit
def test_send_message_notifies_client_when_freelancer_sends():
    """
    When the freelancer (freelancer_id) sends a message, the notification
    must go to the client (client_id).
    """
    from app.routers.messages import send_message
    from app.schemas.message import SendMessageRequest
    import asyncio

    conv_data = {
        "id": "conv-1",
        "client_id":    "client-01",
        "freelancer_id": "fl-01",
        "project_id":   "proj-1",
    }
    insert_data = {
        "id": "msg-2", "conversation_id": "conv-1",
        "sender_id": "fl-01", "body": "Update ready.",
        "created_at": "2026-11-01T11:00:00Z", "read_at": None,
    }

    mock_sb = _mock_sb_for_send(conv_data, insert_data)
    user = _make_user("fl-01", "freelancer")
    body = SendMessageRequest(body="Update ready.")

    result = asyncio.run(send_message(
        conversation_id="conv-1", body=body, user=user, supabase=mock_sb,
    ))

    assert result.id == "msg-2"

    notify_calls = mock_sb.table.return_value.insert.call_args_list
    assert len(notify_calls) >= 2
    notif_payload = notify_calls[-1].args[0]
    assert notif_payload["user_id"] == "client-01", (
        f"Notification should go to client client-01, got {notif_payload['user_id']}"
    )
    assert notif_payload["type"] == "new_message"


@pytest.mark.unit
def test_notification_recipient_is_never_sender():
    """
    Regardless of which participant sends, the notification user_id must
    always differ from the sender's user_id.
    """
    from app.routers.messages import send_message
    from app.schemas.message import SendMessageRequest
    import asyncio

    for sender_id, other_id, role in [
        ("client-01", "fl-01",     "client"),
        ("fl-01",     "client-01", "freelancer"),
    ]:
        conv_data = {
            "id": "conv-1",
            "client_id":    "client-01",
            "freelancer_id": "fl-01",
            "project_id":   "proj-1",
        }
        insert_data = {
            "id": "msg-x", "conversation_id": "conv-1",
            "sender_id": sender_id, "body": "Hi",
            "created_at": "2026-11-01T10:00:00Z", "read_at": None,
        }
        mock_sb = _mock_sb_for_send(conv_data, insert_data)
        user = _make_user(sender_id, role)
        body = SendMessageRequest(body="Hi")

        asyncio.run(send_message(
            conversation_id="conv-1", body=body, user=user, supabase=mock_sb,
        ))

        notify_calls = mock_sb.table.return_value.insert.call_args_list
        assert len(notify_calls) >= 2
        notif_payload = notify_calls[-1].args[0]
        assert notif_payload["user_id"] != sender_id, (
            f"Notification must NOT be sent to the sender ({sender_id})"
        )
        assert notif_payload["user_id"] == other_id


@pytest.mark.unit
def test_message_delivered_even_if_notification_insert_fails():
    """
    If the notification insert raises an exception, the message itself
    must still be returned successfully (non-blocking behavior).
    """
    from app.routers.messages import send_message
    from app.schemas.message import SendMessageRequest
    import asyncio

    conv_data = {
        "id": "conv-1",
        "client_id":    "client-01",
        "freelancer_id": "fl-01",
        "project_id":   "proj-1",
    }
    insert_data = {
        "id": "msg-3", "conversation_id": "conv-1",
        "sender_id": "client-01", "body": "Will you get notified?",
        "created_at": "2026-11-01T12:00:00Z", "read_at": None,
    }

    mock_sb = MagicMock()

    # _verify_participant returns valid conv
    conv_resp = MagicMock()
    conv_resp.data = conv_data
    mock_sb.table.return_value.select.return_value.eq.return_value.maybe_single.return_value.execute.return_value = conv_resp

    # messages insert succeeds
    msg_insert_resp = MagicMock()
    msg_insert_resp.data = [insert_data]

    # notifications insert raises (simulates DB error or network failure)
    def insert_side_effect(payload):
        if "user_id" in payload:
            # This is the notifications insert — make it fail
            raise RuntimeError("Simulated notification DB error")
        resp = MagicMock()
        resp.data = [insert_data]
        return resp

    mock_sb.table.return_value.insert.side_effect = lambda payload: (
        MagicMock(**{"execute.return_value": MagicMock(data=[insert_data])})
        if "conversation_id" in payload
        else MagicMock(**{"execute.side_effect": RuntimeError("Simulated notification DB error")})
    )

    # Simpler approach: first insert returns message, second raises
    call_count = [0]
    def insert_call(payload):
        call_count[0] += 1
        m = MagicMock()
        if call_count[0] == 1:
            # messages insert
            m.execute.return_value = msg_insert_resp
        else:
            # notifications insert — raise on execute
            m.execute.side_effect = RuntimeError("Simulated DB failure")
        return m

    mock_sb.table.return_value.insert.side_effect = insert_call

    user = _make_user("client-01", "client")
    body = SendMessageRequest(body="Will you get notified?")

    # Must not raise — message delivery is non-blocking from notification
    result = asyncio.run(send_message(
        conversation_id="conv-1", body=body, user=user, supabase=mock_sb,
    ))

    assert result.id == "msg-3"
    assert result.body == "Will you get notified?"


@pytest.mark.unit
def test_no_notification_if_message_insert_fails():
    """
    If the message insert itself raises, the endpoint must propagate
    the error and no notification must be inserted.
    """
    from app.routers.messages import send_message
    from app.schemas.message import SendMessageRequest
    import asyncio

    conv_data = {
        "id": "conv-1",
        "client_id":    "client-01",
        "freelancer_id": "fl-01",
        "project_id":   "proj-1",
    }

    mock_sb = MagicMock()
    conv_resp = MagicMock()
    conv_resp.data = conv_data
    mock_sb.table.return_value.select.return_value.eq.return_value.maybe_single.return_value.execute.return_value = conv_resp

    # messages insert raises
    fail_insert = MagicMock()
    fail_insert.execute.side_effect = RuntimeError("DB write failure")
    mock_sb.table.return_value.insert.return_value = fail_insert

    user = _make_user("client-01", "client")
    body = SendMessageRequest(body="This will fail")

    with pytest.raises(RuntimeError, match="DB write failure"):
        asyncio.run(send_message(
            conversation_id="conv-1", body=body, user=user, supabase=mock_sb,
        ))

    # Verify: only one insert call attempted (the message), no notification insert
    # Because we raise before reaching the notification block
    insert_calls = mock_sb.table.return_value.insert.call_args_list
    # All insert calls should have "conversation_id" in the payload (message insert),
    # none should have "user_id" (notification insert) because we never got there
    payloads = [c.args[0] for c in insert_calls]
    notif_payloads = [p for p in payloads if "user_id" in p and "type" in p]
    assert len(notif_payloads) == 0, "No notification should be inserted after a failed message insert"


# ══════════════════════════════════════════════════════════════════════════════
# Task 3 — Direct conversation endpoint
# ══════════════════════════════════════════════════════════════════════════════

# ── Schema ────────────────────────────────────────────────────────────────────

@pytest.mark.unit
def test_direct_request_rejects_blank_other_user_id():
    from app.schemas.message import DirectConversationRequest
    import pydantic
    with pytest.raises(pydantic.ValidationError):
        DirectConversationRequest(other_user_id="   ")


@pytest.mark.unit
def test_direct_request_accepts_valid_id():
    from app.schemas.message import DirectConversationRequest
    obj = DirectConversationRequest(other_user_id="  abc-def  ")
    assert obj.other_user_id == "abc-def"   # stripped


# ── Auth gate ─────────────────────────────────────────────────────────────────

@pytest.mark.unit
def test_direct_endpoint_requires_auth(client: TestClient):
    resp = client.post(
        "/api/v1/messages/conversations/direct",
        json={"other_user_id": "some-id"},
    )
    assert resp.status_code in (401, 403)


@pytest.mark.unit
def test_direct_endpoint_rejects_invalid_token(client: TestClient):
    resp = client.post(
        "/api/v1/messages/conversations/direct",
        headers={"Authorization": "Bearer bad-token"},
        json={"other_user_id": "some-id"},
    )
    assert resp.status_code == 401


@pytest.mark.unit
def test_direct_endpoint_registered(client: TestClient):
    resp = client.post(
        "/api/v1/messages/conversations/direct",
        json={"other_user_id": "some-id"},
    )
    assert resp.status_code != 404, "Direct conversation endpoint not registered"


# ── Helper ────────────────────────────────────────────────────────────────────

def _user(uid: str, role: str = "client"):
    from app.deps import CurrentUser
    return CurrentUser(
        user_id=uid, email=f"{uid}@test.com", role=role,
        approval_status="approved", onboarding_complete=True,
    )


def _mock_target_profile(mock_sb, uid: str, name: str, role: str):
    """Wire maybe_single() to return a target profile row."""
    target_resp = MagicMock()
    target_resp.data = {"id": uid, "full_name": name, "role": role}
    mock_sb.table.return_value.select.return_value.eq.return_value.maybe_single.return_value.execute.return_value = target_resp
    return mock_sb


def _mock_no_existing_conv(mock_sb):
    """Wire the existing-conversation SELECT to return empty."""
    no_conv = MagicMock()
    no_conv.data = []
    mock_sb.table.return_value.select.return_value.eq.return_value.eq.return_value.is_.return_value.execute.return_value = no_conv
    return mock_sb


def _mock_insert_conv(mock_sb, conv_row: dict):
    """Wire the conversation INSERT to return conv_row."""
    insert_resp = MagicMock()
    insert_resp.data = [conv_row]
    mock_sb.table.return_value.insert.return_value.execute.return_value = insert_resp
    return mock_sb


def _mock_last_msg_empty(mock_sb):
    """Wire the last-message SELECT to return nothing."""
    no_msg = MagicMock()
    no_msg.data = []
    mock_sb.table.return_value.select.return_value.eq.return_value.order.return_value.limit.return_value.execute.return_value = no_msg
    return mock_sb


# ── Self-message ──────────────────────────────────────────────────────────────

@pytest.mark.unit
def test_cannot_message_yourself():
    from app.routers.messages import get_or_create_direct_conversation
    from app.schemas.message import DirectConversationRequest
    from fastapi import HTTPException
    import asyncio

    user = _user("user-aa")
    body = DirectConversationRequest(other_user_id="user-aa")
    mock_sb = MagicMock()

    with pytest.raises(HTTPException) as exc:
        asyncio.run(get_or_create_direct_conversation(body=body, user=user, supabase=mock_sb))
    assert exc.value.status_code == 422
    assert "yourself" in exc.value.detail.lower()
    mock_sb.table.assert_not_called()


# ── Target validation ─────────────────────────────────────────────────────────

@pytest.mark.unit
def test_nonexistent_target_returns_404():
    from app.routers.messages import get_or_create_direct_conversation
    from app.schemas.message import DirectConversationRequest
    from fastapi import HTTPException
    import asyncio

    user = _user("user-aa")
    body = DirectConversationRequest(other_user_id="ghost-user")
    mock_sb = MagicMock()

    not_found = MagicMock()
    not_found.data = None
    mock_sb.table.return_value.select.return_value.eq.return_value.maybe_single.return_value.execute.return_value = not_found

    with pytest.raises(HTTPException) as exc:
        asyncio.run(get_or_create_direct_conversation(body=body, user=user, supabase=mock_sb))
    assert exc.value.status_code == 404


@pytest.mark.unit
def test_unsupported_role_returns_403():
    from app.routers.messages import get_or_create_direct_conversation
    from app.schemas.message import DirectConversationRequest
    from fastapi import HTTPException
    import asyncio

    user = _user("user-aa", "client")
    body = DirectConversationRequest(other_user_id="admin-01")
    mock_sb = MagicMock()

    admin_resp = MagicMock()
    admin_resp.data = {"id": "admin-01", "full_name": "Admin", "role": "admin"}
    mock_sb.table.return_value.select.return_value.eq.return_value.maybe_single.return_value.execute.return_value = admin_resp

    with pytest.raises(HTTPException) as exc:
        asyncio.run(get_or_create_direct_conversation(body=body, user=user, supabase=mock_sb))
    assert exc.value.status_code == 403
    assert "admin" in exc.value.detail


# ── All four role combinations ────────────────────────────────────────────────

def _run_direct(initiator_id, initiator_role, target_id, target_role, target_name="Target"):
    """
    Helper: run get_or_create_direct_conversation and assert basic success.
    Returns the ConversationItem.
    """
    from app.routers.messages import get_or_create_direct_conversation
    from app.schemas.message import DirectConversationRequest
    import asyncio

    # Canonical ordering (smaller UUID → client_id)
    slot_a = min(initiator_id, target_id)
    slot_b = max(initiator_id, target_id)

    conv_row = {
        "id": "conv-new", "project_id": None,
        "client_id": slot_a, "freelancer_id": slot_b,
        "created_at": "2026-11-01T10:00:00Z",
        "updated_at": "2026-11-01T10:00:00Z",
    }

    mock_sb = MagicMock()

    # target profile lookup (maybe_single)
    target_resp = MagicMock()
    target_resp.data = {"id": target_id, "full_name": target_name, "role": target_role}
    mock_sb.table.return_value.select.return_value.eq.return_value.maybe_single.return_value.execute.return_value = target_resp

    # existing-conv SELECT returns empty
    no_conv = MagicMock()
    no_conv.data = []
    mock_sb.table.return_value.select.return_value.eq.return_value.eq.return_value.is_.return_value.execute.return_value = no_conv

    # INSERT returns new conv
    insert_resp = MagicMock()
    insert_resp.data = [conv_row]
    mock_sb.table.return_value.insert.return_value.execute.return_value = insert_resp

    # last-message SELECT returns empty
    no_msg = MagicMock()
    no_msg.data = []
    mock_sb.table.return_value.select.return_value.eq.return_value.order.return_value.limit.return_value.execute.return_value = no_msg

    user = _user(initiator_id, initiator_role)
    body = DirectConversationRequest(other_user_id=target_id)

    result = asyncio.run(get_or_create_direct_conversation(body=body, user=user, supabase=mock_sb))
    return result, conv_row


@pytest.mark.unit
def test_client_starts_conversation_with_freelancer():
    result, conv_row = _run_direct("client-01", "client", "fl-01", "freelancer", "Ali Hassan")
    assert result.id == "conv-new"
    assert result.project_id is None
    assert result.other_party_id == "fl-01"
    assert result.other_party_name == "Ali Hassan"


@pytest.mark.unit
def test_freelancer_starts_conversation_with_client():
    result, _ = _run_direct("fl-01", "freelancer", "client-01", "client", "Amina Shakeel")
    assert result.id == "conv-new"
    assert result.other_party_id == "client-01"
    assert result.other_party_name == "Amina Shakeel"


@pytest.mark.unit
def test_client_starts_conversation_with_another_client():
    result, _ = _run_direct("client-01", "client", "client-02", "client", "Sara Malik")
    assert result.id == "conv-new"
    assert result.project_id is None
    assert result.other_party_id == "client-02"


@pytest.mark.unit
def test_freelancer_starts_conversation_with_another_freelancer():
    result, _ = _run_direct("fl-01", "freelancer", "fl-02", "freelancer", "Usman Khan")
    assert result.id == "conv-new"
    assert result.project_id is None
    assert result.other_party_id == "fl-02"


# ── Deterministic slot ordering ───────────────────────────────────────────────

@pytest.mark.unit
def test_participant_ordering_is_consistent_regardless_of_initiator():
    """
    Whether A→B or B→A, the INSERT payload must always place the
    lexicographically smaller UUID in client_id and the larger in freelancer_id.
    """
    from app.routers.messages import get_or_create_direct_conversation
    from app.schemas.message import DirectConversationRequest
    import asyncio

    uid_a = "aaa-user"   # smaller
    uid_b = "zzz-user"   # larger

    for initiator_id, initiator_role, target_id, target_role in [
        (uid_a, "client",    uid_b, "freelancer"),
        (uid_b, "freelancer", uid_a, "client"),
    ]:
        conv_row = {
            "id": "conv-x", "project_id": None,
            "client_id": uid_a, "freelancer_id": uid_b,
            "created_at": "2026-11-01T10:00:00Z",
            "updated_at": "2026-11-01T10:00:00Z",
        }
        mock_sb = MagicMock()

        target_resp = MagicMock()
        target_resp.data = {"id": target_id, "full_name": "Other", "role": target_role}
        mock_sb.table.return_value.select.return_value.eq.return_value.maybe_single.return_value.execute.return_value = target_resp

        no_conv = MagicMock()
        no_conv.data = []
        mock_sb.table.return_value.select.return_value.eq.return_value.eq.return_value.is_.return_value.execute.return_value = no_conv

        insert_resp = MagicMock()
        insert_resp.data = [conv_row]
        mock_sb.table.return_value.insert.return_value.execute.return_value = insert_resp

        no_msg = MagicMock()
        no_msg.data = []
        mock_sb.table.return_value.select.return_value.eq.return_value.order.return_value.limit.return_value.execute.return_value = no_msg

        user = _user(initiator_id, initiator_role)
        body = DirectConversationRequest(other_user_id=target_id)
        asyncio.run(get_or_create_direct_conversation(body=body, user=user, supabase=mock_sb))

        insert_calls = mock_sb.table.return_value.insert.call_args_list
        assert insert_calls, "No INSERT was called"
        payload = insert_calls[0].args[0]
        assert payload["client_id"]    == uid_a, f"client_id should be {uid_a}, got {payload['client_id']}"
        assert payload["freelancer_id"] == uid_b, f"freelancer_id should be {uid_b}, got {payload['freelancer_id']}"
        assert payload["project_id"] is None


@pytest.mark.unit
def test_project_id_is_null_for_direct_conversations():
    result, conv_row = _run_direct("client-01", "client", "fl-01", "freelancer")
    assert result.project_id is None
    # Also verify the INSERT payload had project_id = None
    # (covered by test_participant_ordering_is_consistent which checks payload)


# ── Existing conversation returned (no duplicate creation) ────────────────────

@pytest.mark.unit
def test_existing_direct_conversation_is_returned():
    """
    If a direct conversation already exists, the endpoint returns it and
    does not call INSERT.
    """
    from app.routers.messages import get_or_create_direct_conversation
    from app.schemas.message import DirectConversationRequest
    import asyncio

    uid_a, uid_b = "aaa-user", "bbb-user"
    existing_conv = {
        "id": "conv-existing", "project_id": None,
        "client_id": uid_a, "freelancer_id": uid_b,
        "created_at": "2026-10-01T10:00:00Z",
        "updated_at": "2026-10-01T10:00:00Z",
    }

    mock_sb = MagicMock()

    target_resp = MagicMock()
    target_resp.data = {"id": uid_b, "full_name": "Target User", "role": "freelancer"}
    mock_sb.table.return_value.select.return_value.eq.return_value.maybe_single.return_value.execute.return_value = target_resp

    # existing-conv SELECT returns the existing conversation
    existing_resp = MagicMock()
    existing_resp.data = [existing_conv]
    mock_sb.table.return_value.select.return_value.eq.return_value.eq.return_value.is_.return_value.execute.return_value = existing_resp

    no_msg = MagicMock()
    no_msg.data = []
    mock_sb.table.return_value.select.return_value.eq.return_value.order.return_value.limit.return_value.execute.return_value = no_msg

    user = _user(uid_a, "client")
    body = DirectConversationRequest(other_user_id=uid_b)

    result = asyncio.run(get_or_create_direct_conversation(body=body, user=user, supabase=mock_sb))

    assert result.id == "conv-existing"
    # INSERT must NOT have been called
    mock_sb.table.return_value.insert.assert_not_called()


# ── Concurrent duplicate creation (unique-constraint race) ───────────────────

@pytest.mark.unit
def test_concurrent_duplicate_falls_back_to_existing():
    """
    Simulates the race condition: INSERT raises a unique-constraint violation.
    The endpoint must catch it, fetch the existing row, and return it without
    exposing a 500 to the caller.

    NOTE: This tests the application-layer handling of a database uniqueness
    error.  It does NOT prove real PostgreSQL concurrent safety — that requires
    the conversations_direct_pair_idx index to be deployed in Supabase.
    """
    from app.routers.messages import get_or_create_direct_conversation
    from app.schemas.message import DirectConversationRequest
    import asyncio

    uid_a, uid_b = "aaa-user", "bbb-user"
    conv_created_by_other_request = {
        "id": "conv-raced", "project_id": None,
        "client_id": uid_a, "freelancer_id": uid_b,
        "created_at": "2026-11-01T10:00:00Z",
        "updated_at": "2026-11-01T10:00:00Z",
    }

    mock_sb = MagicMock()

    target_resp = MagicMock()
    target_resp.data = {"id": uid_b, "full_name": "Race User", "role": "client"}
    mock_sb.table.return_value.select.return_value.eq.return_value.maybe_single.return_value.execute.return_value = target_resp

    # First SELECT (existing conv) returns empty — no conv yet
    no_conv = MagicMock()
    no_conv.data = []

    # Fallback SELECT after the INSERT failure returns the raced row
    raced_resp = MagicMock()
    raced_resp.data = [conv_created_by_other_request]

    # Wire is_() chain to return empty first, then the raced row
    is_execute_call_count = [0]
    def is_execute_side():
        is_execute_call_count[0] += 1
        m = MagicMock()
        if is_execute_call_count[0] == 1:
            m.data = []            # first call: no existing conv
        else:
            m.data = [conv_created_by_other_request]  # fallback call
        return m
    mock_sb.table.return_value.select.return_value.eq.return_value.eq.return_value.is_.return_value.execute.side_effect = is_execute_side

    # INSERT raises unique-constraint violation
    unique_violation = Exception("duplicate key value violates unique constraint (23505)")
    mock_sb.table.return_value.insert.return_value.execute.side_effect = unique_violation

    no_msg = MagicMock()
    no_msg.data = []
    mock_sb.table.return_value.select.return_value.eq.return_value.order.return_value.limit.return_value.execute.return_value = no_msg

    user = _user(uid_a, "client")
    body = DirectConversationRequest(other_user_id=uid_b)

    result = asyncio.run(get_or_create_direct_conversation(body=body, user=user, supabase=mock_sb))

    assert result.id == "conv-raced"
    assert result.project_id is None
