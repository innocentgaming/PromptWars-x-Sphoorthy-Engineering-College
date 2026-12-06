<div align="center">

# 🛡️ ScamShield AI

### **Detect. Understand. Stay Protected.**

*An intelligent, explainable digital scam detection and cybersecurity protection platform.*

![Python](https://img.shields.io/badge/Python-3.12-3776AB?style=flat-square&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.115-009688?style=flat-square&logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square&logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![Scikit-learn](https://img.shields.io/badge/Scikit--learn-1.6-F7931E?style=flat-square&logo=scikitlearn&logoColor=white)
![WCAG 2.2 AA](https://img.shields.io/badge/Accessibility-WCAG%202.2%20AA-10B981?style=flat-square)

</div>

---

## 📋 Table of Contents

- [Problem Statement](#-problem-statement)
- [Core Features](#-core-features)
- [System Architecture](#-system-architecture)
- [5-Layer Detection Engine](#-5-layer-detection-engine)
- [Risk Scoring Methodology](#-risk-scoring-methodology)
- [Measured Model & Pipeline Performance](#-measured-model--pipeline-performance)
- [Complete Application Sitemap (19 Pages)](#-complete-application-sitemap-19-pages)
- [API Reference Summary](#-api-reference-summary)
- [Database Design](#-database-design)
- [Security & Privacy Controls](#-security--privacy-controls)
- [Environment Variables](#-environment-variables)
- [Project Structure](#-project-structure)
- [Quick Start & Installation](#-quick-start--installation)
- [Verification & Testing](#-verification--testing)
- [Known Limitations & Future Work](#-known-limitations--future-work)

---

## 🎯 Problem Statement

Digital fraud—including phishing SMS, lookalike banking websites, spoofed emails, fake job/lottery offers, UPI collect traps, and authority-impersonation ("digital arrest") scams—targets millions of users daily. Most tools either return an opaque binary label without explanation or expose users and servers to security risks.

**ScamShield AI** solves this by combining deterministic security rules, URL/homograph inspection, calibrated machine learning, threat intelligence, and signal-grounded Explainable AI so ordinary users understand **what** was detected, **why** it is suspicious, **what** remains uncertain, and **what exact steps** to take next.

---

## ✨ Core Features

| Capability | Description |
| --- | --- |
| **5 Specialized Scanner Modes** | Dedicated workflows for **Text / SMS**, **Website URL**, **Suspicious Email** (sender, body, embedded links, SPF/DKIM/DMARC headers), **Fake Offer**, and **Social Engineering**. |
| **Normalized Risk Scoring (0–100)** | Four transparent tiers (**0–24 Low**, **25–49 Moderate**, **50–74 High**, **75–100 Critical**) with per-group correlation damping to avoid double-counting. |
| **6-Part Explainable AI** | Answers *What was detected?*, *Why does it look suspicious?*, *Which indicators matched?*, *What remains uncertain?*, *Potential impact*, and *What to do now?*. |
| **Contextual Safety Advisor** | Separates **Immediate Emergency Actions** from **General Awareness**, including **India National Cyber Crime Helpline 1930** and `https://cybercrime.gov.in`. |
| **Cybersecurity SaaS Console** | Dark-navy & high-contrast Light themes, SQL-aggregated Recharts dashboard, searchable/exportable scan history (CSV/PDF/JSON), awareness quizzes, and RBAC admin panel. |

---

## 🏗️ System Architecture

```mermaid
flowchart LR
    UI["React 19 + TypeScript UI<br/>(19 Pages, WCAG 2.2 AA, Dark/Light)"] -->|REST + JWT / HttpOnly Cookie| API["FastAPI Backend<br/>(CSRF, Rate Limit, Size Guard, RBAC)"]
    API --> Gate["Security & SSRF Gate<br/>(Bleach XSS, Prompt Injection, IP/DNS Block)"]
    Gate --> L1["Layer 1: Rule & Sender Engine<br/>(Protective-Advisory Damping)"]
    Gate --> L2["Layer 2: URL & Homograph Analyzer<br/>(Subdomain Spoof & Leetspeak)"]
    Gate --> L3["Layer 3: Calibrated ML Classifier<br/>(Word+Char FeatureUnion + Sigmoid CV)"]
    Gate --> L4["Layer 4: Threat Intel<br/>(VirusTotal / GSB + 60s TTL Cache)"]
    L1 & L2 & L3 & L4 --> Score["Normalized Risk Scorer (0-100)<br/>(Correlation Damping & Confidence)"]
    Score --> L5["Layer 5: Explainable AI & Safety Advisor<br/>(Signal-Grounded + India 1930)"]
    API --> DB[("PostgreSQL 16 / SQLAlchemy<br/>+ Alembic Migrations")]
```

---

## 🧠 5-Layer Detection Engine

1. **Layer 1 — Rule & Sender Anomaly Engine** (`backend/app/detection/rules.py`)
   - Detects urgency countdowns, account suspension threats, OTP/PIN/CVV harvesting, financial coercion, unrealistic rewards, authority impersonation, remote-access traps (`AnyDesk`/`TeamViewer`), free-webmail brand spoofing, and `SPF/DKIM/DMARC` header failures.
   - Includes **protective-advisory damping** so legitimate bank SMS notices (*"Never share this OTP with anyone"*) do not trigger false positives.
2. **Layer 2 — URL & Homograph Analyzer** (`backend/app/detection/url_analyzer.py`)
   - Inspects HTTP vs HTTPS, IP-literal URLs, high-abuse TLDs, URL shorteners, punycode (`xn--`), leetspeak substitutions (`paypa1`), typosquatting, and trusted-domain-as-subdomain spoofing (`paypal.com.verify-login.xyz`).
   - DNS validation is offloaded via `asyncio.to_thread` so slow lookups never block the FastAPI event loop.
3. **Layer 3 — Calibrated Machine Learning** (`ml/training/train_model.py`, `backend/app/detection/ml_classifier.py`)
   - `FeatureUnion` combining **word n-grams (1–2)** and **character n-grams (3–5)** (`char_wb`) with 5-fold sigmoid-calibrated `CalibratedClassifierCV` (binary) and an 8-class scam category classifier.
4. **Layer 4 — Threat Intelligence** (`backend/app/intelligence/threat_intel.py`)
   - Async VirusTotal & Google Safe Browsing clients with bounded timeouts, a 60-second bounded TTL cache (`256` entries), and explicit separation between `unavailable` and `clean`.
5. **Layer 5 — Explainable AI & Safety Advisor** (`backend/app/ai/explainer.py`, `backend/app/detection/safety_advisor.py`)
   - Summarizes **only** verified detection signals (with deterministic signal-grounded fallback when no external LLM key is configured) and quarantines untrusted text inside `<untrusted_content>` delimiters.

---

## ⚖️ Risk Scoring Methodology

The Risk Scoring Engine (`backend/app/detection/scoring.py`) computes a deterministic `0–100` heuristic score:

- **Correlation Damping**: Related signals share a group (e.g., `urgency`, `credentials`, `financial`, `url_homograph`, `sender_anomaly`) with per-group caps (`GROUP_CAPS`). Additional hits in the same group contribute `0.45x` weight up to the group cap so overlapping keywords cannot artificially inflate scores.
- **ML & Threat Intel Integration**:
  - Calibrated ML contributes up to `28` points when `scam_score >= 0.5`.
  - Confirmed malicious Threat Intel contributes up to `40` points (`22` for suspicious). Unavailable providers are logged under `missing_information` and never treated as clean.
- **Risk Classification**:
  - `0–24`: **Low Risk** (explicitly displays an advisory that absence of known malicious indicators does not guarantee safety)
  - `25–49`: **Moderate Risk**
  - `50–74`: **High Risk**
  - `75–100`: **Critical Risk**

---

## 📊 Measured Model & Pipeline Performance

Evaluated on a reproducible 1,100-sample synthetic dataset (`660` train / `220` val / `220` test) plus an independent, hand-crafted 36-sample `unseen_stress_test.csv` with **zero template overlap** (`ml/evaluation/evaluation_report.json`):

### Overall Metrics
| Evaluation Target | Samples | Precision | Recall | F1 Score | FPR | Brier Score | Category Acc |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Calibrated ML (`val.csv` / `test.csv`)** | 220 / 220 | 1.0000 | 1.0000 | 1.0000 | 0.0000 | 0.0007 / 0.0006 | 1.0000 |
| **Calibrated ML (`unseen_stress_test.csv`)** | 36 | **1.0000** | **1.0000** | **1.0000** | **0.0000** | **0.0157** | **0.9444** |
| **Full 5-Layer Hybrid Pipeline (`risk_score >= 25`)** | 36 | **1.0000** | **0.9286** | **0.9630** | **0.0000** | — | — |

### Per-Category Results on `unseen_stress_test.csv` (Zero Template Overlap)
| Category | Precision | Recall | F1 Score | Support |
| --- | --- | --- | --- | --- |
| `credential_theft` | 0.8000 | 1.0000 | 0.8889 | 4 |
| `fake_job` | 1.0000 | 1.0000 | 1.0000 | 4 |
| `fake_offer` | 1.0000 | 0.7500 | 0.8571 | 4 |
| `financial_fraud` | 1.0000 | 1.0000 | 1.0000 | 4 |
| `impersonation` | 1.0000 | 1.0000 | 1.0000 | 4 |
| `legitimate` | 0.8889 | 1.0000 | 0.9412 | 8 |
| `phishing` | 1.0000 | 0.7500 | 0.8571 | 4 |
| `social_engineering` | 1.0000 | 1.0000 | 1.0000 | 4 |

---

## 🗺️ Complete Application Sitemap (19 Pages)

| Category | Route | Page |
| --- | --- | --- |
| **Public** | `/` | Landing Page (11 sections + interactive 3-tab scanner preview) |
| **Public** | `/learn` | Scam Awareness Center (8 scam categories, checklists, interactive quiz, India 1930) |
| **Public** | `/about`, `/contact`, `/privacy`, `/terms`, `*` | About Us, Contact Us (backend-connected), Privacy Policy, Terms, 404 Page |
| **Auth** | `/login`, `/register`, `/forgot-password`, `/verify-email` | Authentication flows, password strength meter, visibility toggle |
| **Console** | `/dashboard` | SQL-aggregated KPIs, Recharts (Donut, Bar, Area), Recent Scans, System Health |
| **Console** | `/scanner` | 5-Mode Universal AI Scam Scanner |
| **Console** | `/analysis/:scanId` | Risk Gauge, Progress Bar, Evidence Cards, XAI, Safety Advisor, PDF/JSON Export |
| **Console** | `/threat-intelligence` | Provider status & recent URL reputation lookups |
| **Console** | `/history` | Search, Risk/Type/Date filters, Sorting, Pagination, Delete, CSV Export |
| **Console** | `/reports`, `/profile`, `/settings` | Security Reports (PDF/CSV), Profile, Password, Sessions, Retention, Data Export, Delete Account |
| **Admin** | `/admin` | Role-protected User Management, Model Evaluation Metrics, Audit Trail, Abuse Reports |

---

## 🔌 API Reference Summary

Base URL: `/api/v1` (Interactive OpenAPI docs at `/docs` in non-production environments; full specification in [docs/API.md](docs/API.md)).

| Group | Endpoints |
| --- | --- |
| **System** | `GET /health` (DB `SELECT 1` readiness check) |
| **Auth & Account** | `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `POST /auth/forgot-password`, `POST /auth/verify-email`, `PUT /auth/profile`, `POST /auth/change-password`, `GET /auth/sessions`, `DELETE /auth/sessions/{id}`, `GET /auth/export-data`, `DELETE /auth/account` |
| **Scanner & History** | `POST /scans`, `GET /scans` (`search`, `risk_level`, `scan_mode`, `date_from`, `sort_by`, `limit`, `offset`), `GET /scans/{id}`, `DELETE /scans/{id}` |
| **Dashboard & Intel** | `GET /dashboard/stats`, `GET /threat-intel/status` |
| **Reports & Settings** | `POST /reports`, `GET /reports`, `GET /settings`, `PUT /settings`, `POST /contact` |
| **Admin (RBAC)** | `GET /admin/overview`, `PATCH /admin/users/{id}` |

---

## 🗄️ Database Design

Normalized PostgreSQL 16 schema managed via SQLAlchemy 2.0 (async) and Alembic (`backend/alembic/versions/0001_initial_schema.py`):
- `users`, `user_sessions` (JWT `jti` revocation), `scan_records` (SHA-256 hash + redacted preview, `raw_content` null by default), `scan_results`, `detection_indicators`, `threat_intel_records`, `user_reports`, `audit_events`, and `app_settings`.

---

## 🔒 Security & Privacy Controls

Full details in [docs/SECURITY.md](docs/SECURITY.md):
- **SSRF Protection** (`backend/app/security/ssrf.py`): Blocks non-HTTP(S) schemes, embedded credentials, `localhost`, `.local`/`.internal`, private/loopback/link-local/CGNAT IPs, cloud metadata (`169.254.169.254`), obfuscated numeric/hex/octal IPs (`2130706433`, `0x7f000001`, `0177.0.0.1`), and IPv4-mapped IPv6 (`::ffff:127.0.0.1`).
- **OWASP & API Hardening**: `bcrypt` (cost 12), `PyJWT` session revocation, user-level IDOR isolation, RBAC (`403`), `bleach` XSS sanitization, prompt-injection detection, CSRF `Origin` checks on cookie auth, bounded rate limiting (`429`), request size limits (`413`), HSTS/CSP/XFO headers, and fail-fast production secret validation.

---

## ⚙️ Environment Variables

Copy `.env.example` to `.env` before deploying:

| Variable | Purpose | Default (Dev) |
| --- | --- | --- |
| `APP_ENV` | `development` or `production` (enforces strong secrets & secure cookies in prod) | `development` |
| `JWT_SECRET_KEY` | Signing secret for JWTs (minimum 32 chars; dev default rejected in prod) | Dev-only placeholder |
| `DATABASE_URL` | Async SQLAlchemy DSN (`postgresql+asyncpg://...` or `sqlite+aiosqlite://...`) | `sqlite+aiosqlite:///./scamshield_dev.db` |
| `CORS_ORIGINS` | Comma-separated allowed browser origins | `http://localhost:5173,http://127.0.0.1:5173` |
| `RATE_LIMIT_PER_MINUTE` | Global per-IP rate limit | `120` |
| `SCAN_RATE_LIMIT_PER_MINUTE` | Per-IP scan submission limit | `30` |
| `VIRUSTOTAL_API_KEY` | Optional VirusTotal v3 API key | `""` |
| `GOOGLE_SAFE_BROWSING_API_KEY` | Optional Google Safe Browsing v4 API key | `""` |
| `LLM_PROVIDER` / `LLM_API_KEY` | Optional OpenAI-compatible reasoning provider (`none` or `openai`) | `none` / `""` |
| `DEFAULT_RETENTION_DAYS` | Default scan retention window | `30` |
| `STORE_RAW_CONTENT_DEFAULT` | Whether raw scanned text is persisted by default | `false` |

---

## 📁 Project Structure

```text
scamshield-ai/
├── .github/workflows/ci.yml      # GitHub Actions CI (backend + frontend)
├── backend/
│   ├── alembic/                  # Database migrations
│   ├── app/
│   │   ├── ai/                   # Layer 5: Explainable AI generator
│   │   ├── api/                  # FastAPI routers (auth, scans, dashboard)
│   │   ├── core/                 # Config & async SQLAlchemy database
│   │   ├── detection/            # Layers 1-3 + scoring + safety advisor + pipeline
│   │   ├── intelligence/         # Layer 4: VirusTotal & Safe Browsing + TTL cache
│   │   ├── models/               # Normalized ORM models
│   │   ├── schemas/              # Pydantic v2 request/response schemas
│   │   ├── security/             # Auth, SSRF gate, sanitizer, rate limiter, CSRF
│   │   ├── services/             # Audit logging
│   │   └── tests/                # 32 Pytest unit, integration & security tests
│   ├── pyproject.toml            # Strict Ruff rules (E, F, B, UP, SIM)
│   └── requirements.txt          # Pinned Python dependencies
├── frontend/
│   ├── e2e/                      # Playwright end-to-end tests
│   └── src/
│       ├── components/           # Shared UI primitives (PageHeader, StatCard, RiskGauge, etc.)
│       ├── hooks/                # Auth, Theme, and Toast contexts
│       ├── layouts/              # Responsive AppLayout sidebar & header
│       ├── pages/                # All 19 pages
│       ├── services/             # Typed Fetch API client
│       ├── tests/                # 8 Vitest + axe-core accessibility tests
│       └── utils/                # Shared CSV/JSON export helpers
├── ml/
│   ├── common.py                 # Shared dataset loader
│   ├── datasets/                 # Generator + train/val/test/unseen_stress_test CSVs
│   ├── training/                 # FeatureUnion + CalibratedClassifierCV trainer
│   ├── evaluation/               # Evaluation runner & JSON report
│   └── models/                   # Serialized joblib pipelines
├── infrastructure/               # Backend/Frontend Dockerfiles & Nginx config
├── docs/                         # API.md & SECURITY.md
├── scripts/                      # run_all_checks.ps1
└── docker-compose.yml            # PostgreSQL 16 + FastAPI + Nginx production stack
```

---

## 🧰 Tech Stack

- **Frontend**: React 19, TypeScript 5.7, Vite 6, Tailwind CSS v4, Framer Motion, Recharts, Lucide Icons
- **Backend**: Python 3.12, FastAPI, Pydantic v2, SQLAlchemy 2.0 (async), Alembic, Scikit-learn, Bleach, PyJWT, bcrypt
- **Database**: PostgreSQL 16 (`asyncpg`) in production / SQLite (`aiosqlite`) for local dev & tests
- **Testing & CI**: GitHub Actions (`.github/workflows/ci.yml`), Pytest, Ruff, Vitest, React Testing Library, axe-core, Playwright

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

### Option 2: Docker Compose (PostgreSQL + Backend + Frontend)
```bash
cd scamshield-ai
cp .env.example .env
# Set strong POSTGRES_PASSWORD and JWT_SECRET_KEY in .env
docker compose up --build
```

---

## 🧪 Verification & Testing

```powershell
# Backend: Strict Ruff lint + 32 Pytest unit/integration/security tests with coverage
cd scamshield-ai/backend
.venv\Scripts\python.exe -m ruff check app ../ml
.venv\Scripts\python.exe -m pytest -v --cov=app --cov-report=term-missing

# Frontend: Type-check, Vite build, ESLint, 8 Vitest/axe-core tests, and Playwright E2E
cd scamshield-ai/frontend
npm run build
npm run lint
npm test
npx playwright test
```

**Latest Verified Results:**
- **Backend `pytest`**: **32 / 32 Passed** (`84%` coverage) | **Ruff**: `0` errors
- **Frontend `vitest` + `axe-core`**: **8 / 8 Passed** (`0` violations) | **ESLint & `tsc -b`**: `0` errors
- **Playwright E2E**: **2 / 2 Passed** (desktop & mobile responsive checks + full authenticated user flow)

---

## ⚠️ Known Limitations & Future Work

- **Synthetic Training Corpus**: The ML classifier is trained on a synthetic template-generated dataset (`1,100` samples) + `36` unseen stress samples; production deployment should periodically retrain on curated real-world phishing corpora.
- **Optional External Keys**: VirusTotal, Google Safe Browsing, and OpenAI LLM reasoning require API keys in `.env`; when unset, they explicitly report `unavailable` / `deterministic_signal_grounded`.
- **Single-Process Rate Limiter & Cache**: In-memory sliding-window rate limiting and 60s threat-intel TTL caching should be backed by Redis for multi-replica deployments.
- **Email Delivery**: `/forgot-password` and `/verify-email` log audit events and return safe non-enumerating responses without live SMTP delivery.
