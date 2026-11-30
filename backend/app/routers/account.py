"""Account settings endpoints."""
from fastapi import APIRouter, Depends, HTTPException
from supabase import Client

from app.db import get_supabase
from app.deps import CurrentUser, get_current_user, require_approved_freelancer
from app.schemas.account import AccountSettingsUpdate, ClientProfileUpdate, ClientProfileResponse
from app.routers.freelancer_profile import get_freelancer_profile
from app.schemas.profile import FreelancerProfileResponse

router = APIRouter(prefix="/account", tags=["Account"])


@router.put("/settings", response_model=FreelancerProfileResponse)
async def update_account_settings(
    body: AccountSettingsUpdate,
    user: CurrentUser = Depends(require_approved_freelancer),
    supabase: Client = Depends(get_supabase),
):
    """
    Update account settings (visibility, notification preferences).

    Visibility and notification preferences are stored on the freelancer_profiles
    table as JSON-compatible fields. For now we store them in budget_pref/work_mode
    columns since dedicated columns haven't been added yet. A proper migration
    can add dedicated columns later.
    """
    # Build updates from the request body
    updates = body.model_dump(exclude_unset=True)
    if not updates:
        raise HTTPException(
            status_code=422,
            detail="No settings to update.",
        )

    # Map notification preferences into a JSON stored in budget_pref
    # (This is a temporary approach; add proper columns in a migration later)
    fl_updates = {}
    if "visibility" in updates:
        fl_updates["work_mode"] = updates["visibility"]  # temporary mapping
    if any(k.startswith("notify_") for k in updates):
        fl_updates["budget_pref"] = ",".join(
            k.replace("notify_", "") for k, v in updates.items()
            if k.startswith("notify_") and v
        ) or None

    if fl_updates:
        supabase.table("freelancer_profiles").update(fl_updates).eq(
            "user_id", user.user_id
        ).execute()

    # Return updated profile
    return await get_freelancer_profile(user=user, supabase=supabase)


# ── Client profile settings ───────────────────────────────────────────────────

@router.get("/client/profile", response_model=ClientProfileResponse)
async def get_client_profile(
    user: CurrentUser = Depends(get_current_user),
    supabase: Client = Depends(get_supabase),
) -> ClientProfileResponse:
    """
    Return the authenticated client's editable profile fields.
    Security: role == 'client' enforced; profile filtered by id = user.user_id.
    """
    if user.role != "client":
        raise HTTPException(status_code=403, detail="Only clients can access client settings.")

    resp = (
        supabase.table("profiles")
        .select(
            "id, email, role, full_name, phone, city, headline, bio, "
            "client_type, organization_name, preferred_categories"
        )
        .eq("id", user.user_id)
        .single()
        .execute()
    )
    if not resp.data:
        raise HTTPException(status_code=404, detail="Profile not found.")
    return ClientProfileResponse(**resp.data)


@router.put("/client/profile", response_model=ClientProfileResponse)
async def update_client_profile(
    body: ClientProfileUpdate,
    user: CurrentUser = Depends(get_current_user),
    supabase: Client = Depends(get_supabase),
) -> ClientProfileResponse:
    """
    Update the authenticated client's profile fields.

    Security:
    - Only clients may call this endpoint.
    - Update is filtered by id = user.user_id — the frontend never supplies a user ID.
    - Clients cannot change their role, email, or approval status.
    """
    if user.role != "client":
        raise HTTPException(status_code=403, detail="Only clients can update client settings.")

    # Only include fields explicitly sent by the client; allow explicit null/empty
    # (normalized to None / [] by ClientProfileUpdate) to clear optional fields.
    updates = body.model_dump(exclude_unset=True)
    if not updates:
        raise HTTPException(status_code=422, detail="No fields to update.")

    supabase.table("profiles").update(updates).eq("id", user.user_id).execute()

    return await get_client_profile(user=user, supabase=supabase)
