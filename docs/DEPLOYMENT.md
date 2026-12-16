# Deployment Guide — ScopeGuard AI

## 1. Deployment Architecture Overview

ScopeGuard AI is designed for straightforward production deployment across two supported paths:

1. **Docker Compose (Self-Hosted / VPS / Cloud VM)** — Recommended for unified single-host deployment with Nginx reverse proxy serving the compiled React SPA and routing `/api/*` requests to FastAPI/Uvicorn.
2. **Managed PaaS (Render / Railway / Fly.io)** — Recommended for zero-infrastructure managed hosting using `deployment/render.yaml` with PostgreSQL.

All deployment configuration files are located in `Task 30/deployment/`:
- [`deployment/Dockerfile.backend`](../deployment/Dockerfile.backend)
- [`deployment/Dockerfile.frontend`](../deployment/Dockerfile.frontend)
- [`deployment/nginx.conf`](../deployment/nginx.conf)
- [`deployment/docker-compose.yml`](../deployment/docker-compose.yml)
- [`deployment/render.yaml`](../deployment/render.yaml)

---

## 2. Production Environment Variables

Configure these variables on your hosting platform or inside a server-side `.env` file (never commit `.env` to version control):

| Variable | Required | Production Example | Purpose |
| :--- | :---: | :--- | :--- |
| `APP_ENV` | Yes | `production` | Disables test-only behaviors |
| `APP_DEBUG` | Yes | `false` | Disables debug stack traces |
| `DATABASE_URL` | Yes | `postgresql://user:pass@host:5432/scopeguard` | Relational DB connection string (`sqlite:///./database/scopeguard.db` for single-node SQLite) |
| `CORS_ORIGINS` | Yes | `https://scopeguard.yourdomain.com` | Comma-separated allowed frontend origins |
| `AI_PROVIDER` | No | `auto` | `auto` \| `heuristic` \| `gemini` \| `openai` |
| `AI_TIMEOUT_SECONDS` | No | `20` | External LLM request timeout before fallback |
| `GEMINI_API_KEY` | No | *(secret)* | Optional Google Gemini API key (backend only) |
| `OPENAI_API_KEY` | No | *(secret)* | Optional OpenAI API key (backend only) |
| `VITE_API_BASE_URL` | Build-time | `https://api.yourdomain.com` (or `""` behind Nginx proxy) | Frontend API origin baked into Vite bundle |

---

## 3. Database Setup Instructions

### Option A: SQLite (Default / Single-Container Persistent Volume)
1. Ensure a persistent volume is mounted at `/app/data` (configured in `docker-compose.yml`).
2. Set `DATABASE_URL=sqlite:////app/data/scopeguard.db`.
3. On application startup, FastAPI automatically creates tables (`Base.metadata.create_all`) and seeds initial sample projects if the database is empty.

### Option B: Managed PostgreSQL (Recommended for Cloud PaaS)
1. Provision a PostgreSQL 15+ database (Render Postgres, Neon, Supabase, or AWS RDS).
2. Install `psycopg[binary]` (or `psycopg2-binary`) if using PostgreSQL driver in production requirements.
3. Set `DATABASE_URL=postgresql+psycopg://user:password@host:5432/scopeguard`.
4. Start the backend; SQLAlchemy initializes tables on startup.

---

## 4. Build Instructions

### Backend Verification Build
```bash
cd "Task 30"
python -m venv .venv
# Windows: .venv\Scripts\activate  |  Linux/macOS: source .venv/bin/activate
pip install -r requirements.txt
uvicorn backend.app.main:app --host 0.0.0.0 --port 8000
```

### Frontend Production Build
```bash
cd "Task 30/frontend"
npm ci
npm run build
# Outputs optimized static assets to frontend/dist/
```

---

## 5. Deployment Steps

### Path 1: Docker Compose (Recommended Local / VPS Production)
1. Navigate to `Task 30/deployment/`.
2. Export any optional AI key in your shell (or create a `.env` file in `Task 30/`):
   ```bash
   export AI_PROVIDER=auto
   export GEMINI_API_KEY=""
   ```
3. Build and launch both services:
   ```bash
   docker compose up --build -d
   ```
4. Verify health:
   - Frontend: `http://localhost:3000`
   - Backend Health: `http://localhost:8000/api/health`

### Path 2: Render Blueprint Deployment
1. Push the `Task 30` repository to GitHub.
2. Log in to [Render](https://render.com) and select **New + → Blueprint**.
3. Connect your GitHub repository and select `Task 30/deployment/render.yaml`.
4. Set secret environment variables (`DATABASE_URL`, `CORS_ORIGINS`, `VITE_API_BASE_URL`, and optional `GEMINI_API_KEY` or `OPENAI_API_KEY`) in the Render dashboard.
5. Trigger deploy and verify `/api/health` returns `{"status": "healthy", "database_connected": true}`.

---

## 6. Deployment Status

- **Live Deployment URL:** Not yet deployed to a public cloud host (requires user cloud account credentials and manual repository push / Render authorization).
- **Verified Locally:** Production Vite build (`frontend/dist`), FastAPI/Uvicorn server, SQLite persistence, and Docker/Nginx/Render deployment manifests have been created and validated locally.
