# ScamShield AI — Branch Coverage Report

**Command:** `.venv\Scripts\python.exe -m pytest -v --cov=app --cov-branch --cov-report=term-missing --junitxml=pytest-junit.xml`  
**Result:** `53 passed, 1 skipped` — **95% total combined line + branch coverage** (`2582` statements, `96` missed, `442` branches, `57` partial).

---

## Module Comparison (Baseline → Final)

| Module | Baseline Cover | Final Cover | Stmts / Miss | Branch / BrPart | Notes |
|---|---:|---:|---:|---:|---|
| `app/api/scans.py` | 100% | **100%** | 97 / 0 | 22 / 0 | Full branch coverage + negative/DB error/TI timeout tests |
| `app/api/auth.py` | 99% | **99%** | 123 / 0 | 16 / 2 | Full statement coverage; cookie, JWT, session revocation covered |
| `app/api/dashboard.py` | 88% | **91%** | 127 / 7 | 32 / 7 | Added empty dashboard, settings CRUD, admin self-deactivation/404/role update, bad eval JSON |
| `app/security/auth.py` | 80% | **99%** | 72 / 0 | 20 / 1 | Added malformed hash, `hash_ip(None)`, cookie auth, missing/malformed/expired JWT, expired session, inactive user |
| `app/security/ssrf.py` | 75% | **94%** | 107 / 5 | 48 / 4 | Added public IP, CGNAT, missing host, scheme prepend, sync/async DNS rebind & timeout |
| `app/security/rate_limit.py` | 81% | **86%** | 141 / 15 | 44 / 9 | Added bucket eviction, Redis Lua allow/deny/fallback, `ping_async`, auth brute-force 429 |
| `app/detection/ml_classifier.py` | 90% | **97%** | 55 / 1 | 12 / 1 | Added missing-model fallback and empty/unicode/null-byte edge tests |
| `app/detection/pipeline.py` | 99% | **99%** | 66 / 0 | 16 / 1 | Full statement coverage across all 5 layers |
| `app/security/sanitizer.py` | 100% | **100%** | 24 / 0 | 8 / 0 | Full branch coverage |
| **TOTAL (`app`)** | **92%** | **95%** | **2582 / 96** | **442 / 57** | **+3 percentage points overall; +19pp on `security/auth.py` & `ssrf.py`** |
