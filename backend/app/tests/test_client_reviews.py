"""
Tests for Client Reviews & Ratings endpoints and schema validation.

Endpoints:
  GET  /api/v1/reviews/client/summary
  GET  /api/v1/reviews/client/reviewable
  GET  /api/v1/reviews/client/submitted
  POST /api/v1/reviews/

Existing freelancer endpoints (regression):
  GET  /api/v1/reviews/summary
  GET  /api/v1/reviews/

Security rules:
  - Only authenticated clients can call client review endpoints.
  - Only the project-owning client can review (enforced server-side).
  - Only the accepted freelancer is reviewed (derived from bids table).
  - Project must be completed.
  - One review per (project_id, freelancer_id) — 409 on duplicate.
  - Invalid rating (outside 1–5) rejected by schema.
  - Unauthenticated requests rejected.
"""
import pytest
import pydantic
from fastapi.testclient import TestClient
from unittest.mock import MagicMock


# ══════════════════════════════════════════════════════════════════════════════
# Schema validation — ReviewCreate
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_review_create_accepts_valid_rating():
    from app.schemas.review import ReviewCreate
    for r in range(1, 6):
        obj = ReviewCreate(project_id="proj-1", rating=r)
        assert obj.rating == r


@pytest.mark.unit
def test_review_create_rejects_zero_rating():
    from app.schemas.review import ReviewCreate
    with pytest.raises(pydantic.ValidationError) as exc:
        ReviewCreate(project_id="proj-1", rating=0)
    assert "1" in str(exc.value) or "between" in str(exc.value).lower()


@pytest.mark.unit
def test_review_create_rejects_six_rating():
    from app.schemas.review import ReviewCreate
    with pytest.raises(pydantic.ValidationError):
        ReviewCreate(project_id="proj-1", rating=6)


@pytest.mark.unit
def test_review_create_rejects_negative_rating():
    from app.schemas.review import ReviewCreate
    with pytest.raises(pydantic.ValidationError):
        ReviewCreate(project_id="proj-1", rating=-1)


@pytest.mark.unit
def test_review_create_comment_stripped():
    from app.schemas.review import ReviewCreate
    obj = ReviewCreate(project_id="p", rating=4, comment="  great work  ")
    assert obj.comment == "great work"


@pytest.mark.unit
def test_review_create_blank_comment_becomes_none():
    from app.schemas.review import ReviewCreate
    obj = ReviewCreate(project_id="p", rating=3, comment="   ")
    assert obj.comment is None


# ══════════════════════════════════════════════════════════════════════════════
# Schema validation — ClientReviewSummary
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_client_review_summary_shape():
    from app.schemas.review import ClientReviewSummary
    s = ClientReviewSummary(total_submitted=5, avg_rating_given=4.2, freelancers_reviewed=3)
    assert s.total_submitted == 5
    assert s.avg_rating_given == 4.2
    assert s.freelancers_reviewed == 3


@pytest.mark.unit
def test_client_review_summary_zero_defaults():
    from app.schemas.review import ClientReviewSummary
    s = ClientReviewSummary(total_submitted=0, avg_rating_given=0.0, freelancers_reviewed=0)
    assert s.total_submitted == 0


# ══════════════════════════════════════════════════════════════════════════════
# Schema validation — ReviewableProject
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_reviewable_project_shape():
    from app.schemas.review import ReviewableProject
    obj = ReviewableProject(
        project_id="proj-1",
        project_title="Test Project",
        freelancer_id="fl-1",
        freelancer_name="Ali Hassan",
        agreed_amount=15000.0,
        completed_at="2026-10-20T10:00:00Z",
    )
    assert obj.project_id == "proj-1"
    assert obj.agreed_amount == 15000.0
    assert obj.freelancer_avatar_url is None   # optional, defaults None


@pytest.mark.unit
def test_review_item_has_freelancer_fields():
    from app.schemas.review import ReviewItem
    item = ReviewItem(
        id="rev-1", project_id="proj-1",
        rating=5, created_at="2026-10-20T10:00:00Z",
        freelancer_id="fl-1", freelancer_name="Ali Hassan",
    )
    assert item.freelancer_id == "fl-1"
    assert item.freelancer_name == "Ali Hassan"


# ══════════════════════════════════════════════════════════════════════════════
# Auth gate — unauthenticated
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_client_summary_requires_auth(client: TestClient):
    resp = client.get("/api/v1/reviews/client/summary")
    assert resp.status_code in (401, 403)


@pytest.mark.unit
def test_reviewable_requires_auth(client: TestClient):
    resp = client.get("/api/v1/reviews/client/reviewable")
    assert resp.status_code in (401, 403)


@pytest.mark.unit
def test_submitted_requires_auth(client: TestClient):
    resp = client.get("/api/v1/reviews/client/submitted")
    assert resp.status_code in (401, 403)


@pytest.mark.unit
def test_post_review_requires_auth(client: TestClient):
    resp = client.post("/api/v1/reviews/", json={"project_id": "p", "rating": 5})
    assert resp.status_code in (401, 403)


@pytest.mark.unit
def test_client_review_endpoints_reject_invalid_token(client: TestClient):
    headers = {"Authorization": "Bearer bad-token"}
    for path, method in (
        ("/api/v1/reviews/client/summary",    "get"),
        ("/api/v1/reviews/client/reviewable", "get"),
        ("/api/v1/reviews/client/submitted",  "get"),
    ):
        resp = getattr(client, method)(path, headers=headers)
        assert resp.status_code == 401, f"Expected 401 for {path}"


# ══════════════════════════════════════════════════════════════════════════════
# Role gate — only clients
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_freelancer_cannot_access_client_summary():
    from app.routers.reviews import get_client_review_summary
    from app.deps import CurrentUser
    from fastapi import HTTPException
    import asyncio

    user = MagicMock(spec=CurrentUser)
    user.role = "freelancer"
    user.user_id = "fl-1"
    mock_sb = MagicMock()

    with pytest.raises(HTTPException) as exc:
        asyncio.run(get_client_review_summary(user=user, supabase=mock_sb))
    assert exc.value.status_code == 403
    mock_sb.table.assert_not_called()


@pytest.mark.unit
def test_freelancer_cannot_post_review():
    from app.routers.reviews import create_review
    from app.schemas.review import ReviewCreate
    from app.deps import CurrentUser
    from fastapi import HTTPException
    import asyncio

    user = MagicMock(spec=CurrentUser)
    user.role = "freelancer"
    user.user_id = "fl-1"
    body = ReviewCreate(project_id="proj-1", rating=5)
    mock_sb = MagicMock()

    with pytest.raises(HTTPException) as exc:
        asyncio.run(create_review(body=body, user=user, supabase=mock_sb))
    assert exc.value.status_code == 403
    mock_sb.table.assert_not_called()


# ══════════════════════════════════════════════════════════════════════════════
# create_review — ownership and eligibility checks
# ══════════════════════════════════════════════════════════════════════════════

def _client_user(uid="client-01"):
    from app.deps import CurrentUser
    u = MagicMock(spec=CurrentUser)
    u.role = "client"
    u.user_id = uid
    return u


def _mock_project(supabase, client_id, status):
    proj_resp = MagicMock()
    proj_resp.data = {"id": "proj-1", "status": status, "client_id": client_id}
    supabase.table.return_value.select.return_value.eq.return_value.single.return_value.execute.return_value = proj_resp
    return supabase


@pytest.mark.unit
def test_create_review_rejects_wrong_client():
    """Client who does not own the project receives 403."""
    from app.routers.reviews import create_review
    from app.schemas.review import ReviewCreate
    from fastapi import HTTPException
    import asyncio

    user = _client_user("client-99")
    body = ReviewCreate(project_id="proj-1", rating=4)
    mock_sb = MagicMock()
    proj_resp = MagicMock()
    proj_resp.data = {"id": "proj-1", "status": "completed", "client_id": "other-client"}
    mock_sb.table.return_value.select.return_value.eq.return_value.single.return_value.execute.return_value = proj_resp

    with pytest.raises(HTTPException) as exc:
        asyncio.run(create_review(body=body, user=user, supabase=mock_sb))
    assert exc.value.status_code == 403


@pytest.mark.unit
def test_create_review_rejects_non_completed_project():
    """Project must be completed — in_progress returns 422."""
    from app.routers.reviews import create_review
    from app.schemas.review import ReviewCreate
    from fastapi import HTTPException
    import asyncio

    user = _client_user("client-01")
    body = ReviewCreate(project_id="proj-1", rating=5)
    mock_sb = MagicMock()
    proj_resp = MagicMock()
    proj_resp.data = {"id": "proj-1", "status": "in_progress", "client_id": "client-01"}
    mock_sb.table.return_value.select.return_value.eq.return_value.single.return_value.execute.return_value = proj_resp

    with pytest.raises(HTTPException) as exc:
        asyncio.run(create_review(body=body, user=user, supabase=mock_sb))
    assert exc.value.status_code == 422
    assert "completed" in exc.value.detail.lower()


@pytest.mark.unit
def test_create_review_rejects_missing_project():
    """Project not found → 404."""
    from app.routers.reviews import create_review
    from app.schemas.review import ReviewCreate
    from fastapi import HTTPException
    import asyncio

    user = _client_user()
    body = ReviewCreate(project_id="ghost-proj", rating=3)
    mock_sb = MagicMock()
    proj_resp = MagicMock()
    proj_resp.data = None
    mock_sb.table.return_value.select.return_value.eq.return_value.single.return_value.execute.return_value = proj_resp

    with pytest.raises(HTTPException) as exc:
        asyncio.run(create_review(body=body, user=user, supabase=mock_sb))
    assert exc.value.status_code == 404


# ══════════════════════════════════════════════════════════════════════════════
# Duplicate review rejection
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_create_review_rejects_duplicate():
    """Second review for same (project, freelancer) returns 409."""
    from app.routers.reviews import create_review
    from app.schemas.review import ReviewCreate
    from fastapi import HTTPException
    import asyncio

    user = _client_user("client-01")
    body = ReviewCreate(project_id="proj-1", rating=5)
    mock_sb = MagicMock()

    # project: completed + owned
    proj_call = MagicMock()
    proj_call.data = {"id": "proj-1", "status": "completed", "client_id": "client-01"}

    # accepted bid
    bid_call = MagicMock()
    bid_call.data = [{"freelancer_id": "fl-1"}]

    # existing review (duplicate)
    dup_call = MagicMock()
    dup_call.data = [{"id": "existing-rev"}]

    # Chain: table("projects") → single() → execute() → proj_call
    #        table("bids") → execute() → bid_call
    #        table("reviews") duplicate check → execute() → dup_call
    mock_sb.table.return_value.select.return_value.eq.return_value.single.return_value.execute.side_effect = [
        proj_call,
    ]
    mock_sb.table.return_value.select.return_value.eq.return_value.eq.return_value.execute.side_effect = [
        bid_call, dup_call,
    ]

    with pytest.raises(HTTPException) as exc:
        asyncio.run(create_review(body=body, user=user, supabase=mock_sb))
    assert exc.value.status_code == 409
    assert "already reviewed" in exc.value.detail.lower()


# ══════════════════════════════════════════════════════════════════════════════
# Endpoints registered
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_client_summary_endpoint_registered(client: TestClient):
    resp = client.get("/api/v1/reviews/client/summary")
    assert resp.status_code != 404


@pytest.mark.unit
def test_reviewable_endpoint_registered(client: TestClient):
    resp = client.get("/api/v1/reviews/client/reviewable")
    assert resp.status_code != 404


@pytest.mark.unit
def test_submitted_endpoint_registered(client: TestClient):
    resp = client.get("/api/v1/reviews/client/submitted")
    assert resp.status_code != 404


@pytest.mark.unit
def test_post_review_endpoint_registered(client: TestClient):
    resp = client.post("/api/v1/reviews/", json={"project_id": "p", "rating": 5})
    assert resp.status_code != 404


# ══════════════════════════════════════════════════════════════════════════════
# Regression — existing freelancer review endpoints still work
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_freelancer_review_summary_still_requires_auth(client: TestClient):
    resp = client.get("/api/v1/reviews/summary")
    assert resp.status_code in (401, 403)


@pytest.mark.unit
def test_freelancer_review_list_still_requires_auth(client: TestClient):
    resp = client.get("/api/v1/reviews/")
    assert resp.status_code in (401, 403)
