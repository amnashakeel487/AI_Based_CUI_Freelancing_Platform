"""Pydantic schemas for review endpoints."""
from typing import List, Optional
from pydantic import BaseModel, field_validator


class ReviewItem(BaseModel):
    id: str
    project_id: str
    project_title: Optional[str] = None
    rating: int
    comment: Optional[str] = None
    client_name: Optional[str] = None
    freelancer_id: Optional[str] = None
    freelancer_name: Optional[str] = None
    created_at: str

    class Config:
        from_attributes = True


class ReviewSummary(BaseModel):
    avg_rating: float
    total_reviews: int
    breakdown: dict  # {5: 8, 4: 3, ...}
    recent_reviews: List[ReviewItem] = []


class ReviewCreate(BaseModel):
    """Request body for POST /reviews/."""
    project_id: str
    rating: int
    comment: Optional[str] = None

    @field_validator("rating")
    @classmethod
    def rating_in_range(cls, v: int) -> int:
        if not 1 <= v <= 5:
            raise ValueError("Rating must be between 1 and 5.")
        return v

    @field_validator("comment")
    @classmethod
    def comment_not_blank(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and not v.strip():
            return None
        return v.strip() if v else v


class ClientReviewSummary(BaseModel):
    """Summary for the client reviews page."""
    total_submitted: int
    avg_rating_given: float
    freelancers_reviewed: int


class ReviewableProject(BaseModel):
    """A completed project the client can still review."""
    project_id: str
    project_title: str
    freelancer_id: str
    freelancer_name: str
    freelancer_avatar_url: Optional[str] = None
    agreed_amount: Optional[float] = None
    completed_at: Optional[str] = None   # project.updated_at proxy
