"""FastAPI application entrypoint for ScamShield AI."""

from __future__ import annotations

from contextlib import asynccontextmanager
import asyncio

from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text

from app.api import auth, chat, dashboard, scans
from app.core.config import get_settings
from app.core.database import AsyncSessionLocal, init_db
from app.detection.ml_classifier import get_ml_classifier
from app.security.rate_limit import SecurityMiddleware, rate_limiter


@asynccontextmanager
async def lifespan(_: FastAPI):
    await init_db()
    await asyncio.to_thread(get_ml_classifier().warmup)
    yield


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title=settings.APP_NAME,
        version="1.0.0",
        description="ScamShield AI — Intelligent Digital Scam Detection & Protection Platform",
        docs_url="/docs" if settings.APP_ENV != "production" else None,
        redoc_url="/redoc" if settings.APP_ENV != "production" else None,
        lifespan=lifespan,
    )

    app.add_middleware(SecurityMiddleware)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins_list,
        allow_origin_regex=settings.CORS_ORIGIN_REGEX or None,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type"],
    )

    @app.exception_handler(Exception)
    async def safe_global_exception_handler(_: Request, __: Exception) -> JSONResponse:
        # Never expose internal stack traces or secrets to clients
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content={"detail": "An unexpected internal error occurred. Please try again later."},
        )

    @app.get("/health", tags=["System"])
    async def health_check() -> dict[str, str]:
        async with AsyncSessionLocal() as session:
            await session.execute(text("SELECT 1"))
        ml_ready = get_ml_classifier().warmup()
        return {
            "status": "healthy",
            "database": "connected",
            "ml_models": "loaded" if ml_ready else "unavailable",
            "service": settings.APP_NAME,
        }

    @app.get("/ready", tags=["System"])
    async def readiness_check() -> dict[str, str]:
        async with AsyncSessionLocal() as session:
            await session.execute(text("SELECT 1"))
        ml_ready = await asyncio.to_thread(get_ml_classifier().warmup)
        redis_status = "not_configured"
        if settings.REDIS_URL and hasattr(rate_limiter, "ping_async"):
            redis_ok = await rate_limiter.ping_async()
            redis_status = "connected" if redis_ok else "fallback_in_memory"
        return {
            "status": "ready" if ml_ready else "degraded",
            "database": "connected",
            "ml_models": "loaded" if ml_ready else "unavailable",
            "rate_limiter_redis": redis_status,
        }

    prefix = settings.API_V1_PREFIX
    app.include_router(auth.router, prefix=prefix)
    app.include_router(scans.router, prefix=prefix)
    app.include_router(dashboard.router, prefix=prefix)
    app.include_router(chat.router, prefix=prefix)

    return app


app = create_app()
