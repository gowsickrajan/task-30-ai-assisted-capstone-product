"""Integration tests for AI provider error handling, graceful fallback, and proposal export."""

from backend.app.config import Settings
from backend.app.services import analyzer
from backend.app.services.exporter import build_json_export, build_markdown_proposal
from backend.app.models.entities import Project, Requirement, RiskItem, ClarificationQuestion


def test_gemini_failure_falls_back_gracefully(monkeypatch):
    def fake_gemini_error(_prompt, _settings):
        raise TimeoutError("Simulated Gemini API timeout")

    monkeypatch.setattr(analyzer, "_call_gemini", fake_gemini_error)
    cfg = Settings(ai_provider="gemini", gemini_api_key="dummy-server-only-key")

    output = analyzer.analyze_project_brief(
        title="Fallback Verification App",
        client_name="Test Corp",
        domain="SaaS",
        raw_brief="Build a SaaS analytics dashboard with user login, Stripe billing, and PDF export.",
        target_timeline_weeks=8,
        team_size=3,
        hourly_rate=95.0,
        contingency_pct=15.0,
        preferred_mode="gemini",
        settings=cfg,
    )

    assert output.engine_used == "heuristic_fallback"
    assert output.fallback_notice is not None
    assert "dummy-server-only-key" not in output.fallback_notice
    assert len(output.requirements) >= 4


def test_openai_success_normalization(monkeypatch):
    def fake_openai_ok(_prompt, _settings):
        return {
            "summary": "Custom AI SaaS platform with billing.",
            "architecture": {
                "frontend": "React + Vite",
                "backend": "FastAPI",
                "database": "PostgreSQL",
                "auth": "JWT",
                "infrastructure": "Docker",
            },
            "requirements": [
                {
                    "code": "FR-01",
                    "title": "Tenant Dashboard",
                    "description": "Display tenant metrics.",
                    "category": "functional",
                    "priority": "must_have",
                    "acceptance_criteria": "Loads in < 1s",
                    "estimated_hours": 24,
                }
            ],
            "risks": [
                {
                    "title": "Data Isolation",
                    "description": "Multi-tenant leak risk",
                    "category": "security_compliance",
                    "severity": "high",
                    "likelihood": "low",
                    "mitigation": "Row-level tenant filtering",
                }
            ],
            "clarifications": [
                {"question": "How many tenants at launch?", "category": "architecture", "priority": "high"}
            ],
        }

    monkeypatch.setattr(analyzer, "_call_openai", fake_openai_ok)
    cfg = Settings(ai_provider="openai", openai_api_key="dummy-openai-key")

    output = analyzer.analyze_project_brief(
        title="Tenant Metrics",
        client_name="CloudCo",
        domain="SaaS",
        raw_brief="Build a multi-tenant analytics portal for SaaS operators.",
        target_timeline_weeks=6,
        team_size=2,
        hourly_rate=100.0,
        contingency_pct=15.0,
        preferred_mode="openai",
        settings=cfg,
    )

    assert output.engine_used == "openai"
    assert output.fallback_notice is None
    assert output.requirements[0]["title"] == "Tenant Dashboard"


def test_markdown_and_json_exporters():
    proj = Project(
        id=1,
        title="Export Test Project",
        client_name="Acme Inc",
        domain="FinTech",
        raw_brief="Build an invoice processing platform.",
        summary="Executive summary text.",
        status="analyzed",
        target_timeline_weeks=8,
        team_size=3,
        hourly_rate=100.0,
        contingency_pct=15.0,
        readiness_score=78,
        total_estimated_hours=40.0,
        analysis_engine="heuristic",
        architecture_json='{"frontend": "React", "backend": "FastAPI"}',
        phase_breakdown_json='[{"phase": "Backend", "hours": 40.0, "percentage": 100.0, "notes": "API"}]',
        requirements=[
            Requirement(
                code="FR-01",
                title="Invoice Upload",
                description="Upload PDF invoices",
                category="functional",
                priority="must_have",
                acceptance_criteria="Accepts PDF <= 10MB",
                estimated_hours=40.0,
                is_approved=True,
            )
        ],
        risks=[
            RiskItem(
                title="OCR Variance",
                description="Scanned receipts vary",
                category="technical_complexity",
                severity="medium",
                likelihood="medium",
                mitigation="Manual review queue",
                status="open",
            )
        ],
        clarifications=[
            ClarificationQuestion(
                question="Max monthly invoices?",
                category="functional",
                priority="high",
                is_answered=True,
                answer="10,000/month",
            )
        ],
    )

    md = build_markdown_proposal(proj)
    assert "# Technical Scope & Proposal: Export Test Project" in md
    assert "FR-01" in md
    assert "OCR Variance" in md
    assert "10,000/month" in md

    raw_json = build_json_export(proj)
    assert '"title": "Export Test Project"' in raw_json
    assert '"estimated_cost": 4600.0' in raw_json
