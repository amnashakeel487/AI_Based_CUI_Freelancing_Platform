"""
Pydantic schemas for the public-facing freelancer discovery endpoint.

These schemas expose only information appropriate for clients browsing freelancers.
Private fields (email, phone, approval details, internal IDs) are excluded.
"""
from typing import List, Optional
from pydantic import BaseModel


class FreelancerSkillPublic(BaseModel):
    name: str
    level: str   # Beginner | Intermediate | Advanced


class FreelancerPublicCard(BaseModel):
    """
    Minimal freelancer info returned in the discovery listing.
    Used for the card grid on /client/freelancers.
    """
    id: str              # profiles.id (user_id) — safe to expose as a path param
    full_name: str
    headline: Optional[str] = None
    bio: Optional[str] = None
    avatar_url: Optional[str] = None
    city: Optional[str] = None
    experience_level: Optional[str] = None
    availability: Optional[str] = None
    budget_pref: Optional[str] = None
    work_mode: Optional[str] = None
    avg_rating: float = 0.0
    profile_completion: int = 0
    skills: List[FreelancerSkillPublic] = []

    class Config:
        from_attributes = True


class FreelancerDiscoveryResponse(BaseModel):
    """Paginated response for the freelancer discovery endpoint."""
    items: List[FreelancerPublicCard]
    total: int
    page: int
    page_size: int
    pages: int


class HiredFreelancerItem(BaseModel):
    """
    A single hired-freelancer record — combines an accepted bid, its project,
    and the freelancer's public profile data.
    """
    # Bid (proposal) fields
    bid_id: str
    agreed_amount: float          # bids.amount — the actual proposal amount
    delivery_days: int
    accepted_at: Optional[str]    # bids.updated_at (set by trigger on status change)

    # Project fields
    project_id: str
    project_title: str
    project_status: str           # open | in_progress | submitted | completed | cancelled
    project_budget: Optional[float] = None      # projects.budget (max budget)
    project_budget_min: Optional[float] = None  # projects.budget_min

    # Freelancer public fields (safe subset only)
    freelancer_id: str
    freelancer_name: str
    freelancer_headline: Optional[str] = None
    freelancer_avatar_url: Optional[str] = None
    freelancer_skills: List[FreelancerSkillPublic] = []

    class Config:
        from_attributes = True


class HiredFreelancerListResponse(BaseModel):
    """Paginated response for the hired-freelancers endpoint."""
    items: List[HiredFreelancerItem]
    total: int
    page: int
    page_size: int
    pages: int
    # summary counts (calculated from the full unfiltered result)
    total_hired: int = 0
    active_count: int = 0
    completed_count: int = 0


class ClientPublicCard(BaseModel):
    """
    Public client profile — safe fields only.
    Never exposes email, phone, approval internals, or authentication data.
    """
    id: str
    full_name: str
    headline: Optional[str] = None
    bio: Optional[str] = None
    avatar_url: Optional[str] = None
    city: Optional[str] = None

    class Config:
        from_attributes = True


class ClientDiscoveryResponse(BaseModel):
    """Paginated public client listing."""
    items: List[ClientPublicCard]
    total: int
    page: int
    page_size: int
    pages: int
