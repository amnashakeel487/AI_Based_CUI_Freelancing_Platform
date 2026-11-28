"""
Tests for client project endpoints and schema validation.

Covers:
  - POST /api/v1/projects/        — create project (client only)
  - GET  /api/v1/projects/mine    — list client's own projects
  - PATCH /api/v1/projects/{id}/status — cancel project (client only)

All tests that require Supabase access are marked as schema/unit tests
(no real DB) following the existing pattern in test_bids.py and test_skills.py.
Auth-gate tests use the TestClient with no / invalid credentials.
"""
import pytest
import pydantic
from fastapi.testclient import TestClient


# ══════════════════════════════════════════════════════════════════════════════
# Schema validation — ProjectCreate
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_project_create_rejects_empty_title():
    from app.schemas.project import ProjectCreate
    with pytest.raises(pydantic.ValidationError) as exc:
        ProjectCreate(
            title="   ",
            description="A detailed description that is long enough.",
            project_type="Fixed price",
            budget_min=10000,
            budget_max=25000,
        )
    assert "Title must not be empty" in str(exc.value)


@pytest.mark.unit
def test_project_create_rejects_empty_description():
    from app.schemas.project import ProjectCreate
    with pytest.raises(pydantic.ValidationError) as exc:
        ProjectCreate(
            title="Valid Title",
            description="   ",
            project_type="Fixed price",
            budget_min=10000,
            budget_max=25000,
        )
    assert "Description must not be empty" in str(exc.value)


@pytest.mark.unit
def test_project_create_rejects_invalid_project_type():
    from app.schemas.project import ProjectCreate
    with pytest.raises(pydantic.ValidationError) as exc:
        ProjectCreate(
            title="Valid Title",
            description="A valid description for the project.",
            project_type="Retainer",          # not in allowed set
            budget_min=10000,
            budget_max=25000,
        )
    assert "project_type" in str(exc.value).lower() or "Fixed price" in str(exc.value)


@pytest.mark.unit
def test_project_create_rejects_max_less_than_min():
    from app.schemas.project import ProjectCreate
    with pytest.raises(pydantic.ValidationError) as exc:
        ProjectCreate(
            title="Valid Title",
            description="A valid description for the project.",
            project_type="Fixed price",
            budget_min=30000,
            budget_max=10000,       # max < min — invalid
        )
    assert "Maximum budget" in str(exc.value) or "budget_max" in str(exc.value)


@pytest.mark.unit
def test_project_create_accepts_equal_min_max():
    """budget_min == budget_max is valid (exact fixed price)."""
    from app.schemas.project import ProjectCreate
    obj = ProjectCreate(
        title="Exact Price Project",
        description="A valid description for the project.",
        project_type="Fixed price",
        budget_min=15000,
        budget_max=15000,
    )
    assert obj.budget_min == obj.budget_max == 15000


@pytest.mark.unit
def test_project_create_accepts_hourly_type():
    from app.schemas.project import ProjectCreate
    obj = ProjectCreate(
        title="Hourly Work",
        description="A valid description for the project.",
        project_type="Hourly",
        budget_min=500,
        budget_max=1000,
    )
    assert obj.project_type == "Hourly"


@pytest.mark.unit
def test_project_create_optional_fields_default():
    """deadline, category, skills, requirements all have safe defaults."""
    from app.schemas.project import ProjectCreate
    obj = ProjectCreate(
        title="Minimal Project",
        description="A valid description for the project.",
        project_type="Fixed price",
        budget_min=5000,
        budget_max=10000,
    )
    assert obj.deadline is None
    assert obj.category is None
    assert obj.skills == []
    assert obj.requirements == []


# ══════════════════════════════════════════════════════════════════════════════
# Schema validation — ProjectStatusUpdate
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_status_update_rejects_non_cancel_values():
    from app.schemas.project import ProjectStatusUpdate
    for bad in ("open", "completed", "in_progress", "deleted"):
        with pytest.raises(pydantic.ValidationError):
            ProjectStatusUpdate(status=bad)


@pytest.mark.unit
def test_status_update_accepts_cancelled():
    from app.schemas.project import ProjectStatusUpdate
    obj = ProjectStatusUpdate(status="cancelled")
    assert obj.status == "cancelled"


# ══════════════════════════════════════════════════════════════════════════════
# Auth gate — unauthenticated requests are rejected
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_create_project_requires_auth(client: TestClient):
    """POST /projects/ without a token returns 403 (no bearer scheme)."""
    resp = client.post("/api/v1/projects/", json={
        "title": "Test Project",
        "description": "A valid description.",
        "project_type": "Fixed price",
        "budget_min": 5000,
        "budget_max": 10000,
    })
    # FastAPI HTTPBearer returns 403 when no token supplied
    assert resp.status_code in (401, 403)


@pytest.mark.unit
def test_list_mine_requires_auth(client: TestClient):
    """GET /projects/mine without a token returns 403."""
    resp = client.get("/api/v1/projects/mine")
    assert resp.status_code in (401, 403)


@pytest.mark.unit
def test_cancel_project_requires_auth(client: TestClient):
    """PATCH /projects/{id}/status without a token returns 403."""
    resp = client.patch(
        "/api/v1/projects/00000000-0000-0000-0000-000000000001/status",
        json={"status": "cancelled"},
    )
    assert resp.status_code in (401, 403)


# ══════════════════════════════════════════════════════════════════════════════
# Auth gate — invalid / expired token
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_create_project_rejects_invalid_token(client: TestClient):
    resp = client.post(
        "/api/v1/projects/",
        headers={"Authorization": "Bearer totally-invalid-token"},
        json={
            "title": "Test",
            "description": "A valid description.",
            "project_type": "Fixed price",
            "budget_min": 5000,
            "budget_max": 10000,
        },
    )
    assert resp.status_code == 401


@pytest.mark.unit
def test_list_mine_rejects_invalid_token(client: TestClient):
    resp = client.get(
        "/api/v1/projects/mine",
        headers={"Authorization": "Bearer totally-invalid-token"},
    )
    assert resp.status_code == 401


# ══════════════════════════════════════════════════════════════════════════════
# Pydantic response shape — ProjectListItem includes new fields
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_project_list_item_budget_min_optional():
    """ProjectListItem allows budget_min to be None (projects created before schema change)."""
    from app.schemas.project import ProjectListItem
    item = ProjectListItem(
        id="abc",
        title="Old project",
        description="A description.",
        budget=20000.0,
        budget_min=None,
        project_type="Fixed price",
        status="open",
    )
    assert item.budget_min is None
    assert item.budget == 20000.0


@pytest.mark.unit
def test_project_list_item_budget_range():
    """ProjectListItem correctly stores both budget and budget_min."""
    from app.schemas.project import ProjectListItem
    item = ProjectListItem(
        id="abc",
        title="Ranged project",
        description="A description.",
        budget=25000.0,
        budget_min=15000.0,
        project_type="Fixed price",
        status="open",
    )
    assert item.budget == 25000.0
    assert item.budget_min == 15000.0


@pytest.mark.unit
def test_project_list_item_proposal_count_defaults_zero():
    from app.schemas.project import ProjectListItem
    item = ProjectListItem(
        id="abc",
        title="New project",
        description="A description.",
        budget=10000.0,
        project_type="Fixed price",
        status="open",
    )
    assert item.proposal_count == 0
