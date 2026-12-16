"""Workspace settings and non-sensitive AI diagnostics endpoints."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..config import Settings, get_settings
from ..database import get_db
from ..models.entities import WorkspaceSetting
from ..schemas.schemas import WorkspaceSettingResponse, WorkspaceSettingUpdate


router = APIRouter(prefix="/api", tags=["settings"])


def _get_or_create_settings(db: Session) -> WorkspaceSetting:
    ws = db.query(WorkspaceSetting).first()
    if not ws:
        ws = WorkspaceSetting()
        db.add(ws)
        db.commit()
        db.refresh(ws)
    return ws


def _resolve_effective_provider(preferred_mode: str, cfg: Settings) -> str:
    mode = (preferred_mode or cfg.ai_provider or "auto").lower()
    if mode == "gemini":
        return "gemini" if cfg.has_gemini_key else "heuristic_fallback"
    if mode == "openai":
        return "openai" if cfg.has_openai_key else "heuristic_fallback"
    if mode == "auto":
        if cfg.has_gemini_key:
            return "gemini"
        if cfg.has_openai_key:
            return "openai"
    return "heuristic"


@router.get("/settings", response_model=WorkspaceSettingResponse)
def get_workspace_settings(
    db: Session = Depends(get_db),
    cfg: Settings = Depends(get_settings),
):
    ws = _get_or_create_settings(db)
    return WorkspaceSettingResponse(
        default_hourly_rate=ws.default_hourly_rate,
        default_contingency_pct=ws.default_contingency_pct,
        default_team_size=ws.default_team_size,
        default_timeline_weeks=ws.default_timeline_weeks,
        preferred_ai_mode=ws.preferred_ai_mode,
        gemini_configured=cfg.has_gemini_key,
        openai_configured=cfg.has_openai_key,
        active_provider_effective=_resolve_effective_provider(ws.preferred_ai_mode, cfg),
        updated_at=ws.updated_at,
    )


@router.put("/settings", response_model=WorkspaceSettingResponse)
def update_workspace_settings(
    payload: WorkspaceSettingUpdate,
    db: Session = Depends(get_db),
    cfg: Settings = Depends(get_settings),
):
    ws = _get_or_create_settings(db)
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(ws, field, value)
    db.commit()
    db.refresh(ws)
    return WorkspaceSettingResponse(
        default_hourly_rate=ws.default_hourly_rate,
        default_contingency_pct=ws.default_contingency_pct,
        default_team_size=ws.default_team_size,
        default_timeline_weeks=ws.default_timeline_weeks,
        preferred_ai_mode=ws.preferred_ai_mode,
        gemini_configured=cfg.has_gemini_key,
        openai_configured=cfg.has_openai_key,
        active_provider_effective=_resolve_effective_provider(ws.preferred_ai_mode, cfg),
        updated_at=ws.updated_at,
    )
