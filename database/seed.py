"""Idempotent database seeding script for ScopeGuard AI."""

from pathlib import Path
import sys

ROOT_DIR = Path(__file__).resolve().parents[1]
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from sqlalchemy.orm import Session

from backend.app.config import get_settings
from backend.app.database import SessionLocal, init_db
from backend.app.models.entities import Project, WorkspaceSetting
from backend.app.routers.projects import apply_analysis_to_project
from backend.app.services.presets import SAMPLE_PRESETS


def seed_database(db: Session) -> int:
    """Populate initial workspace defaults and realistic sample projects if empty."""
    if not db.query(WorkspaceSetting).first():
        db.add(WorkspaceSetting())
        db.commit()

    existing_count = db.query(Project).count()
    if existing_count > 0:
        return 0

    settings = get_settings()
    created = 0
    for idx, preset in enumerate(SAMPLE_PRESETS[:2]):
        project = Project(
            title=preset.title,
            client_name=preset.client_name,
            domain=preset.domain,
            raw_brief=preset.raw_brief,
            target_timeline_weeks=preset.target_timeline_weeks,
            team_size=preset.team_size,
            hourly_rate=95.0 if idx == 0 else 110.0,
            contingency_pct=15.0,
            status="draft",
        )
        db.add(project)
        db.commit()
        db.refresh(project)
        apply_analysis_to_project(db, project, preferred_mode="heuristic", settings=settings)
        if idx == 1:
            for req in project.requirements:
                req.is_approved = True
            for risk in project.risks:
                risk.status = "mitigated"
            for q in project.clarifications:
                q.is_answered = True
                q.answer = "Confirmed with client stakeholder during discovery workshop."
            project.status = "approved"
            from backend.app.services.calculator import recalculate_project_metrics
            recalculate_project_metrics(project)
            db.commit()
        created += 1

    return created


if __name__ == "__main__":
    init_db()
    session = SessionLocal()
    try:
        count = seed_database(session)
        print(f"Database initialized. Seeded {count} sample project(s).")
    finally:
        session.close()
