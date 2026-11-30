"""Tests for authentication endpoints and dependencies."""
import pytest
from fastapi.testclient import TestClient
from jose import jwt


@pytest.mark.unit
def test_email_validation_valid_domain(client: TestClient):
    """Test email validation with valid COMSATS domain."""
    response = client.post(
        "/api/v1/auth/validate-registration",
        json={"email": "student@cuilahore.edu.pk"},
    )
    
    assert response.status_code == 200
    data = response.json()
    
    assert data["valid"] is True
    assert "Email domain is valid" in data["message"]
    assert "cuilahore.edu.pk" in data["allowed_domains"]


@pytest.mark.unit
def test_email_validation_invalid_domain(client: TestClient):
    """Test email validation with non-COMSATS domain."""
    response = client.post(
        "/api/v1/auth/validate-registration",
        json={"email": "student@gmail.com"},
    )
    
    assert response.status_code == 200
    data = response.json()
    
    assert data["valid"] is False
    assert "Only COMSATS email addresses are allowed" in data["message"]
    assert "allowed_domains" in data


@pytest.mark.unit
def test_email_validation_another_valid_domain(client: TestClient):
    """Test email validation with another valid COMSATS domain."""
    response = client.post(
        "/api/v1/auth/validate-registration",
        json={"email": "faculty@comsats.edu.pk"},
    )
    
    assert response.status_code == 200
    data = response.json()
    
    assert data["valid"] is True


@pytest.mark.unit
def test_email_validation_invalid_email_format(client: TestClient):
    """Test email validation with invalid email format."""
    response = client.post(
        "/api/v1/auth/validate-registration",
        json={"email": "not-an-email"},
    )
    
    # Should return 422 Unprocessable Entity for invalid format
    assert response.status_code == 422


@pytest.mark.unit
def test_me_endpoint_without_auth(client: TestClient):
    """Test /me endpoint without authentication token returns 4xx."""
    response = client.get("/api/v1/auth/me")
    # FastAPI HTTPBearer returns 403 or 401 depending on version; either is correct
    assert response.status_code in (401, 403)


@pytest.mark.unit
def test_me_endpoint_with_invalid_token(client: TestClient):
    """Test /me endpoint with invalid JWT token."""
    response = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": "Bearer invalid-token-here"},
    )
    
    # Should return 401 Unauthorized
    assert response.status_code == 401
    data = response.json()
    assert "Invalid authentication token" in data["detail"]


@pytest.mark.unit
def test_jwt_token_creation(test_jwt_secret: str, sample_user_id: str, sample_email: str):
    """Test JWT token creation for testing purposes."""
    # Create a test token
    payload = {
        "sub": sample_user_id,
        "email": sample_email,
        "role": "authenticated",
    }
    
    token = jwt.encode(payload, test_jwt_secret, algorithm="HS256")
    
    # Verify we can decode it
    decoded = jwt.decode(token, test_jwt_secret, algorithms=["HS256"])
    
    assert decoded["sub"] == sample_user_id
    assert decoded["email"] == sample_email


@pytest.mark.unit
def test_cors_headers(client: TestClient):
    """Test that CORS headers are set correctly."""
    response = client.options(
        "/api/v1/auth/validate-registration",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "POST",
        },
    )
    
    # Should have CORS headers
    assert "access-control-allow-origin" in response.headers
    assert response.headers["access-control-allow-origin"] == "http://localhost:5173"


# ══════════════════════════════════════════════════════════════════════════════
# get_current_user() role auto-creation & authoritative profile role tests
# ══════════════════════════════════════════════════════════════════════════════

def _mock_auth_supabase(user_id: str, email: str, user_metadata: dict, existing_profile=None, fp_data=None):
    from unittest.mock import MagicMock

    mock_sb = MagicMock()
    auth_user = MagicMock()
    auth_user.id = user_id
    auth_user.email = email
    auth_user.user_metadata = user_metadata
    auth_resp = MagicMock()
    auth_resp.user = auth_user
    mock_sb.auth.get_user.return_value = auth_resp

    profiles_tbl = MagicMock()
    fl_tbl = MagicMock()

    p_select_resp = MagicMock()
    p_select_resp.data = existing_profile if existing_profile is not None else []
    profiles_tbl.select.return_value.eq.return_value.execute.return_value = p_select_resp

    fp_select_resp = MagicMock()
    fp_select_resp.data = fp_data if fp_data is not None else []
    fl_tbl.select.return_value.eq.return_value.execute.return_value = fp_select_resp
    fl_tbl.insert.side_effect = lambda row: setattr(
        fp_select_resp,
        "data",
        [{"approval_status": row["approval_status"], "onboarding_complete": row["onboarding_complete"]}],
    ) or MagicMock()

    def _table(name: str):
        if name == "profiles":
            return profiles_tbl
        if name == "freelancer_profiles":
            return fl_tbl
        return MagicMock()

    mock_sb.table.side_effect = _table
    return mock_sb, profiles_tbl, fl_tbl


@pytest.mark.unit
def test_get_current_user_auto_creates_client_role():
    import asyncio
    from fastapi.security import HTTPAuthorizationCredentials
    from app.deps import get_current_user, invalidate_user_cache

    invalidate_user_cache()
    mock_sb, profiles_tbl, fl_tbl = _mock_auth_supabase(
        "uid-client-1", "client@gmail.com", {"role": "client", "full_name": "Client One"}
    )
    creds = HTTPAuthorizationCredentials(scheme="Bearer", credentials="tok-client-1")

    user = asyncio.run(get_current_user(credentials=creds, supabase=mock_sb))

    assert user.role == "client"
    assert user.approval_status == "approved"
    assert user.onboarding_complete is True
    mock_sb.auth.admin.get_user_by_id.assert_not_called()
    insert_row = profiles_tbl.insert.call_args[0][0]
    assert insert_row["role"] == "client"
    fl_tbl.insert.assert_not_called()


@pytest.mark.unit
def test_get_current_user_auto_creates_freelancer_role():
    import asyncio
    from fastapi.security import HTTPAuthorizationCredentials
    from app.deps import get_current_user, invalidate_user_cache

    invalidate_user_cache()
    mock_sb, profiles_tbl, fl_tbl = _mock_auth_supabase(
        "uid-fl-1", "s@cuilahore.edu.pk", {"role": "freelancer", "full_name": "Student One"}
    )
    creds = HTTPAuthorizationCredentials(scheme="Bearer", credentials="tok-fl-1")

    user = asyncio.run(get_current_user(credentials=creds, supabase=mock_sb))

    assert user.role == "freelancer"
    assert user.approval_status == "pending"
    assert user.onboarding_complete is False
    mock_sb.auth.admin.get_user_by_id.assert_not_called()
    assert profiles_tbl.insert.call_args[0][0]["role"] == "freelancer"
    assert fl_tbl.insert.call_args[0][0]["approval_status"] == "pending"


@pytest.mark.unit
def test_get_current_user_missing_role_metadata_rejected():
    import asyncio
    from fastapi import HTTPException
    from fastapi.security import HTTPAuthorizationCredentials
    from app.deps import get_current_user, invalidate_user_cache

    invalidate_user_cache()
    mock_sb, profiles_tbl, _ = _mock_auth_supabase(
        "uid-norole", "x@gmail.com", {"full_name": "No Role"}
    )
    creds = HTTPAuthorizationCredentials(scheme="Bearer", credentials="tok-norole")

    with pytest.raises(HTTPException) as exc:
        asyncio.run(get_current_user(credentials=creds, supabase=mock_sb))
    assert exc.value.status_code == 403
    profiles_tbl.insert.assert_not_called()


@pytest.mark.unit
def test_get_current_user_invalid_role_metadata_rejected():
    import asyncio
    from fastapi import HTTPException
    from fastapi.security import HTTPAuthorizationCredentials
    from app.deps import get_current_user, invalidate_user_cache

    invalidate_user_cache()
    mock_sb, profiles_tbl, _ = _mock_auth_supabase(
        "uid-admin-meta", "x@gmail.com", {"role": "admin", "full_name": "Bad Actor"}
    )
    creds = HTTPAuthorizationCredentials(scheme="Bearer", credentials="tok-admin-meta")

    with pytest.raises(HTTPException) as exc:
        asyncio.run(get_current_user(credentials=creds, supabase=mock_sb))
    assert exc.value.status_code == 403
    profiles_tbl.insert.assert_not_called()


@pytest.mark.unit
def test_get_current_user_existing_profile_role_authoritative():
    import asyncio
    from fastapi.security import HTTPAuthorizationCredentials
    from app.deps import get_current_user, invalidate_user_cache

    invalidate_user_cache()
    mock_sb, profiles_tbl, _ = _mock_auth_supabase(
        "uid-existing",
        "client@gmail.com",
        {"role": "admin"},
        existing_profile=[{"id": "uid-existing", "email": "client@gmail.com", "role": "client"}],
    )
    creds = HTTPAuthorizationCredentials(scheme="Bearer", credentials="tok-existing")

    user = asyncio.run(get_current_user(credentials=creds, supabase=mock_sb))

    assert user.role == "client"
    profiles_tbl.insert.assert_not_called()
