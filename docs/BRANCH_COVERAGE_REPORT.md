# ScamShield AI — Branch Coverage Report

Measured with `pytest -q --cov=app --cov-report=term-missing` (`branch = true`, `concurrency = ["greenlet", "thread"]`):

- **Total Backend Coverage:** **`92%`** across `2197` statements and `422` branches (`40 passed in 71.05s`).
- **Critical Route & Security Modules:**
  - `app/api/scans.py`: **`100%`** (`97` stmts, `22` branches, `0` missed)
  - `app/api/auth.py`: **`99%`** (`123` stmts, `16` branches, `0` missed stmts)
  - `app/api/dashboard.py`: **`88%`** (`127` stmts, `32` branches)
  - `app/detection/pipeline.py`: **`99%`**
  - `app/detection/ml_classifier.py`: **`90%`**
  - `app/detection/scoring.py`: **`88%`**
  - `app/detection/url_analyzer.py`: **`88%`**
  - `app/security/sanitizer.py`: **`94%`**
  - `app/security/auth.py`: **`80%`**
  - `app/security/rate_limit.py`: **`80%`**
  - `app/security/ssrf.py`: **`75%`**
