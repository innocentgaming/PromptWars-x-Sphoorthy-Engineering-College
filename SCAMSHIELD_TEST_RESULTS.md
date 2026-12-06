# ScamShield AI — Test Results Summary

**Date:** 2026-12-06

| Suite | Command | Result | Coverage / Metrics |
|---|---|---|---|
| Backend Lint & Types | `ruff check app ../ml` & `mypy app` | **Passed** (`0` errors, `30` files) | — |
| Backend Pytest | `pytest -v --cov=app --cov-branch --cov-report=term-missing` | **56 passed, 1 skipped** (`105.50s`) | **93%** combined (`2719` stmts, `476` branches); live Redis skipped locally |
| Frontend Audit & Lint | `npm audit --audit-level=high` & `npm run lint` | **Passed** (`0` CVEs, `0` errors, `0` warnings) | — |
| Frontend Build | `npm run build` (`tsc -b && vite build`) | **Passed** (`8.76s`, `2041` modules) | Main bundle `306.88 kB` (`88.83 kB` gzip) |
| Frontend Vitest | `npm test -- --run --coverage` | **18 passed** (`2` files, `10.73s`) | **62.55%** stmts / **64.86%** lines |
| Playwright E2E + CWV | `npx playwright test` | **6 passed** (`39.2s`) | `TBT: 0ms` (4/5 routes, `127ms` on `/`), `INP: 0ms`, `CLS <= 0.0089` |
| Live Render E2E | Headless Playwright on `scamshield-ai-frontend-42jy.onrender.com` | **Passed** (`22s`) | `Try Live Demo` → `/scanner` → `/analysis/bb8b3b24...` → `Chatbot` → `Logout` |
