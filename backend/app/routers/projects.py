"""Project workspace, AI analysis, and proposal export API endpoints."""

import json
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import or_
from sqlalchemy.orm import Session, joinedload

from ..config import Settings, get_settings
from ..database import get_db
from ..models.entities import (
    ClarificationQuestion,
    Project,
    Requirement,
    RiskItem,
    WorkspaceSetting,
)
from ..schemas.schemas import (
    AnalyzeRequest,
    BriefPreset,
    ProjectCreate,
    ProjectDetailResponse,
    ProjectSummaryResponse,
    ProjectUpdate,
)
from ..services.analyzer import analyze_project_brief
from ..services.calculator import (
    compute_estimation_summary,
    parse_architecture_json,
    parse_phase_breakdown_json,
    recalculate_project_metrics,
)
from ..services.exporter import build_json_export, build_markdown_proposal
from ..services.presets import SAMPLE_PRESETS


router = APIRouter(prefix="/api", tags=["projects"])


def _get_project_or_404(db: Session, project_id: int) -> Project:
    project = (
        db.query(Project)
        .options(
            joinedload(Project.requirements),
            joinedload(Project.risks),
            joinedload(Project.clarifications),
        )
        .filter(Project.id == project_id)
        .first()
    )
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Project {project_id} not found")
    return project


def serialize_project_summary(project: Project) -> ProjectSummaryResponse:
    est = compute_estimation_summary(
        project.total_estimated_hours,
        project.hourly_rate,
        project.contingency_pct,
        project.team_size,
        project.target_timeline_weeks,
    )
    high_risks = sum(1 for r in project.risks if r.status == "open" and r.severity in ("high", "critical"))
    unanswered = sum(1 for q in project.clarifications if not q.is_answered)
    return ProjectSummaryResponse(
        id=project.id,
        title=project.title,
        client_name=project.client_name,
        domain=project.domain,
        status=project.status,
        target_timeline_weeks=project.target_timeline_weeks,
        team_size=project.team_size,
        hourly_rate=project.hourly_rate,
        contingency_pct=project.contingency_pct,
        readiness_score=project.readiness_score,
        total_estimated_hours=project.total_estimated_hours,
        analysis_engine=project.analysis_engine,
        requirements_count=len(project.requirements),
        risks_count=len(project.risks),
        high_risks_count=high_risks,
        unanswered_questions_count=unanswered,
        estimation=est,
        created_at=project.created_at,
        updated_at=project.updated_at,
    )


def serialize_project_detail(project: Project) -> ProjectDetailResponse:
    est = compute_estimation_summary(
        project.total_estimated_hours,
        project.hourly_rate,
        project.contingency_pct,
        project.team_size,
        project.target_timeline_weeks,
    )
    return ProjectDetailResponse(
        id=project.id,
        title=project.title,
        client_name=project.client_name,
        domain=project.domain,
        raw_brief=project.raw_brief,
        summary=project.summary,
        status=project.status,
        target_timeline_weeks=project.target_timeline_weeks,
        team_size=project.team_size,
        hourly_rate=project.hourly_rate,
        contingency_pct=project.contingency_pct,
        readiness_score=project.readiness_score,
        total_estimated_hours=project.total_estimated_hours,
        analysis_engine=project.analysis_engine,
        fallback_notice=project.fallback_notice,
        architecture=parse_architecture_json(project.architecture_json),
        phase_breakdown=parse_phase_breakdown_json(project.phase_breakdown_json),
        estimation=est,
        requirements=project.requirements,
        risks=project.risks,
        clarifications=project.clarifications,
        created_at=project.created_at,
        updated_at=project.updated_at,
    )


def apply_analysis_to_project(
    db: Session,
    project: Project,
    preferred_mode: Optional[str],
    settings: Settings,
) -> Project:
    """Run AI/heuristic brief analysis and replace generated child items atomically."""
    if not preferred_mode:
        ws = db.query(WorkspaceSetting).first()
        if ws:
            preferred_mode = ws.preferred_ai_mode

    output = analyze_project_brief(
        title=project.title,
        client_name=project.client_name,
        domain=project.domain,
        raw_brief=project.raw_brief,
        target_timeline_weeks=project.target_timeline_weeks,
        team_size=project.team_size,
        hourly_rate=project.hourly_rate,
        contingency_pct=project.contingency_pct,
        preferred_mode=preferred_mode,
        settings=settings,
    )

    project.summary = output.summary
    project.analysis_engine = output.engine_used
    project.fallback_notice = output.fallback_notice
    project.architecture_json = json.dumps(output.architecture)
    if project.status == "draft":
        project.status = "analyzed"

    # Replace previous analysis children cleanly
    project.requirements.clear()
    project.risks.clear()
    project.clarifications.clear()
    db.flush()

    for req_data in output.requirements:
        project.requirements.append(Requirement(**req_data))
    for risk_data in output.risks:
        project.risks.append(RiskItem(**risk_data))
    for q_data in output.clarifications:
        project.clarifications.append(ClarificationQuestion(**q_data))

    db.flush()
    recalculate_project_metrics(project)
    db.commit()
    db.refresh(project)
    return _get_project_or_404(db, project.id)


@router.get("/presets", response_model=List[BriefPreset])
def list_presets():
    """Return built-in realistic sample client briefs."""
    return SAMPLE_PRESETS


@router.get("/projects", response_model=List[ProjectSummaryResponse])
def list_projects(
    search: Optional[str] = Query(default=None, max_length=120),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    domain: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
):
    """List projects with optional search, status, and domain filtering."""
    query = db.query(Project).options(
        joinedload(Project.requirements),
        joinedload(Project.risks),
        joinedload(Project.clarifications),
    )

    if search and search.strip():
        pattern = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Project.title.ilike(pattern),
                Project.client_name.ilike(pattern),
                Project.domain.ilike(pattern),
            )
        )
    if status_filter and status_filter != "all":
        query = query.filter(Project.status == status_filter)
    if domain and domain != "all":
        query = query.filter(Project.domain == domain)

    projects = query.order_by(Project.updated_at.desc(), Project.id.desc()).all()
    return [serialize_project_summary(p) for p in projects]


@router.post("/projects", response_model=ProjectDetailResponse, status_code=status.HTTP_201_CREATED)
def create_project(
    payload: ProjectCreate,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
):
    """Create a new scoping project and optionally run initial AI brief analysis."""
    project = Project(
        title=payload.title,
        client_name=payload.client_name,
        domain=payload.domain,
        raw_brief=payload.raw_brief,
        target_timeline_weeks=payload.target_timeline_weeks,
        team_size=payload.team_size,
        hourly_rate=payload.hourly_rate,
        contingency_pct=payload.contingency_pct,
        status="draft",
    )
    db.add(project)
    db.commit()
    db.refresh(project)

    if payload.auto_analyze:
        project = apply_analysis_to_project(db, project, preferred_mode=None, settings=settings)
    else:
        project = _get_project_or_404(db, project.id)

    return serialize_project_detail(project)


@router.get("/projects/{project_id}", response_model=ProjectDetailResponse)
def get_project(project_id: int, db: Session = Depends(get_db)):
    project = _get_project_or_404(db, project_id)
    return serialize_project_detail(project)


@router.put("/projects/{project_id}", response_model=ProjectDetailResponse)
def update_project(
    project_id: int,
    payload: ProjectUpdate,
    db: Session = Depends(get_db),
):
    project = _get_project_or_404(db, project_id)
    update_data = payload.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(project, field, value)

    recalculate_project_metrics(project)
    db.commit()
    project = _get_project_or_404(db, project_id)
    return serialize_project_detail(project)


@router.delete("/projects/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_project(project_id: int, db: Session = Depends(get_db)):
    project = _get_project_or_404(db, project_id)
    db.delete(project)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/projects/{project_id}/duplicate", response_model=ProjectDetailResponse, status_code=status.HTTP_201_CREATED)
def duplicate_project(project_id: int, db: Session = Depends(get_db)):
    source = _get_project_or_404(db, project_id)
    copy_proj = Project(
        title=f"{source.title} (Copy)",
        client_name=source.client_name,
        domain=source.domain,
        raw_brief=source.raw_brief,
        summary=source.summary,
        status="draft" if source.status == "archived" else source.status,
        target_timeline_weeks=source.target_timeline_weeks,
        team_size=source.team_size,
        hourly_rate=source.hourly_rate,
        contingency_pct=source.contingency_pct,
        readiness_score=source.readiness_score,
        total_estimated_hours=source.total_estimated_hours,
        analysis_engine=source.analysis_engine,
        fallback_notice=source.fallback_notice,
        architecture_json=source.architecture_json,
        phase_breakdown_json=source.phase_breakdown_json,
    )
    for req in source.requirements:
        copy_proj.requirements.append(
            Requirement(
                code=req.code,
                title=req.title,
                description=req.description,
                category=req.category,
                priority=req.priority,
                acceptance_criteria=req.acceptance_criteria,
                estimated_hours=req.estimated_hours,
                is_approved=req.is_approved,
            )
        )
    for risk in source.risks:
        copy_proj.risks.append(
            RiskItem(
                title=risk.title,
                description=risk.description,
                category=risk.category,
                severity=risk.severity,
                likelihood=risk.likelihood,
                mitigation=risk.mitigation,
                status=risk.status,
            )
        )
    for q in source.clarifications:
        copy_proj.clarifications.append(
            ClarificationQuestion(
                question=q.question,
                category=q.category,
                priority=q.priority,
                is_answered=q.is_answered,
                answer=q.answer,
            )
        )

    db.add(copy_proj)
    db.commit()
    return serialize_project_detail(_get_project_or_404(db, copy_proj.id))


@router.post("/projects/{project_id}/analyze", response_model=ProjectDetailResponse)
def analyze_project(
    project_id: int,
    payload: Optional[AnalyzeRequest] = None,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
):
    project = _get_project_or_404(db, project_id)
    preferred_mode = payload.preferred_mode if payload else None
    updated = apply_analysis_to_project(db, project, preferred_mode=preferred_mode, settings=settings)
    return serialize_project_detail(updated)


@router.get("/projects/{project_id}/export")
def export_project(
    project_id: int,
    format: str = Query(default="markdown", pattern="^(markdown|json)$"),
    db: Session = Depends(get_db),
):
    project = _get_project_or_404(db, project_id)
    safe_slug = "".join(c.lower() if c.isalnum() else "-" for c in project.title).strip("-") or f"project-{project.id}"
    if format == "json":
        content = build_json_export(project)
        return Response(
            content=content,
            media_type="application/json",
            headers={"Content-Disposition": f'attachment; filename="{safe_slug}-scope.json"'},
        )

    markdown = build_markdown_proposal(project)
    return Response(
        content=markdown,
        media_type="text/markdown; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{safe_slug}-proposal.md"'},
    )
