# Demo Video Script & Storyboard — ScopeGuard AI

**Target Duration:** 2 minutes 30 seconds (150 seconds)  
**Format:** Screen recording (1080p) with clear voiceover  
**Tools Needed:** OBS Studio, Loom, or Windows Snipping Tool / Game Bar (no video file was auto-recorded because screen-capture software/audio narration is not bundled in this CLI environment).

---

## 1. Demo Overview

- **Product:** ScopeGuard AI — AI-Assisted Client Brief Analyzer, Technical Scope & Risk Intelligence Platform
- **Problem:** Turning messy client emails into structured requirements, realistic budgets, and risk registers takes hours and often misses hidden scope gaps.
- **Solution:** Dual-mode AI + Smart Heuristic Scoping Engine with full backlog CRUD, risk tracking, client Q&A readiness scoring, and one-click Markdown/JSON proposal export.

---

## 2. Scene-by-Scene Storyboard (2:30 Total)

### Scene 1: Hook & Portfolio Dashboard (`0:00 – 0:25`)
- **Visual:** Open `http://localhost:5173` showing the **Portfolio Dashboard** (`screenshots/01-dashboard.png`). Hover over the 4 KPI cards (Active Scopes, Avg. Readiness Score, Pipeline Effort, Open High Risks) and the domain distribution bars.
- **Voiceover:** *"Every software consultant knows this pain: a client sends a vague 5-line email asking for 'an app like Uber with AI and Stripe in 4 weeks.' Scoping it manually takes hours—and missing one hidden requirement causes massive scope creep. Meet ScopeGuard AI, a full-stack AI-assisted scoping and risk intelligence workspace."*

### Scene 2: Brief Ingestion & AI Analysis (`0:25 – 0:55`)
- **Visual:** Click **Analyze New Brief** (`screenshots/02-new-brief-modal.png`). Show `.txt/.md` upload option, then click the **E-Commerce: CraftLoft Multi-Vendor** sample preset button. Adjust target timeline or keep defaults, and click **Create & Analyze**.
- **Voiceover:** *"Let's paste a real client brief—or load a sample preset. ScopeGuard sends the brief securely to our FastAPI backend, which calls Gemini or OpenAI when configured, and automatically falls back to our built-in Smart Heuristic NLP Engine if no external API key is present or an upstream call fails—ensuring zero downtime and zero exposed keys."*

### Scene 3: Executive Overview & Architecture Stack (`0:55 – 1:15`)
- **Visual:** Show the newly generated **Overview & Stack** tab (`screenshots/03-project-overview.png`), highlighting the Executive Summary, Scope Readiness Score gauge, and Recommended Technical Architecture cards.
- **Voiceover:** *"Within a second, ScopeGuard generates an executive summary, calculates an objective Scope Readiness Score out of 100, and recommends a domain-appropriate stack across frontend, backend, database, auth, and infrastructure."*

### Scene 4: Requirements Backlog, Risk Register & Client Q&A (`1:15 – 1:50`)
- **Visual:**
  1. Click **Requirements** (`screenshots/04-requirements-backlog.png`), toggle **Approve** on a requirement, and click **Add Requirement** or edit hours.
  2. Click **Risks** (`screenshots/05-risk-register.png`), highlight severity badges and mitigation plans, and change a risk status to **Mitigated**.
  3. Click **Client Q&A**, type an answer to the first question, and click **Save Answer**—show the Readiness Score increase.
- **Voiceover:** *"This isn't static AI output. Everything persists in SQLite via SQLAlchemy. Tech leads can approve requirements, adjust hours, mitigate detected risks, and record client answers to discovery questions—watching the Readiness Score update live."*

### Scene 5: Budget Simulator, Proposal Export & Settings (`1:50 – 2:15`)
- **Visual:**
  1. Click **Budget & Export** (`screenshots/06-budget-and-export.png`). Adjust the contingency slider, point out the phase-by-phase breakdown bars and schedule feasibility check, and click **Download Markdown (.md)**.
  2. Open **Workspace & AI Settings** (`screenshots/07-settings-diagnostics.png`) to show backend health and masked AI key status.
  3. Resize or switch to mobile view (`screenshots/08-mobile-responsive.png`) to demonstrate responsive design.
- **Voiceover:** *"On the Budget & Export tab, adjust hourly rates, team size, and contingency buffers to catch unrealistic client timelines before signing—then export a client-ready Markdown proposal or JSON spec in one click."*

### Scene 6: Technical Highlights & Conclusion (`2:15 – 2:30`)
- **Visual:** Briefly flash the terminal showing `pytest` (12 passed) and `vitest` (3 passed) (`screenshots/09-automated-tests.png`). Return to the Dashboard.
- **Voiceover:** *"Built with React, Tailwind CSS, FastAPI, SQLAlchemy, and full automated test coverage across unit, integration, API, and UI layers. Thanks for watching!"*
