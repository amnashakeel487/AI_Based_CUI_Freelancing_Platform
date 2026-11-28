"""
Tests for Client AI Tools endpoints.

POST /api/v1/client/ai/describe-project
POST /api/v1/client/ai/estimate-budget
POST /api/v1/client/ai/recommend-skills

NOTE: All generation is deterministic rule-based logic (no external AI provider).
Tests verify: schema validation, auth gates, role gate, and correct output shapes.
Real LLM integration would require additional integration tests with actual API keys.
"""
import pytest
from fastapi.testclient import TestClient
from unittest.mock import MagicMock


# ══════════════════════════════════════════════════════════════════════════════
# Schema validation — DescriptionRequest
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_description_request_rejects_blank_title():
    from app.schemas.ai_tools import DescriptionRequest
    import pydantic
    with pytest.raises(pydantic.ValidationError) as exc:
        DescriptionRequest(title="   ", category="Web Development")
    assert "title" in str(exc.value).lower() or "required" in str(exc.value).lower()


@pytest.mark.unit
def test_description_request_rejects_short_title():
    from app.schemas.ai_tools import DescriptionRequest
    import pydantic
    with pytest.raises(pydantic.ValidationError):
        DescriptionRequest(title="ab", category="Web Development")


@pytest.mark.unit
def test_description_request_rejects_blank_category():
    from app.schemas.ai_tools import DescriptionRequest
    import pydantic
    with pytest.raises(pydantic.ValidationError):
        DescriptionRequest(title="My Project", category="   ")


@pytest.mark.unit
def test_description_request_accepts_valid_input():
    from app.schemas.ai_tools import DescriptionRequest
    obj = DescriptionRequest(
        title="E-Commerce Website",
        category="Web Development",
        skills=["React", "Python"],
        budget_min=10000,
        budget_max=25000,
    )
    assert obj.title == "E-Commerce Website"
    assert len(obj.skills) == 2


# ══════════════════════════════════════════════════════════════════════════════
# Schema validation — BudgetRequest
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_budget_request_rejects_invalid_complexity():
    from app.schemas.ai_tools import BudgetRequest
    import pydantic
    with pytest.raises(pydantic.ValidationError):
        BudgetRequest(title="Test", category="Web Development", complexity="extreme")


@pytest.mark.unit
def test_budget_request_accepts_valid_complexities():
    from app.schemas.ai_tools import BudgetRequest
    for c in ("low", "medium", "high"):
        obj = BudgetRequest(title="Test Project", category="Web Development", complexity=c)
        assert obj.complexity == c


@pytest.mark.unit
def test_budget_request_complexity_case_insensitive():
    from app.schemas.ai_tools import BudgetRequest
    obj = BudgetRequest(title="Test Project", category="Web Development", complexity="MEDIUM")
    assert obj.complexity == "medium"


# ══════════════════════════════════════════════════════════════════════════════
# Schema validation — SkillsRequest
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_skills_request_rejects_blank_title():
    from app.schemas.ai_tools import SkillsRequest
    import pydantic
    with pytest.raises(pydantic.ValidationError):
        SkillsRequest(title="")


@pytest.mark.unit
def test_skills_request_description_optional():
    from app.schemas.ai_tools import SkillsRequest
    obj = SkillsRequest(title="Data Analysis Dashboard")
    assert obj.description is None
    assert obj.category is None


# ══════════════════════════════════════════════════════════════════════════════
# Auth gate — unauthenticated
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_describe_project_requires_auth(client: TestClient):
    resp = client.post("/api/v1/client/ai/describe-project",
                       json={"title": "Test", "category": "Web Development"})
    assert resp.status_code in (401, 403)


@pytest.mark.unit
def test_estimate_budget_requires_auth(client: TestClient):
    resp = client.post("/api/v1/client/ai/estimate-budget",
                       json={"title": "Test", "category": "Web Development"})
    assert resp.status_code in (401, 403)


@pytest.mark.unit
def test_recommend_skills_requires_auth(client: TestClient):
    resp = client.post("/api/v1/client/ai/recommend-skills",
                       json={"title": "Test Project"})
    assert resp.status_code in (401, 403)


@pytest.mark.unit
def test_ai_endpoints_reject_invalid_token(client: TestClient):
    headers = {"Authorization": "Bearer bad-token"}
    for path in (
        "/api/v1/client/ai/describe-project",
        "/api/v1/client/ai/estimate-budget",
        "/api/v1/client/ai/recommend-skills",
    ):
        resp = client.post(path, headers=headers, json={"title": "T", "category": "Web"})
        assert resp.status_code == 401, f"Expected 401 for {path}"


# ══════════════════════════════════════════════════════════════════════════════
# Role gate — only clients
# ══════════════════════════════════════════════════════════════════════════════

def _freelancer_user():
    from app.deps import CurrentUser
    return CurrentUser(user_id="fl-1", email="fl@test.com", role="freelancer",
                       approval_status="approved", onboarding_complete=True)


def _client_user():
    from app.deps import CurrentUser
    return CurrentUser(user_id="c-1", email="c@test.com", role="client",
                       approval_status="approved", onboarding_complete=True)


@pytest.mark.unit
def test_freelancer_blocked_from_describe():
    from app.routers.client_ai_tools import describe_project
    from app.schemas.ai_tools import DescriptionRequest
    from fastapi import HTTPException
    import asyncio
    user = _freelancer_user()
    body = DescriptionRequest(title="Test Project", category="Web Development")
    with pytest.raises(HTTPException) as exc:
        asyncio.run(describe_project(body=body, user=user, _supabase=MagicMock()))
    assert exc.value.status_code == 403


@pytest.mark.unit
def test_freelancer_blocked_from_budget():
    from app.routers.client_ai_tools import estimate_budget
    from app.schemas.ai_tools import BudgetRequest
    from fastapi import HTTPException
    import asyncio
    user = _freelancer_user()
    body = BudgetRequest(title="Test", category="Web Development")
    with pytest.raises(HTTPException) as exc:
        asyncio.run(estimate_budget(body=body, user=user, _supabase=MagicMock()))
    assert exc.value.status_code == 403


@pytest.mark.unit
def test_freelancer_blocked_from_skills():
    from app.routers.client_ai_tools import recommend_skills
    from app.schemas.ai_tools import SkillsRequest
    from fastapi import HTTPException
    import asyncio
    user = _freelancer_user()
    body = SkillsRequest(title="Test Project")
    with pytest.raises(HTTPException) as exc:
        asyncio.run(recommend_skills(body=body, user=user, _supabase=MagicMock()))
    assert exc.value.status_code == 403


# ══════════════════════════════════════════════════════════════════════════════
# Generation logic — correct output shapes
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_client_description_generation():
    """Client can call describe-project and get a non-empty description."""
    from app.routers.client_ai_tools import describe_project
    from app.schemas.ai_tools import DescriptionRequest
    import asyncio
    user = _client_user()
    body = DescriptionRequest(
        title="Student Portal Website",
        category="Web Development",
        skills=["React", "Python", "SQL"],
    )
    result = asyncio.run(describe_project(body=body, user=user, _supabase=MagicMock()))
    assert len(result.description) > 50
    assert result.word_count > 10
    assert "Student Portal Website" in result.description


@pytest.mark.unit
def test_budget_range_low_lt_high():
    """Budget minimum must always be less than maximum for all categories/complexities."""
    from app.routers.client_ai_tools import estimate_budget
    from app.schemas.ai_tools import BudgetRequest
    import asyncio
    user = _client_user()
    for cat in ("Web Development", "Data & AI", "Writing"):
        for comp in ("low", "medium", "high"):
            body = BudgetRequest(title="Test", category=cat, complexity=comp)
            result = asyncio.run(estimate_budget(body=body, user=user, _supabase=MagicMock()))
            assert result.budget_min_pkr < result.budget_max_pkr, (
                f"min >= max for {cat}/{comp}: {result.budget_min_pkr} >= {result.budget_max_pkr}"
            )
            assert result.budget_min_pkr > 0
            assert len(result.factors) > 0


@pytest.mark.unit
def test_budget_high_complexity_gt_low():
    """High complexity should produce a higher range than low complexity."""
    from app.routers.client_ai_tools import estimate_budget
    from app.schemas.ai_tools import BudgetRequest
    import asyncio
    user = _client_user()
    low_res  = asyncio.run(estimate_budget(BudgetRequest(title="T", category="Web Development", complexity="low"),  user=user, _supabase=MagicMock()))
    high_res = asyncio.run(estimate_budget(BudgetRequest(title="T", category="Web Development", complexity="high"), user=user, _supabase=MagicMock()))
    assert high_res.budget_max_pkr > low_res.budget_max_pkr


@pytest.mark.unit
def test_skills_recommendation_returns_skills():
    """Recommend-skills must return at least 3 skills for any input."""
    from app.routers.client_ai_tools import recommend_skills
    from app.schemas.ai_tools import SkillsRequest
    import asyncio
    user = _client_user()
    body = SkillsRequest(title="Data Analysis Dashboard", category="Data & AI")
    result = asyncio.run(recommend_skills(body=body, user=user, _supabase=MagicMock()))
    assert len(result.skills) >= 3
    relevances = {s.relevance for s in result.skills}
    assert "core" in relevances


@pytest.mark.unit
def test_skills_recommendation_keyword_detection():
    """Python in title should trigger data & AI category detection."""
    from app.routers.client_ai_tools import recommend_skills
    from app.schemas.ai_tools import SkillsRequest
    import asyncio
    user = _client_user()
    body = SkillsRequest(title="Python Machine Learning Prediction System")
    result = asyncio.run(recommend_skills(body=body, user=user, _supabase=MagicMock()))
    names = [s.name for s in result.skills]
    assert any("Python" in n or "Machine Learning" in n or "Data" in n for n in names)


# ══════════════════════════════════════════════════════════════════════════════
# Endpoints registered
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_ai_describe_endpoint_registered(client: TestClient):
    resp = client.post("/api/v1/client/ai/describe-project",
                       json={"title": "T", "category": "Web Development"})
    assert resp.status_code != 404


@pytest.mark.unit
def test_ai_budget_endpoint_registered(client: TestClient):
    resp = client.post("/api/v1/client/ai/estimate-budget",
                       json={"title": "T", "category": "Web Development"})
    assert resp.status_code != 404


@pytest.mark.unit
def test_ai_skills_endpoint_registered(client: TestClient):
    resp = client.post("/api/v1/client/ai/recommend-skills",
                       json={"title": "Test"})
    assert resp.status_code != 404
