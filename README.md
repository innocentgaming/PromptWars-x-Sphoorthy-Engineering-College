<div align="center">

# 🛡️ ScamShield AI

### **Detect. Understand. Stay Protected.**

*An explainable, SSRF-hardened, multi-layer digital scam detection and cybersecurity protection platform.*

![Python](https://img.shields.io/badge/Python-3.12-3776AB?style=flat-square&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.165-009688?style=flat-square&logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square&logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![Redis](https://img.shields.io/badge/Redis-7--alpine-DC382D?style=flat-square&logo=redis&logoColor=white)
![Mypy](https://img.shields.io/badge/Mypy-0%20Errors-2A6DB2?style=flat-square)
![pip-audit](https://img.shields.io/badge/pip--audit-0%20CVEs-10B981?style=flat-square)
![Coverage](https://img.shields.io/badge/Backend%20Branch%20Cov-95%25-10B981?style=flat-square)
![WCAG 2.2 AA](https://img.shields.io/badge/WCAG%202.2%20AA-Contrast%20Verified-10B981?style=flat-square)

[Quick Start](#-quick-start--installation) • [Architecture](#-system-architecture) • [5-Layer Engine](#-5-layer-detection-engine) • [ML & Benchmarks](#-measured-ml--performance-benchmarks) • [Verification](#-verification--10-gate-quality-workflow) • [Reports](#-engineering-reports--documentation)

</div>

---

## 📋 Table of Contents

- [Problem Statement](#-problem-statement)
- [Core Features & Differentiators](#-core-features--differentiators)
- [System Architecture](#-system-architecture)
- [5-Layer Detection Engine](#-5-layer-detection-engine)
- [Risk Scoring Methodology](#-risk-scoring-methodology)
- [Measured ML & Performance Benchmarks](#-measured-ml--performance-benchmarks)
- [Complete Application Sitemap (19 Pages)](#-complete-application-sitemap-19-pages)
- [API Reference Summary](#-api-reference-summary)
- [Database Design](#-database-design)
- [Security & Privacy Controls](#-security--privacy-controls)
- [Environment Variables](#-environment-variables)
- [Project Structure](#-project-structure)
- [Quick Start & Installation](#-quick-start--installation)
- [Verification & 10-Gate Quality Workflow](#-verification--10-gate-quality-workflow)
- [Engineering Reports & Documentation](#-engineering-reports--documentation)
- [Known Limitations & Future Work](#-known-limitations--future-work)

---

## 🎯 Problem Statement

Digital fraud—including phishing SMS, lookalike banking websites, spoofed emails, fake job/lottery offers, UPI collect traps, and authority-impersonation ("digital arrest") scams—targets millions of users daily. Most basic checkers either return an opaque binary label without explanation or expose users and servers to SSRF and prompt-injection risks.

**ScamShield AI** combines deterministic security rules, async SSRF-guarded URL/homograph inspection, calibrated machine learning, threat intelligence, and signal-grounded Explainable AI so users understand **what** was detected, **why** it is suspicious, **what** remains uncertain, and **what exact steps** to take next.

---

## ✨ Core Features & Differentiators

| Capability | Implementation Details |
| --- | --- |
| **5 Specialized Scanner Modes + Demo Presets** | Dedicated workflows for **Text / SMS**, **Website URL**, **Suspicious Email** (sender, body, embedded links, SPF/DKIM/DMARC headers), **Fake Offer**, and **Social Engineering**, plus a 1-click **Load Demo Sample** button. |
| **AI Safety Assistant Chatbot** | Floating accessible assistant (`SafetyChatbot` + `POST /api/v1/chat`) that runs the 5-layer pipeline on pasted messages/URLs and provides India **1930** & risk-score guidance. |
| **1-Click Live Demo (No Login)** | **Try Live Demo (No Login)** button on `/` + `/demo` auto-entry route + **Hackathon Demo Mode** on `/login` & `/register` (`demoSession.ts`) for instant isolated sessions. |
| **5-Pillar Scam DNA & Trust Breakdown** | Visualizes real signal weights across **Content**, **URL & Domain**, **Sender**, **Behavior**, and **Threat Intel** with percentage indicators. |
| **Beginner Mode & Hindi (`EN \| हिंदी`) Support** | Accessible `aria-pressed` toggles explaining technical terms (`Punycode`, `SPF/DKIM`, `TLD`, `Prompt Injection`) in plain English plus a Hindi safety summary with **India 1930** & `cybercrime.gov.in`. |
| **Side-by-Side Scan Comparison** | Select any two scans in Scan History to compare risk scores, categories, previews, and triggered indicators side by side. |
| **Searchable Scam Pattern Library** | Real-time keyword search across 8 scam playbooks (Phishing, UPI, Job Scams, Investment Fraud, OTP/Remote-Access, Fake Websites, Social Engineering, Online Shopping) + interactive quiz. |
| **Normalized Risk Scoring (0–100)** | Four transparent tiers (**0–24 Low**, **25–49 Moderate**, **50–74 High**, **75–100 Critical**) with per-group correlation damping and an explicit non-probability disclaimer. |
| **Cybersecurity SaaS Console** | Dark-navy & high-contrast Light themes, lightweight `5.65 kB` native SVG dashboard charts (`CLS 0.0089`), debounced Scan History, CSV/JSON/PDF export, false-positive feedback, and RBAC admin panel. |

---

## 🏗️ System Architecture

```mermaid
flowchart LR
    UI["React 19 + TypeScript UI<br/>(19 Pages, Native SVG Charts, WCAG 2.2 AA)"] -->|REST + JWT / HttpOnly Cookie| API["FastAPI Backend<br/>(CSRF, Redis Rate Limit, Size Guard, RBAC)"]
    API --> Gate["Pre-Sanitization Security & Async SSRF Gate<br/>(HTML-Comment Injection Check, Bleach XSS, DNS/IP Block)"]
    Gate --> L1["Layer 1: Rule & Sender Engine<br/>(Protective-Advisory Damping)"]
    Gate --> L2["Layer 2: Async URL & Homograph Analyzer<br/>(loop.getaddrinfo 2s Timeout, Subdomain Spoof)"]
    Gate --> L3["Layer 3: Warmed Calibrated ML Classifier<br/>(Word+Char FeatureUnion + Sigmoid CV)"]
    Gate --> L4["Layer 4: Threat Intel<br/>(VirusTotal / GSB + 60s TTL Cache)"]
    L1 & L2 & L3 & L4 --> Score["Normalized Risk Scorer (0-100)<br/>(Group Caps & Correlation Damping)"]
    Score --> L5["Layer 5: Explainable AI & Safety Advisor<br/>(Signal-Grounded + India 1930 + EN/HI)"]
    API --> DB[("PostgreSQL 16 / SQLite<br/>+ Alembic Migrations")]
    API --> Redis[("Redis 7<br/>Atomic Lua Rate Limiter")]
```

---

## 🧠 5-Layer Detection Engine

1. **Layer 1 — Rule & Sender Anomaly Engine** (`backend/app/detection/rules.py`)
   - Detects urgency countdowns, account suspension threats, OTP/PIN/CVV harvesting, financial coercion, unrealistic rewards, authority impersonation, remote-access traps (`AnyDesk`/`TeamViewer`), free-webmail brand spoofing, and `SPF/DKIM/DMARC` header failures.
   - Includes **protective-advisory damping** so legitimate bank SMS notices (*"Never share this OTP with anyone"*) do not trigger false positives.
2. **Layer 2 — Async URL & Homograph Analyzer** (`backend/app/detection/url_analyzer.py`, `backend/app/security/ssrf.py`)
   - Non-blocking `loop.getaddrinfo` DNS resolution (`2s` timeout) paired with static inspection of HTTP vs HTTPS, IP-literal URLs, high-abuse TLDs, URL shorteners, punycode (`xn--`), leetspeak (`paypa1`), typosquatting, and subdomain spoofing (`paypal.com.verify-login.xyz`).
3. **Layer 3 — Warmed Calibrated Machine Learning** (`ml/training/train_model.py`, `backend/app/detection/ml_classifier.py`)
   - `FeatureUnion` combining **word n-grams (1–2)** and **character n-grams (3–5)** (`char_wb`) with 5-fold sigmoid-calibrated `CalibratedClassifierCV` (binary) and an 8-class scam category classifier.
   - Pre-warmed at FastAPI `lifespan` startup and executed via `asyncio.to_thread`, eliminating the `5.78s` first-scan cold start down to **`51.48 ms`**.
4. **Layer 4 — Threat Intelligence** (`backend/app/intelligence/threat_intel.py`)
   - Async VirusTotal & Google Safe Browsing clients with bounded timeouts, a 60-second bounded TTL cache (`256` entries), and explicit separation between `unavailable` and `clean`.
5. **Layer 5 — Explainable AI & Safety Advisor** (`backend/app/ai/explainer.py`, `backend/app/detection/safety_advisor.py`)
   - Summarizes **only** verified detection signals (with deterministic signal-grounded fallback when no external LLM key is configured) and quarantines untrusted text inside `<untrusted_content>` delimiters without allowing the explainer to alter scores or evidence.

---

## ⚖️ Risk Scoring Methodology

The Risk Scoring Engine (`backend/app/detection/scoring.py`) computes a deterministic `0–100` heuristic risk index (not a calibrated probability of fraud):

- **Correlation Damping**: Related signals share a group (e.g., `urgency`, `credentials`, `financial`, `url_homograph`, `sender_anomaly`) with per-group caps (`GROUP_CAPS`). Additional hits in the same group contribute `0.45x` weight up to the group cap.
- **ML & Threat Intel Integration**:
  - Calibrated ML contributes up to `28` points when `scam_score >= 0.5`.
  - Confirmed malicious Threat Intel contributes up to `40` points (`22` for suspicious). Unavailable providers are logged under `missing_information` and never treated as clean.
- **Risk Classification**:
  - `0–24`: **Low Risk** (explicitly displays an advisory that absence of known malicious indicators does not guarantee safety)
  - `25–49`: **Moderate Risk**
  - `50–74`: **High Risk**
  - `75–100`: **Critical Risk**

---

## 📊 Measured ML & Performance Benchmarks

### ML Evaluation (`ml/evaluation/evaluate_model.py`, `train_stress_text_overlap = 0`)

| Evaluation Target | Samples | Precision | Recall | F1 Score | FPR | Brier Score | Category Acc |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **Calibrated ML (`val.csv` / `test.csv`)** | 220 / 220 | 1.0000 | 1.0000 | 1.0000 | 0.0000 | 0.0006 / 0.0006 | 1.0000 |
| **Calibrated ML (`unseen_stress_test.csv`)** | **90** | **1.0000** | **1.0000** | **1.0000** | **0.0000** | **0.0120** | **0.9444** |

**Per-Category Results on 90-Sample `unseen_stress_test.csv` (Macro F1: `0.9441`, Weighted F1: `0.9450`):**
- `credential_theft`: Precision `1.0000`, Recall `1.0000`, F1 **`1.0000`** (`10`)
- `fake_job`: Precision `1.0000`, Recall `1.0000`, F1 **`1.0000`** (`10`)
- `legitimate`: Precision `0.9091`, Recall `1.0000`, F1 **`0.9524`** (`20`)
- `phishing`: Precision `1.0000`, Recall **`0.9000`**, F1 **`0.9474`** (`10`)
- `impersonation`: Precision `1.0000`, Recall **`0.9000`**, F1 **`0.9474`** (`10`)
- `social_engineering`: Precision `1.0000`, Recall **`0.9000`**, F1 **`0.9474`** (`10`)
- `fake_offer`: Precision `1.0000`, Recall `0.8000`, F1 **`0.8889`** (`10`)
- `financial_fraud`: Precision `0.7692`, Recall **`1.0000`**, F1 **`0.8696`** (`10`)

### Browser Core Web Vitals & Backend Latency (Measured)
- **Dashboard Charts Bundle:** Reduced from `435.12 kB` (`116.79 kB` gzip `recharts`) to **`5.65 kB` (`1.92 kB` gzip)** native SVG (`DashboardCharts`).
- **Playwright Chromium Lab Metrics (`frontend/e2e/perf.spec.ts`):**
  - `/` (`Landing`): FCP `756 ms`, LCP `1116 ms`, CLS `0.001`, TBT `291 ms`, JS transfer `144.23 KB`
  - `/login`: FCP `164 ms`, LCP `164 ms`, CLS `0`, TBT `0 ms`, JS transfer `0.88 KB`
  - `/dashboard`: FCP `188 ms`, LCP `620 ms`, **CLS `0.0089`**, TBT `0 ms`, JS transfer `2.64 KB`
  - `/scanner`: FCP `88 ms`, LCP `768 ms`, CLS `0`, TBT `0 ms`, JS transfer `4.63 KB`
  - `/analysis/:id`: FCP `204 ms`, LCP `604 ms`, CLS `0`, TBT `0 ms`, JS transfer `2.34 KB`
- **Backend First-Scan Latency:** `lifespan` warmup reduces first scan from `5777.75 ms` → **`51.48 ms`**.

---

## 🗺️ Complete Application Sitemap (19 Pages)

| Category | Route | Page |
| --- | --- | --- |
| **Public** | `/`, `/demo` | Landing Page (interactive 3-tab preview, 1-click **Try Live Demo (No Login)**) & auto-demo entry |
| **Public** | `/learn` | Searchable Scam Pattern Library (8 categories, checklists, quiz, India 1930) |
| **Public** | `/about`, `/contact`, `/privacy`, `/terms`, `*` | About Us, Contact Us (backend-connected), Privacy Policy, Terms, 404 Page |
| **Auth** | `/login`, `/register`, `/forgot-password`, `/verify-email` | Auth flows, password strength meter, visibility toggle |
| **Console** | `/dashboard` | SQL-aggregated KPIs, Native SVG Charts (Donut, Bar, Area), Recent Scans, System Health |
| **Console** | `/scanner` | 5-Mode Universal AI Scam Scanner |
| **Console** | `/analysis/:scanId` | Risk Gauge, 5-Pillar Scam DNA, Beginner Mode, `EN \| हिंदी`, Evidence, Safety Advisor, PDF/JSON Export |
| **Console** | `/threat-intelligence` | Provider status & recent URL reputation lookups |
| **Console** | `/history` | Debounced Search (`250ms`), Filters, Sorting, Pagination, Side-by-Side Comparison, CSV Export |
| **Console** | `/reports`, `/profile`, `/settings` | Security Reports, Profile, Password (revokes other sessions), Sessions, Retention, Data Export, Delete Account |
| **Admin** | `/admin` | Role-protected User Management, Model Metrics, Audit Trail, Abuse Reports |

---

## 🔌 API Reference Summary

Base URL: `/api/v1` (OpenAPI docs at `/docs` in non-production; full specification in [docs/API.md](docs/API.md)).

| Group | Endpoints |
| --- | --- |
| **System** | `GET /health` (DB + ML model check), `GET /ready` (DB + ML + Redis readiness) |
| **Auth & Account** | `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `POST /auth/forgot-password`, `POST /auth/verify-email`, `PUT /auth/profile`, `POST /auth/change-password`, `GET /auth/sessions`, `DELETE /auth/sessions/{id}`, `GET /auth/export-data`, `DELETE /auth/account` |
| **Scanner & History** | `POST /scans`, `GET /scans` (`search`, `risk_level`, `scan_mode`, `date_from`, `sort_by`, `limit`, `offset`), `GET /scans/{id}`, `DELETE /scans/{id}` |
| **Dashboard & Intel** | `GET /dashboard/stats`, `GET /threat-intel/status` |
| **Reports & Settings** | `POST /reports`, `GET /reports`, `GET /settings`, `PUT /settings`, `POST /contact` |
| **AI Safety Assistant** | `POST /chat` (authenticated, rate-limited scam check & 1930 guidance) |
| **Admin (RBAC)** | `GET /admin/overview`, `PATCH /admin/users/{id}` |

---

## 🗄️ Database Design

```mermaid
erDiagram
    USERS ||--o{ USER_SESSIONS : has
    USERS ||--o{ SCAN_RECORDS : owns
    USERS ||--o{ USER_REPORTS : submits
    USERS ||--|| APP_SETTINGS : configures
    SCAN_RECORDS ||--|| SCAN_RESULTS : produces
    SCAN_RESULTS ||--o{ DETECTION_INDICATORS : contains
    SCAN_RESULTS ||--o{ THREAT_INTEL_RECORDS : logs
```

Managed via async SQLAlchemy 2.0 + Alembic (`backend/alembic/versions/0001_initial_schema.py`), with `pool_pre_ping=True` and PostgreSQL pooling (`pool_size=10`, `max_overflow=20`). Raw scanned text is **not** persisted by default (`store_raw_content = false`).

---

## 🔒 Security & Privacy Controls

Full details in [docs/SECURITY.md](docs/SECURITY.md) & [docs/SECURITY_AUDIT_REPORT.md](docs/SECURITY_AUDIT_REPORT.md):
- **SSRF Protection** (`backend/app/security/ssrf.py`): Async `loop.getaddrinfo` (`2s` timeout); blocks non-HTTP(S) schemes, embedded credentials, `localhost`, `.local`/`.internal`, private/loopback/link-local/CGNAT/IPv6-site-local IPs, cloud metadata (`169.254.169.254`), obfuscated numeric/hex/octal IPs, and IPv4-mapped IPv6 (`::ffff:127.0.0.1`).
- **OWASP, Auth & Redis Rate Limiting**: `bcrypt` (cost 12), JWT `jti` revocation + automatic revocation of other sessions on password change, user-level IDOR isolation, RBAC (`403`), pre-sanitization HTML-comment prompt-injection detection + `bleach` XSS sanitization, multi-layer CSRF (`Origin` / `Referer` / `Sec-Fetch-Site`), `Cache-Control: no-store`, atomic Lua Redis sliding-window rate limiter with graceful in-memory fallback, request size limits (`413`), HSTS/CSP/XFO headers, and `pip-audit` **0 CVEs**.

---

## ⚙️ Environment Variables

Copy `.env.example` to `.env` before deploying:

| Variable | Purpose | Default (Dev) |
| --- | --- | --- |
| `APP_ENV` | `development` or `production` (enforces strong secrets & secure cookies in prod) | `development` |
| `JWT_SECRET_KEY` | Signing secret for JWTs (minimum 32 chars; dev default rejected in prod) | Dev-only placeholder |
| `DATABASE_URL` | Async SQLAlchemy DSN (`postgresql+asyncpg://...` or `sqlite+aiosqlite://...`) | `sqlite+aiosqlite:///./scamshield_dev.db` |
| `REDIS_URL` | Optional Redis DSN (`redis://localhost:6379/0`) for multi-worker rate limiting | `""` (in-memory fallback) |
| `CORS_ORIGINS` | Comma-separated allowed browser origins | `http://localhost:5173,http://127.0.0.1:5173` |
| `CORS_ORIGIN_REGEX` | Optional regex for dynamic preview/Render origins | `""` |
| `RATE_LIMIT_PER_MINUTE` | Global per-IP rate limit | `120` |
| `SCAN_RATE_LIMIT_PER_MINUTE` | Per-IP & per-user scan submission limit | `30` |
| `AUTH_RATE_LIMIT_PER_MINUTE` | Auth brute-force limit (`/login`, `/register`) | `15` |
| `VIRUSTOTAL_API_KEY` | Optional VirusTotal v3 API key | `""` |
| `GOOGLE_SAFE_BROWSING_API_KEY` | Optional Google Safe Browsing v4 API key | `""` |
| `LLM_PROVIDER` / `LLM_API_KEY` | Optional reasoning provider (`none`, `openai`, or `gemini`) | `none` / `""` |
| `DEFAULT_RETENTION_DAYS` | Default scan retention window | `30` |
| `STORE_RAW_CONTENT_DEFAULT` | Whether raw scanned text is persisted by default | `false` |

---

## 📁 Project Structure

```text
scamshield-ai/
├── .github/workflows/ci.yml      # GitHub Actions CI (Redis 7, Ruff, Mypy, pip-audit, Pytest, Vitest, Playwright)
├── backend/
│   ├── alembic/                  # Database migrations
│   ├── app/
│   │   ├── ai/                   # Layer 5: Explainable AI generator
│   │   ├── api/                  # FastAPI routers (auth, scans, dashboard, chat)
│   │   ├── core/                 # Config, structured JSON logging & async SQLAlchemy DB
│   │   ├── detection/            # Layers 1-3 + scoring + safety advisor + pipeline
│   │   ├── intelligence/         # Layer 4: VirusTotal & Safe Browsing + TTL cache
│   │   ├── models/               # Normalized ORM models
│   │   ├── schemas/              # Pydantic v2 request/response schemas
│   │   ├── security/             # Auth, async SSRF gate, sanitizer, Redis rate limiter, CSRF
│   │   ├── services/             # Audit logging
│   │   └── tests/                # Pytest unit, integration, ML, DB/stress & security tests (95% branch+line cov)
│   ├── pyproject.toml            # Ruff, Mypy & greenlet-aware Coverage config
│   └── requirements.txt          # Patched, pinned Python dependencies (0 CVEs)
├── frontend/
│   ├── e2e/                      # Playwright E2E (12 workflows, WCAG contrast, Core Web Vitals)
│   └── src/
│       ├── components/           # Shared UI primitives & native SVG DashboardCharts
│       ├── hooks/                # Auth, Theme, and Toast contexts
│       ├── layouts/              # Responsive AppLayout sidebar & header
│       ├── pages/                # All 19 pages (lazy-loaded console routes)
│       ├── services/             # Typed Fetch API client
│       ├── tests/                # 18 Vitest + axe-core + workflow tests
│       └── utils/                # Shared CSV/JSON export helpers
├── ml/
│   ├── common.py                 # Shared dataset loader
│   ├── datasets/                 # Generator + train/val/test/unseen_stress_test (90 samples)
│   ├── training/                 # FeatureUnion + CalibratedClassifierCV trainer
│   ├── evaluation/               # Evaluation runner & JSON report
│   └── models/                   # Serialized joblib pipelines
├── infrastructure/               # Backend/Frontend Dockerfiles & Nginx config
├── docs/                         # Final engineering reports, pitch/demo guide, API & Security docs
├── scripts/                      # 10-gate run_all_checks.ps1
└── docker-compose.yml            # PostgreSQL 16 + Redis 7 + FastAPI + Nginx production stack
```

---

## 🚀 Quick Start & Installation

### Option 1: Local Development

**1. Backend**
```powershell
cd scamshield-ai/backend
uv venv --python 3.12 .venv
uv pip install -r requirements.txt
.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

**2. Frontend**
```powershell
cd scamshield-ai/frontend
npm install
npm run dev -- --host 127.0.0.1 --port 5173
```
Open **http://127.0.0.1:5173/** (API docs at **http://127.0.0.1:8000/docs**).

### Option 2: Docker Compose (PostgreSQL 16 + Redis 7 + Backend + Frontend)
```bash
cd scamshield-ai
cp .env.example .env
# Set strong POSTGRES_PASSWORD and JWT_SECRET_KEY in .env
docker compose up --build -d
```

---

## 🧪 Verification & 10-Gate Quality Workflow

Run the unified 10-gate verification suite (outputs JSON & Markdown reports to `%TEMP%`):

```powershell
cd scamshield-ai
powershell -ExecutionPolicy Bypass -File .\scripts\run_all_checks.ps1
```

**Verified Suite Summary:**
- **Backend Ruff Lint & Mypy (`30` source files):** `0` errors
- **Frontend `npm audit --audit-level=high`:** `0` vulnerabilities
- **Backend `pytest`:** **`54 passed, 1 skipped`** (`95%` greenlet-aware line+branch coverage; `scans.py` `100%`, `api/auth.py` `99%`, `security/auth.py` `99%`, `ssrf.py` `94%`, `dashboard.py` `91%`; live Redis test runs in CI)
- **ML Held-Out Evaluation (`90` unseen samples):** Binary F1 **`1.0000`**, FPR **`0.0000`**, Category Acc **`0.9444`** (`financial_fraud` recall `1.00`, `social_engineering` recall `0.90`, `phishing` recall `0.90`)
- **Frontend `tsc -b`, Vite Build & ESLint:** `0` errors
- **Frontend Vitest + `axe-core`:** **`18 / 18 Passed`** (`0` critical/serious accessibility violations)
- **Playwright E2E + Core Web Vitals:** **`5 / 5 Passed`** in `e2e/app.spec.ts` (landing/mobile, 18+ user workflows, WCAG `>= 4.5:1` contrast, no-login Live Demo) + `e2e/perf.spec.ts` (5-route lab metrics + TBT)

---

## 📚 Engineering Reports & Documentation

- [Final Engineering Scorecard (590 / 600)](docs/FINAL_SCORECARD.md)
- [Final Audit Report](docs/FINAL_AUDIT_REPORT.md) | [Security Audit Report](docs/SECURITY_AUDIT_REPORT.md)
- [ML Evaluation Report](docs/ML_EVALUATION_REPORT.md) | [Dataset Provenance](docs/DATASET_PROVENANCE.md)
- [Branch Coverage Report](docs/BRANCH_COVERAGE_REPORT.md) | [Core Web Vitals Report](docs/LIGHTHOUSE_REPORT.md)
- [Accessibility Report & NVDA/JAWS Checklist](docs/ACCESSIBILITY_REPORT.md)
- [Hackathon Pitch & Live Demo Guide](docs/HACKATHON_PITCH_AND_DEMO.md) | [API Docs](docs/API.md) | [Security Architecture](docs/SECURITY.md)

---

## ⚠️ Known Limitations & Future Work

- **Synthetic Primary Training Corpus**: While `unseen_stress_test.csv` (`90` samples) has zero overlap with `train.csv`, the primary training set is synthetically generated; integrating licensed real-world phishing feeds remains future work.
- **Heuristic Risk Index**: The `0–100` score is a deterministic weighted heuristic index, not a statistically calibrated probability.
- **Manual Screen-Reader & Field RUM**: Automated `axe-core` and Chromium contrast/WCAG checks pass, while manual NVDA/JAWS audio passes and production CrUX/RUM telemetry remain to be executed by a human reviewer / live deployment.
- **Local Windows Redis**: Docker/Redis is configured in `docker-compose.yml` and GitHub Actions CI (`redis:7-alpine`), while local Windows tests verify `redis.asyncio` against a local TCP RESP2 server when `REDIS_URL` is unset.
