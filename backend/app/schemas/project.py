"""Pydantic schemas for project endpoints."""
from typing import List, Optional
from pydantic import BaseModel, field_validator


class SkillTag(BaseModel):
    id: str
    name: str


class ProjectListItem(BaseModel):
    """Project row returned in list/search results."""
    id: str
    title: str
    description: str
    category: Optional[str] = None
    budget: float                        # = budget_max (headline figure)
    budget_min: Optional[float] = None   # minimum budget if set
    project_type: str
    deadline: Optional[str] = None
    status: str
    client_name: Optional[str] = None
    client_id: Optional[str] = None      # exposed for client's own listing
    client_rating: Optional[float] = None
    skills: List[str] = []
    saved: bool = False
    proposal_count: int = 0              # number of bids (client listing only)

    class Config:
        from_attributes = True


class ProjectDetail(ProjectListItem):
    """Full project detail including requirements."""
    requirements: List[str] = []


class ClientProjectListResponse(BaseModel):
    """Paginated list of client's own projects."""
    items: List[ProjectListItem]
    total: int
    page: int
    page_size: int
    pages: int


class ProjectListResponse(BaseModel):
    """Paginated list of projects (freelancer browse)."""
    items: List[ProjectListItem]
    total: int
    page: int
    page_size: int
    pages: int


class CategoryItem(BaseModel):
    id: str
    name: str


class SavedProjectResponse(BaseModel):
    saved: bool
    project_id: str


class ProjectCreate(BaseModel):
    """Request body for POST /projects/."""
    title: str
    description: str
    category: Optional[str] = None
    skills: List[str] = []
    requirements: List[str] = []
    experience_level: Optional[str] = None   # stored in requirements array
    project_type: str = "Fixed price"        # "Fixed price" | "Hourly"
    budget_min: float
    budget_max: float
    deadline: Optional[str] = None           # ISO date string YYYY-MM-DD

    @field_validator("title")
    @classmethod
    def title_not_empty(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("Title must not be empty.")
        return v.strip()

    @field_validator("description")
    @classmethod
    def description_not_empty(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("Description must not be empty.")
        return v.strip()

    @field_validator("budget_max")
    @classmethod
    def budget_max_gte_min(cls, v: float, info) -> float:
        budget_min = info.data.get("budget_min", 0)
        if v < budget_min:
            raise ValueError("Maximum budget must be greater than or equal to minimum budget.")
        return v

    @field_validator("project_type")
    @classmethod
    def valid_project_type(cls, v: str) -> str:
        allowed = {"Fixed price", "Hourly"}
        if v not in allowed:
            raise ValueError(f"project_type must be one of {allowed}")
        return v


class ProjectCreateResponse(BaseModel):
    id: str


class ProjectStatusUpdate(BaseModel):
    """Request body for PATCH /projects/{id}/status."""
    status: str

    @field_validator("status")
    @classmethod
    def valid_status(cls, v: str) -> str:
        # Clients may only close (open→cancelled) their own projects
        allowed = {"cancelled"}
        if v not in allowed:
            raise ValueError(f"Clients may only set status to: {', '.join(allowed)}")
        return v
