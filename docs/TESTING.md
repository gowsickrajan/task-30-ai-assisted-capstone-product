# Testing & Quality Assurance Report — ScopeGuard AI

## 1. Testing Strategy & Coverage Matrix

ScopeGuard AI is verified across four complementary automated and interactive testing layers:

| Layer | Framework / Tool | Location | Coverage Areas |
| :--- | :--- | :--- | :--- |
| **Backend Unit Tests** | `pytest` | `tests/test_unit_calculator_and_analyzer.py` | Effort/cost math, phase hour reconciliation, timeline feasibility, readiness score progression, Smart Heuristic NLP capability & risk detection |
| **AI Integration & Export Tests** | `pytest` + `monkeypatch` | `tests/test_ai_fallback_and_export.py` | Gemini API failure graceful fallback (no key leakage), OpenAI JSON normalization, Markdown & JSON proposal exporters |
| **API, Validation, DB & Workflow Tests** | `pytest` + `TestClient` + isolated SQLite | `tests/test_api_and_workflows.py` | `/api/health`, `/api/presets`, Pydantic 422 input validation, 404 error handling, full end-to-end project -> requirements -> clarifications -> risks -> duplicate -> export -> cascade delete workflow, workspace settings persistence |
| **Frontend Component & UI Tests** | `vitest` + `@testing-library/react` | `frontend/src/__tests__/App.test.jsx` | Dashboard KPI rendering, New Scope Analysis modal & preset loading, Workspace & AI Settings navigation |
| **Live Browser E2E & Responsive Verification** | Playwright + Microsoft Edge (Headless) | Executed against live `127.0.0.1:8000` & `127.0.0.1:5173` | Full interactive flow, zero console/HTTP errors, desktop (`1440x900`), tablet (`768x1024`), and mobile (`390x844`) overflow checks |

---

## 2. How to Run Tests Locally

### Backend Test Suite (`pytest`)
```bash
cd "Task 30"
.\.venv\Scripts\python.exe -m pytest tests -v
# On Linux/macOS:
# .venv/bin/python -m pytest tests -v
```

### Frontend Component Test Suite (`vitest`)
```bash
cd "Task 30/frontend"
npm test
```

### Frontend Production Build Check
```bash
cd "Task 30/frontend"
npm run build
```

---

## 3. Actual Executed Test Results (Post-Final Edit)

### A. Backend Automated Suite (`pytest tests -v`)
```text
============================= test session starts =============================
platform win32 -- Python 3.14.3, pytest-9.2.0, pluggy-1.7.0
collected 12 items

tests/test_ai_fallback_and_export.py::test_gemini_failure_falls_back_gracefully PASSED [  8%]
tests/test_ai_fallback_and_export.py::test_openai_success_normalization PASSED [ 16%]
tests/test_ai_fallback_and_export.py::test_markdown_and_json_exporters PASSED [ 25%]
tests/test_api_and_workflows.py::test_health_and_presets_endpoints PASSED [ 33%]
tests/test_api_and_workflows.py::test_input_validation_rejects_invalid_project_payloads PASSED [ 41%]
tests/test_api_and_workflows.py::test_full_end_to_end_scoping_workflow_and_db_cascade PASSED [ 50%]
tests/test_api_and_workflows.py::test_workspace_settings_persistence_and_no_secret_leak PASSED [ 58%]
tests/test_unit_calculator_and_analyzer.py::test_estimation_summary_feasibility_and_cost PASSED [ 66%]
tests/test_unit_calculator_and_analyzer.py::test_estimation_summary_detects_infeasible_schedule PASSED [ 75%]
tests/test_unit_calculator_and_analyzer.py::test_phase_breakdown_sums_to_base_hours PASSED [ 83%]
tests/test_unit_calculator_and_analyzer.py::test_readiness_score_improves_with_approvals_and_answers PASSED [ 91%]
tests/test_unit_calculator_and_analyzer.py::test_heuristic_analyzer_detects_domain_capabilities_and_risks PASSED [100%]

======================== 12 passed, 1 warning in 1.20s ========================
```

### B. Frontend Component Suite (`npm test` / Vitest)
```text
 RUN  v2.1.9 C:/Users/ADMIN/Documents/task 30 capstone AI assisted product/Task 30/frontend

 ✓ src/__tests__/App.test.jsx (3 tests) 609ms
   ✓ ScopeGuard AI Frontend > renders dashboard KPIs and project cards
   ✓ ScopeGuard AI Frontend > opens New Scope Analysis modal and loads a sample preset
   ✓ ScopeGuard AI Frontend > navigates to Workspace & AI Settings view

 Test Files  1 passed (1)
      Tests  3 passed (3)
   Start at  23:06:39
   Duration  4.56s
```
*(Note: Frontend component tests mock `src/api/client.js` to isolate UI state and rendering behavior; live API integration is verified separately via `pytest` and live browser E2E checks.)*

### C. Live Browser End-to-End & Responsive Verification
Executed in headless Microsoft Edge against live FastAPI (`127.0.0.1:8000`) and Vite (`127.0.0.1:5173`) servers:
- **Console Errors:** `0`
- **Failed HTTP Requests (`>= 400`):** `0`
- **Tablet Viewport (`768x1024`) Horizontal Overflow:** `False` (no overflow)
- **Mobile Viewport (`390x844`) Horizontal Overflow:** `False` (no overflow)
- **Verified User Workflows:** Portfolio load -> New Scope modal + sample preset -> AI analysis persistence -> Requirement approval toggle -> Risk Register view -> Client Q&A answer saving -> Budget & Export tab -> Workspace & AI Settings diagnostics.

---

## 4. Defects Discovered & Fixed During QA

1. **Missing Favicon Console 404:** Initial browser verification detected a `404 (Not Found)` console error for `/favicon.ico`. Fixed by embedding an inline SVG shield icon in `frontend/index.html`, reducing console errors to `0`.
2. **Vitest Duplicate Text Query:** `MedPulse Telehealth Booking` rendered simultaneously in the sidebar project switcher and dashboard card; updated `App.test.jsx` to assert with `findAllByText`.
3. **Toast Stacking Overlap:** Rapid consecutive actions stacked multiple toast banners over phase breakdown bars; capped visible toast stack and shortened auto-dismiss duration in `frontend/src/App.jsx`.
4. **Seeded Approved Project Readiness:** Improved `database/seed.py` so the pre-approved FinTech demo project seeds with approved requirements, mitigated risks, and answered questions (`100/100` readiness) for realistic portfolio contrast.
