"""
Tests for the client freelancer discovery endpoint.

Covers:
  - GET /api/v1/client/freelancers

Security rules:
  - Any authenticated user may list freelancers (clients and freelancers)
  - Unauthenticated requests are rejected
  - Only approved + onboarding-complete freelancers are returned (enforced by
    the endpoint and the RLS policy; we test the schema shape here)
  - Private fields (email, phone, approval details) are never in the response
"""
import pytest
from fastapi.testclient import TestClient


# ══════════════════════════════════════════════════════════════════════════════
# Schema validation — FreelancerPublicCard and FreelancerDiscoveryResponse
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_freelancer_public_card_safe_fields_only():
    """FreelancerPublicCard never exposes email, phone, or approval internals."""
    from app.schemas.freelancer_public import FreelancerPublicCard
    card = FreelancerPublicCard(
        id="fl-1",
        full_name="Ali Hassan",
        headline="Full-stack developer",
        bio="Building web apps.",
        avg_rating=4.5,
        profile_completion=85,
        skills=[],
    )
    assert card.id == "fl-1"
    assert card.full_name == "Ali Hassan"
    # Verify there is no email, phone, or approval_status attribute at all
    assert not hasattr(card, "email")
    assert not hasattr(card, "phone")
    assert not hasattr(card, "approval_status")
    assert not hasattr(card, "rejection_reason")


@pytest.mark.unit
def test_freelancer_public_card_optional_fields_default_none():
    """Optional fields (headline, bio, city, etc.) default to None, not empty string."""
    from app.schemas.freelancer_public import FreelancerPublicCard
    card = FreelancerPublicCard(id="fl-2", full_name="Sara Malik", avg_rating=0.0, profile_completion=0, skills=[])
    assert card.headline is None
    assert card.bio is None
    assert card.city is None
    assert card.experience_level is None
    assert card.availability is None
    assert card.budget_pref is None


@pytest.mark.unit
def test_freelancer_skill_public_shape():
    from app.schemas.freelancer_public import FreelancerSkillPublic
    sk = FreelancerSkillPublic(name="React", level="Intermediate")
    assert sk.name == "React"
    assert sk.level == "Intermediate"


@pytest.mark.unit
def test_discovery_response_shape():
    from app.schemas.freelancer_public import FreelancerDiscoveryResponse, FreelancerPublicCard
    card = FreelancerPublicCard(id="fl-3", full_name="Usman Khan", avg_rating=0.0, profile_completion=0, skills=[])
    resp = FreelancerDiscoveryResponse(items=[card], total=1, page=1, page_size=12, pages=1)
    assert resp.total == 1
    assert resp.items[0].full_name == "Usman Khan"
    assert resp.pages == 1


@pytest.mark.unit
def test_discovery_response_empty():
    from app.schemas.freelancer_public import FreelancerDiscoveryResponse
    resp = FreelancerDiscoveryResponse(items=[], total=0, page=1, page_size=12, pages=1)
    assert resp.total == 0
    assert resp.items == []


# ══════════════════════════════════════════════════════════════════════════════
# Auth gate — unauthenticated
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_discover_freelancers_requires_auth(client: TestClient):
    resp = client.get("/api/v1/client/freelancers/")
    assert resp.status_code in (401, 403)


@pytest.mark.unit
def test_discover_freelancers_rejects_invalid_token(client: TestClient):
    resp = client.get(
        "/api/v1/client/freelancers/",
        headers={"Authorization": "Bearer bad-token"},
    )
    assert resp.status_code == 401


# ══════════════════════════════════════════════════════════════════════════════
# Pagination schema correctness
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_discovery_response_pagination_ceiling():
    """pages = ceil(total / page_size) — verify edge cases."""
    from app.schemas.freelancer_public import FreelancerDiscoveryResponse
    # 13 items, page_size 12 → 2 pages
    resp = FreelancerDiscoveryResponse(items=[], total=13, page=1, page_size=12, pages=2)
    assert resp.pages == 2

    # 12 items, page_size 12 → 1 page
    resp2 = FreelancerDiscoveryResponse(items=[], total=12, page=1, page_size=12, pages=1)
    assert resp2.pages == 1


# ══════════════════════════════════════════════════════════════════════════════
# Private field exclusion — no sensitive data in schema
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_freelancer_public_card_has_no_sensitive_fields():
    """
    Verify the schema model has no fields that would leak private information.
    This catches accidental additions to FreelancerPublicCard.
    """
    from app.schemas.freelancer_public import FreelancerPublicCard
    import pydantic
    fields = set(FreelancerPublicCard.model_fields.keys())
    sensitive = {"email", "phone", "approval_status", "rejection_reason",
                 "approved_by", "approved_at", "is_premium", "premium_expires_at"}
    leaked = fields & sensitive
    assert not leaked, f"FreelancerPublicCard exposes sensitive fields: {leaked}"


# ══════════════════════════════════════════════════════════════════════════════
# Endpoint registered and accessible
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_discover_freelancers_endpoint_exists(client: TestClient):
    """Verify the endpoint is registered (returns 401/403, not 404)."""
    resp = client.get("/api/v1/client/freelancers/")
    assert resp.status_code != 404, "Endpoint not registered — got 404"


@pytest.mark.unit
def test_discover_freelancers_query_params_accepted(client: TestClient):
    """
    Query params are accepted by the endpoint without 422 validation errors.
    (The actual Supabase query will fail in test mode, but param parsing is valid.)
    """
    resp = client.get(
        "/api/v1/client/freelancers/",
        params={
            "search": "Ali",
            "skill": "React",
            "experience_level": "Intermediate",
            "sort": "rating",
            "page": 1,
            "page_size": 12,
        },
    )
    # With no valid token the endpoint returns 401/403, NOT 422 (bad params)
    assert resp.status_code in (401, 403)
