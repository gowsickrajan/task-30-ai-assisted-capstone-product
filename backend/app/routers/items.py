"""CRUD endpoints for project requirements, risks, and clarification questions."""

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.orm import Session

from ..database import get_db
from ..models.entities import ClarificationQuestion, Project, Requirement, RiskItem
from ..schemas.schemas import (
    ClarificationCreate,
    ClarificationResponse,
    ClarificationUpdate,
    RequirementCreate,
    RequirementResponse,
    RequirementUpdate,
    RiskCreate,
    RiskResponse,
    RiskUpdate,
)
from ..services.calculator import recalculate_project_metrics


router = APIRouter(prefix="/api", tags=["scope-items"])


def _ensure_project(db: Session, project_id: int) -> Project:
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Project {project_id} not found")
    return project


def _sync_parent_project(db: Session, project_id: int) -> None:
    project = db.query(Project).filter(Project.id == project_id).first()
    if project:
        db.flush()
        db.refresh(project)
        recalculate_project_metrics(project)
        db.commit()


# ---------- Requirements CRUD ----------

@router.post("/projects/{project_id}/requirements", response_model=RequirementResponse, status_code=status.HTTP_201_CREATED)
def create_requirement(project_id: int, payload: RequirementCreate, db: Session = Depends(get_db)):
    project = _ensure_project(db, project_id)
    code = payload.code
    if not code:
        prefix_map = {"functional": "FR", "non_functional": "NFR", "security": "SEC", "integration": "INT"}
        prefix = prefix_map.get(payload.category, "REQ")
        count = len(project.requirements) + 1
        code = f"{prefix}-{count:02d}"

    req = Requirement(
        project_id=project_id,
        code=code,
        title=payload.title,
        description=payload.description,
        category=payload.category,
        priority=payload.priority,
        acceptance_criteria=payload.acceptance_criteria,
        estimated_hours=payload.estimated_hours,
        is_approved=payload.is_approved,
    )
    db.add(req)
    db.commit()
    _sync_parent_project(db, project_id)
    db.refresh(req)
    return req


@router.put("/requirements/{req_id}", response_model=RequirementResponse)
def update_requirement(req_id: int, payload: RequirementUpdate, db: Session = Depends(get_db)):
    req = db.query(Requirement).filter(Requirement.id == req_id).first()
    if not req:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Requirement {req_id} not found")

    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(req, field, value)

    db.commit()
    _sync_parent_project(db, req.project_id)
    db.refresh(req)
    return req


@router.delete("/requirements/{req_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_requirement(req_id: int, db: Session = Depends(get_db)):
    req = db.query(Requirement).filter(Requirement.id == req_id).first()
    if not req:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Requirement {req_id} not found")
    project_id = req.project_id
    db.delete(req)
    db.commit()
    _sync_parent_project(db, project_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# ---------- Risks CRUD ----------

@router.post("/projects/{project_id}/risks", response_model=RiskResponse, status_code=status.HTTP_201_CREATED)
def create_risk(project_id: int, payload: RiskCreate, db: Session = Depends(get_db)):
    _ensure_project(db, project_id)
    risk = RiskItem(project_id=project_id, **payload.model_dump())
    db.add(risk)
    db.commit()
    _sync_parent_project(db, project_id)
    db.refresh(risk)
    return risk


@router.put("/risks/{risk_id}", response_model=RiskResponse)
def update_risk(risk_id: int, payload: RiskUpdate, db: Session = Depends(get_db)):
    risk = db.query(RiskItem).filter(RiskItem.id == risk_id).first()
    if not risk:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Risk {risk_id} not found")

    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(risk, field, value)

    db.commit()
    _sync_parent_project(db, risk.project_id)
    db.refresh(risk)
    return risk


@router.delete("/risks/{risk_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_risk(risk_id: int, db: Session = Depends(get_db)):
    risk = db.query(RiskItem).filter(RiskItem.id == risk_id).first()
    if not risk:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Risk {risk_id} not found")
    project_id = risk.project_id
    db.delete(risk)
    db.commit()
    _sync_parent_project(db, project_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# ---------- Clarification Questions CRUD ----------

@router.post("/projects/{project_id}/clarifications", response_model=ClarificationResponse, status_code=status.HTTP_201_CREATED)
def create_clarification(project_id: int, payload: ClarificationCreate, db: Session = Depends(get_db)):
    _ensure_project(db, project_id)
    item = ClarificationQuestion(project_id=project_id, **payload.model_dump())
    db.add(item)
    db.commit()
    _sync_parent_project(db, project_id)
    db.refresh(item)
    return item


@router.put("/clarifications/{q_id}", response_model=ClarificationResponse)
def update_clarification(q_id: int, payload: ClarificationUpdate, db: Session = Depends(get_db)):
    item = db.query(ClarificationQuestion).filter(ClarificationQuestion.id == q_id).first()
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Clarification {q_id} not found")

    update_data = payload.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(item, field, value)

    # Automatically mark answered when a non-empty answer is provided unless explicitly overridden
    if "answer" in update_data and "is_answered" not in update_data:
        item.is_answered = bool(item.answer and item.answer.strip())

    db.commit()
    _sync_parent_project(db, item.project_id)
    db.refresh(item)
    return item


@router.delete("/clarifications/{q_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_clarification(q_id: int, db: Session = Depends(get_db)):
    item = db.query(ClarificationQuestion).filter(ClarificationQuestion.id == q_id).first()
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Clarification {q_id} not found")
    project_id = item.project_id
    db.delete(item)
    db.commit()
    _sync_parent_project(db, project_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
