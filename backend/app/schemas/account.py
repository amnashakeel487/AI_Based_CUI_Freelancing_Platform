"""Pydantic schemas for account/settings endpoints."""
from typing import Optional
from pydantic import BaseModel


class AccountSettingsUpdate(BaseModel):
    """Update account settings (visibility, notification preferences)."""
    visibility: Optional[str] = None  # public | clients | private
    notify_proposals: Optional[bool] = None
    notify_messages: Optional[bool] = None
    notify_projects: Optional[bool] = None
    notify_news: Optional[bool] = None


class ClientProfileUpdate(BaseModel):
    """Fields a client can update on their profiles row."""
    full_name: Optional[str] = None
    phone: Optional[str] = None
    city: Optional[str] = None
    headline: Optional[str] = None
    bio: Optional[str] = None

    class Config:
        from_attributes = True


class ClientProfileResponse(BaseModel):
    """Public profile fields returned to the client after update."""
    id: str
    email: str
    role: str
    full_name: str
    phone: Optional[str] = None
    city: Optional[str] = None
    headline: Optional[str] = None
    bio: Optional[str] = None

    class Config:
        from_attributes = True
