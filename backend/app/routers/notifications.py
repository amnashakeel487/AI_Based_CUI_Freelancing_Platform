"""
Notification endpoints — read/mark-read for all authenticated users.

The existing endpoints used require_approved_freelancer which blocked client
callers entirely. The correct gate is simpler: any authenticated user can read
and update THEIR OWN notifications. Ownership is enforced by filtering on
user_id = user.user_id — the same row is never accessible to another user.

ROUTE ORDER:
  POST /read-all must come before POST /{notification_id}/read to prevent
  "read-all" being captured as a notification_id parameter.
"""
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from supabase import Client

from app.db import get_supabase
from app.deps import CurrentUser, get_current_user
from app.schemas.notification import NotificationItem, MarkReadResponse

router = APIRouter(prefix="/notifications", tags=["Notifications"])


@router.get("/", response_model=List[NotificationItem])
async def list_notifications(
    unread_only: Optional[bool] = Query(None, alias="unread"),
    user: CurrentUser = Depends(get_current_user),   # any authenticated user
    supabase: Client = Depends(get_supabase),
):
    """
    Return notifications for the current user, newest first.
    Works for both freelancers and clients.
    Ownership enforced: user_id = user.user_id.
    """
    query = (
        supabase.table("notifications")
        .select("*")
        .eq("user_id", user.user_id)      # ownership — never trusts request body
        .order("created_at", desc=True)
        .limit(100)
    )
    if unread_only:
        query = query.eq("read", False)
    resp = query.execute()
    return resp.data or []


# ── read-all MUST come before /{notification_id}/read ──────────────────────────

@router.post("/read-all", response_model=MarkReadResponse)
async def mark_all_read(
    user: CurrentUser = Depends(get_current_user),
    supabase: Client = Depends(get_supabase),
):
    """
    Mark all unread notifications as read.
    Only updates rows where user_id = user.user_id — cannot affect other users.
    """
    supabase.table("notifications").update({"read": True}).eq(
        "user_id", user.user_id
    ).eq("read", False).execute()
    return MarkReadResponse(id="all", read=True)


@router.post("/{notification_id}/read", response_model=MarkReadResponse)
async def mark_notification_read(
    notification_id: str,
    user: CurrentUser = Depends(get_current_user),
    supabase: Client = Depends(get_supabase),
):
    """
    Mark a single notification as read.
    Ownership enforced: .eq("user_id", user.user_id) ensures a user cannot
    mark another user's notification as read.
    """
    resp = (
        supabase.table("notifications")
        .update({"read": True})
        .eq("id", notification_id)
        .eq("user_id", user.user_id)      # ownership check
        .execute()
    )
    if not resp.data:
        raise HTTPException(
            status_code=404,
            detail="Notification not found or access denied.",
        )
    return MarkReadResponse(id=notification_id, read=True)
