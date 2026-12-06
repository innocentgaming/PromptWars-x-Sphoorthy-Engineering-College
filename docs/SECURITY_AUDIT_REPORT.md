# ScamShield AI — Security Audit Report

- **Dependency Audit (`pip-audit`):** **PASS** (`0` known vulnerabilities across `fastapi==0.165.2`, `starlette==1.10.0`, `bleach==6.4.0`, `pyjwt==2.15.1`, `python-multipart==0.0.34`, `redis==8.2.0`, `pytest==9.2.0`, `pytest-asyncio==1.5.0`).
- **Secret Scan (`git grep`):** **PASS** (`0` secrets in tracked files).
- **Redis Integration:**
  - `docker-compose.yml` defines `redis:7-alpine` with health check.
  - `.github/workflows/ci.yml` runs a live `redis:7-alpine` service container with `REDIS_URL=redis://localhost:6379/0`.
  - Local Windows tests verify real `redis.asyncio` TCP RESP2 multi-worker rate limiting (`test_real_redis_asyncio_tcp_integration`) + graceful fallback (`test_redis_distributed_rate_limiter_multi_worker_and_fallback`).
  - *Windows Local Note:* Docker Desktop / `redis-server` binary is not installed on this Windows host, so live `redis:7-alpine` container execution runs in Docker/CI rather than natively on this host.
- **Security Controls Verified:** `bcrypt` (12), JWT `jti` revocation + password-change session invalidation, IDOR `user_id` isolation, RBAC, multi-layer CSRF (`Origin`/`Referer`/`Sec-Fetch-Site`), `Cache-Control: no-store`, async non-blocking DNS SSRF guard, and pre-sanitization HTML-comment prompt-injection detection.
