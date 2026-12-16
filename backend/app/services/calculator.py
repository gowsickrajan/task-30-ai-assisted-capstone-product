"""Effort, budget, schedule feasibility, and scope readiness calculations."""

import json
import math
from typing import Dict, List

from ..models.entities import Project
from ..schemas.schemas import EstimationSummary, PhaseEstimate


EFFECTIVE_HOURS_PER_DEV_WEEK = 32.0  # Accounts for ceremonies, code reviews, and context switching


def compute_phase_breakdown(base_hours: float, has_ai_or_integrations: bool = True) -> List[Dict]:
    """Distribute base engineering hours across delivery phases."""
    if base_hours <= 0:
        return []

    weights = [
        ("Discovery, UX & Wireframes", 0.14, "Requirements sign-off, user flows, and responsive UI specs"),
        ("Backend API & Database", 0.30, "Relational schema, REST endpoints, validation, and security"),
        ("Frontend Application UI", 0.28, "Responsive views, state management, forms, and error states"),
        (
            "AI & Third-Party Integrations" if has_ai_or_integrations else "Core Domain Workflows",
            0.14,
            "External connectors, webhooks, fallback logic, and async jobs",
        ),
        ("QA Testing & Deployment", 0.14, "Automated tests, UAT verification, CI/CD, and production setup"),
    ]

    breakdown = []
    allocated = 0.0
    for index, (phase, weight, notes) in enumerate(weights):
        if index == len(weights) - 1:
            hours = round(max(0.0, base_hours - allocated), 1)
        else:
            hours = round(base_hours * weight, 1)
            allocated += hours
        breakdown.append(
            {
                "phase": phase,
                "hours": hours,
                "percentage": round(weight * 100, 1),
                "notes": notes,
            }
        )
    return breakdown


def compute_estimation_summary(
    base_hours: float,
    hourly_rate: float,
    contingency_pct: float,
    team_size: int,
    target_timeline_weeks: int,
) -> EstimationSummary:
    """Compute buffered hours, cost, projected weeks, and schedule feasibility."""
    base = round(max(0.0, float(base_hours)), 1)
    contingency_hours = round(base * (float(contingency_pct) / 100.0), 1)
    total_hours = round(base + contingency_hours, 1)
    estimated_cost = round(total_hours * float(hourly_rate), 2)

    weekly_capacity = max(1, int(team_size)) * EFFECTIVE_HOURS_PER_DEV_WEEK
    projected_weeks = round(total_hours / weekly_capacity, 1) if total_hours > 0 else 0.0
    target_weeks = max(1, int(target_timeline_weeks))
    variance = round(projected_weeks - target_weeks, 1)
    is_feasible = projected_weeks <= target_weeks

    recommended_team_size = max(
        1,
        math.ceil(total_hours / (target_weeks * EFFECTIVE_HOURS_PER_DEV_WEEK)) if total_hours > 0 else team_size,
    )

    return EstimationSummary(
        base_hours=base,
        contingency_hours=contingency_hours,
        total_hours=total_hours,
        estimated_cost=estimated_cost,
        projected_weeks=projected_weeks,
        target_timeline_weeks=target_weeks,
        is_timeline_feasible=is_feasible,
        schedule_variance_weeks=variance,
        recommended_team_size=recommended_team_size,
    )


def compute_readiness_score(project: Project) -> int:
    """Calculate a 0-100 project readiness score based on clarity, approvals, and risk posture."""
    if not project.requirements and project.analysis_engine == "pending":
        return 0

    score = 45

    # Brief richness (+10 max)
    brief_words = len((project.raw_brief or "").split())
    if brief_words >= 80:
        score += 10
    elif brief_words >= 35:
        score += 6
    else:
        score += 2

    # Requirement coverage & approval (+20 max)
    reqs = project.requirements or []
    if reqs:
        approved_ratio = sum(1 for r in reqs if r.is_approved) / len(reqs)
        score += 8 + round(approved_ratio * 12)

    # Answered clarification questions (+15 max)
    questions = project.clarifications or []
    if questions:
        answered_ratio = sum(1 for q in questions if q.is_answered) / len(questions)
        score += round(answered_ratio * 15)
    else:
        score += 10

    # Risk penalties / mitigations (+10 or -20)
    risks = project.risks or []
    open_high = sum(1 for r in risks if r.status == "open" and r.severity in ("high", "critical"))
    open_med = sum(1 for r in risks if r.status == "open" and r.severity == "medium")
    mitigated = sum(1 for r in risks if r.status in ("mitigated", "accepted"))
    if risks:
        score += min(10, mitigated * 3)
        score -= min(20, open_high * 5 + open_med * 2)

    # Timeline feasibility bonus/penalty
    est = compute_estimation_summary(
        project.total_estimated_hours,
        project.hourly_rate,
        project.contingency_pct,
        project.team_size,
        project.target_timeline_weeks,
    )
    if est.base_hours > 0:
        if est.is_timeline_feasible:
            score += 5
        elif est.schedule_variance_weeks > 3:
            score -= 8
        else:
            score -= 4

    return max(5, min(100, int(score)))


def recalculate_project_metrics(project: Project) -> None:
    """Synchronize project total_estimated_hours, phase_breakdown_json, and readiness_score."""
    reqs = project.requirements or []
    base_hours = round(sum(float(r.estimated_hours or 0.0) for r in reqs), 1)
    project.total_estimated_hours = base_hours

    has_integrations = any(r.category in ("integration", "security") for r in reqs)
    breakdown = compute_phase_breakdown(base_hours, has_ai_or_integrations=has_integrations)
    project.phase_breakdown_json = json.dumps(breakdown)
    project.readiness_score = compute_readiness_score(project)


def parse_architecture_json(raw: str) -> Dict[str, str]:
    try:
        parsed = json.loads(raw or "{}")
        return parsed if isinstance(parsed, dict) else {}
    except json.JSONDecodeError:
        return {}


def parse_phase_breakdown_json(raw: str) -> List[PhaseEstimate]:
    try:
        parsed = json.loads(raw or "[]")
        if isinstance(parsed, list):
            return [PhaseEstimate(**item) for item in parsed if isinstance(item, dict)]
    except (json.JSONDecodeError, TypeError, ValueError):
        pass
    return []
