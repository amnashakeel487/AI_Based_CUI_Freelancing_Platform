"""Authentication routes."""
import logging

from fastapi import APIRouter, Depends, HTTPException, status
from supabase import Client

from app.db import get_supabase
from app.deps import CurrentUser, get_current_user
from app.config import get_settings
from app.schemas.auth import (
    EmailValidationRequest,
    EmailValidationResponse,
    PostSignupRequest,
    UserProfile,
)

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.get("/me", response_model=UserProfile)
async def get_current_user_profile(
    user: CurrentUser = Depends(get_current_user),
    supabase: Client = Depends(get_supabase),
) -> UserProfile:
    """
    Get current authenticated user's profile.
    
    Returns complete profile information including role, approval status,
    and onboarding completion for routing logic on the frontend.
    """
    logger.info(f"Loading profile for user {user.user_id}, role={user.role}")
    
    # Load full profile
    profile_response = (
        supabase.table("profiles")
        .select("*")
        .eq("id", user.user_id)
        .single()
        .execute()
    )

    if not profile_response.data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Profile not found",
        )

    profile_data = profile_response.data

    # Load freelancer-specific data if applicable
    if user.role == "freelancer":
        freelancer_response = (
            supabase.table("freelancer_profiles")
            .select("approval_status, onboarding_complete, avg_rating, profile_completion")
            .eq("user_id", user.user_id)
            .single()
            .execute()
        )

        if freelancer_response.data:
            # Explicitly set freelancer fields - ensure they're never None
            profile_data["approval_status"] = freelancer_response.data.get("approval_status", "pending")
            profile_data["onboarding_complete"] = freelancer_response.data.get("onboarding_complete", False)
            profile_data["avg_rating"] = freelancer_response.data.get("avg_rating", 0.0)
            profile_data["profile_completion"] = freelancer_response.data.get("profile_completion", 0)
            
            logger.info(
                f"Freelancer profile loaded: approval={profile_data['approval_status']}, "
                f"onboarding_complete={profile_data['onboarding_complete']}, "
                f"completion={profile_data['profile_completion']}%"
            )
        else:
            # Freelancer profile row missing - set defaults
            logger.warning(f"No freelancer_profiles row found for user {user.user_id}")
            profile_data["approval_status"] = "pending"
            profile_data["onboarding_complete"] = False
            profile_data["avg_rating"] = 0.0
            profile_data["profile_completion"] = 0

    elif user.role == "client":
        # Clients have no separate profile table. They are considered onboarded
        # once they have a profiles row (created by register-complete).
        # approval is not required for clients.
        profile_data.setdefault("onboarding_complete", True)
        profile_data.setdefault("approval_status", "approved")

    return UserProfile(**profile_data)


@router.post("/validate-registration", response_model=EmailValidationResponse)
async def validate_registration_email(
    request: EmailValidationRequest,
) -> EmailValidationResponse:
    """
    Validate email domain before registration.
    
    Checks if the provided email belongs to an allowed domain
    (COMSATS-related domains configured in backend).
    
    This endpoint is called BEFORE the user clicks "Create account"
    to provide immediate feedback.
    """
    settings = get_settings()
    allowed_domains = settings.allowed_domains_list

    # Clients may register with any valid email provider (Gmail, Outlook, institutional, etc.)
    if (request.role or "freelancer").lower() == "client":
        return EmailValidationResponse(
            valid=True,
            message="Email address is valid",
            allowed_domains=allowed_domains,
        )

    email_domain = request.email.split("@")[1].lower()

    # Check if email domain is in allowed list
    is_valid = email_domain in allowed_domains

    if is_valid:
        return EmailValidationResponse(
            valid=True,
            message="Email domain is valid",
            allowed_domains=allowed_domains,
        )
    else:
        return EmailValidationResponse(
            valid=False,
            message=f"Only COMSATS email addresses are allowed. Please use an email from: {', '.join(allowed_domains)}",
            allowed_domains=allowed_domains,
        )


@router.post("/register-complete", status_code=201)
async def complete_registration(
    request: PostSignupRequest,
    user: CurrentUser = Depends(get_current_user),
    supabase: Client = Depends(get_supabase),
):
    """
    Create profile rows after Supabase Auth signup.

    Called once after the user verifies their email and the session is active.
    Creates the `profiles` row and (for freelancers) the `freelancer_profiles` row.
    Idempotent: safe to call again if a previous attempt failed.
    """
    # Never trust a frontend-supplied role: verify against the authenticated user's trusted role
    trusted_role = (user.role or "").strip().lower()
    if trusted_role not in ("freelancer", "client"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Authenticated user does not have a valid registration role.",
        )
    if request.role != trusted_role:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Role mismatch with authenticated user.",
        )

    # Check profile doesn't already exist
    existing = (
        supabase.table("profiles")
        .select("id, full_name, phone, client_type, organization_name, bio, preferred_categories")
        .eq("id", user.user_id)
        .execute()
    )
    if not existing.data:
        insert_row = {
            "id": user.user_id,
            "role": trusted_role,
            "full_name": request.full_name,
            "email": user.email,
            "phone": request.phone,
        }
        if request.client_type is not None:
            insert_row["client_type"] = request.client_type
        if request.organization_name is not None:
            insert_row["organization_name"] = request.organization_name
        if request.bio is not None:
            insert_row["bio"] = request.bio
        if request.preferred_categories is not None:
            insert_row["preferred_categories"] = request.preferred_categories

        supabase.table("profiles").insert(insert_row).execute()
    else:
        # Profile exists — only update non-empty fields so existing data is never overwritten with blanks
        updates = {}
        if request.full_name:
            updates["full_name"] = request.full_name
        if request.phone:
            updates["phone"] = request.phone
        if request.client_type is not None:
            updates["client_type"] = request.client_type
        if request.organization_name is not None:
            updates["organization_name"] = request.organization_name
        if request.bio is not None:
            updates["bio"] = request.bio
        if request.preferred_categories is not None:
            updates["preferred_categories"] = request.preferred_categories

        if updates:
            supabase.table("profiles").update(updates).eq("id", user.user_id).execute()

    # For freelancers, also create freelancer_profiles row
    if trusted_role == "freelancer":
        existing_fl = (
            supabase.table("freelancer_profiles")
            .select("user_id")
            .eq("user_id", user.user_id)
            .execute()
        )
        if not existing_fl.data:
            supabase.table("freelancer_profiles").insert({
                "user_id": user.user_id,
                "approval_status": "pending",
                "onboarding_complete": False,
                "profile_completion": 0,
            }).execute()

    return {"detail": "Profile created successfully"}


# ─── DEV ONLY: Quick approve endpoint ─────────────────────────────────────────
# TODO: Remove this before production! This is only for development/testing.

@router.post("/dev/approve-user")
async def dev_approve_user(
    email: str,
    supabase: Client = Depends(get_supabase),
) -> dict:
    """
    **DEVELOPMENT ONLY** - Approve a pending freelancer account.
    
    This endpoint bypasses admin approval for testing purposes.
    Remove this before deploying to production!
    
    Args:
        email: Email of the user to approve
    
    Returns:
        Success message with user details
    """
    # Find user by email in profiles table
    profile_response = (
        supabase.table("profiles")
        .select("*")
        .eq("email", email)
        .single()
        .execute()
    )
    
    if not profile_response.data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"User with email {email} not found",
        )
    
    profile_data = profile_response.data
    user_id = profile_data["id"]
    role = profile_data.get("role")
    
    # Only update approval for freelancers (clients are auto-approved)
    if role == "freelancer":
        # Update freelancer_profiles approval_status to "approved"
        supabase.table("freelancer_profiles").update({
            "approval_status": "approved"
        }).eq("user_id", user_id).execute()
        
        logger.info(f"DEV: Approved freelancer {email} (ID: {user_id})")
        
        return {
            "message": "Freelancer approved successfully",
            "user_id": user_id,
            "email": email,
            "role": role,
            "is_approved": True,
            "approval_status": "approved",
        }
    else:
        # Client accounts don't need approval
        return {
            "message": "Client accounts are automatically approved",
            "user_id": user_id,
            "email": email,
            "role": role,
            "is_approved": True,
            "approval_status": "approved",
        }
