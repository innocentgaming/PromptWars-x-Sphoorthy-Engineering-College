# ScamShield AI — Test Failure & Flakiness Analysis

**Audit Date:** 2026-12-06

---

## 1. Flaky Test Discovered & Fixed in Baseline

- **Symptom**: Running `npm test -- --run` in `frontend/` failed 6 of 8 tests in `src/tests/components.test.tsx`.
- **Root Cause**:
  1. `LandingPage has zero critical/serious axe accessibility violations` ran `axe.run(container)` with default `color-contrast` checks inside `jsdom`. `axe-core` attempted `HTMLCanvasElement.prototype.getContext` (unsupported in `jsdom`) and exceeded the `15000ms` timeout under load.
  2. Because `axe-core` uses a module-level singleton lock, the timed-out `axe.run()` left `axe` in a running state, causing all 5 subsequent `axe.run()` tests to fail immediately with `Axe is already running`.
- **Resolution**:
  - Disabled `color-contrast` in `jsdom` (`{ rules: { 'color-contrast': { enabled: false } } }`) in `src/tests/components.test.tsx`, while keeping real-browser WCAG 2.2 contrast verification via `getComputedStyle` in `frontend/e2e/app.spec.ts`.
  - Result: `components.test.tsx` runtime dropped from `21.99s` (with timeout) to `1.71s`, passing 8/8 reliably alongside 7/7 behavioral tests in `workflows.test.tsx`.

---

## 2. Test Isolation & Bug Fixes During Expansion

- **Shared Backend DB Isolation**: Moved `isolated_db_and_limiter` into `backend/app/tests/conftest.py` so every backend test module starts with a clean schema and reset rate-limiter state.
- **Alembic Subprocess Isolation**: `alembic/env.py` reads `get_settings().DATABASE_URL`; running `alembic upgrade head` in a subprocess with an isolated temporary `DATABASE_URL` verifies real migration execution without colliding with the pytest SQLite engine.
- **Global `httpx.AsyncClient.post` Patching**: Avoided patching `httpx.AsyncClient.post` globally (which intercepted the test client itself) by patching `app.detection.pipeline.query_threat_intelligence` directly for timeout fallback verification.
- **Dashboard `provider_health` & `HistoryPage` Copy Alignment**: Updated `workflows.test.tsx` and `e2e/app.spec.ts` to match the real `DashboardStats` contract (`provider_health`, `low_risk_scans`) and `HistoryPage` empty state (`"No matching scans"`).
