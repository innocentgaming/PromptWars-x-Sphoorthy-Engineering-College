"""Database migration, constraint, real Redis integration, and reliability/stress tests."""

from __future__ import annotations

import asyncio
import os
import subprocess
import sys
import time
import uuid
from pathlib import Path

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy import create_engine, inspect
from sqlalchemy.exc import IntegrityError

from app.core.database import AsyncSessionLocal
from app.main import app
from app.models.db_models import User
from app.security.auth import hash_password
from app.security.rate_limit import RedisSlidingWindowRateLimiter, rate_limiter


def test_alembic_migrations_upgrade_head(tmp_path: Path) -> None:
    db_file = tmp_path / "alembic_verify.db"
    backend_root = Path(__file__).resolve().parents[2]
    env = os.environ.copy()
    env["DATABASE_URL"] = f"sqlite+aiosqlite:///{db_file}"

    proc = subprocess.run(
        [sys.executable, "-m", "alembic", "upgrade", "head"],
        cwd=str(backend_root),
        env=env,
        capture_output=True,
        text=True,
        check=False,
    )
    assert proc.returncode == 0, f"alembic upgrade head failed: {proc.stderr}\n{proc.stdout}"

    sync_engine = create_engine(f"sqlite:///{db_file}")
    tables = set(inspect(sync_engine).get_table_names())
    sync_engine.dispose()

    expected = {
        "users",
        "user_sessions",
        "scan_records",
        "scan_results",
        "detection_indicators",
        "threat_intel_records",
        "user_reports",
        "audit_events",
        "app_settings",
    }
    assert expected.issubset(tables)


@pytest.mark.asyncio
async def test_db_unique_constraint_and_rollback() -> None:
    async with AsyncSessionLocal() as db:
        u1 = User(email="unique@example.com", full_name="One", hashed_password=hash_password("StrongPass!1"), role="user")
        db.add(u1)
        await db.commit()

    async with AsyncSessionLocal() as db:
        u2 = User(email="unique@example.com", full_name="Two", hashed_password=hash_password("StrongPass!2"), role="user")
        db.add(u2)
        with pytest.raises(IntegrityError):
            await db.commit()
        await db.rollback()


@pytest.mark.asyncio
@pytest.mark.skipif(not os.getenv("REDIS_URL"), reason="REDIS_URL not set; live Redis test runs in CI")
async def test_real_redis_sliding_window_and_concurrent_workers() -> None:
    import redis.asyncio as aioredis

    redis_url = os.environ["REDIS_URL"]
    client = aioredis.from_url(redis_url, decode_responses=True)
    limiter = RedisSlidingWindowRateLimiter(client)
    assert await limiter.ping_async() is True

    key = f"ci-test-rl:{uuid.uuid4().hex}"
    results = await asyncio.gather(*[limiter.check_async(key, limit=5, window_seconds=30) for _ in range(8)])
    allowed_count = sum(1 for ok, _ in results if ok)
    blocked = [retry for ok, retry in results if not ok]
    assert allowed_count == 5
    assert len(blocked) == 3
    assert all(r >= 1 for r in blocked)
    await client.delete(key)
    await client.aclose()


@pytest.mark.asyncio
async def test_concurrent_users_stress_and_large_inputs() -> None:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        users = []
        for idx in range(3):
            res = await client.post(
                "/api/v1/auth/register",
                json={
                    "email": f"stress_{idx}@example.com",
                    "full_name": f"Stress User {idx}",
                    "password": "StrongPassword!2026",
                },
            )
            assert res.status_code == 201
            users.append(res.json()["access_token"])

        async def run_one(token: str, i: int) -> tuple[int, float]:
            t0 = time.perf_counter()
            r = await client.post(
                "/api/v1/scans",
                headers={"Authorization": f"Bearer {token}"},
                json={
                    "scan_mode": "text",
                    "content": f"Scan #{i}: URGENT verify your bank OTP at http://sbi-kyc-check.xyz/login",
                },
            )
            return r.status_code, time.perf_counter() - t0

        tasks = [run_one(users[i % 3], i) for i in range(15)]
        outcomes = await asyncio.gather(*tasks)
        statuses = [s for s, _ in outcomes]
        latencies = sorted(lat for _, lat in outcomes)
        assert all(s == 201 for s in statuses)
        p95 = latencies[int(0.95 * len(latencies)) - 1]
        assert p95 < 15.0, f"Concurrent 15-scan p95 latency too high: {p95:.2f}s"

        # Verify strict per-user isolation (each of 3 users sees exactly their 5 scans)
        for token in users:
            hist = await client.get("/api/v1/scans?limit=20", headers={"Authorization": f"Bearer {token}"})
            assert hist.status_code == 200
            assert hist.json()["total"] == 5

        # Large legitimate & suspicious inputs (15,000 chars)
        large_legit = ("Engineering status update: all systems nominal. " * 310)[:15000]
        r_legit = await client.post(
            "/api/v1/scans",
            headers={"Authorization": f"Bearer {users[0]}"},
            json={"scan_mode": "text", "content": large_legit},
        )
        assert r_legit.status_code == 201
        assert r_legit.json()["risk_level"] == "Low"

        large_scam = ("URGENT: Share your OTP and ATM PIN at http://sbi-kyc-check.xyz now! " * 220)[:15000]
        r_scam = await client.post(
            "/api/v1/scans",
            headers={"Authorization": f"Bearer {users[0]}"},
            json={"scan_mode": "text", "content": large_scam},
        )
        assert r_scam.status_code == 201
        assert r_scam.json()["risk_level"] in ("High", "Critical")


@pytest.mark.asyncio
async def test_auth_bruteforce_rate_limit_protection() -> None:
    rate_limiter.reset()
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        statuses = []
        for _ in range(18):
            r = await client.post(
                "/api/v1/auth/login",
                json={"email": "nobody@example.com", "password": "WrongPassword!1"},
            )
            statuses.append(r.status_code)
            if r.status_code == 429:
                assert "Retry-After" in r.headers
                break
        assert 429 in statuses
