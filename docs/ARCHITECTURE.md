# System Architecture — ScopeGuard AI

## 1. Architectural Overview

**ScopeGuard AI** follows a clean, decoupled **3-Tier Client–Server Architecture** composed of:

1. **Presentation Tier (`frontend/`):** A responsive React 19 + TypeScript/JSX Single Page Application built with Vite and Tailwind CSS, communicating with the backend exclusively via RESTful JSON endpoints.
2. **Application & AI Orchestration Tier (`backend/`):** A FastAPI service layer implementing strict Pydantic request/response validation, business calculations, proposal formatting, and a **Dual-Mode AI Analysis Pipeline** (external LLM adapter with automatic fallback to the Smart Heuristic NLP Engine).
3. **Persistence Tier (`database/`):** A relational SQLite database (upgradeable to PostgreSQL via `DATABASE_URL`) managed through SQLAlchemy 2.0 ORM with cascading foreign keys across projects, requirements, risks, clarification questions, and workspace settings.

---

## 2. Overall System Architecture Diagram

```mermaid
flowchart TB
    subgraph Client["Presentation Tier (React + Vite + Tailwind)"]
        UI[Dashboard & Workspace UI]
        AnalyzerUI[Brief Ingestion & Presets]
        BacklogUI[Requirements & User Stories]
        RiskUI[Risk Register & Clarifications]
        EstUI[Effort, Cost & Export View]
    end

    subgraph API["Application Tier (FastAPI + Pydantic)"]
        Router[REST API Routers /api/*]
        Calc[Effort & Readiness Calculator]
        Exporter[Markdown / JSON Proposal Generator]
        AIOrch[AI Analysis Orchestrator]
        LLM[External LLM Adapter\nGemini / OpenAI via httpx]
        Heuristic[Smart Heuristic NLP Engine\nDeterministic Fallback]
    end

    subgraph Data["Persistence Tier (SQLAlchemy + SQLite/PostgreSQL)"]
        DB[(scopeguard.db)]
        Tables["projects | requirements | risks |\nclarifications | workspace_settings"]
    end

    subgraph External["External Services (Optional)"]
        GeminiAPI[Google Gemini API]
        OpenAIAPI[OpenAI Chat Completions API]
    end

    UI & AnalyzerUI & BacklogUI & RiskUI & EstUI -->|HTTP JSON| Router
    Router --> Calc
    Router --> Exporter
    Router --> AIOrch
    AIOrch -->|If API key configured| LLM
    LLM -->|HTTPS + Timeout| GeminiAPI
    LLM -->|HTTPS + Timeout| OpenAIAPI
    LLM -->|On failure or unconfigured| Heuristic
    AIOrch -->|Structured Scope Output| Router
    Router -->|SQLAlchemy ORM| DB
    DB --- Tables
```

---

## 3. Frontend Architecture

The frontend (`Task 30/frontend/`) is structured around modular, reusable components and centralized API state management:

```text
frontend/
├── index.html
├── package.json
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
└── src/
    ├── main.jsx                  # Application bootstrap
    ├── App.jsx                   # Root layout, navigation, toast notifications, view routing
    ├── api/
    │   └── client.js             # Typed fetch wrapper, standardized error parsing, all API calls
    ├── components/
    │   ├── Sidebar.jsx           # Collapsible desktop sidebar + mobile drawer navigation
    │   ├── DashboardView.jsx     # KPI cards, status/risk charts, project search & filters
    │   ├── NewProjectModal.jsx   # Create project form, .txt/.md file upload, preset brief selector
    │   ├── ProjectDetailView.jsx # Tabbed workspace for a selected project
    │   ├── OverviewTab.jsx       # Executive summary, Readiness gauge, Architecture stack, Brief editor
    │   ├── RequirementsTab.jsx   # Functional/NFR CRUD, MoSCoW badges, approval & hours editing
    │   ├── RisksTab.jsx          # Risk register CRUD, severity/status filters, mitigations
    │   ├── ClarificationsTab.jsx # Client Q&A checklist, answer recording, score impact
    │   ├── EstimatorTab.jsx      # Phase effort breakdown, budget/timeline feasibility & exports
    │   ├── SettingsView.jsx      # Workspace defaults & live backend/AI health diagnostics
    │   └── Toast.jsx             # Accessible success/error/info notification banner stack
    └── utils/
        └── formatters.js         # Currency, hours, date, status badge helpers
```

### Frontend Design Principles
- **Zero Secrets in Client:** The frontend never reads, stores, or requests API keys; it only inspects sanitized capability flags returned by `/api/health` and `/api/settings`.
- **Optimistic & Consistent Feedback:** Every mutation triggers loading indicators, recalculates derived metrics from authoritative backend responses, and displays clear toast notifications.
- **Responsive Breakpoints:** Mobile-first Tailwind grid layout adapting from 1 column on phones (`<768px`), 2 columns on tablets (`768px–1279px`), to full multi-panel workspace on desktops (`>=1280px`).

---

## 4. Backend Architecture

The backend (`Task 30/backend/app/`) uses a layered FastAPI architecture:

```text
backend/app/
├── __init__.py
├── main.py                # FastAPI app initialization, CORS, lifespan DB init, health endpoint
├── config.py              # Pydantic BaseSettings reading .env safely
├── database.py            # SQLAlchemy engine, SessionLocal, Base, get_db dependency
├── models/
│   └── entities.py        # ORM models: Project, Requirement, RiskItem, ClarificationQuestion, WorkspaceSetting
├── schemas/
│   └── schemas.py         # Pydantic v2 input validation & response serialization schemas
├── routers/
│   ├── projects.py        # Project CRUD, duplicate, analyze, export endpoints + sample presets
│   ├── items.py           # Requirement, RiskItem, and ClarificationQuestion CRUD endpoints
│   └── settings.py        # Workspace settings GET/PUT + system diagnostics
└── services/
    ├── analyzer.py        # AI Orchestrator + Gemini/OpenAI adapters + Smart Heuristic NLP Engine
    ├── calculator.py      # Readiness score, phase hours breakdown, cost & schedule feasibility logic
    └── exporter.py        # Client-ready Markdown & JSON proposal builder
```

---

## 5. Database Architecture

The relational schema enforces strict referential integrity with `ON DELETE CASCADE` so deleting a project cleanly removes all dependent requirements, risks, and clarification questions.

```mermaid
erDiagram
    PROJECTS ||--o{ REQUIREMENTS : contains
    PROJECTS ||--o{ RISK_ITEMS : tracks
    PROJECTS ||--o{ CLARIFICATION_QUESTIONS : raises

    PROJECTS {
        int id PK
        string title
        string client_name
        string domain
        text raw_brief
        text summary
        string status
        int target_timeline_weeks
        int team_size
        float hourly_rate
        float contingency_pct
        int readiness_score
        float total_estimated_hours
        string analysis_engine
        text fallback_notice
        json architecture_json
        json phase_breakdown_json
        datetime created_at
        datetime updated_at
    }

    REQUIREMENTS {
        int id PK
        int project_id FK
        string code
        string title
        text description
        string category
        string priority
        text acceptance_criteria
        float estimated_hours
        boolean is_approved
        datetime created_at
    }

    RISK_ITEMS {
        int id PK
        int project_id FK
        string title
        text description
        string category
        string severity
        string likelihood
        text mitigation
        string status
        datetime created_at
    }

    CLARIFICATION_QUESTIONS {
        int id PK
        int project_id FK
        text question
        string category
        string priority
        boolean is_answered
        text answer
        datetime created_at
    }

    WORKSPACE_SETTINGS {
        int id PK
        float default_hourly_rate
        float default_contingency_pct
        int default_team_size
        int default_timeline_weeks
        string preferred_ai_mode
        datetime updated_at
    }
```

---

## 6. API Communication Contract

All endpoints are served under `/api` using standard HTTP status codes (`200`, `201`, `400`, `404`, `422`, `500`):

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Health check, DB connectivity, and sanitized AI provider status |
| `GET` | `/api/presets` | List built-in demo client brief templates |
| `GET` | `/api/projects` | List projects with optional `?search=`, `?status=`, `?domain=` filters |
| `POST` | `/api/projects` | Create a new project (with optional immediate auto-analysis) |
| `GET` | `/api/projects/{id}` | Retrieve full project with requirements, risks, and clarifications |
| `PUT` | `/api/projects/{id}` | Update project metadata, rate, timeline, contingency, or status |
| `DELETE` | `/api/projects/{id}` | Delete project and cascade all child records |
| `POST` | `/api/projects/{id}/duplicate` | Clone an existing project and all child items |
| `POST` | `/api/projects/{id}/analyze` | Run AI/Heuristic analysis on the project brief and persist results |
| `GET` | `/api/projects/{id}/export?format=markdown\|json` | Generate downloadable client proposal |
| `POST` | `/api/projects/{id}/requirements` | Add a custom requirement/user story |
| `PUT` | `/api/requirements/{req_id}` | Update requirement details, hours, priority, or approval |
| `DELETE` | `/api/requirements/{req_id}` | Delete a requirement and recalculate project totals |
| `POST` | `/api/projects/{id}/risks` | Add a custom risk item |
| `PUT` | `/api/risks/{risk_id}` | Update risk status, severity, or mitigation |
| `DELETE` | `/api/risks/{risk_id}` | Delete a risk item |
| `POST` | `/api/projects/{id}/clarifications` | Add a client clarification question |
| `PUT` | `/api/clarifications/{q_id}` | Record client answer or toggle answered status |
| `DELETE` | `/api/clarifications/{q_id}` | Delete a clarification question |
| `GET` | `/api/settings` | Fetch persistent workspace defaults & AI provider availability |
| `PUT` | `/api/settings` | Update persistent workspace defaults |

---

## 7. AI Integration & Data Flow Diagram

The AI pipeline enforces **strict validation, security, and graceful fallback**:

```mermaid
sequenceDiagram
    actor User
    participant FE as React Frontend
    participant API as FastAPI Backend
    participant Orch as AI Orchestrator
    participant LLM as Gemini / OpenAI API
    participant Heur as Smart Heuristic Engine
    participant DB as SQLite / PostgreSQL

    User->>FE: Click "Analyze Brief"
    FE->>API: POST /api/projects/{id}/analyze
    API->>DB: Load Project & Raw Brief
    API->>Orch: analyze_brief(brief, domain, timeline, team_size)

    alt AI_PROVIDER is gemini/openai (or auto with valid key)
        Orch->>LLM: HTTPS POST (strict JSON prompt, timeout=20s)
        alt Valid JSON response matching schema
            LLM-->>Orch: Structured Scope JSON
            Orch-->>API: Result (engine="gemini"|"openai", fallback=None)
        else Timeout / HTTP Error / Malformed JSON
            LLM-->>Orch: Error caught safely
            Orch->>Heur: Fallback execution
            Heur-->>Orch: Structured Scope JSON
            Orch-->>API: Result (engine="heuristic_fallback", notice="API unavailable")
        end
    else Heuristic mode or no API key configured
        Orch->>Heur: Direct deterministic analysis
        Heur-->>Orch: Structured Scope JSON
        Orch-->>API: Result (engine="heuristic", notice=None)
    end

    API->>API: Recalculate hours, cost, feasibility & readiness score
    API->>DB: Save Requirements, Risks, Clarifications & Stack
    DB-->>API: Committed Project Record
    API-->>FE: 200 OK (Full Project JSON)
    FE-->>User: Render updated Backlog, Risks, Clarifications & Toast
```

---

## 8. Technology Stack Justification

| Layer | Technology | Rationale |
| :--- | :--- | :--- |
| **Frontend** | **React 19 + Vite + Tailwind CSS** | Component modularity, instant HMR dev builds, clean utility styling, and responsive design across all viewports. |
| **Icons** | **Lucide React** | Crisp, consistent vector iconography with tiny bundle footprint. |
| **Backend API** | **FastAPI (Python 3.14)** | High-performance async/sync support, automatic OpenAPI docs (`/docs`), and native Pydantic v2 validation. |
| **ORM & Database** | **SQLAlchemy 2.0 + SQLite (PostgreSQL-ready)** | Zero-config local relational persistence with clean migration path to managed PostgreSQL via `DATABASE_URL`. |
| **AI HTTP Client** | **httpx** | Lightweight async/sync HTTP client with strict timeouts and clean error handling without heavy vendor lock-in. |
| **Testing** | **Pytest + FastAPI TestClient + Vitest** | Comprehensive unit, integration, validation, database, and end-to-end workflow testing. |
| **Deployment** | **Docker + Docker Compose + Nginx / Render** | Reproducible production containers with static SPA serving and reverse-proxied API routing. |
