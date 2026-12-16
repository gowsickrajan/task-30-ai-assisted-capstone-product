"""Client-ready Markdown and JSON proposal generator."""

import json
from datetime import datetime, timezone
from typing import Any, Dict

from ..models.entities import Project
from .calculator import (
    compute_estimation_summary,
    parse_architecture_json,
    parse_phase_breakdown_json,
)


def build_markdown_proposal(project: Project) -> str:
    """Format a complete, client-ready scope & technical proposal in Markdown."""
    arch = parse_architecture_json(project.architecture_json)
    phases = parse_phase_breakdown_json(project.phase_breakdown_json)
    est = compute_estimation_summary(
        project.total_estimated_hours,
        project.hourly_rate,
        project.contingency_pct,
        project.team_size,
        project.target_timeline_weeks,
    )

    lines = [
        f"# Technical Scope & Proposal: {project.title}",
        "",
        f"- **Client:** {project.client_name}",
        f"- **Domain:** {project.domain}",
        f"- **Status:** {project.status.upper()}",
        f"- **Scope Readiness Score:** {project.readiness_score}/100",
        f"- **Generated On:** {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M UTC')}",
        "",
        "---",
        "",
        "## 1. Executive Summary",
        "",
        project.summary or "Pending analysis.",
        "",
        "## 2. Effort, Budget & Timeline Estimate",
        "",
        f"| Metric | Value |",
        f"| :--- | :--- |",
        f"| Base Engineering Hours | {est.base_hours:.1f} hrs |",
        f"| Contingency Buffer ({project.contingency_pct:.0f}%) | {est.contingency_hours:.1f} hrs |",
        f"| **Total Estimated Hours** | **{est.total_hours:.1f} hrs** |",
        f"| Hourly Rate | ${project.hourly_rate:.2f}/hr |",
        f"| **Estimated Investment** | **${est.estimated_cost:,.2f}** |",
        f"| Team Size | {project.team_size} engineer(s) |",
        f"| Target Timeline | {est.target_timeline_weeks} weeks |",
        f"| Projected Timeline | {est.projected_weeks:.1f} weeks ({'Feasible' if est.is_timeline_feasible else f'+{est.schedule_variance_weeks:.1f} wks over target'}) |",
        "",
    ]

    if phases:
        lines.extend([
            "### Phase-by-Phase Breakdown",
            "",
            "| Phase | Hours | Share | Notes |",
            "| :--- | ---: | ---: | :--- |",
        ])
        for p in phases:
            lines.append(f"| {p.phase} | {p.hours:.1f}h | {p.percentage:.0f}% | {p.notes} |")
        lines.append("")

    if arch:
        lines.extend([
            "## 3. Recommended Technical Architecture",
            "",
            "| Layer | Recommendation |",
            "| :--- | :--- |",
        ])
        for layer, rec in arch.items():
            lines.append(f"| {layer.replace('_', ' ').title()} | {rec} |")
        lines.append("")

    lines.extend([
        "## 4. Prioritized Requirements & User Stories",
        "",
        "| Code | Title | Category | Priority | Est. Hours | Approved |",
        "| :--- | :--- | :--- | :--- | ---: | :---: |",
    ])
    for req in project.requirements:
        approved = "Yes" if req.is_approved else "Pending"
        lines.append(
            f"| {req.code} | {req.title} | {req.category.replace('_', ' ')} | {req.priority.replace('_', ' ')} | {req.estimated_hours:.1f}h | {approved} |"
        )
    lines.append("")

    for req in project.requirements:
        lines.extend([
            f"### {req.code}: {req.title}",
            f"{req.description}",
        ])
        if req.acceptance_criteria:
            lines.append(f"- **Acceptance Criteria:** {req.acceptance_criteria}")
        lines.append("")

    lines.extend([
        "## 5. Risk Register & Mitigation Plan",
        "",
    ])
    if project.risks:
        lines.extend([
            "| Risk | Severity | Likelihood | Status | Mitigation |",
            "| :--- | :--- | :--- | :--- | :--- |",
        ])
        for risk in project.risks:
            lines.append(
                f"| **{risk.title}** — {risk.description} | {risk.severity.upper()} | {risk.likelihood} | {risk.status} | {risk.mitigation} |"
            )
    else:
        lines.append("No risks recorded.")
    lines.append("")

    lines.extend([
        "## 6. Client Clarification Questions",
        "",
    ])
    if project.clarifications:
        for idx, q in enumerate(project.clarifications, start=1):
            status_tag = "Answered" if q.is_answered else "Open"
            lines.append(f"{idx}. **[{status_tag} | {q.priority.upper()}]** {q.question}")
            if q.answer:
                lines.append(f"   - *Client Response:* {q.answer}")
    else:
        lines.append("No open questions.")
    lines.append("")

    return "\n".join(lines)


def build_json_export(project: Project) -> str:
    """Serialize full project scope as formatted JSON."""
    est = compute_estimation_summary(
        project.total_estimated_hours,
        project.hourly_rate,
        project.contingency_pct,
        project.team_size,
        project.target_timeline_weeks,
    )
    payload: Dict[str, Any] = {
        "id": project.id,
        "title": project.title,
        "client_name": project.client_name,
        "domain": project.domain,
        "status": project.status,
        "readiness_score": project.readiness_score,
        "analysis_engine": project.analysis_engine,
        "summary": project.summary,
        "architecture": parse_architecture_json(project.architecture_json),
        "phase_breakdown": [p.model_dump() for p in parse_phase_breakdown_json(project.phase_breakdown_json)],
        "estimation": est.model_dump(),
        "requirements": [
            {
                "code": r.code,
                "title": r.title,
                "description": r.description,
                "category": r.category,
                "priority": r.priority,
                "acceptance_criteria": r.acceptance_criteria,
                "estimated_hours": r.estimated_hours,
                "is_approved": r.is_approved,
            }
            for r in project.requirements
        ],
        "risks": [
            {
                "title": r.title,
                "description": r.description,
                "category": r.category,
                "severity": r.severity,
                "likelihood": r.likelihood,
                "mitigation": r.mitigation,
                "status": r.status,
            }
            for r in project.risks
        ],
        "clarifications": [
            {
                "question": q.question,
                "category": q.category,
                "priority": q.priority,
                "is_answered": q.is_answered,
                "answer": q.answer,
            }
            for q in project.clarifications
        ],
    }
    return json.dumps(payload, indent=2)
