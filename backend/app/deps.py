"""Authentication and authorization dependencies."""
import hashlib
import logging
import time
from typing import Optional

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from supabase import Client

from app.db import get_supabase

logger = logging.getLogger(__name__)
security = HTTPBearer()

# ── Auth cache ─────────────────────────────────────────────────────────────────
# Verifying a token + loading the profile costs 3 sequential Supabase (Tokyo)
# round-trips (~1.1s from Pakistan). With 5+ API calls per page that made
# every navigation take 15-30s. Cache the resolved CurrentUser per token for
# a short TTL so repeated requests within a session are instant.
_USER_CACHE_TTL = 120  # seconds
_user_cache: dict = {}  # token-hash -> (expires_at, CurrentUser)


def _cache_key(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def invalidate_user_cache(user_id: str = None):
    """Drop cached auth entries (all, or those for a given user_id)."""
    if user_id is None:
        _user_cache.clear()
        return
    for k in [k for k, (_, u) in _user_cache.items() if u.user_id == user_id]:
        _user_cache.pop(k, None)


class CurrentUser:
    def __init__(self, user_id, email, role=None, approval_status=None, onboarding_complete=None):
        self.user_id = user_id
        self.email = email
        self.role = role
        self.approval_status = approval_status
        self.onboarding_complete = onboarding_complete

    @property
    def is_approved_freelancer(self):
        return self.role == "freelancer" and self.approval_status == "approved"

    @property
    def is_pending_freelancer(self):
        return self.role == "freelancer" and self.approval_status == "pending"

    @property
    def is_client(self):
        return self.role == "client"

    @property
    def is_admin(self):
        return self.role == "admin"


async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    supabase: Client = Depends(get_supabase),
) -> CurrentUser:
    token = credentials.credentials

    # ── Cache hit: skip the 3 sequential Supabase round-trips entirely ──
    key = _cache_key(token)
    hit = _user_cache.get(key)
    if hit and hit[0] > time.time():
        return hit[1]
    if hit is not None:
        _user_cache.pop(key, None)  # expired

    # Use Supabase to verify the token — avoids all JWT library issues
    try:
        auth_resp = supabase.auth.get_user(token)
        if not auth_resp or not auth_resp.user:
            raise HTTPException(status.HTTP_401_UNAUTHORIZED, detail="Invalid token")
        user_id = auth_resp.user.id
        email   = auth_resp.user.email or ""
        auth_meta = getattr(auth_resp.user, "user_metadata", None)
        if not isinstance(auth_meta, dict):
            auth_meta = {}
    except Exception as e:
        logger.error("Token verification failed: %s", e)
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, detail="Invalid authentication token")

    # Load profile
    try:
        p_resp = supabase.table("profiles").select("id,email,role").eq("id", user_id).execute()
        p_data = p_resp.data if p_resp and p_resp.data else []

        # Auto-create profile if missing (handles incomplete registration)
        if not p_data:
            # Reuse user_metadata returned by get_user(token); only fall back to admin lookup if absent
            meta = auth_meta
            if not meta:
                try:
                    auth_user = supabase.auth.admin.get_user_by_id(user_id)
                    meta = getattr(auth_user.user, "user_metadata", None) or {}
                except Exception as e:
                    logger.error("Admin metadata lookup failed for user %s: %s", user_id, e)
                    raise HTTPException(
                        status.HTTP_503_SERVICE_UNAVAILABLE,
                        detail="Unable to load user metadata for profile initialization.",
                    )

            raw_role = meta.get("role")
            role = str(raw_role).strip().lower() if raw_role is not None else ""
            if role not in ("freelancer", "client"):
                raise HTTPException(
                    status.HTTP_403_FORBIDDEN,
                    detail="User account is missing a valid registration role.",
                )
            full_name = meta.get("full_name") or email
            
            # Create profile row
            supabase.table("profiles").insert({
                "id": user_id,
                "role": role,
                "full_name": full_name,
                "email": email,
            }).execute()
            
            # Create freelancer_profiles row if freelancer
            if role == "freelancer":
                supabase.table("freelancer_profiles").insert({
                    "user_id": user_id,
                    "approval_status": "pending",
                    "onboarding_complete": False,
                }).execute()
            
            p_data = [{"id": user_id, "email": email, "role": role}]
            logger.info("Auto-created profile for user %s with role %s", user_id, role)

        profile = p_data[0]
        role = profile.get("role")
        approval_status = onboarding_complete = None

        if role == "freelancer":
            fp_resp = supabase.table("freelancer_profiles").select("approval_status,onboarding_complete").eq("user_id", user_id).execute()
            fp_data = fp_resp.data if fp_resp and fp_resp.data else []
            if fp_data:
                approval_status     = fp_data[0].get("approval_status")
                onboarding_complete = fp_data[0].get("onboarding_complete")
        elif role == "client":
            # Clients don't require admin approval or a separate onboarding gate.
            approval_status     = "approved"
            onboarding_complete = True

        user = CurrentUser(
            user_id=user_id,
            email=email or profile.get("email", ""),
            role=role,
            approval_status=approval_status,
            onboarding_complete=onboarding_complete,
        )
        _user_cache[key] = (time.time() + _USER_CACHE_TTL, user)
        return user

    except HTTPException:
        raise
    except Exception as e:
        logger.error("Profile load error: %s", e)
        raise HTTPException(status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))


def require_role(allowed_roles: list[str]):
    def checker(user: CurrentUser = Depends(get_current_user)) -> CurrentUser:
        if user.role not in allowed_roles:
            raise HTTPException(status.HTTP_403_FORBIDDEN, detail=f"Required: {', '.join(allowed_roles)}")
        return user
    return checker


def require_approved_freelancer(user: CurrentUser = Depends(get_current_user)) -> CurrentUser:
    if not user.is_approved_freelancer:
        if user.is_pending_freelancer:
            raise HTTPException(status.HTTP_403_FORBIDDEN, detail="Your account is pending approval.")
        raise HTTPException(status.HTTP_403_FORBIDDEN, detail="Only approved freelancers can access this.")
    return user
