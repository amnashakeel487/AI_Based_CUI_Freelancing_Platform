"""
Tests for user discovery endpoints.

GET /api/v1/users/clients/           — paginated public client listing
GET /api/v1/users/clients/{user_id}  — single client public profile

Security rules:
  - Any authenticated user may list clients or view a client profile.
  - Unauthenticated requests are rejected.
  - Only role='client' profiles are returned.
  - Only public fields returned — no email, phone, or account internals.
  - Calling user is excluded from listing results (self-exclusion).
  - 404 for nonexistent or non-client user_id.
"""
import pytest
from fastapi.testclient import TestClient
from unittest.mock import MagicMock


# ══════════════════════════════════════════════════════════════════════════════
# Schema validation — ClientPublicCard
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_client_public_card_safe_fields_only():
    """ClientPublicCard must never contain sensitive fields."""
    from app.schemas.freelancer_public import ClientPublicCard
    fields = set(ClientPublicCard.model_fields.keys())
    sensitive = {"email", "phone", "approval_status", "rejection_reason",
                 "is_premium", "onboarding_complete", "role"}
    leaked = fields & sensitive
    assert not leaked, f"ClientPublicCard exposes: {leaked}"


@pytest.mark.unit
def test_client_public_card_optional_fields():
    from app.schemas.freelancer_public import ClientPublicCard
    card = ClientPublicCard(id="c-1", full_name="Amina Shakeel")
    assert card.headline is None
    assert card.bio is None
    assert card.city is None
    assert card.avatar_url is None


@pytest.mark.unit
def test_client_discovery_response_shape():
    from app.schemas.freelancer_public import ClientDiscoveryResponse, ClientPublicCard
    card = ClientPublicCard(id="c-1", full_name="Sara Malik")
    resp = ClientDiscoveryResponse(items=[card], total=1, page=1, page_size=12, pages=1)
    assert resp.total == 1
    assert resp.items[0].full_name == "Sara Malik"


# ══════════════════════════════════════════════════════════════════════════════
# Auth gate — unauthenticated
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_list_clients_requires_auth(client: TestClient):
    resp = client.get("/api/v1/users/clients/")
    assert resp.status_code in (401, 403)


@pytest.mark.unit
def test_get_client_profile_requires_auth(client: TestClient):
    resp = client.get("/api/v1/users/clients/some-id")
    assert resp.status_code in (401, 403)


@pytest.mark.unit
def test_client_discovery_rejects_invalid_token(client: TestClient):
    headers = {"Authorization": "Bearer bad-token"}
    for path in ("/api/v1/users/clients/", "/api/v1/users/clients/some-id"):
        resp = client.get(path, headers=headers)
        assert resp.status_code == 401, f"Expected 401 for {path}"


# ══════════════════════════════════════════════════════════════════════════════
# Endpoints registered
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_list_clients_endpoint_registered(client: TestClient):
    resp = client.get("/api/v1/users/clients/")
    assert resp.status_code != 404


@pytest.mark.unit
def test_get_client_profile_endpoint_registered(client: TestClient):
    resp = client.get("/api/v1/users/clients/some-id")
    assert resp.status_code != 404


# ══════════════════════════════════════════════════════════════════════════════
# list_public_clients — logic tests
# ══════════════════════════════════════════════════════════════════════════════

def _client_user(uid="client-01"):
    from app.deps import CurrentUser
    return CurrentUser(user_id=uid, email="c@test.com", role="client",
                       approval_status="approved", onboarding_complete=True)


def _freelancer_user(uid="fl-01"):
    from app.deps import CurrentUser
    return CurrentUser(user_id=uid, email="fl@test.com", role="freelancer",
                       approval_status="approved", onboarding_complete=True)


@pytest.mark.unit
def test_list_clients_excludes_self():
    """
    The calling user's own profile must be excluded from the listing.
    Verifies that .neq('id', user.user_id) is applied.
    """
    from app.routers.user_discovery import list_public_clients
    import asyncio

    user = _client_user("client-99")
    mock_sb = MagicMock()
    mock_sb.table.return_value.select.return_value.eq.return_value.neq.return_value.order.return_value.execute.return_value.data = []

    result = asyncio.run(list_public_clients(
        search=None, sort="newest", page=1, page_size=12,
        user=user, supabase=mock_sb,
    ))

    # Verify .neq("id", "client-99") was called
    neq_calls = [str(c) for c in mock_sb.table.return_value.select.return_value.eq.return_value.neq.call_args_list]
    assert any("client-99" in c for c in neq_calls), "Self-exclusion filter not applied"
    assert result.total == 0


@pytest.mark.unit
def test_list_clients_role_filter():
    """Only role='client' rows are queried."""
    from app.routers.user_discovery import list_public_clients
    import asyncio

    user = _freelancer_user()
    mock_sb = MagicMock()
    mock_sb.table.return_value.select.return_value.eq.return_value.neq.return_value.order.return_value.execute.return_value.data = []

    asyncio.run(list_public_clients(
        search=None, sort="newest", page=1, page_size=12,
        user=user, supabase=mock_sb,
    ))

    # Verify .eq("role", "client") was called
    eq_calls = [str(c) for c in mock_sb.table.return_value.select.return_value.eq.call_args_list]
    assert any("client" in c for c in eq_calls), "Role filter not applied"


@pytest.mark.unit
def test_list_clients_accessible_to_freelancer():
    """Freelancers can also call the client listing endpoint."""
    from app.routers.user_discovery import list_public_clients
    import asyncio

    user = _freelancer_user()
    mock_sb = MagicMock()
    mock_sb.table.return_value.select.return_value.eq.return_value.neq.return_value.order.return_value.execute.return_value.data = [
        {"id": "c-1", "full_name": "Client A", "headline": None, "bio": None,
         "avatar_url": None, "city": None, "role": "client"},
    ]

    result = asyncio.run(list_public_clients(
        search=None, sort="newest", page=1, page_size=12,
        user=user, supabase=mock_sb,
    ))
    assert result.total == 1
    assert result.items[0].full_name == "Client A"


@pytest.mark.unit
def test_list_clients_search_filter():
    """Search filters by name case-insensitively in Python post-query."""
    from app.routers.user_discovery import list_public_clients
    import asyncio

    user = _freelancer_user()
    mock_sb = MagicMock()
    mock_sb.table.return_value.select.return_value.eq.return_value.neq.return_value.order.return_value.execute.return_value.data = [
        {"id": "c-1", "full_name": "Amina Shakeel", "headline": None, "bio": None,
         "avatar_url": None, "city": None, "role": "client"},
        {"id": "c-2", "full_name": "Ali Hassan",    "headline": None, "bio": None,
         "avatar_url": None, "city": None, "role": "client"},
    ]

    result = asyncio.run(list_public_clients(
        search="amina", sort="newest", page=1, page_size=12,
        user=user, supabase=mock_sb,
    ))
    assert result.total == 1
    assert result.items[0].full_name == "Amina Shakeel"


# ══════════════════════════════════════════════════════════════════════════════
# get_public_client_profile — logic tests
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_get_client_profile_404_for_missing():
    from app.routers.user_discovery import get_public_client_profile
    from fastapi import HTTPException
    import asyncio

    user = _freelancer_user()
    mock_sb = MagicMock()
    mock_sb.table.return_value.select.return_value.eq.return_value.eq.return_value.maybe_single.return_value.execute.return_value.data = None

    with pytest.raises(HTTPException) as exc:
        asyncio.run(get_public_client_profile(user_id="ghost", _user=user, supabase=mock_sb))
    assert exc.value.status_code == 404


@pytest.mark.unit
def test_get_client_profile_returns_public_fields():
    from app.routers.user_discovery import get_public_client_profile
    import asyncio

    user = _client_user()
    mock_sb = MagicMock()
    mock_sb.table.return_value.select.return_value.eq.return_value.eq.return_value.maybe_single.return_value.execute.return_value.data = {
        "id": "c-99", "full_name": "Sara Malik", "headline": "Project Manager",
        "bio": "I manage CUI projects.", "avatar_url": None, "city": "Lahore",
        "role": "client",
    }

    result = asyncio.run(get_public_client_profile(user_id="c-99", _user=user, supabase=mock_sb))
    assert result.id == "c-99"
    assert result.full_name == "Sara Malik"
    assert result.headline == "Project Manager"
    # Schema must not expose email/phone
    assert not hasattr(result, "email")
    assert not hasattr(result, "phone")


@pytest.mark.unit
def test_get_client_profile_404_for_non_client_role():
    """
    If the requested user_id belongs to a freelancer, the endpoint returns 404
    because the .eq('role','client') filter produces no data.
    """
    from app.routers.user_discovery import get_public_client_profile
    from fastapi import HTTPException
    import asyncio

    user = _client_user()
    mock_sb = MagicMock()
    # maybe_single returns None — simulates no matching client row
    mock_sb.table.return_value.select.return_value.eq.return_value.eq.return_value.maybe_single.return_value.execute.return_value.data = None

    with pytest.raises(HTTPException) as exc:
        asyncio.run(get_public_client_profile(user_id="fl-01", _user=user, supabase=mock_sb))
    assert exc.value.status_code == 404


# ══════════════════════════════════════════════════════════════════════════════
# Sensitive field exclusion — select query
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_list_clients_select_does_not_include_sensitive_fields():
    """The SELECT string must never request email, phone, or approval_status."""
    from app.routers.user_discovery import _PUBLIC_FIELDS
    forbidden = {"email", "phone", "approval_status", "rejection_reason",
                 "is_premium", "onboarding_complete", "password"}
    for field in forbidden:
        assert field not in _PUBLIC_FIELDS, f"_PUBLIC_FIELDS must not include '{field}'"
    # Verify required safe fields are present
    for required in ("id", "full_name", "role"):
        assert required in _PUBLIC_FIELDS, f"_PUBLIC_FIELDS must include '{required}'"
