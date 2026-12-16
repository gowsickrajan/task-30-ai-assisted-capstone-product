# ScopeGuard AI — AI-Assisted Technical Scoping, Architecture & Risk Intelligence

![Python](https://img.shields.io/badge/Python-3.14-blue)
![FastAPI](https://img.shields.io/badge/FastAPI-Backend-009688)
![React](https://img.shields.io/badge/React-18-61DAFB)
![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3.4-38B2AC)
![Tests](https://img.shields.io/badge/Tests-15%20Passed-brightgreen)

---

## 1. Project Title

**ScopeGuard AI** — *AI-Assisted Client Brief Analyzer, Technical Scope Builder & Risk Estimator*

---

## 2. Project Overview

**ScopeGuard AI** is a full-stack web platform built for software engineers, freelance consultants, product managers, and agencies. It transforms raw, unstructured client briefs (emails, RFP paragraphs, meeting notes, or `.txt`/`.md` uploads) into structured engineering deliverables: prioritized functional & non-functional requirements, acceptance criteria, risk registers, client clarification checklists, recommended technology stacks, effort/cost projections, and exportable client proposals.

---

## 3. Problem Statement

Converting vague client briefs into reliable engineering scopes is slow and error-prone:
- Manual discovery and estimation take 4–10 hours per prospective project.
- Implicit requirements (RBAC, payment webhooks, compliance like HIPAA/PCI/GDPR, audit logging, notifications) are frequently missed early, causing costly scope creep.
- Unrealistic client timelines are accepted without objective phase-by-phase capacity checks.

---

## 4. Objectives

- Automate initial brief decomposition while keeping engineering leads in full control of edits and approvals.
- Guarantee **100% uptime and zero secret exposure** through server-side API key management and a deterministic **Smart Heuristic NLP Engine** fallback.
- Provide persistent relational tracking of requirements, risks, client Q&A, readiness scores, and budget/schedule simulations.
- Deliver clean, deployment-ready packaging with comprehensive automated tests and documentation.

---

## 5. Key Features

- **Portfolio Dashboard:** Real-time KPI cards (Active Scopes, Avg. Readiness Score, Pipeline Effort, Open High Risks), domain breakdown bars, keyword search, status/domain filters, duplicate, archive/restore, and delete workflows.
- **Smart Brief Ingestion:** Paste client briefs, upload `.txt`/`.md` files, or load realistic sample presets (`HealthTech`, `FinTech`, `E-Commerce`).
- **Dual-Mode AI Analysis Engine:** Integrates securely with **Google Gemini** or **OpenAI** when configured in `.env`, and automatically falls back to the built-in **Smart Heuristic NLP Engine** when offline, unconfigured, or when external API calls fail.
- **Requirements & User Stories Backlog (Full CRUD):** Filter by category, edit hours/acceptance criteria/MoSCoW priorities, approve items, or add custom stories with live recalculation.
- **Risk Register & Client Q&A:** Track risk severity/likelihood/mitigations and record client answers to auto-generated discovery questions—dynamically updating the `0–100` Scope Readiness Score.
- **Effort, Cost & Schedule Simulator:** Adjust blended hourly rate, team size, target weeks, and contingency buffer (`0–40%`) with phase allocation charts and timeline feasibility alerts.
- **One-Click Proposal Export:** Download formatted **Markdown (`.md`)**, **JSON (`.json`)**, copy to clipboard, or print/save as PDF.
- **Workspace & AI Diagnostics:** Configure persistent defaults and inspect API/DB health and masked AI provider readiness without exposing secrets.

---

## 6. Screenshots

| Portfolio Dashboard (Desktop) | New Brief Analysis Modal |
| :---: | :---: |
| ![Portfolio Dashboard](screenshots/01-dashboard.png) | ![New Brief Modal](screenshots/02-new-brief-modal.png) |

| Executive Overview & Tech Stack | Requirements Backlog CRUD |
| :---: | :---: |
| ![Project Overview](screenshots/03-project-overview.png) | ![Requirements Backlog](screenshots/04-requirements-backlog.png) |

| Risk Register | Budget Simulator & Export |
| :---: | :---: |
| ![Risk Register](screenshots/05-risk-register.png) | ![Budget and Export](screenshots/06-budget-and-export.png) |

| Workspace & AI Diagnostics | Responsive Mobile View (`390x844`) |
| :---: | :---: |
| ![Settings Diagnostics](screenshots/07-settings-diagnostics.png) | ![Mobile Responsive](screenshots/08-mobile-responsive.png) |

| Backend OpenAPI Documentation (`/docs`) |
| :---: |
| ![OpenAPI Docs](screenshots/09-backend-openapi-docs.png) |

---

## 7. Technology Stack

- **Frontend:** React 18, Vite 6, Tailwind CSS 3, Lucide React Icons
- **Backend:** Python 3.14, FastAPI, Pydantic v2 (`pydantic-settings`), Uvicorn, `httpx`
- **Database:** SQLAlchemy 2.0 ORM with SQLite (`scopeguard.db`, PostgreSQL-ready via `DATABASE_URL`)
- **Testing:** Pytest, FastAPI `TestClient`, Vitest, React Testing Library, Playwright (Headless Edge E2E)
- **Deployment:** Docker, Docker Compose, Nginx, Render Blueprint (`render.yaml`)

---

## 8. System Architecture

ScopeGuard AI uses a decoupled **3-Tier Client–Server Architecture**:
1. **React SPA (`frontend/`)** communicates via RESTful JSON endpoints (`/api/*`) without ever accessing AI secrets.
2. **FastAPI Service (`backend/`)** handles Pydantic validation, deterministic effort/readiness math, Markdown/JSON exports, and the AI Orchestrator (Gemini/OpenAI + Heuristic Fallback).
3. **Relational Database (`database/`)** persists projects, requirements, risks, clarification questions, and workspace settings with cascading foreign keys.

See full architecture & Mermaid diagrams in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) and requirements in [`docs/REQUIREMENTS.md`](docs/REQUIREMENTS.md).

---

## 9. Installation Instructions

### Prerequisites
- Python 3.11+ (verified on Python 3.14)
- Node.js 18+ and npm

### Step 1: Clone & Backend Setup
```bash
git clone https://github.com/dharinendra2005/Task-30-Capstone-AI-Assisted-Product-inside.git
cd Task-30-Capstone-AI-Assisted-Product-inside

python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# Linux / macOS:
# source .venv/bin/activate

pip install -r requirements.txt
```

### Step 2: Frontend Setup
```bash
cd frontend
npm install
cd ..
```

---

## 10. Configuration Instructions

Copy `.env.example` to `.env` in `Task 30/`:
```bash
cp .env.example .env
```

- By default (`AI_PROVIDER=auto` with blank API keys), ScopeGuard AI runs completely offline/locally using the built-in **Smart Heuristic NLP Engine**.
- To enable live LLM analysis, set `GEMINI_API_KEY` or `OPENAI_API_KEY` in `.env` on the server. Keys are **never** exposed to the frontend.

---

## 11. How to Run the Application

### Initialize & Seed Sample Data (Optional — Backend also auto-seeds on first startup)
```bash
python database/seed.py
```

### Start Backend API (`http://127.0.0.1:8000`)
```bash
uvicorn backend.app.main:app --reload --host 127.0.0.1 --port 8000
```

### Start Frontend UI (`http://127.0.0.1:5173`)
In a second terminal:
```bash
cd frontend
npm run dev
```

Open `http://127.0.0.1:5173` in your browser. Interactive API docs are available at `http://127.0.0.1:8000/docs`.

---

## 12. Testing Instructions

Run all backend unit, integration, API, validation, and workflow tests:
```bash
.\.venv\Scripts\python.exe -m pytest tests -v
```
Run frontend component tests:
```bash
cd frontend
npm test
```
Full test commands, coverage details, and observed outputs are documented in [`docs/TESTING.md`](docs/TESTING.md).

---

## 13. Deployment Information

Production Dockerfiles (`Dockerfile.backend`, `Dockerfile.frontend`), `nginx.conf`, `docker-compose.yml`, and `render.yaml` are located in `deployment/`.  
For step-by-step Docker and Render instructions, see [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

---

## 14. Demo Video

- **Storyboard & 2–3 Minute Recording Script:** [`docs/DEMO_SCRIPT.md`](docs/DEMO_SCRIPT.md)
- **Recorded Demo Video Link:** *Pending manual screen recording — storyboard and script are ready in `docs/DEMO_SCRIPT.md`.*

---

## 15. Responsible AI Usage

Full transparency on AI tools used during development, runtime guardrails, zero-secret exposure, limitations, and human verification steps is documented in [`docs/RESPONSIBLE_AI.md`](docs/RESPONSIBLE_AI.md).

---

## 16. Challenges Faced

1. **Resilient AI Output Parsing:** External LLMs occasionally wrap JSON inside Markdown fences or omit optional fields. Solved with `_clean_json_text()` + strict schema normalization and automatic heuristic fallback.
2. **Dynamic Score Synchronization:** Keeping total hours, phase breakdowns, and readiness scores accurate whenever individual requirements, risks, or client answers mutate required centralized recalculation hooks on every child CRUD route.
3. **Responsive Data-Dense UI:** Displaying KPIs, phase charts, and editable backlog cards cleanly on 390px mobile screens without horizontal overflow required careful responsive grid breakpoints and a collapsible mobile sidebar drawer.

---

## 17. What I Learned

- Designing resilient dual-mode AI pipelines that fail gracefully instead of breaking user workflows.
- Separating deterministic business calculations (cost, capacity, readiness) from probabilistic LLM extraction.
- Structuring clean FastAPI + SQLAlchemy + React architectures with isolated temporary SQLite test fixtures (`pytest`) and component testing (`vitest`).
- Implementing production Docker/Nginx multi-container reverse proxy configurations.

---

## 18. Future Enhancements

- Multi-user authentication (JWT/OAuth2) with team roles and client read-only review links.
- Direct backlog export into Jira, Linear, and GitHub Issues.
- Scope revision diffing to quantify change requests between v1 and v2 proposals.
- Multi-currency support and role-specific rate cards.

---

## 19. Author Information

- **Author:** Dharinendra R
- **Project:** Internship Task 30 – Capstone: AI-Assisted Product
- **LinkedIn Announcement Draft:** [`docs/LINKEDIN_POST.md`](docs/LINKEDIN_POST.md)
