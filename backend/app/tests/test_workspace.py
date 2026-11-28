"""
Tests for the project workspace endpoints.

GET  /api/v1/client/hired-freelancers/{id}/workspace
POST /api/v1/client/hired-freelancers/{id}/submissions/{sid}/review

Security rules:
  - Clients may only access their own projects.
  - Only the accepted freelancer may access the workspace.
  - Pending proposals do NOT grant access.
  - Unauthenticated requests are rejected.
  - Private information is never in the response schema.
"""
import pytest
from fastapi.testclient import TestClient
from unittest.mock import MagicMock


# ══════════════════════════════════════════════════════════════════════════════
# Schema validation — SubmissionReviewRequest
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_review_request_accepts_approved():
    from app.schemas.contract import SubmissionReviewRequest
    obj = SubmissionReviewRequest(decision="approved")
    assert obj.decision == "approved"


@pytest.mark.unit
def test_review_request_accepts_revision():
    from app.schemas.contract import SubmissionReviewRequest
    obj = SubmissionReviewRequest(decision="revision_requested")
    assert obj.decision == "revision_requested"


@pytest.mark.unit
def test_review_request_rejects_invalid():
    from app.schemas.contract import SubmissionReviewRequest
    import pydantic
    for bad in ("pending", "rejected", "complete", ""):
        with pytest.raises(pydantic.ValidationError):
            SubmissionReviewRequest(decision=bad)


@pytest.mark.unit
def test_review_request_notes_optional():
    from app.schemas.contract import SubmissionReviewRequest
    obj = SubmissionReviewRequest(decision="approved", notes=None)
    assert obj.notes is None


# ══════════════════════════════════════════════════════════════════════════════
# ClientWorkspace schema
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_client_workspace_schema_shape():
    from app.schemas.contract import ClientWorkspace
    ws = ClientWorkspace(
        project_id="proj-1",
        title="Test Project",
        status="in_progress",
        budget=25000.0,
        budget_min=15000.0,
        skills=["React", "Python"],
        freelancer_id="fl-1",
        freelancer_name="Ali Hassan",
        bid_id="bid-1",
        agreed_amount=18000.0,
        delivery_days=14,
        milestones_done=2,
        milestones_total=5,
        progress=40,
    )
    assert ws.project_id == "proj-1"
    assert ws.agreed_amount == 18000.0
    assert ws.progress == 40


@pytest.mark.unit
def test_client_workspace_no_sensitive_fields():
    from app.schemas.contract import ClientWorkspace
    fields = set(ClientWorkspace.model_fields.keys())
    sensitive = {"email", "phone", "approval_status", "client_id", "rejection_reason"}
    leaked = fields & sensitive
    assert not leaked, f"ClientWorkspace exposes sensitive fields: {leaked}"


# ══════════════════════════════════════════════════════════════════════════════
# Auth gate — unauthenticated
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_workspace_requires_auth(client: TestClient):
    resp = client.get("/api/v1/client/hired-freelancers/some-id/workspace")
    assert resp.status_code in (401, 403)


@pytest.mark.unit
def test_workspace_rejects_invalid_token(client: TestClient):
    resp = client.get(
        "/api/v1/client/hired-freelancers/some-id/workspace",
        headers={"Authorization": "Bearer bad-token"},
    )
    assert resp.status_code == 401


@pytest.mark.unit
def test_review_submission_requires_auth(client: TestClient):
    resp = client.post(
        "/api/v1/client/hired-freelancers/some-id/submissions/sub-id/review",
        json={"decision": "approved"},
    )
    assert resp.status_code in (401, 403)


# ══════════════════════════════════════════════════════════════════════════════
# Role gate — workspace access
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_workspace_rejects_unknown_role():
    """An admin or unknown role gets 403 from the workspace endpoint."""
    from app.routers.client_hired import get_client_workspace
    from app.deps import CurrentUser
    from fastapi import HTTPException
    import asyncio

    user = CurrentUser(user_id="adm-1", email="a@test.com", role="admin",
                       approval_status=None, onboarding_complete=None)
    mock_sb = MagicMock()

    with pytest.raises(HTTPException) as exc:
        asyncio.run(get_client_workspace(
            project_id="proj-1", user=user, supabase=mock_sb
        ))
    assert exc.value.status_code == 403
    mock_sb.table.assert_not_called()


@pytest.mark.unit
def test_review_submission_rejects_freelancer():
    """A freelancer cannot review a submission."""
    from app.routers.client_hired import review_submission
    from app.schemas.contract import SubmissionReviewRequest
    from app.deps import CurrentUser
    from fastapi import HTTPException
    import asyncio

    user = CurrentUser(user_id="fl-1", email="fl@test.com", role="freelancer",
                       approval_status="approved", onboarding_complete=True)
    mock_sb = MagicMock()
    body = SubmissionReviewRequest(decision="approved")

    with pytest.raises(HTTPException) as exc:
        asyncio.run(review_submission(
            project_id="proj-1", submission_id="sub-1",
            body=body, user=user, supabase=mock_sb
        ))
    assert exc.value.status_code == 403
    mock_sb.table.assert_not_called()


# ══════════════════════════════════════════════════════════════════════════════
# Ownership — client workspace
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_client_workspace_verifies_ownership():
    """
    If a client requests a workspace for a project they don't own,
    _verify_client_owns_project raises 403.
    """
    from app.routers.client_hired import _verify_client_owns_project
    from fastapi import HTTPException

    mock_sb = MagicMock()
    # Simulate project owned by a DIFFERENT client
    mock_sb.table.return_value.select.return_value.eq.return_value.single.return_value.execute.return_value.data = {
        "id": "proj-1", "title": "Other's project", "client_id": "other-client",
        "status": "in_progress", "budget": 20000.0, "budget_min": None,
        "description": None, "deadline": None, "category_id": None,
    }

    with pytest.raises(HTTPException) as exc:
        _verify_client_owns_project("proj-1", "my-client-id", mock_sb)
    assert exc.value.status_code == 403


@pytest.mark.unit
def test_client_workspace_project_not_found_raises_404():
    """If the project doesn't exist, return 404."""
    from app.routers.client_hired import _verify_client_owns_project
    from fastapi import HTTPException

    mock_sb = MagicMock()
    mock_sb.table.return_value.select.return_value.eq.return_value.single.return_value.execute.return_value.data = None

    with pytest.raises(HTTPException) as exc:
        _verify_client_owns_project("proj-missing", "client-1", mock_sb)
    assert exc.value.status_code == 404


# ══════════════════════════════════════════════════════════════════════════════
# Endpoints registered
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_workspace_endpoint_registered(client: TestClient):
    resp = client.get("/api/v1/client/hired-freelancers/some-id/workspace")
    assert resp.status_code != 404, "Workspace endpoint not registered"


@pytest.mark.unit
def test_review_endpoint_registered(client: TestClient):
    resp = client.post(
        "/api/v1/client/hired-freelancers/some-id/submissions/sub-id/review",
        json={"decision": "approved"},
    )
    assert resp.status_code != 404, "Review endpoint not registered"
