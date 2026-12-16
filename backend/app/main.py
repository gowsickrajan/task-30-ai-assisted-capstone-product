"""FastAPI application entrypoint for ScopeGuard AI."""

from contextlib import asynccontextmanager
from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.orm import Session

from .config import Settings, get_settings
from .database import SessionLocal, get_db, init_db
from .routers import items, projects, settings as settings_router


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    cfg = get_settings()
    if cfg.app_env != "test":
        from database.seed import seed_database

        db = SessionLocal()
        try:
            seed_database(db)
        finally:
            db.close()
    yield


def create_app() -> FastAPI:
    cfg = get_settings()
    application = FastAPI(
        title=cfg.app_name,
        description="AI-Assisted Client Brief Analyzer, Technical Scope & Risk Intelligence API",
        version="1.0.0",
        lifespan=lifespan,
    )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=cfg.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    application.include_router(projects.router)
    application.include_router(items.router)
    application.include_router(settings_router.router)

    @application.get("/api/health", tags=["system"])
    def health_check(db: Session = Depends(get_db), current_cfg: Settings = Depends(get_settings)):
        db_ok = False
        try:
            db.execute(text("SELECT 1"))
            db_ok = True
        except Exception:
            db_ok = False

        return {
            "status": "healthy" if db_ok else "degraded",
            "app_name": current_cfg.app_name,
            "database_connected": db_ok,
            "ai_provider_mode": current_cfg.ai_provider,
            "gemini_configured": current_cfg.has_gemini_key,
            "openai_configured": current_cfg.has_openai_key,
            "fallback_engine": "smart_heuristic_nlp",
        }

    return application


app = create_app()
