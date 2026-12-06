# ScamShield AI — Testing Baseline Report (Phase 1 Audit)

**Generated:** 2026-12-06  
**Repository:** `d:\today challenage\scamshield-ai`  
**Audit Scope:** Backend (`pytest`), Frontend (`vitest`), E2E (`playwright`), ML Evaluation (`ml/evaluation/evaluate_model.py`), Security & CI/CD (`.github/workflows/ci.yml`).

---

## 1. Baseline Execution Summary

| Suite | Command | Result | Duration | Notes |
|---|---|---|---:|---|
| Backend (`pytest`) | `.venv\Scripts\python.exe -m pytest --cov=app --cov-branch --cov-report=term-missing` | **42 passed**, 4 warnings | 171.69s | 92% combined line+branch coverage (`2259` stmts, `123` miss, `430` branches, `71` partial) |
| Frontend (`vitest`) | `npm test -- --run` | **2 passed, 6 failed** | 57.04s | Flaky timeout (`15000ms`) in `LandingPage` `axe.run()` caused `Axe is already running` cascade failure |
| Frontend Coverage | `npm test -- --run --coverage` | **Failed** | 19s | Missing devDependency `@vitest/coverage-v8` |
| E2E (`playwright`) | `npx playwright test` | **4 passed** | 1.4m | Covers landing/mobile, 12 user journeys, Core Web Vitals, WCAG contrast |
| ML Evaluation | `ml/evaluation/evaluation_report.json` | Executed | — | `unseen_stress_test`: 100% binary accuracy, 91.11% 8-class category accuracy, 90% phishing recall (`n=90`) |

---

## 2. Backend Baseline Coverage Breakdown

Measured via `pytest --cov=app --cov-branch`:

| Module | Stmts | Miss | Branch | BrPart | Cover | Key Untested Paths |
|---|---:|---:|---:|---:|---:|---|
| `app/api/auth.py` | 123 | 0 | 16 | 2 | 99% | `154->159`, `157->159` |
| `app/api/dashboard.py` | 127 | 9 | 32 | 10 | 88% | `262-263`, `287-295`, `351-352`, `402`, `410` (settings/admin/report edge branches) |
| `app/api/scans.py` | 97 | 0 | 22 | 0 | 100% | Needs explicit DB failure, ML inference failure, TI timeout integration tests |
| `app/security/auth.py` | 72 | 9 | 20 | 7 | 80% | Cookie token auth, missing token, malformed JWT, expired session, inactive user, `verify_password` `ValueError`, `hash_ip(None)` |
| `app/security/rate_limit.py` | 141 | 22 | 44 | 7 | 81% | Redis Lua sliding-window path, fallback error handling, bucket eviction |
| `app/security/ssrf.py` | 107 | 25 | 48 | 8 | 75% | DNS resolution paths, IPv6/redirect/scheme edge cases |
| `app/ai/explainer.py` | 69 | 9 | 20 | 3 | 84% | External LLM provider (`openai`/`gemini`) error & fallback branches |
| `app/intelligence/threat_intel.py` | 75 | 8 | 22 | 4 | 86% | Timeout, HTTP error, and API error branches |
| `app/main.py` | 47 | 6 | 2 | 1 | 86% | Lifespan startup, global 500 exception handler, `/ready` Redis branch |
| `app/core/database.py` | 22 | 4 | 2 | 1 | 79% | Session rollback / DB unavailability paths |

---

## 3. Audit Findings (10-Point Checklist)

1. **Missing Test Cases**:
   - No `alembic` migration verification tests.
   - No concurrency / stress / latency benchmark tests.
   - No ML evaluation pytest suite testing short/long texts, misspellings, obfuscated URLs, multilingual inputs, empty/malformed inputs, Macro/Weighted F1, or phishing FN/FP regression cases.
   - Frontend lacks behavioral tests for Login, Register, Hackathon Demo Mode, Dashboard, Scanner, URL scan, Results, History, Feedback, Settings, Admin, API errors/timeouts, and auth redirects.
   - E2E lacks journeys for expired session, API failure recovery, empty scan submission, feedback submission, settings, and cross-user isolation.
2. **Weak Assertions**:
   - Frontend `components.test.tsx` tests only initial render + `axe.run()`, without asserting user interactions, state transitions, or API error handling.
3. **Untested Code Branches**:
   - `app/security/auth.py` (80%), `app/security/ssrf.py` (75%), `app/security/rate_limit.py` (81%), `app/api/dashboard.py` (88%), `app/ai/explainer.py` (84%).
4. **Flaky Tests**:
   - **Confirmed**: `frontend/src/tests/components.test.tsx` `LandingPage` `axe.run()` exceeded the `15000ms` timeout under load, leaving `axe-core` global state locked and causing 5 downstream tests to fail (`Axe is already running`).
5. **Duplicate Tests**:
   - None significant; `test_api_and_security.py` combines several journeys into large monolithic functions rather than modular isolated tests.
6. **Tests Depending on Execution Order**:
   - **Confirmed**: `axe.run()` in `components.test.tsx` shares global state across tests in the same file; a timeout in one test breaks all subsequent `axe.run()` tests.
7. **Missing Negative Test Cases**:
   - Frontend invalid form states, API timeout/500 handling, expired session E2E, empty scan E2E, DB/ML failure during `/scans` and `/dashboard/stats`.
8. **Inadequate Test Isolation**:
   - Backend uses a single shared SQLite temp file (`scamshield_test_suite.db`) with `autouse` drop/create; fine sequentially, but `test_api_and_security.py` has large multi-step tests where failures obscure root cause.
9. **Missing Regression Coverage**:
   - No dedicated regression test suite for phishing false negatives, misspellings/obfuscated URLs, or previous deployment issues (e.g., empty/non-JSON API responses in `api.ts`).
10. **Tests Passing Without Validating Behavior**:
    - Frontend Vitest only checked DOM presence + axe without verifying form submission, error banners, or navigation.
    - CI (`ci.yml`) does not run `--cov-branch`, does not upload JUnit XML/coverage/Playwright/ML artifacts, and does not enforce coverage or ML thresholds in pytest.
