# Responsible AI Usage Statement — ScopeGuard AI

## 1. AI Tools Used During Development & Runtime

1. **AI Coding Assistant (Development-Time):** Used as an engineering pair-programmer for drafting boilerplate modules, brainstorming edge cases, reviewing schema validation rules, and structuring documentation.
2. **Product Runtime AI Integration (Optional Gemini / OpenAI + Deterministic Fallback):** ScopeGuard AI integrates optional server-side calls to Google Gemini (`gemini-2.5-flash`) or OpenAI (`gpt-4o-mini`) to parse client briefs into structured JSON scopes, backed by a deterministic Smart Heuristic NLP Engine.

---

## 2. How AI Assisted Across Lifecycle Phases

| Phase | How AI Helped | Human Engineering Verification |
| :--- | :--- | :--- |
| **Requirements** | Helped enumerate standard scoping pain points (scope creep, compliance blind spots, schedule compression) and structure user stories. | Reviewed and refined all FR/NFR specifications to match realistic single-team workflows and measurable thresholds. |
| **Architecture** | Assisted in outlining the 3-tier React + FastAPI + SQLite layout and Mermaid diagrams. | Verified every module boundary, cascade foreign key (`ON DELETE CASCADE`), and CORS/env configuration directly against implemented files. |
| **Coding** | Accelerated authoring of Pydantic schemas, Tailwind responsive layouts, and capability-matching rules. | Audited all generated code for duplication, input validation, error handling, and strict separation of client vs. server logic. |
| **Debugging** | Helped diagnose FastAPI 0.168 `_IncludedRouter` route inspection behavior and Vitest `findAllByText` duplicate-element query errors. | Executed actual terminal commands, read full tracebacks, fixed root causes, and re-ran tests to verify resolution. |
| **Testing** | Assisted in drafting test cases covering calculator math, mocked LLM failure fallback, and API cascade deletion. | Ran every `pytest`, `vitest`, and live browser verification locally and inspected actual exit codes and outputs. |

---

## 3. Security, Privacy & API Key Governance

- **No Secrets in Frontend:** API keys (`GEMINI_API_KEY`, `OPENAI_API_KEY`) are read strictly on the backend via `pydantic-settings` from `.env` (which is excluded in `.gitignore`). The `/api/health` and `/api/settings` endpoints return only boolean configuration flags (`true`/`false`), never raw or partially masked keys.
- **No Sensitive Data Leakage in Errors:** When an external LLM call fails, exception type names are surfaced cleanly without echoing request headers or authorization tokens.
- **Offline/Zero-Key Privacy Option:** Users working with confidential NDA client briefs can set `AI_PROVIDER=heuristic` (or leave API keys blank) so brief text never leaves the local server.

---

## 4. Limitations of AI-Generated Output

1. **Heuristic & LLM Estimation Uncertainty:** Effort hours generated from a short text brief are baseline starting estimates—not binding guarantees. Unusual legacy integrations or bespoke UI animations require human tech-lead adjustment.
2. **Potential LLM Hallucinations or Schema Drift:** External LLMs can return wrapped Markdown fences, missing fields, or unrealistic estimates. ScopeGuard mitigates this via `_clean_json_text()` and `_normalize_llm_payload()` strict sanitization, falling back to the deterministic engine if validation fails.
3. **Human-in-the-Loop Necessity:** ScopeGuard AI explicitly avoids auto-approving generated requirements (`is_approved=False` by default) and highlights open client clarification questions so humans retain final sign-off authority.

---

## 5. Safeguards Against Blindly Trusting AI

- **Deterministic Verification:** Every mathematical calculation (contingency hours, cost, projected weeks, readiness score) is computed in deterministic Python (`backend/app/services/calculator.py`), never delegated to an LLM.
- **Automated Regression Suite:** Unit, integration, API validation, and UI tests verify behavior deterministically on every change.
- **Live End-to-End Execution:** The full FastAPI + React + SQLite stack was launched locally and verified against real browser interactions and HTTP responses.
