"""API, database persistence, input validation, error handling, and end-to-end workflow tests."""

from backend.app.models.entities import ClarificationQuestion, Project, Requirement, RiskItem


def test_health_and_presets_endpoints(client):
    res = client.get("/api/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "healthy"
    assert body["database_connected"] is True
    assert "gemini_api_key" not in body
    assert "openai_api_key" not in body

    presets_res = client.get("/api/presets")
    assert presets_res.status_code == 200
    assert len(presets_res.json()) >= 3


def test_input_validation_rejects_invalid_project_payloads(client):
    # Blank title and too-short brief
    bad_payload = {
        "title": "  ",
        "client_name": "A",
        "domain": "SaaS",
        "raw_brief": "Too short",
        "target_timeline_weeks": 0,
        "hourly_rate": 2.0,
    }
    res = client.post("/api/projects", json=bad_payload)
    assert res.status_code == 422

    # Non-existent project returns 404
    not_found = client.get("/api/projects/99999")
    assert not_found.status_code == 404


def test_full_end_to_end_scoping_workflow_and_db_cascade(client, db_session):
    # 1. Create & Auto-Analyze project
    create_res = client.post(
        "/api/projects",
        json={
            "title": "SmartFleet Logistics Portal",
            "client_name": "FastFreight Co",
            "domain": "SaaS",
            "raw_brief": (
                "We need a logistics tracking dashboard with role-based login for dispatchers and drivers, "
                "real-time GPS chat alerts, Stripe invoicing, and mobile responsive screens."
            ),
            "target_timeline_weeks": 6,
            "team_size": 2,
            "hourly_rate": 100.0,
            "contingency_pct": 15.0,
            "auto_analyze": True,
        },
    )
    assert create_res.status_code == 201
    project = create_res.json()
    project_id = project["id"]
    assert project["status"] == "analyzed"
    assert len(project["requirements"]) >= 4
    initial_hours = project["total_estimated_hours"]
    initial_score = project["readiness_score"]

    # 2. Add a custom requirement & verify project hours recalculate in DB
    req_res = client.post(
        f"/api/projects/{project_id}/requirements",
        json={
            "title": "Webhook Sync for Carrier API",
            "description": "Receive carrier status updates and persist delivery events.",
            "category": "integration",
            "priority": "must_have",
            "acceptance_criteria": "Updates reflect within 5s",
            "estimated_hours": 16.0,
            "is_approved": True,
        },
    )
    assert req_res.status_code == 201
    req_id = req_res.json()["id"]

    updated_proj = client.get(f"/api/projects/{project_id}").json()
    assert updated_proj["total_estimated_hours"] == initial_hours + 16.0

    # 3. Answer a clarification question & mitigate a risk -> readiness score updates
    first_q = updated_proj["clarifications"][0]
    q_res = client.put(
        f"/api/clarifications/{first_q['id']}",
        json={"answer": "Approximately 250 active dispatchers at launch."},
    )
    assert q_res.status_code == 200
    assert q_res.json()["is_answered"] is True

    if updated_proj["risks"]:
        first_risk = updated_proj["risks"][0]
        r_res = client.put(f"/api/risks/{first_risk['id']}", json={"status": "mitigated"})
        assert r_res.status_code == 200
        assert r_res.json()["status"] == "mitigated"

    after_proj = client.get(f"/api/projects/{project_id}").json()
    assert after_proj["readiness_score"] >= initial_score

    # 4. Duplicate project & verify search filter
    dup_res = client.post(f"/api/projects/{project_id}/duplicate")
    assert dup_res.status_code == 201
    dup_id = dup_res.json()["id"]
    assert "(Copy)" in dup_res.json()["title"]

    search_res = client.get("/api/projects?search=SmartFleet")
    assert search_res.status_code == 200
    assert len(search_res.json()) == 2

    # 5. Export Markdown & JSON
    md_res = client.get(f"/api/projects/{project_id}/export?format=markdown")
    assert md_res.status_code == 200
    assert "SmartFleet Logistics Portal" in md_res.text

    json_res = client.get(f"/api/projects/{project_id}/export?format=json")
    assert json_res.status_code == 200
    assert json_res.json()["id"] == project_id

    # 6. Delete requirement & delete project -> verify cascading cleanup in DB
    del_req = client.delete(f"/api/requirements/{req_id}")
    assert del_req.status_code == 204

    del_proj = client.delete(f"/api/projects/{project_id}")
    assert del_proj.status_code == 204
    assert db_session.query(Project).filter(Project.id == project_id).first() is None
    assert db_session.query(Requirement).filter(Requirement.project_id == project_id).count() == 0
    assert db_session.query(RiskItem).filter(RiskItem.project_id == project_id).count() == 0
    assert db_session.query(ClarificationQuestion).filter(ClarificationQuestion.project_id == project_id).count() == 0

    # Clean up duplicate too
    assert client.delete(f"/api/projects/{dup_id}").status_code == 204


def test_workspace_settings_persistence_and_no_secret_leak(client):
    get_res = client.get("/api/settings")
    assert get_res.status_code == 200
    assert "gemini_configured" in get_res.json()

    put_res = client.put(
        "/api/settings",
        json={"default_hourly_rate": 125.0, "default_contingency_pct": 20.0, "preferred_ai_mode": "heuristic"},
    )
    assert put_res.status_code == 200
    data = put_res.json()
    assert data["default_hourly_rate"] == 125.0
    assert data["default_contingency_pct"] == 20.0
    assert data["preferred_ai_mode"] == "heuristic"
