"""
Distributed-ready sliding-window rate limiter, CSRF/size guards, and OWASP security headers.

Supports Redis-backed atomic sliding-window rate limiting when `REDIS_URL` is configured
with automatic graceful fallback to bounded in-memory sliding-window buckets.
"""

from __future__ import annotations

import logging
import threading
import time
import uuid
from collections import defaultdict, deque
from typing import Any, Protocol
from urllib.parse import urlparse

from fastapi import Depends, HTTPException, Request, status
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import JSONResponse

from app.core.config import get_settings
from app.core.logging import log_security_event
from app.models.db_models import User
from app.security.auth import get_current_user

_REDIS_SLIDING_WINDOW_LUA = """
local key = KEYS[1]
local now = tonumber(ARGV[1])
local window = tonumber(ARGV[2])
local limit = tonumber(ARGV[3])
local member = ARGV[4]
local cutoff = now - window
redis.call('ZREMRANGEBYSCORE', key, '-inf', cutoff)
local count = redis.call('ZCARD', key)
if count >= limit then
  local oldest = redis.call('ZRANGE', key, 0, 0, 'WITHSCORES')
  local retry_after = 1
  if oldest[2] then
    retry_after = math.max(1, math.ceil(window - (now - tonumber(oldest[2]))))
  end
  return {0, retry_after}
end
redis.call('ZADD', key, now, member)
redis.call('PEXPIRE', key, math.ceil(window * 1000) + 1000)
return {1, 0}
"""


class RateLimiterBackend(Protocol):
    async def check_async(self, key: str, limit: int, window_seconds: int = 60) -> tuple[bool, int]: ...
    def reset(self) -> None: ...


class SlidingWindowRateLimiter:
    """Thread-safe bounded in-memory sliding-window rate limiter."""

    def __init__(self, max_buckets: int = 10000) -> None:
        self._buckets: dict[str, deque[float]] = defaultdict(deque)
        self._max_buckets = max_buckets
        self._lock = threading.Lock()

    def check(self, key: str, limit: int, window_seconds: int = 60) -> tuple[bool, int]:
        now = time.monotonic()
        cutoff = now - window_seconds
        with self._lock:
            if key not in self._buckets and len(self._buckets) >= self._max_buckets:
                stale = [k for k, dq in self._buckets.items() if not dq or dq[-1] < cutoff]
                for k in stale:
                    del self._buckets[k]
                if len(self._buckets) >= self._max_buckets:
                    oldest_key = next(iter(self._buckets))
                    del self._buckets[oldest_key]
            q = self._buckets[key]
            while q and q[0] < cutoff:
                q.popleft()
            if len(q) >= limit:
                retry_after = max(1, int(window_seconds - (now - q[0])))
                return False, retry_after
            q.append(now)
            return True, 0

    async def check_async(self, key: str, limit: int, window_seconds: int = 60) -> tuple[bool, int]:
        return self.check(key, limit, window_seconds)

    def reset(self) -> None:
        with self._lock:
            self._buckets.clear()


class RedisSlidingWindowRateLimiter:
    """Atomic Redis Lua sliding-window rate limiter with graceful in-memory fallback."""

    def __init__(self, redis_client: Any, fallback: SlidingWindowRateLimiter | None = None) -> None:
        self._redis = redis_client
        self._fallback = fallback or SlidingWindowRateLimiter()

    async def check_async(self, key: str, limit: int, window_seconds: int = 60) -> tuple[bool, int]:
        now = time.time()
        member = f"{now:.6f}:{uuid.uuid4().hex[:8]}"
        try:
            result = await self._redis.eval(
                _REDIS_SLIDING_WINDOW_LUA,
                1,
                f"rl:{key}",
                str(now),
                str(window_seconds),
                str(limit),
                member,
            )
            allowed = int(result[0]) == 1
            retry_after = int(result[1])
            return allowed, retry_after
        except Exception as exc:
            log_security_event(
                "rate_limit.redis_fallback",
                level=logging.WARNING,
                error=type(exc).__name__,
            )
            return self._fallback.check(key, limit, window_seconds)

    def reset(self) -> None:
        self._fallback.reset()

    async def ping_async(self) -> bool:
        try:
            return bool(await self._redis.ping())
        except Exception:
            return False


def _build_default_rate_limiter() -> SlidingWindowRateLimiter | RedisSlidingWindowRateLimiter:
    settings = get_settings()
    fallback = SlidingWindowRateLimiter()
    if settings.REDIS_URL:
        try:
            import redis.asyncio as aioredis

            client = aioredis.from_url(
                settings.REDIS_URL,
                decode_responses=True,
                socket_connect_timeout=1.5,
                socket_timeout=1.5,
            )
            return RedisSlidingWindowRateLimiter(client, fallback=fallback)
        except Exception as exc:
            log_security_event(
                "rate_limit.redis_init_failed",
                level=logging.WARNING,
                error=type(exc).__name__,
            )
    return fallback


rate_limiter = _build_default_rate_limiter()


async def enforce_scan_rate_limit(
    request: Request,
    current_user: User = Depends(get_current_user),
) -> None:
    """Enforce both per-IP and per-user sliding-window limits on scan endpoints."""
    settings = get_settings()
    client_ip = request.client.host if request.client else "unknown"
    ip_ok, ip_retry = await rate_limiter.check_async(
        f"scan:ip:{client_ip}", limit=settings.SCAN_RATE_LIMIT_PER_MINUTE, window_seconds=60
    )
    user_ok, user_retry = await rate_limiter.check_async(
        f"scan:user:{current_user.id}", limit=settings.SCAN_RATE_LIMIT_PER_MINUTE, window_seconds=60
    )
    if not ip_ok or not user_ok:
        retry_after = max(ip_retry, user_retry)
        log_security_event(
            "rate_limit.scan_blocked",
            level=logging.WARNING,
            user_id=current_user.id,
            retry_after=retry_after,
        )
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Scan rate limit exceeded. Please wait before submitting another scan.",
            headers={"Retry-After": str(retry_after)},
        )


class SecurityMiddleware(BaseHTTPMiddleware):
    """Enforces request size limits, CSRF Origin/Referer/Sec-Fetch-Site checks, rate limits, and OWASP headers."""

    async def dispatch(self, request: Request, call_next):
        settings = get_settings()

        # 1. Request size check via Content-Length OR actual body size (prevents chunked bypass)
        content_length = request.headers.get("content-length")
        if content_length and content_length.isdigit():
            if int(content_length) > settings.MAX_REQUEST_SIZE_BYTES:
                return JSONResponse(
                    status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                    content={"detail": "Request payload exceeds maximum allowed size."},
                )
        elif request.method in ("POST", "PUT", "PATCH"):
            body = await request.body()
            if len(body) > settings.MAX_REQUEST_SIZE_BYTES:
                return JSONResponse(
                    status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                    content={"detail": "Request payload exceeds maximum allowed size."},
                )

        # 2. CSRF Origin / Referer / Sec-Fetch-Site verification for cookie-authenticated mutating requests
        if (
            request.method in ("POST", "PUT", "PATCH", "DELETE")
            and "access_token" in request.cookies
            and not request.headers.get("authorization")
        ):
            sec_fetch_site = (request.headers.get("sec-fetch-site") or "").lower()
            if sec_fetch_site == "cross-site":
                return JSONResponse(
                    status_code=status.HTTP_403_FORBIDDEN,
                    content={"detail": "Cross-site request blocked (CSRF Sec-Fetch-Site)."},
                )

            origin = request.headers.get("origin")
            referer = request.headers.get("referer")
            request_origin = origin
            if not request_origin and referer:
                parsed_ref = urlparse(referer)
                if parsed_ref.scheme and parsed_ref.netloc:
                    request_origin = f"{parsed_ref.scheme}://{parsed_ref.netloc}"

            if request_origin and request_origin not in settings.cors_origins_list:
                return JSONResponse(
                    status_code=status.HTTP_403_FORBIDDEN,
                    content={"detail": "Cross-site request blocked (CSRF Origin mismatch)."},
                )
            if settings.APP_ENV == "production" and not request_origin:
                return JSONResponse(
                    status_code=status.HTTP_403_FORBIDDEN,
                    content={"detail": "Cross-site request blocked (missing Origin/Referer)."},
                )

        # 3. Auth brute-force rate limit on login/register + global per-IP rate limit
        client_ip = request.client.host if request.client else "unknown"
        if request.url.path.endswith(("/auth/login", "/auth/register")):
            auth_ok, auth_retry = await rate_limiter.check_async(
                f"auth:{client_ip}", limit=settings.AUTH_RATE_LIMIT_PER_MINUTE, window_seconds=60
            )
            if not auth_ok:
                log_security_event(
                    "rate_limit.auth_blocked",
                    level=logging.WARNING,
                    path=request.url.path,
                    retry_after=auth_retry,
                )
                return JSONResponse(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    content={"detail": "Too many authentication attempts. Please wait."},
                    headers={"Retry-After": str(auth_retry)},
                )

        allowed, retry_after = await rate_limiter.check_async(
            f"global:{client_ip}", limit=settings.RATE_LIMIT_PER_MINUTE, window_seconds=60
        )
        if not allowed:
            log_security_event(
                "rate_limit.global_blocked",
                level=logging.WARNING,
                path=request.url.path,
                retry_after=retry_after,
            )
            return JSONResponse(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                content={"detail": "Too many requests. Please slow down."},
                headers={"Retry-After": str(retry_after)},
            )

        started_at = time.perf_counter()
        response = await call_next(request)
        elapsed_ms = (time.perf_counter() - started_at) * 1000.0
        response.headers["X-Process-Time-Ms"] = f"{elapsed_ms:.2f}"

        # 4. Security headers
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["X-Permitted-Cross-Domain-Policies"] = "none"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        response.headers["Permissions-Policy"] = "geolocation=(), microphone=(), camera=()"
        response.headers["Content-Security-Policy"] = "default-src 'self'; frame-ancestors 'none';"
        if request.url.path.startswith("/api/"):
            response.headers["Cache-Control"] = "no-store, max-age=0"
            response.headers["Pragma"] = "no-cache"
        if settings.COOKIE_SECURE:
            response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
        return response
