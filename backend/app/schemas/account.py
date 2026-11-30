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

    @field_validator("full_name")
    @classmethod
    def validate_full_name(cls, v: Optional[str]) -> str:
        if v is None:
            raise ValueError("Full name cannot be empty.")
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Full name cannot be empty.")
        return cleaned

    @field_validator("phone", "city", "headline", "bio", "organization_name")
    @classmethod
    def clean_optional_str(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        cleaned = v.strip()
        return cleaned or None

    @field_validator("client_type")
    @classmethod
    def validate_client_type(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        cleaned = v.strip()
        if not cleaned:
            return None
        if cleaned not in VALID_CLIENT_TYPES:
            raise ValueError(f"Invalid client_type. Must be one of: {', '.join(VALID_CLIENT_TYPES)}")
        return cleaned

    @field_validator("preferred_categories")
    @classmethod
    def clean_categories(cls, v: Optional[List[str]]) -> List[str]:
        if v is None:
            return []
        seen: List[str] = []
        for item in v:
            s = item.strip()
            if s and s not in seen:
                seen.append(s)
        return seen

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

    @field_validator("preferred_categories", mode="before")
    @classmethod
    def default_categories(cls, v):
        return v or []

    class Config:
        from_attributes = True
