"""
Tests for Client Help & Support endpoints.

GET  /api/v1/complaints/client
POST /api/v1/complaints/client

Security rules:
  - Only authenticated clients may call these endpoints.
  - user_id assigned from auth token, never from request body.
  - project_id ownership verified if supplied.
  - Clients cannot see another client's requests.
  - Existing freelancer complaint endpoints remain unaffected.
"""
import pytest
import pydantic
from fastapi.testclient import TestClient
from unittest.mock import MagicMock


# ══════════════════════════════════════════════════════════════════════════════
# Schema validation — ComplaintCreate
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_complaint_create_rejects_blank_subject():
    from app.schemas.complaint import ComplaintCreate
    with pytest.raises(pydantic.ValidationError):
        ComplaintCreate(subject="   ", description="A" * 25)


@pytest.mark.unit
def test_complaint_create_rejects_short_description():
    from app.schemas.complaint import ComplaintCreate
    with pytest.raises(pydantic.ValidationError) as exc:
        ComplaintCreate(subject="Help needed", description="Too short")
    assert "20" in str(exc.value)


@pytest.mark.unit
def test_complaint_create_accepts_valid():
    from app.schemas.complaint import ComplaintCreate
    obj = ComplaintCreate(
        subject="Cannot access project workspace",
        description="When I click Open Workspace nothing loads and I see a blank page.",
        category="Technical Issue",
    )
    assert obj.subject == "Cannot access project workspace"
    assert obj.category == "Technical Issue"


@pytest.mark.unit
def test_complaint_create_category_optional():
    from app.schemas.complaint import ComplaintCreate
    obj = ComplaintCreate(subject="Test", description="A" * 25)
    assert obj.category is None
    assert obj.project_id is None


# ══════════════════════════════════════════════════════════════════════════════
# Auth gate — unauthenticated
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_list_client_requests_requires_auth(client: TestClient):
    resp = client.get("/api/v1/complaints/client")
    assert resp.status_code in (401, 403)


@pytest.mark.unit
def test_create_client_request_requires_auth(client: TestClient):
    resp = client.post("/api/v1/complaints/client",
                       json={"subject": "Test", "description": "A" * 25})
    assert resp.status_code in (401, 403)


@pytest.mark.unit
def test_client_help_rejects_invalid_token(client: TestClient):
    headers = {"Authorization": "Bearer bad-token"}
    resp = client.get("/api/v1/complaints/client", headers=headers)
    assert resp.status_code == 401


# ══════════════════════════════════════════════════════════════════════════════
# Role gate — only clients
# ══════════════════════════════════════════════════════════════════════════════

def _client_user(uid="client-01"):
    from app.deps import CurrentUser
    return CurrentUser(user_id=uid, email="c@test.com", role="client",
                       approval_status="approved", onboarding_complete=True)


def _freelancer_user():
    from app.deps import CurrentUser
    return CurrentUser(user_id="fl-01", email="fl@test.com", role="freelancer",
                       approval_status="approved", onboarding_complete=True)


@pytest.mark.unit
def test_freelancer_blocked_from_list_client_requests():
    from app.routers.complaints import list_client_support_requests
    from fastapi import HTTPException
    import asyncio
    user = _freelancer_user()
    with pytest.raises(HTTPException) as exc:
        asyncio.run(list_client_support_requests(user=user, supabase=MagicMock()))
    assert exc.value.status_code == 403


@pytest.mark.unit
def test_freelancer_blocked_from_create_client_request():
    from app.routers.complaints import create_client_support_request
    from app.schemas.complaint import ComplaintCreate
    from fastapi import HTTPException
    import asyncio
    user = _freelancer_user()
    body = ComplaintCreate(subject="Help", description="A" * 25)
    with pytest.raises(HTTPException) as exc:
        asyncio.run(create_client_support_request(body=body, user=user, supabase=MagicMock()))
    assert exc.value.status_code == 403


# ══════════════════════════════════════════════════════════════════════════════
# Ownership — user_id from token, not request body
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_list_requests_filters_by_user_id():
    """List endpoint must query WHERE user_id = user.user_id."""
    from app.routers.complaints import list_client_support_requests
    import asyncio

    user = _client_user("client-99")
    mock_sb = MagicMock()
    mock_sb.table.return_value.select.return_value.eq.return_value.order.return_value.execute.return_value.data = []

    asyncio.run(list_client_support_requests(user=user, supabase=mock_sb))

    eq_calls = [str(c) for c in mock_sb.table.return_value.select.return_value.eq.call_args_list]
    assert any("client-99" in c for c in eq_calls), "user_id filter not applied"


@pytest.mark.unit
def test_create_request_uses_auth_user_id():
    """POST must insert user_id from auth token, never from request body."""
    from app.routers.complaints import create_client_support_request
    from app.schemas.complaint import ComplaintCreate
    import asyncio

    user = _client_user("client-55")
    body = ComplaintCreate(subject="Cannot post project", description="A" * 25)
    mock_sb = MagicMock()

    # Simulate successful insert
    insert_resp = MagicMock()
    insert_resp.data = [{
        "id": "req-1", "subject": "Cannot post project",
        "description": "A" * 25, "project_id": None,
        "status": "open", "created_at": "2026-11-01T10:00:00Z",
        "user_id": "client-55",
    }]
    mock_sb.table.return_value.insert.return_value.execute.return_value = insert_resp
    # _enrich call
    mock_sb.table.return_value.select.return_value.in_.return_value.execute.return_value.data = []

    asyncio.run(create_client_support_request(body=body, user=user, supabase=mock_sb))

    # Verify insert payload used user.user_id not anything else
    insert_call = mock_sb.table.return_value.insert.call_args
    inserted = insert_call.args[0]
    assert inserted["user_id"] == "client-55"
    assert "subject" in inserted
    assert "description" in inserted


# ══════════════════════════════════════════════════════════════════════════════
# Project ownership verification
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_create_request_rejects_unowned_project():
    """If project_id is supplied but belongs to another client, return 403."""
    from app.routers.complaints import create_client_support_request
    from app.schemas.complaint import ComplaintCreate
    from fastapi import HTTPException
    import asyncio

    user = _client_user("client-01")
    body = ComplaintCreate(
        subject="Workspace issue",
        description="A" * 25,
        project_id="proj-other",
    )
    mock_sb = MagicMock()

    # Project owned by a different client
    proj_resp = MagicMock()
    proj_resp.data = {"id": "proj-other", "client_id": "other-client"}
    mock_sb.table.return_value.select.return_value.eq.return_value.single.return_value.execute.return_value = proj_resp

    with pytest.raises(HTTPException) as exc:
        asyncio.run(create_client_support_request(body=body, user=user, supabase=mock_sb))
    assert exc.value.status_code == 403


@pytest.mark.unit
def test_create_request_rejects_nonexistent_project():
    from app.routers.complaints import create_client_support_request
    from app.schemas.complaint import ComplaintCreate
    from fastapi import HTTPException
    import asyncio

    user = _client_user()
    body = ComplaintCreate(subject="Test", description="A" * 25, project_id="ghost")
    mock_sb = MagicMock()

    proj_resp = MagicMock()
    proj_resp.data = None
    mock_sb.table.return_value.select.return_value.eq.return_value.single.return_value.execute.return_value = proj_resp

    with pytest.raises(HTTPException) as exc:
        asyncio.run(create_client_support_request(body=body, user=user, supabase=mock_sb))
    assert exc.value.status_code == 404


# ══════════════════════════════════════════════════════════════════════════════
# Endpoints registered
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_list_client_requests_registered(client: TestClient):
    resp = client.get("/api/v1/complaints/client")
    assert resp.status_code != 404


@pytest.mark.unit
def test_create_client_request_registered(client: TestClient):
    resp = client.post("/api/v1/complaints/client",
                       json={"subject": "T", "description": "A" * 25})
    assert resp.status_code != 404


# ══════════════════════════════════════════════════════════════════════════════
# Regression — existing freelancer complaint endpoints unchanged
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_freelancer_complaint_list_still_requires_auth(client: TestClient):
    resp = client.get("/api/v1/complaints/")
    assert resp.status_code in (401, 403)


@pytest.mark.unit
def test_freelancer_complaint_create_still_requires_auth(client: TestClient):
    resp = client.post("/api/v1/complaints/",
                       json={"subject": "Test", "description": "A" * 25})
    assert resp.status_code in (401, 403)
