# ScamShield AI — Intelligent Digital Scam Detection & Protection Platform

> **Detect. Understand. Stay Protected.**

ScamShield AI is a full-stack cybersecurity SaaS platform that detects digital scams—phishing messages, fraudulent websites, spoofed emails, fake offers, fake jobs, and social-engineering attacks—and explains **why** content appears suspicious alongside clear, actionable safety guidance.

---

## Architecture

```mermaid
flowchart LR
    UI["React 19 + TypeScript UI<br/>(19 Pages, WCAG 2.2 AA, Dark/Light)"] -->|REST + JWT / HttpOnly Cookie| API["FastAPI Backend<br/>(CSRF, Rate Limit, Size Guard, RBAC)"]
    API --> Gate["Security & SSRF Gate<br/>(Bleach XSS, Prompt Injection, IP/DNS Block)"]
    Gate --> L1["Layer 1: Rule & Sender Engine<br/>(Protective-Advisory Damping)"]
    Gate --> L2["Layer 2: URL & Homograph Analyzer<br/>(Subdomain Spoof & Leetspeak)"]
    Gate --> L3["Layer 3: Calibrated ML Classifier<br/>(Word+Char FeatureUnion + Sigmoid CV)"]
    Gate --> L4["Layer 4: Threat Intel<br/>(VirusTotal / Google Safe Browsing)"]
    L1 & L2 & L3 & L4 --> Score["Normalized Risk Scorer (0-100)<br/>(Correlation Damping & Confidence)"]
    Score --> L5["Layer 5: Explainable AI & Safety Advisor<br/>(Emergency vs General, India 1930)"]
    API --> DB[("PostgreSQL 16 / SQLAlchemy<br/>+ Alembic Migrations")]
```

---

## Pages & Routes (19 Total)

- **Public & Marketing**: `/` (Landing Page), `/about` (About Us), `/contact` (Contact Us), `/privacy` (Privacy Policy), `/terms` (Terms & Conditions), `/learn` (Scam Awareness Center with 8 categories & interactive quiz), `*` (404 Page)
- **Authentication**: `/login`, `/register` (with live password strength meter), `/forgot-password`, `/verify-email`
- **Protected Console**: `/dashboard` (SQL-aggregated KPIs & Recharts), `/scanner` (5 analysis modes), `/analysis/:scanId` (Explainable Results + PDF/JSON export), `/threat-intelligence`, `/history` (search, filters, sort, pagination, CSV export), `/reports` (PDF/CSV/shareable reports), `/profile`, `/settings` (profile, password, active sessions, retention, JSON export, account deletion), `/admin` (user management, ML metrics, audit logs, abuse reports)

---

## Detection Engine & Measured Performance

### 5-Layer Detection Pipeline
1. **Rule & Sender Anomaly Engine** (`backend/app/detection/rules.py`): Urgency, suspension threats, OTP/PIN requests, financial coercion, unrealistic rewards, authority impersonation, remote-access traps (`AnyDesk`/`TeamViewer`), SPF/DKIM/DMARC header checks, and protective-advisory damping so legitimate *"never share this OTP"* messages do not false-positive.
2. **URL & Homograph Analyzer** (`backend/app/detection/url_analyzer.py`): HTTP vs HTTPS, IP literals, high-abuse TLDs, URL shorteners, punycode (`xn--`), leetspeak lookalikes (`paypa1`), typosquatting, and trusted-domain-as-subdomain spoofing (`paypal.com.verify-login.xyz`), offloaded to `asyncio.to_thread` for non-blocking DNS checks.
3. **Calibrated ML Classifier** (`ml/training/train_model.py`): Scikit-learn `FeatureUnion` (word n-grams `1–2` + character n-grams `3–5`) with 5-fold sigmoid-calibrated `CalibratedClassifierCV` (binary) and 8-class category classifier.
4. **Threat Intelligence** (`backend/app/intelligence/threat_intel.py`): Async VirusTotal & Google Safe Browsing clients with bounded timeouts and explicit `available` vs `unavailable` vs `skipped` status.
5. **Explainable AI & Safety Advisor** (`backend/app/ai/explainer.py`, `backend/app/detection/safety_advisor.py`): Signal-grounded 6-part explanation and separated emergency vs general awareness guidance, including **India National Cyber Crime Helpline 1930** and `https://cybercrime.gov.in`.

### Measured Evaluation (`ml/evaluation/evaluation_report.json`)
Evaluated on a 1,100-sample synthetic dataset (660 train / 220 val / 220 test) plus an independent 36-sample `unseen_stress_test.csv` with **zero template overlap**:

| Evaluation Target | Samples | Precision | Recall | F1 Score | FPR | Brier Score | Category Acc |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Calibrated ML (`val.csv` / `test.csv`)** | 220 / 220 | 1.0000 | 1.0000 | 1.0000 | 0.0000 | 0.0007 / 0.0006 | 1.0000 |
| **Calibrated ML (`unseen_stress_test.csv`)** | 36 | 1.0000 | 1.0000 | 1.0000 | 0.0000 | 0.0157 | 0.9444 |
| **Full 5-Layer Hybrid Pipeline (`risk_score >= 25`)** | 36 | 1.0000 | 0.9286 | 0.9630 | 0.0000 | — | — |

---

## Security & Privacy Controls

- **SSRF Protection** (`backend/app/security/ssrf.py`): Blocks non-HTTP(S) schemes, embedded credentials, `localhost`, `.local`/`.internal`, private/loopback/link-local/CGNAT IPs, cloud metadata (`169.254.169.254`), obfuscated numeric/hex/octal IPs (`2130706433`, `0x7f000001`, `0177.0.0.1`), and IPv4-mapped IPv6 (`::ffff:127.0.0.1`). Arbitrary user URLs are never fetched by the server.
- **Auth, CSRF & Rate Limiting**: `bcrypt` password hashing, `PyJWT` tokens with server-side revocation (`user_sessions`), `Origin` verification on cookie-authenticated mutations, bounded sliding-window rate limits (`429` + `Retry-After`), body size guard (`413`), and fail-fast production secret validation.
- **Privacy by Design**: Raw scanned content is **not** stored by default (`store_raw_content=false`); only a SHA-256 hash and short redacted preview are persisted with configurable retention.

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Framer Motion, Recharts, Lucide Icons
- **Backend**: Python 3.12, FastAPI, Pydantic v2, SQLAlchemy 2.0 (async), Alembic, Scikit-learn, Bleach, PyJWT, bcrypt
- **Database**: PostgreSQL 16 (production via `docker-compose.yml`) / SQLite `aiosqlite` (local dev & tests)
- **CI & Testing**: GitHub Actions (`.github/workflows/ci.yml`), Pytest, Ruff, Vitest, React Testing Library, axe-core, Playwright

---

## Quick Start

### 1. Backend
```bash
cd scamshield-ai/backend
uv venv --python 3.12 .venv
uv pip install -r requirements.txt
.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

### 2. Frontend
```bash
cd scamshield-ai/frontend
npm install
npm run dev
```
Open `http://127.0.0.1:5173`.

### 3. Docker Compose (PostgreSQL + Backend + Frontend)
```bash
cd scamshield-ai
cp .env.example .env
# Set strong POSTGRES_PASSWORD and JWT_SECRET_KEY in .env
docker compose up --build
```

---

## Verification Commands

```powershell
# Backend tests + strict Ruff lint
cd scamshield-ai/backend
.venv\Scripts\python.exe -m pytest -v --cov=app --cov-report=term-missing
.venv\Scripts\python.exe -m ruff check app

# Frontend build, lint, Vitest + axe-core, and Playwright E2E
cd scamshield-ai/frontend
npm run build
npm run lint
npm test
npx playwright test
```

---

## Known Limitations

- The ML dataset is synthetic (1,100 template-generated samples + 36 hand-crafted unseen stress samples); production deployment should periodically retrain on curated real-world phishing corpora.
- VirusTotal, Google Safe Browsing, and OpenAI LLM reasoning require API keys in `.env`; when unset, they are explicitly reported as `unavailable` / `deterministic_signal_grounded`.
- Rate limiting uses a bounded in-memory sliding window (single-process); multi-replica deployments should use a shared Redis backend.
- `forgot-password` and `verify-email` log audit events and return safe non-enumerating responses without live SMTP delivery.
