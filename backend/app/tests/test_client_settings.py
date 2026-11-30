"""
Tests for Client Settings endpoints.

GET /api/v1/account/client/profile
PUT /api/v1/account/client/profile

Security rules:
  - Only authenticated clients may call these endpoints.
  - Freelancers receive 403.
  - Profile is filtered by id = user.user_id — no frontend-supplied user ID.
  - Role, email, and approval_status cannot be changed.
  - Existing freelancer account settings remain unaffected.
"""
import pytest
from fastapi.testclient import TestClient
from unittest.mock import MagicMock


# ══════════════════════════════════════════════════════════════════════════════
# Schema validation — ClientProfileUpdate
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_client_profile_update_all_optional():
    from app.schemas.account import ClientProfileUpdate
    obj = ClientProfileUpdate()
    assert obj.full_name is None
    assert obj.phone is None


@pytest.mark.unit
def test_client_profile_update_accepts_valid_fields():
    from app.schemas.account import ClientProfileUpdate
    obj = ClientProfileUpdate(full_name="Amina Shakeel", city="Lahore")
    assert obj.full_name == "Amina Shakeel"
    assert obj.city == "Lahore"


@pytest.mark.unit
def test_client_profile_response_no_sensitive_fields():
    from app.schemas.account import ClientProfileResponse
    fields = set(ClientProfileResponse.model_fields.keys())
    sensitive = {"password", "approval_status", "rejection_reason",
                 "is_premium", "onboarding_complete"}
    leaked = fields & sensitive
    assert not leaked, f"ClientProfileResponse exposes: {leaked}"


@pytest.mark.unit
def test_client_profile_response_no_role_change_field():
    """The response schema must not have fields that could allow role escalation."""
    from app.schemas.account import ClientProfileResponse
    fields = set(ClientProfileResponse.model_fields.keys())
    # role is returned (read-only display) but must not be in the update schema
    from app.schemas.account import ClientProfileUpdate
    update_fields = set(ClientProfileUpdate.model_fields.keys())
    assert "role" not in update_fields, "ClientProfileUpdate must not allow role changes"
    assert "email" not in update_fields, "ClientProfileUpdate must not allow email changes"


# ══════════════════════════════════════════════════════════════════════════════
# Auth gate — unauthenticated
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_get_client_profile_requires_auth(client: TestClient):
    resp = client.get("/api/v1/account/client/profile")
    assert resp.status_code in (401, 403)


@pytest.mark.unit
def test_put_client_profile_requires_auth(client: TestClient):
    resp = client.put("/api/v1/account/client/profile",
                      json={"full_name": "Test User"})
    assert resp.status_code in (401, 403)


@pytest.mark.unit
def test_client_settings_reject_invalid_token(client: TestClient):
    headers = {"Authorization": "Bearer bad-token"}
    # GET
    resp = client.get("/api/v1/account/client/profile", headers=headers)
    assert resp.status_code == 401, "GET should return 401 with bad token"
    # PUT
    resp = client.put("/api/v1/account/client/profile", headers=headers,
                      json={"full_name": "X"})
    assert resp.status_code == 401, "PUT should return 401 with bad token"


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
def test_freelancer_blocked_from_get_client_profile():
    from app.routers.account import get_client_profile
    from fastapi import HTTPException
    import asyncio

    user = _freelancer_user()
    mock_sb = MagicMock()

    with pytest.raises(HTTPException) as exc:
        asyncio.run(get_client_profile(user=user, supabase=mock_sb))
    assert exc.value.status_code == 403
    mock_sb.table.assert_not_called()


@pytest.mark.unit
def test_freelancer_blocked_from_put_client_profile():
    from app.routers.account import update_client_profile
    from app.schemas.account import ClientProfileUpdate
    from fastapi import HTTPException
    import asyncio

    user = _freelancer_user()
    body = ClientProfileUpdate(full_name="Ali Hassan")
    mock_sb = MagicMock()

    with pytest.raises(HTTPException) as exc:
        asyncio.run(update_client_profile(body=body, user=user, supabase=mock_sb))
    assert exc.value.status_code == 403
    mock_sb.table.assert_not_called()


# ══════════════════════════════════════════════════════════════════════════════
# Ownership — user_id filter
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_update_filters_by_user_id():
    """
    PUT /account/client/profile must update WHERE id = user.user_id.
    A client cannot modify another user's profile by changing an ID.
    """
    from app.routers.account import update_client_profile
    from app.schemas.account import ClientProfileUpdate
    import asyncio

    user = _client_user("client-99")
    body = ClientProfileUpdate(full_name="Amina Shakeel")
    mock_sb = MagicMock()

    # Simulate the update call chain
    update_resp = MagicMock()
    update_resp.data = []
    mock_sb.table.return_value.update.return_value.eq.return_value.execute.return_value = update_resp

    # get_client_profile is called after update — mock it too
    profile_resp = MagicMock()
    profile_resp.data = {
        "id": "client-99", "email": "c@test.com", "role": "client",
        "full_name": "Amina Shakeel", "phone": None, "city": None,
        "headline": None, "bio": None,
    }
    mock_sb.table.return_value.select.return_value.eq.return_value.single.return_value.execute.return_value = profile_resp

    asyncio.run(update_client_profile(body=body, user=user, supabase=mock_sb))

    # Verify the UPDATE used the authenticated user's ID, not a frontend-supplied one
    eq_calls = [str(c) for c in mock_sb.table.return_value.update.return_value.eq.call_args_list]
    assert any("client-99" in c for c in eq_calls), "user_id filter not applied to profile update"


@pytest.mark.unit
def test_update_rejects_empty_body():
    """PUT with no updatable fields should return 422."""
    from app.routers.account import update_client_profile
    from app.schemas.account import ClientProfileUpdate
    from fastapi import HTTPException
    import asyncio

    user = _client_user()
    body = ClientProfileUpdate()   # all fields None
    mock_sb = MagicMock()

    with pytest.raises(HTTPException) as exc:
        asyncio.run(update_client_profile(body=body, user=user, supabase=mock_sb))
    assert exc.value.status_code == 422


# ══════════════════════════════════════════════════════════════════════════════
# Endpoints registered
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_get_client_profile_registered(client: TestClient):
    resp = client.get("/api/v1/account/client/profile")
    assert resp.status_code != 404


@pytest.mark.unit
def test_put_client_profile_registered(client: TestClient):
    resp = client.put("/api/v1/account/client/profile", json={"full_name": "Test"})
    assert resp.status_code != 404


# ══════════════════════════════════════════════════════════════════════════════
# Regression — existing freelancer account endpoint still works
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_freelancer_account_settings_still_requires_auth(client: TestClient):
    resp = client.put("/api/v1/account/settings", json={"visibility": "public"})
    assert resp.status_code in (401, 403)


# ══════════════════════════════════════════════════════════════════════════════
# Client registration / onboarding persistence tests
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_post_signup_request_sanitizes_and_validates():
    from app.schemas.auth import PostSignupRequest
    from pydantic import ValidationError

    req = PostSignupRequest(
        role="client",
        full_name="  Amina Shakeel  ",
        phone="  +92 300 1234567  ",
        client_type="Organization",
        organization_name="  CUI Software Society  ",
        bio="  We need web apps.  ",
        preferred_categories=[" Web Development ", "Web Development", "Data & AI"],
    )
    assert req.full_name == "Amina Shakeel"
    assert req.phone == "+92 300 1234567"
    assert req.client_type == "Organization"
    assert req.organization_name == "CUI Software Society"
    assert req.bio == "We need web apps."
    assert req.preferred_categories == ["Web Development", "Data & AI"]

    with pytest.raises(ValidationError):
        PostSignupRequest(role="client", full_name="Test", client_type="InvalidType")


@pytest.mark.unit
def test_complete_registration_inserts_client_fields():
    from app.routers.auth import complete_registration
    from app.schemas.auth import PostSignupRequest
    import asyncio

    user = _client_user("client-new")
    body = PostSignupRequest(
        role="client",
        full_name="Amina Shakeel",
        phone="+92 300 0000000",
        client_type="Organization",
        organization_name="CUI Lab",
        bio="Looking for student developers.",
        preferred_categories=["Web Development", "Data & AI"],
    )
    mock_sb = MagicMock()
    empty_resp = MagicMock()
    empty_resp.data = []
    mock_sb.table.return_value.select.return_value.eq.return_value.execute.return_value = empty_resp

    asyncio.run(complete_registration(request=body, user=user, supabase=mock_sb))

    insert_call = mock_sb.table.return_value.insert.call_args[0][0]
    assert insert_call["id"] == "client-new"
    assert insert_call["role"] == "client"
    assert insert_call["client_type"] == "Organization"
    assert insert_call["organization_name"] == "CUI Lab"
    assert insert_call["bio"] == "Looking for student developers."
    assert insert_call["preferred_categories"] == ["Web Development", "Data & AI"]


@pytest.mark.unit
def test_complete_registration_does_not_overwrite_with_nulls():
    from app.routers.auth import complete_registration
    from app.schemas.auth import PostSignupRequest
    import asyncio

    user = _client_user("client-existing")
    body = PostSignupRequest(
        role="client",
        full_name="Amina Shakeel",
        phone=None,
        client_type=None,
        organization_name=None,
        bio=None,
        preferred_categories=None,
    )
    mock_sb = MagicMock()
    existing_resp = MagicMock()
    existing_resp.data = [{"id": "client-existing", "full_name": "Amina Shakeel"}]
    mock_sb.table.return_value.select.return_value.eq.return_value.execute.return_value = existing_resp

    asyncio.run(complete_registration(request=body, user=user, supabase=mock_sb))

    update_call = mock_sb.table.return_value.update.call_args[0][0]
    assert "phone" not in update_call
    assert "client_type" not in update_call
    assert "organization_name" not in update_call
    assert "bio" not in update_call
    assert "preferred_categories" not in update_call


@pytest.mark.unit
def test_client_email_validation_allows_any_provider(client: TestClient):
    """Clients can register with Gmail/Outlook/any valid email; freelancers still require COMSATS."""
    c_resp = client.post(
        "/api/v1/auth/validate-registration",
        json={"email": "external.client@gmail.com", "role": "client"},
    )
    assert c_resp.status_code == 200
    assert c_resp.json()["valid"] is True

    f_resp = client.post(
        "/api/v1/auth/validate-registration",
        json={"email": "student@gmail.com", "role": "freelancer"},
    )
    assert f_resp.status_code == 200
    assert f_resp.json()["valid"] is False


# ══════════════════════════════════════════════════════════════════════════════
# Role security, freelancer regression, and optional-field clearing tests
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.unit
def test_invalid_or_mismatched_profile_role_rejected():
    from app.routers.auth import complete_registration
    from app.schemas.auth import PostSignupRequest
    from fastapi import HTTPException
    from pydantic import ValidationError
    import asyncio

    # Invalid role rejected by schema
    with pytest.raises(ValidationError):
        PostSignupRequest(role="admin", full_name="Bad Actor")

    # Client cannot submit role='freelancer'
    client_user = _client_user("client-01")
    mock_sb = MagicMock()
    with pytest.raises(HTTPException) as exc1:
        asyncio.run(complete_registration(
            request=PostSignupRequest(role="freelancer", full_name="Client User"),
            user=client_user,
            supabase=mock_sb,
        ))
    assert exc1.value.status_code == 403

    # Freelancer cannot submit role='client'
    fl_user = _freelancer_user()
    with pytest.raises(HTTPException) as exc2:
        asyncio.run(complete_registration(
            request=PostSignupRequest(role="client", full_name="Freelancer User"),
            user=fl_user,
            supabase=mock_sb,
        ))
    assert exc2.value.status_code == 403


@pytest.mark.unit
def test_complete_registration_inserts_freelancer_fields():
    from app.routers.auth import complete_registration
    from app.schemas.auth import PostSignupRequest
    import asyncio

    user = _freelancer_user()
    body = PostSignupRequest(role="freelancer", full_name="Ali Raza", phone="+92 300 1112223")
    mock_sb = MagicMock()
    empty_resp = MagicMock()
    empty_resp.data = []
    mock_sb.table.return_value.select.return_value.eq.return_value.execute.return_value = empty_resp

    asyncio.run(complete_registration(request=body, user=user, supabase=mock_sb))

    insert_calls = [c[0][0] for c in mock_sb.table.return_value.insert.call_args_list]
    assert any(c.get("id") == "fl-01" and c.get("role") == "freelancer" for c in insert_calls)
    assert any(c.get("user_id") == "fl-01" and c.get("approval_status") == "pending" for c in insert_calls)


@pytest.mark.unit
def test_update_omitted_fields_do_not_overwrite_existing_data():
    from app.routers.account import update_client_profile
    from app.schemas.account import ClientProfileUpdate
    import asyncio

    user = _client_user("client-77")
    body = ClientProfileUpdate(headline="  Lead Researcher  ")
    mock_sb = MagicMock()
    profile_resp = MagicMock()
    profile_resp.data = {
        "id": "client-77", "email": "c@test.com", "role": "client",
        "full_name": "Amina Shakeel", "phone": "+92 300 1234567",
        "city": "Lahore", "headline": "Lead Researcher", "bio": "Existing bio",
        "client_type": "Organization", "organization_name": "CUI Lab",
        "preferred_categories": ["Data & AI"],
    }
    mock_sb.table.return_value.select.return_value.eq.return_value.single.return_value.execute.return_value = profile_resp

    asyncio.run(update_client_profile(body=body, user=user, supabase=mock_sb))

    update_payload = mock_sb.table.return_value.update.call_args[0][0]
    assert update_payload == {"headline": "Lead Researcher"}


@pytest.mark.unit
def test_update_clears_optional_fields_and_categories():
    from app.routers.account import update_client_profile
    from app.schemas.account import ClientProfileUpdate
    import asyncio

    user = _client_user("client-88")
    body = ClientProfileUpdate(
        client_type="Individual",
        organization_name="",
        phone=None,
        city="   ",
        headline="",
        bio=None,
        preferred_categories=[],
    )
    mock_sb = MagicMock()
    profile_resp = MagicMock()
    profile_resp.data = {
        "id": "client-88", "email": "c@test.com", "role": "client",
        "full_name": "Amina Shakeel", "phone": None, "city": None,
        "headline": None, "bio": None, "client_type": "Individual",
        "organization_name": None, "preferred_categories": [],
    }
    mock_sb.table.return_value.select.return_value.eq.return_value.single.return_value.execute.return_value = profile_resp

    asyncio.run(update_client_profile(body=body, user=user, supabase=mock_sb))

    update_payload = mock_sb.table.return_value.update.call_args[0][0]
    assert update_payload == {
        "client_type": "Individual",
        "organization_name": None,
        "phone": None,
        "city": None,
        "headline": None,
        "bio": None,
        "preferred_categories": [],
    }


@pytest.mark.unit
def test_client_profile_update_validation_and_normalization():
    from app.schemas.account import ClientProfileUpdate
    from pydantic import ValidationError

    obj = ClientProfileUpdate(
        full_name="  Amina Shakeel  ",
        preferred_categories=[" Web Development ", "   ", "Web Development", "Data & AI"],
    )
    assert obj.full_name == "Amina Shakeel"
    assert obj.preferred_categories == ["Web Development", "Data & AI"]

    with pytest.raises(ValidationError):
        ClientProfileUpdate(full_name="   ")

    with pytest.raises(ValidationError):
        ClientProfileUpdate(client_type="Enterprise")
