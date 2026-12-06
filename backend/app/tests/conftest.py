"""Shared pytest fixtures for isolated DB and rate-limiter state."""

from __future__ import annotations

import os
import tempfile
from pathlib import Path

import pytest_asyncio

_TEST_DB = Path(tempfile.gettempdir()) / "scamshield_test_suite.db"
os.environ.setdefault("DATABASE_URL", f"sqlite+aiosqlite:///{_TEST_DB}")
os.environ.setdefault("RATE_LIMIT_PER_MINUTE", "500")
os.environ.setdefault("SCAN_RATE_LIMIT_PER_MINUTE", "100")

from app.core.database import Base, engine  # noqa: E402
from app.models import db_models  # noqa: E402, F401
from app.security.rate_limit import rate_limiter  # noqa: E402


@pytest_asyncio.fixture(autouse=True)
async def isolated_db_and_limiter():
    rate_limiter.reset()
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
        await conn.run_sync(Base.metadata.create_all)
    yield
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
