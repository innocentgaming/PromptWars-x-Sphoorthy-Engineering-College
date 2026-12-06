# ScamShield AI — Backend Branch Coverage Report

Measured using `pytest -q --cov=app --cov-report=term-missing` with `branch = true` and `concurrency = ["greenlet", "thread"]` in `backend/pyproject.toml`:

| Module | Previous Reported | Verified Branch + Line Coverage | Notes |
|---|---:|---:|---|
| `app/api/scans.py` | 60% | **`100%`** (`97` stmts, `22` branches, `0` miss) | Covers all 5 scanner modes, filters, sorting, pagination, IDOR `404`, `422`, `413` |
| `app/api/auth.py` | 59% | **`99%`** (`123` stmts, `16` branches, `0` stmts miss) | Covers register `409`, login `401`/`403`, JWT expiry/revocation, password-change session revocation, RBAC |
| `app/api/dashboard.py` | 42% | **`88%`** (`127` stmts, `32` branches) | Covers empty/populated dashboard, daily trends, threat-intel status, reports, settings, admin `403`/`404`/`200` |
| **Total Backend (`app/`)** | 84% | **`92%`** (`2197` stmts, `422` branches) | `40`+ passing tests; `mypy app` `0` errors; `ruff` `0` errors |
