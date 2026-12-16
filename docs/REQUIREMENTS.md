# Requirements Specification — ScopeGuard AI

## 1. Product Overview

**ScopeGuard AI** is an AI-assisted software scoping, technical architecture, effort estimation, and risk intelligence platform built for freelance engineers, software agencies, product managers, and technical leads. It transforms raw, unstructured client briefs (emails, RFP snippets, meeting notes, or `.txt`/`.md` uploads) into structured engineering deliverables: prioritized functional and non-functional requirements, user stories with acceptance criteria, effort/cost projections, risk registers, client clarification questions, recommended technology stacks, and exportable client-ready proposals.

---

## 2. Problem Statement

Software teams and independent consultants routinely receive vague, incomplete, or overly optimistic project briefs from prospective clients (e.g., *"Build a marketplace with AI matching, instant payouts, and a mobile dashboard in 4 weeks"*). Converting these briefs into accurate project scopes currently suffers from four major pain points:

1. **High Manual Overhead:** Product managers and senior engineers spend 4–10 hours manually extracting requirements, estimating hours, and drafting proposals for every lead.
2. **Hidden Scope Gaps & Ambiguities:** Implicit requirements—such as authentication/RBAC, compliance (GDPR, PCI-DSS, HIPAA), notifications, search, audit logging, and error recovery—are frequently overlooked during initial discovery, leading to costly scope creep.
3. **Inconsistent Estimation & Timeline Risk:** Without structured phase breakdowns and buffer rules, teams underestimate QA, integration, and deployment effort against unrealistic client deadlines.
4. **Fragmented Documentation:** Requirements, risks, open client questions, and cost estimates live in scattered spreadsheets and documents instead of one auditable workspace.

---

## 3. Proposed Solution

ScopeGuard AI provides a unified web workspace backed by a relational database and a resilient dual-mode **AI Brief Analysis Engine**:

- **Structured AI Extraction:** Analyzes raw client briefs via an external LLM (Google Gemini or OpenAI, when configured securely on the backend) or via a built-in deterministic **Smart Heuristic NLP Engine** fallback when no API key is present or when external API calls fail.
- **Interactive Scope & Story Management:** Generates editable functional/non-functional requirements and user stories with MoSCoW priorities (`must_have`, `should_have`, `nice_to_have`), story points, and hour estimates.
- **Automated Risk & Clarification Engine:** Flags scope ambiguity, timeline feasibility mismatches, security/compliance obligations, and third-party dependencies, paired with actionable mitigation plans and client clarification questions.
- **Real-Time Effort, Cost & Feasibility Calculator:** Breaks hours down across delivery phases (`Discovery & UX`, `Backend & Database`, `Frontend UI`, `AI & Integrations`, `QA & DevOps`), applies configurable contingency buffers, and compares projected weeks against target deadlines.
- **Client-Ready Exports:** Generates clean Markdown (`.md`), JSON (`.json`), and print-ready proposal reports directly from the live project state.

---

## 4. Target Users

| Persona | Role | Primary Goal |
| :--- | :--- | :--- |
| **Agency Solutions Architect** | Leads pre-sales technical discovery | Rapidly produce accurate technical scopes, stack choices, and risk disclosures for client proposals |
| **Freelance Full-Stack Developer** | Independent contractor | Avoid underbidding and protect against scope creep with clear requirements and client Q&A |
| **Product Manager / Tech Lead** | Owns product backlog & delivery | Convert stakeholder notes into prioritized user stories, effort estimates, and architecture plans |
| **Startup Founder (Non-Technical)** | Evaluates build feasibility | Understand realistic timelines, budgets, compliance needs, and technical trade-offs before hiring |

---

## 5. Functional Requirements

### FR-1: Project Workspace Management
- **FR-1.1:** Users shall be able to create new scoping projects with title, client name, industry domain, raw brief text, target timeline (weeks), team size, and hourly rate.
- **FR-1.2:** Users shall be able to import raw brief text from `.txt` or `.md` files or select from built-in realistic sample briefs.
- **FR-1.3:** Users shall be able to search projects by title/client and filter by status (`draft`, `analyzed`, `approved`, `archived`) and domain.
- **FR-1.4:** Users shall be able to edit project metadata, duplicate existing projects, archive/restore projects, and delete projects with confirmation.

### FR-2: AI-Assisted Brief Analysis
- **FR-2.1:** Users shall be able to trigger AI analysis on any project brief with a single action.
- **FR-2.2:** The backend shall support configurable AI providers (`auto`, `gemini`, `openai`, `heuristic`) without ever exposing API keys to the frontend.
- **FR-2.3:** When an external LLM call fails, times out, or is unconfigured, the system shall automatically fall back to the deterministic Smart Heuristic Engine and clearly report the engine used and fallback reason.
- **FR-2.4:** Analysis output shall populate: executive summary, readiness score (`0–100`), recommended architecture stack, phase-by-phase effort breakdown, prioritized requirements/user stories, risk items, and client clarification questions.

### FR-3: Requirements & User Stories CRUD
- **FR-3.1:** Users shall be able to view all generated requirements grouped or filtered by category (`functional`, `non_functional`, `security`, `integration`) and MoSCoW priority.
- **FR-3.2:** Users shall be able to create custom requirements, edit titles/descriptions/acceptance criteria/hours/priority, toggle approval status, and delete requirements.
- **FR-3.3:** Adding, updating, or deleting requirement hours shall automatically recalculate the project's total estimated hours and readiness metrics.

### FR-4: Risk Register & Clarification Q&A
- **FR-4.1:** Users shall be able to inspect detected risks with category, severity (`low`, `medium`, `high`, `critical`), likelihood, impact, and mitigation plan.
- **FR-4.2:** Users shall be able to add custom risks, update risk status (`open`, `mitigated`, `accepted`), edit mitigations, and delete risks.
- **FR-4.3:** Users shall be able to view generated client clarification questions, record client answers, toggle answered status, and add new questions—dynamically improving the project's readiness score.

### FR-5: Effort, Cost & Feasibility Estimator
- **FR-5.1:** The system shall compute subtotal hours, contingency buffer hours, total buffered hours, estimated cost (`total_hours * hourly_rate`), and projected delivery weeks (`total_hours / (team_size * 32)`).
- **FR-5.2:** Users shall be able to adjust hourly rate, team size, target weeks, and contingency percentage and see real-time feasibility alerts when projected weeks exceed target weeks.

### FR-6: Proposal Export & Workspace Settings
- **FR-6.1:** Users shall be able to export a structured Markdown proposal (`.md`), download raw project JSON (`.json`), copy proposal text to clipboard, or trigger browser print/PDF view.
- **FR-6.2:** Users shall be able to view backend health, database status, active AI engine status (masked—no secrets exposed), and persist default hourly rate, contingency percentage, and team size in the database.

---

## 6. Non-Functional Requirements

| ID | Category | Requirement |
| :--- | :--- | :--- |
| **NFR-1** | **Performance** | Standard CRUD API responses shall complete in `< 200ms`; heuristic brief analysis shall complete in `< 500ms`; external LLM calls shall enforce a configurable timeout (`20s` default). |
| **NFR-2** | **Reliability & Resilience** | External AI failures (network timeout, invalid JSON, HTTP 429/5xx) shall gracefully degrade to the Smart Heuristic Engine with zero data loss. |
| **NFR-3** | **Security** | API keys shall be stored exclusively in server-side `.env` variables, excluded from Git, and never returned in API responses or frontend bundles. All inputs shall be validated with Pydantic schemas and parameterized SQLAlchemy queries. |
| **NFR-4** | **Usability & Responsiveness** | The UI shall adapt cleanly across desktop (`>=1280px`), tablet (`768px–1279px`), and mobile (`<768px`) viewports, providing explicit loading, empty, error, and toast notification states. |
| **NFR-5** | **Maintainability** | Code shall maintain clear separation of concerns across `frontend/`, `backend/`, `database/`, and `tests/`, with typed schemas, modular services, and automated test coverage. |
| **NFR-6** | **Portability** | Application shall run locally with SQLite out of the box and support PostgreSQL and Docker containerization for production deployment. |

---

## 7. Main Features Summary

1. **Portfolio KPI Dashboard** — Live metrics, status distribution, risk heatmap summary, and quick filters.
2. **Smart Brief Ingestion** — Paste text, upload `.txt`/`.md`, or load domain presets.
3. **Dual-Mode AI Analysis** — Live Gemini/OpenAI integration + deterministic NLP/heuristic fallback.
4. **Interactive Requirements Backlog** — Full CRUD, MoSCoW prioritization, acceptance criteria, and approval toggles.
5. **Risk Matrix & Mitigation Tracker** — Severity classification, status workflow, and custom risk entry.
6. **Client Clarification Checklist** — Track unanswered client questions and recalculate Readiness Score.
7. **Live Cost & Timeline Simulator** — Interactive sliders/inputs for rate, team size, and contingency buffer.
8. **Architecture Stack Advisor** — Tailored recommendations across Frontend, Backend, Database, Auth, and Hosting.
9. **One-Click Proposal Exporter** — Markdown download, JSON export, clipboard copy, and print-ready layout.
10. **System Diagnostics & Workspace Settings** — Live AI provider status check (without secret exposure) and persistent defaults.

---

## 8. User Stories

1. **US-01 (Brief Analysis):** *As a solutions architect, I want to paste a messy client email and generate structured requirements, risks, and hour estimates in seconds, so that I can respond to leads 5x faster.*
2. **US-02 (Fallback Reliability):** *As a freelance developer running the app offline or without paid LLM credits, I want the analyzer to still produce intelligent domain-specific requirements and estimates, so that my workflow never breaks.*
3. **US-03 (Backlog Refinement):** *As a technical lead, I want to edit requirement priorities, add missing acceptance criteria, and approve items, so that the final scope reflects engineering reality.*
4. **US-04 (Risk & Question Tracking):** *As a product manager, I want to log client answers to clarification questions and update risk statuses, so that our readiness score reflects resolved ambiguities before kickoff.*
5. **US-05 (Budget & Schedule Check):** *As an agency founder, I want to adjust team size and contingency buffer to verify whether a client's 4-week deadline is realistic, so that I can negotiate scope before signing.*
6. **US-06 (Proposal Delivery):** *As a consultant, I want to export a clean Markdown proposal containing scope, architecture, timeline, and open questions, so that I can share it directly with the client.*

---

## 9. System Limitations

1. **Single-Tenant Workspace:** The current release is designed for a single team/consultant workspace without multi-user OAuth/JWT login walls, making onboarding frictionless for local and single-team deployment.
2. **Heuristic Fallback Depth:** While the deterministic Smart Heuristic Engine recognizes 12+ technical capability modules, 7 industry domains, and complex risk patterns, it relies on rule/NLP matching rather than open-ended generative reasoning when external LLM keys are omitted.
3. **Static Currency Assumption:** Cost estimations are calculated in USD (`$`) by default; multi-currency exchange rate conversion is not included in v1.0.
4. **No Direct Jira/Linear Push Yet:** Exports are provided as Markdown, JSON, and printable views rather than direct OAuth webhooks into external issue trackers.

---

## 10. Future Enhancements

1. **Multi-User Authentication & Role-Based Teams:** Add JWT/OAuth2 workspace accounts with Team Admin, Architect, and Client Viewer roles.
2. **External PM Tool Sync:** One-click export of approved user stories directly into Jira, Linear, or GitHub Issues via API integrations.
3. **Versioned Scope Snapshots & Diffing:** Track scope revisions over time to quantify client-requested scope creep between v1 and v2.
4. **Multi-Currency & Custom Rate Cards:** Support role-based billing rates (Senior Engineer, UI Designer, QA) and international currencies.
5. **PDF & DOCX Native Generator:** Server-side branded PDF proposal rendering using WeasyPrint or ReportLab.
