"""Pydantic schemas for authentication endpoints."""
from typing import List, Optional

from pydantic import BaseModel, EmailStr, field_validator

VALID_CLIENT_TYPES = ("Individual", "Student project team", "Organization")
SUPPORTED_REGISTRATION_ROLES = ("freelancer", "client")


class UserProfile(BaseModel):
    """User profile information returned by /me endpoint."""

    id: str
    email: str
    role: str
    full_name: Optional[str] = None
    phone: Optional[str] = None
    city: Optional[str] = None
    avatar_url: Optional[str] = None
    headline: Optional[str] = None
    bio: Optional[str] = None

    # Client-specific fields (stored on profiles)
    client_type: Optional[str] = None
    organization_name: Optional[str] = None
    preferred_categories: List[str] = []

    # Freelancer-specific fields
    approval_status: Optional[str] = None
    onboarding_complete: Optional[bool] = None
    avg_rating: Optional[float] = None
    profile_completion: Optional[int] = None

    class Config:
        from_attributes = True


class EmailValidationRequest(BaseModel):
    """Request to validate email domain before registration."""

    email: EmailStr
    role: Optional[str] = "freelancer"


class EmailValidationResponse(BaseModel):
    """Response for email validation."""

    valid: bool
    message: str
    allowed_domains: Optional[list[str]] = None


class PostSignupRequest(BaseModel):
    """Request to create/update profile rows after signup or onboarding."""
    role: str
    full_name: str
    phone: Optional[str] = None
    client_type: Optional[str] = None
    organization_name: Optional[str] = None
    bio: Optional[str] = None
    preferred_categories: Optional[List[str]] = None

    @field_validator("role")
    @classmethod
    def validate_role(cls, v: str) -> str:
        cleaned = v.strip().lower()
        if cleaned not in SUPPORTED_REGISTRATION_ROLES:
            raise ValueError(
                f"Invalid role. Must be one of: {', '.join(SUPPORTED_REGISTRATION_ROLES)}"
            )
        return cleaned

    @field_validator("full_name")
    @classmethod
    def clean_full_name(cls, v: str) -> str:
        return v.strip()

    @field_validator("phone", "organization_name", "bio")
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
    def clean_categories(cls, v: Optional[List[str]]) -> Optional[List[str]]:
        if v is None:
            return None
        seen = []
        for item in v:
            s = item.strip()
            if s and s not in seen:
                seen.append(s)
        return seen
