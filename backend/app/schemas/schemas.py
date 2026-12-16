"""Pydantic v2 schemas for input validation and serialized API responses."""

from datetime import datetime
from typing import Dict, List, Literal, Optional
from pydantic import BaseModel, ConfigDict, Field, field_validator


ProjectStatus = Literal["draft", "analyzed", "approved", "archived"]
RequirementCategory = Literal["functional", "non_functional", "security", "integration"]
RequirementPriority = Literal["must_have", "should_have", "nice_to_have"]
RiskSeverity = Literal["low", "medium", "high", "critical"]
RiskLikelihood = Literal["low", "medium", "high"]
RiskStatus = Literal["open", "mitigated", "accepted"]
QuestionPriority = Literal["low", "medium", "high"]
AIMode = Literal["auto", "heuristic", "gemini", "openai"]


class RequirementBase(BaseModel):
    title: str = Field(..., min_length=3, max_length=200)
    description: str = Field(..., min_length=5, max_length=2000)
    category: RequirementCategory = "functional"
    priority: RequirementPriority = "must_have"
    acceptance_criteria: str = Field(default="", max_length=2000)
    estimated_hours: float = Field(default=8.0, ge=0.5, le=2000.0)
    is_approved: bool = False

    @field_validator("title", "description")
    @classmethod
    def strip_required_text(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Field cannot be blank")
        return cleaned


class RequirementCreate(RequirementBase):
    code: Optional[str] = Field(default=None, max_length=20)


class RequirementUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=3, max_length=200)
    description: Optional[str] = Field(default=None, min_length=5, max_length=2000)
    category: Optional[RequirementCategory] = None
    priority: Optional[RequirementPriority] = None
    acceptance_criteria: Optional[str] = Field(default=None, max_length=2000)
    estimated_hours: Optional[float] = Field(default=None, ge=0.5, le=2000.0)
    is_approved: Optional[bool] = None


class RequirementResponse(RequirementBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    project_id: int
    code: str
    created_at: datetime


class RiskBase(BaseModel):
    title: str = Field(..., min_length=3, max_length=200)
    description: str = Field(..., min_length=5, max_length=2000)
    category: str = Field(default="scope_ambiguity", min_length=2, max_length=50)
    severity: RiskSeverity = "medium"
    likelihood: RiskLikelihood = "medium"
    mitigation: str = Field(..., min_length=5, max_length=2000)
    status: RiskStatus = "open"


class RiskCreate(RiskBase):
    pass


class RiskUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=3, max_length=200)
    description: Optional[str] = Field(default=None, min_length=5, max_length=2000)
    category: Optional[str] = Field(default=None, min_length=2, max_length=50)
    severity: Optional[RiskSeverity] = None
    likelihood: Optional[RiskLikelihood] = None
    mitigation: Optional[str] = Field(default=None, min_length=5, max_length=2000)
    status: Optional[RiskStatus] = None


class RiskResponse(RiskBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    project_id: int
    created_at: datetime


class ClarificationBase(BaseModel):
    question: str = Field(..., min_length=5, max_length=1500)
    category: str = Field(default="functional", min_length=2, max_length=50)
    priority: QuestionPriority = "high"
    is_answered: bool = False
    answer: str = Field(default="", max_length=2000)


class ClarificationCreate(ClarificationBase):
    pass


class ClarificationUpdate(BaseModel):
    question: Optional[str] = Field(default=None, min_length=5, max_length=1500)
    category: Optional[str] = Field(default=None, min_length=2, max_length=50)
    priority: Optional[QuestionPriority] = None
    is_answered: Optional[bool] = None
    answer: Optional[str] = Field(default=None, max_length=2000)


class ClarificationResponse(ClarificationBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    project_id: int
    created_at: datetime


class PhaseEstimate(BaseModel):
    phase: str
    hours: float
    percentage: float
    notes: str = ""


class EstimationSummary(BaseModel):
    base_hours: float
    contingency_hours: float
    total_hours: float
    estimated_cost: float
    projected_weeks: float
    target_timeline_weeks: int
    is_timeline_feasible: bool
    schedule_variance_weeks: float
    recommended_team_size: int


class ProjectCreate(BaseModel):
    title: str = Field(..., min_length=3, max_length=180)
    client_name: str = Field(default="Prospective Client", min_length=2, max_length=120)
    domain: str = Field(default="SaaS", min_length=2, max_length=60)
    raw_brief: str = Field(..., min_length=20, max_length=25000)
    target_timeline_weeks: int = Field(default=8, ge=1, le=104)
    team_size: int = Field(default=3, ge=1, le=50)
    hourly_rate: float = Field(default=95.0, ge=10.0, le=1000.0)
    contingency_pct: float = Field(default=15.0, ge=0.0, le=50.0)
    auto_analyze: bool = True

    @field_validator("title", "raw_brief", "client_name", "domain")
    @classmethod
    def clean_strings(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Value cannot be whitespace only")
        return cleaned


class ProjectUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=3, max_length=180)
    client_name: Optional[str] = Field(default=None, min_length=2, max_length=120)
    domain: Optional[str] = Field(default=None, min_length=2, max_length=60)
    raw_brief: Optional[str] = Field(default=None, min_length=20, max_length=25000)
    summary: Optional[str] = Field(default=None, max_length=5000)
    status: Optional[ProjectStatus] = None
    target_timeline_weeks: Optional[int] = Field(default=None, ge=1, le=104)
    team_size: Optional[int] = Field(default=None, ge=1, le=50)
    hourly_rate: Optional[float] = Field(default=None, ge=10.0, le=1000.0)
    contingency_pct: Optional[float] = Field(default=None, ge=0.0, le=50.0)


class ProjectSummaryResponse(BaseModel):
    id: int
    title: str
    client_name: str
    domain: str
    status: str
    target_timeline_weeks: int
    team_size: int
    hourly_rate: float
    contingency_pct: float
    readiness_score: int
    total_estimated_hours: float
    analysis_engine: str
    requirements_count: int
    risks_count: int
    high_risks_count: int
    unanswered_questions_count: int
    estimation: EstimationSummary
    created_at: datetime
    updated_at: datetime


class ProjectDetailResponse(BaseModel):
    id: int
    title: str
    client_name: str
    domain: str
    raw_brief: str
    summary: str
    status: str
    target_timeline_weeks: int
    team_size: int
    hourly_rate: float
    contingency_pct: float
    readiness_score: int
    total_estimated_hours: float
    analysis_engine: str
    fallback_notice: Optional[str] = None
    architecture: Dict[str, str]
    phase_breakdown: List[PhaseEstimate]
    estimation: EstimationSummary
    requirements: List[RequirementResponse]
    risks: List[RiskResponse]
    clarifications: List[ClarificationResponse]
    created_at: datetime
    updated_at: datetime


class AnalyzeRequest(BaseModel):
    preferred_mode: Optional[AIMode] = None


class WorkspaceSettingUpdate(BaseModel):
    default_hourly_rate: Optional[float] = Field(default=None, ge=10.0, le=1000.0)
    default_contingency_pct: Optional[float] = Field(default=None, ge=0.0, le=50.0)
    default_team_size: Optional[int] = Field(default=None, ge=1, le=50)
    default_timeline_weeks: Optional[int] = Field(default=None, ge=1, le=104)
    preferred_ai_mode: Optional[AIMode] = None


class WorkspaceSettingResponse(BaseModel):
    default_hourly_rate: float
    default_contingency_pct: float
    default_team_size: int
    default_timeline_weeks: int
    preferred_ai_mode: str
    gemini_configured: bool
    openai_configured: bool
    active_provider_effective: str
    updated_at: datetime


class BriefPreset(BaseModel):
    id: str
    title: str
    client_name: str
    domain: str
    target_timeline_weeks: int
    team_size: int
    raw_brief: str
