"""Pydantic schemas for account/settings endpoints."""
from typing import List, Optional
from pydantic import BaseModel, field_validator

from app.schemas.auth import VALID_CLIENT_TYPES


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
    client_type: Optional[str] = None
    organization_name: Optional[str] = None
    preferred_categories: Optional[List[str]] = None

    @field_validator("client_type")
    @classmethod
    def validate_client_type(cls, v: Optional[str]) -> Optional[str]:
        if v is None or v == "":
            return None
        cleaned = v.strip()
        if cleaned not in VALID_CLIENT_TYPES:
            raise ValueError(f"Invalid client_type. Must be one of: {', '.join(VALID_CLIENT_TYPES)}")
        return cleaned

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
    client_type: Optional[str] = None
    organization_name: Optional[str] = None
    preferred_categories: List[str] = []

    class Config:
        from_attributes = True
