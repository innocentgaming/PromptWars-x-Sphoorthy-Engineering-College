"""
In-memory sliding-window rate limiter and request size guard.
"""

from __future__ import annotations

import threading
import time
from collections import defaultdict, deque
from urllib.parse import urlparse

from fastapi import HTTPException, Request, status
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import JSONResponse

from app.core.config import get_settings


class SlidingWindowRateLimiter:
    def __init__(self, max_buckets: int = 10000) -> None:
        self._buckets: dict[str, deque[float]] = defaultdict(deque)
        self._max_buckets = max_buckets
        self._lock = threading.Lock()

    def check(self, key: str, limit: int, window_seconds: int = 60) -> tuple[bool, int]:
        now = time.monotonic()
        cutoff = now - window_seconds
        with self._lock:
            if key not in self._buckets and len(self._buckets) >= self._max_buckets:
                # Evict stale empty buckets first, then oldest key to bound memory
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

    def reset(self) -> None:
        with self._lock:
            self._buckets.clear()


rate_limiter = SlidingWindowRateLimiter()


def enforce_scan_rate_limit(request: Request) -> None:
    settings = get_settings()
    client_ip = request.client.host if request.client else "unknown"
    key = f"scan:{client_ip}"
    allowed, retry_after = rate_limiter.check(key, limit=settings.SCAN_RATE_LIMIT_PER_MINUTE, window_seconds=60)
    if not allowed:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Scan rate limit exceeded. Please wait before submitting another scan.",
            headers={"Retry-After": str(retry_after)},
        )


class SecurityMiddleware(BaseHTTPMiddleware):
    """Enforces request size limits, CSRF Origin checks on cookie auth, rate limits, and OWASP headers."""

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
            auth_ok, auth_retry = rate_limiter.check(
                f"auth:{client_ip}", limit=settings.AUTH_RATE_LIMIT_PER_MINUTE, window_seconds=60
            )
            if not auth_ok:
                return JSONResponse(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    content={"detail": "Too many authentication attempts. Please wait."},
                    headers={"Retry-After": str(auth_retry)},
                )

        allowed, retry_after = rate_limiter.check(
            f"global:{client_ip}", limit=settings.RATE_LIMIT_PER_MINUTE, window_seconds=60
        )
        if not allowed:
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
