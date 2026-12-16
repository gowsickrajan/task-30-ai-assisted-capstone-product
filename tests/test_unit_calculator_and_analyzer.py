"""Unit tests for effort calculator, readiness score, and Smart Heuristic NLP analyzer."""

from types import SimpleNamespace

from backend.app.config import Settings
from backend.app.services.analyzer import analyze_project_brief
from backend.app.services.calculator import (
    compute_estimation_summary,
    compute_phase_breakdown,
    compute_readiness_score,
)


def test_estimation_summary_feasibility_and_cost():
    summary = compute_estimation_summary(
        base_hours=160.0,
        hourly_rate=100.0,
        contingency_pct=20.0,
        team_size=2,
        target_timeline_weeks=4,
    )
    assert summary.base_hours == 160.0
    assert summary.contingency_hours == 32.0
    assert summary.total_hours == 192.0
    assert summary.estimated_cost == 19200.0
    assert summary.projected_weeks == 3.0
    assert summary.is_timeline_feasible is True
    assert summary.schedule_variance_weeks == -1.0


def test_estimation_summary_detects_infeasible_schedule():
    summary = compute_estimation_summary(
        base_hours=240.0,
        hourly_rate=95.0,
        contingency_pct=15.0,
        team_size=1,
        target_timeline_weeks=4,
    )
    assert summary.total_hours == 276.0
    assert summary.projected_weeks == 8.6
    assert summary.is_timeline_feasible is False
    assert summary.recommended_team_size >= 3


def test_phase_breakdown_sums_to_base_hours():
    phases = compute_phase_breakdown(145.5, has_ai_or_integrations=True)
    assert len(phases) == 5
    total = round(sum(p["hours"] for p in phases), 1)
    assert total == 145.5


def test_readiness_score_improves_with_approvals_and_answers():
    proj = SimpleNamespace(
        raw_brief=" ".join(["word"] * 90),
        analysis_engine="heuristic",
        hourly_rate=95.0,
        contingency_pct=15.0,
        team_size=4,
        target_timeline_weeks=10,
        total_estimated_hours=100.0,
        requirements=[
            SimpleNamespace(is_approved=False),
            SimpleNamespace(is_approved=False),
        ],
        clarifications=[
            SimpleNamespace(is_answered=False),
            SimpleNamespace(is_answered=False),
        ],
        risks=[
            SimpleNamespace(status="open", severity="high"),
        ],
    )
    low_score = compute_readiness_score(proj)

    proj.requirements = [SimpleNamespace(is_approved=True), SimpleNamespace(is_approved=True)]
    proj.clarifications = [SimpleNamespace(is_answered=True), SimpleNamespace(is_answered=True)]
    proj.risks = [SimpleNamespace(status="mitigated", severity="high")]
    high_score = compute_readiness_score(proj)

    assert high_score > low_score
    assert 5 <= low_score <= 100
    assert high_score >= 85


def test_heuristic_analyzer_detects_domain_capabilities_and_risks():
    cfg = Settings(ai_provider="heuristic", gemini_api_key="", openai_api_key="")
    result = analyze_project_brief(
        title="ClinicPay Telehealth",
        client_name="CareGroup",
        domain="HealthTech",
        raw_brief=(
            "We need a HIPAA compliant patient portal with Stripe payments, video chat, "
            "appointment booking, AI symptom summary, and mobile responsive UI."
        ),
        target_timeline_weeks=3,
        team_size=2,
        hourly_rate=100.0,
        contingency_pct=15.0,
        preferred_mode="heuristic",
        settings=cfg,
    )
    assert result.engine_used == "heuristic"
    titles = " | ".join(r["title"] for r in result.requirements)
    assert "Payment" in titles
    assert "AI Inference" in titles
    assert "Compliance" in titles
    assert any(r["category"] == "timeline" for r in result.risks)
    assert len(result.clarifications) >= 3
