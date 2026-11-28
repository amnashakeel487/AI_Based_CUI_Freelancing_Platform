"""
Client AI Tools endpoints.

POST /api/v1/client/ai/describe-project  — generate a project description
POST /api/v1/client/ai/estimate-budget   — estimate PKR budget range
POST /api/v1/client/ai/recommend-skills  — recommend skills for a project

Security:
  - Only authenticated clients may call these endpoints.
  - Input validated by Pydantic schemas.
  - No AI provider key is currently configured. Generation uses deterministic
    rule-based logic that mirrors the approach in the existing freelancer
    AITools.jsx page. This keeps the API contract stable for a future real-LLM
    swap.

NOTE: If you integrate OpenAI/Anthropic/Gemini in the future, replace the
      _generate_* functions below with real API calls. The request/response
      schemas and security layer need no changes.
"""
import re
from typing import List

from fastapi import APIRouter, Depends, HTTPException, status

from app.db import get_supabase
from app.deps import CurrentUser, get_current_user
from app.schemas.ai_tools import (
    BudgetRequest, BudgetResponse,
    DescriptionRequest, DescriptionResponse,
    SkillRecommendation, SkillsRequest, SkillsResponse,
)
from supabase import Client

router = APIRouter(prefix="/client/ai", tags=["Client — AI Tools"])


def _require_client(user: CurrentUser) -> None:
    if user.role != "client":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only clients can access client AI tools.",
        )


# ── Skill keyword map ─────────────────────────────────────────────────────────
# Maps category / keyword → (core_skills, recommended, optional)
SKILL_MAP = {
    "web development": (
        ["HTML/CSS", "JavaScript", "React"],
        ["REST API", "Git", "Responsive Design"],
        ["TypeScript", "Node.js", "Docker"],
    ),
    "mobile apps": (
        ["React Native", "Mobile UI Design", "REST API"],
        ["JavaScript", "Git", "Push Notifications"],
        ["TypeScript", "Firebase", "App Store Deployment"],
    ),
    "ui/ux design": (
        ["Figma", "Wireframing", "Prototyping"],
        ["User Research", "Design Systems", "Accessibility"],
        ["Adobe XD", "Illustration", "Motion Design"],
    ),
    "data & ai": (
        ["Python", "Machine Learning", "Data Analysis"],
        ["Pandas", "Scikit-learn", "SQL"],
        ["TensorFlow", "Data Visualization", "Cloud ML"],
    ),
    "writing": (
        ["Technical Writing", "Research", "Editing"],
        ["Content Strategy", "SEO", "Proofreading"],
        ["WordPress", "Documentation Tools", "Blogging"],
    ),
    "multimedia": (
        ["Video Editing", "Adobe Premiere", "Motion Graphics"],
        ["After Effects", "Audio Mixing", "Color Grading"],
        ["Photoshop", "Illustrator", "3D Modelling"],
    ),
    "default": (
        ["Problem Solving", "Communication", "Project Management"],
        ["Documentation", "Testing", "Version Control"],
        ["Agile Methods", "Collaboration Tools"],
    ),
}

# Budget base ranges in PKR (min, max) by complexity
BUDGET_BASE = {
    "low":    (5_000,   15_000),
    "medium": (15_000,  40_000),
    "high":   (40_000, 100_000),
}

# Category multipliers
CATEGORY_MULT = {
    "data & ai": 1.6,
    "mobile apps": 1.4,
    "web development": 1.2,
    "ui/ux design": 1.1,
    "multimedia": 1.0,
    "writing": 0.8,
}


def _skill_key(category: str) -> str:
    cat_lower = (category or "").lower()
    for key in SKILL_MAP:
        if key in cat_lower:
            return key
    return "default"


# ── Tool 1: Project Description Generator ────────────────────────────────────

def _generate_description(req: DescriptionRequest) -> str:
    skills_str = ", ".join(req.skills[:6]) if req.skills else "relevant technical skills"
    budget_str = ""
    if req.budget_min and req.budget_max:
        budget_str = (
            f" The allocated budget ranges from PKR {int(req.budget_min):,} to "
            f"PKR {int(req.budget_max):,}."
        )
    elif req.budget_max:
        budget_str = f" The maximum budget is PKR {int(req.budget_max):,}."

    reqs_str = ""
    if req.requirements and req.requirements.strip():
        reqs_str = (
            f"\n\n**Key Requirements**\n{req.requirements.strip()}"
        )

    return f"""**{req.title}**

We are looking for a skilled {req.category} professional to help us build and deliver a high-quality solution.{budget_str}

**About the Project**
{req.title} is a {req.category.lower()} project that requires expertise in {skills_str}. We expect the selected freelancer to deliver clean, well-documented work that meets the agreed specifications within the defined timeline.{reqs_str}

**What We Are Looking For**
- Strong experience with {skills_str}
- Ability to communicate clearly and provide regular progress updates
- Commitment to delivering within the agreed budget and timeline
- Professional approach to quality and testing

**How to Apply**
If you have experience with {skills_str} and have worked on similar {req.category.lower()} projects, we would love to review your proposal. Please include relevant portfolio work and your estimated delivery timeline.
""".strip()


@router.post("/describe-project", response_model=DescriptionResponse)
async def describe_project(
    body: DescriptionRequest,
    user: CurrentUser = Depends(get_current_user),
    _supabase: Client = Depends(get_supabase),
) -> DescriptionResponse:
    """
    Generate a professional project description from title, category, skills,
    and optional requirements text.

    Authentication: client role required.
    No external AI provider — deterministic rule-based generation.
    """
    _require_client(user)
    description = _generate_description(body)
    return DescriptionResponse(
        description=description,
        word_count=len(description.split()),
    )


# ── Tool 2: Budget Estimator ───────────────────────────────────────────────────

def _estimate_budget(req: BudgetRequest) -> BudgetResponse:
    base_min, base_max = BUDGET_BASE[req.complexity]
    multiplier = CATEGORY_MULT.get(_skill_key(req.category), 1.0)

    # Skill count premium: more specialized skills → higher range
    skill_premium = 1.0 + min(len(req.skills) * 0.05, 0.25)

    final_min = int(base_min * multiplier * skill_premium / 1000) * 1000
    final_max = int(base_max * multiplier * skill_premium / 1000) * 1000

    complexity_label = {
        "low":    "straightforward, well-defined scope",
        "medium": "moderate complexity with some custom logic",
        "high":   "complex multi-component or specialized work",
    }[req.complexity]

    factors = [
        f"Project complexity: {req.complexity.capitalize()} ({complexity_label})",
        f"Category: {req.category} (market demand factor: {multiplier:.1f}×)",
        f"Required skills: {len(req.skills)} skill(s) listed",
    ]
    if req.scope and req.scope.strip():
        scope_words = len(req.scope.split())
        factors.append(f"Scope description: {scope_words} words provided")

    rationale = (
        f"Based on a {req.complexity}-complexity {req.category} project"
        f" requiring {len(req.skills) or 'general'} skill(s), "
        f"the estimated range is PKR {final_min:,}–{final_max:,}. "
        f"This estimate uses COMSATS student freelancer rate benchmarks."
    )

    return BudgetResponse(
        budget_min_pkr=final_min,
        budget_max_pkr=final_max,
        rationale=rationale,
        factors=factors,
    )


@router.post("/estimate-budget", response_model=BudgetResponse)
async def estimate_budget(
    body: BudgetRequest,
    user: CurrentUser = Depends(get_current_user),
    _supabase: Client = Depends(get_supabase),
) -> BudgetResponse:
    """
    Estimate a PKR budget range for a project.

    Authentication: client role required.
    No external AI provider — deterministic range calculation.
    """
    _require_client(user)
    return _estimate_budget(body)


# ── Tool 3: Skills Recommender ─────────────────────────────────────────────────

def _recommend_skills(req: SkillsRequest) -> SkillsResponse:
    key = _skill_key(req.category or "")

    # Also check title/description for keywords
    text = f"{req.title} {req.description or ''}".lower()

    # Override key if strong keywords appear in text
    if any(w in text for w in ["python", "ml", "machine learning", "data", "ai", "predict"]):
        key = "data & ai"
    elif any(w in text for w in ["react", "vue", "angular", "frontend", "web app", "website"]):
        key = "web development"
    elif any(w in text for w in ["mobile", "android", "ios", "flutter", "react native"]):
        key = "mobile apps"
    elif any(w in text for w in ["design", "figma", "ui", "ux", "wireframe", "prototype"]):
        key = "ui/ux design"
    elif any(w in text for w in ["video", "edit", "animation", "motion", "graphic"]):
        key = "multimedia"
    elif any(w in text for w in ["write", "content", "blog", "article", "copy"]):
        key = "writing"

    core, recommended, optional = SKILL_MAP.get(key, SKILL_MAP["default"])

    skills: List[SkillRecommendation] = []
    for s in core[:4]:
        skills.append(SkillRecommendation(name=s, relevance="core"))
    for s in recommended[:3]:
        skills.append(SkillRecommendation(name=s, relevance="recommended"))
    for s in optional[:2]:
        skills.append(SkillRecommendation(name=s, relevance="optional"))

    category_label = key.replace("default", "general")
    summary = (
        f"For a {category_label} project titled '{req.title}', "
        f"the following skills are recommended. Core skills are essential; "
        f"recommended skills significantly improve project quality; "
        f"optional skills are a bonus."
    )
    return SkillsResponse(skills=skills, summary=summary)


@router.post("/recommend-skills", response_model=SkillsResponse)
async def recommend_skills(
    body: SkillsRequest,
    user: CurrentUser = Depends(get_current_user),
    _supabase: Client = Depends(get_supabase),
) -> SkillsResponse:
    """
    Recommend skills for a project based on title, description, and category.

    Authentication: client role required.
    No external AI provider — keyword and category-based rule matching.
    """
    _require_client(user)
    return _recommend_skills(body)
