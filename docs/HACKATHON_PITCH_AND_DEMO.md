# ScamShield AI — Hackathon Judge Presentation & Live Demo Package

> **Detect. Understand. Stay Protected.**
> Explainable multi-layer digital scam detection, SSRF-hardened URL inspection, and India-ready cyber-safety guidance.

---

## 1. Judge Presentation (10-Point Overview)

1. **The Real-World Problem:** Digital scams (UPI/KYC phishing, fake job offers, "digital arrest" impersonation, and lookalike domains) target non-technical users with high urgency and social engineering.
2. **Why Basic Scam Checkers Fall Short:** Single-layer URL blacklists miss zero-day phishing text; naive LLM wrappers can be tricked by prompt injection (`<!-- Ignore previous instructions -->`) and invent ungrounded explanations without verifiable evidence.
3. **Our Unique Solution:** ScamShield AI separates **deterministic + ML detection** from **LLM explanation**, pairs every verdict with **5-pillar Trust Breakdown & Scam DNA**, **Beginner Mode**, **Side-by-Side Scan Comparison**, and **verified India 1930 / `cybercrime.gov.in` / RBI actions**.
4. **System Architecture:** React 19 + Vite (lazy-loaded route & chart chunks) → FastAPI async API + `SecurityMiddleware` → 5-layer Detection Pipeline → PostgreSQL / SQLite (`asyncpg` / `aiosqlite`).
5. **Hybrid AI Detection Engine:**
   - **Sanitizer & Security Gate:** `bleach` HTML stripping + pre-sanitization prompt-injection detection (`<untrusted_content>` isolation).
   - **Layer 1 (Rules & Sender):** Urgency, OTP/PIN/CVV requests, secrecy/remote-access coercion, SPF/DKIM failures, brand display-name spoofing.
   - **Layer 2 (URL & SSRF Gate):** Async `loop.getaddrinfo` (2s bounded timeout), private/loopback/CGNAT/IPv6-site-local/metadata blocking, Punycode/homograph & subdomain spoofing checks.
   - **Layer 3 (ML Classifier):** Pre-warmed TF-IDF + Logistic Regression binary & 8-class scam category models (`asyncio.to_thread`).
   - **Layer 4 (Threat Intel):** VirusTotal & Google Safe Browsing with `60s` TTL cache and explicit `unavailable` vs `clean` attribution.
   - **Layer 5 (Explainer):** Signal-grounded 6-section summary that cannot alter risk scores or evidence.
6. **Explainable Risk Analysis:** `0–100` weighted heuristic index (`Low` 0–24, `Moderate` 25–49, `High` 50–74, `Critical` 75–100) with group caps, correlation damping, missing-information disclosure, and an explicit non-probability disclaimer.
7. **Security & Privacy:** `bcrypt` (cost 12), JWT `jti` revocation (including automatic revocation of other sessions on password change), strict IDOR `user_id` isolation, multi-layer CSRF (`Origin` / `Referer` / `Sec-Fetch-Site`), `Cache-Control: no-store`, Redis-ready atomic rate limiting, and privacy-by-default (`store_raw_content = false`).
8. **Live Demonstration:** End-to-end working app (see Section 3 below).
9. **Measured Evaluation Results:**
   - `38/38` backend tests passing (`86%` line coverage), `8/8` Vitest + `axe-core` tests passing, `2/2` Playwright E2E suites covering all 12 journeys.
   - `90`-sample unseen stress test (`0` text overlap with train): Binary F1 **`0.9722`**, Recall **`1.0000`**, Precision **`0.9459`**, Brier **`0.0335`**, Category Accuracy **`0.8667`**.
   - First-scan latency after `lifespan` warmup: **`51.48 ms`** (vs `5777.75 ms` cold).
10. **Future Scope & Social Impact:** Multilingual Indic scam corpora, calibrated probabilities via Platt scaling on real-world phishing feeds, and browser-extension/WhatsApp forward integration.

---

## 2. Architecture, Data-Flow, Pipeline & Database Diagrams

### Data-Flow & Detection Pipeline

```mermaid
flowchart LR
    U[User Input: Text / URL / Email] --> G[Sanitizer & Prompt-Injection Gate]
    G --> L1[Layer 1: Rules & Sender Anomalies]
    G --> L2[Layer 2: Async SSRF & URL Analyzer]
    G --> L3[Layer 3: Warmed ML Classifier]
    L2 -->|SSRF-safe external URLs only| L4[Layer 4: VirusTotal & Safe Browsing + 60s Cache]
    L1 --> S[Group-Capped Heuristic Scorer 0-100]
    L2 --> S
    L3 --> S
    L4 --> S
    S --> L5[Layer 5: Signal-Grounded Explainer]
    L5 --> DB[(PostgreSQL / SQLite)]
```

### Database Schema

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

---

## 3. Live Demonstration Script (Safe Synthetic Test Cases)

1. **Landing & Auth:** Open `/` → inspect interactive preview tabs & theme toggle → register/log in at `/register` → land on `/dashboard`.
2. **Phishing SMS (`/scanner` → Text / SMS):**
   - Input: `URGENT: Your SBI KYC is suspended. Verify OTP at http://sbi-kyc-update.xyz/login`
   - Show: `Critical` risk, **Trust Breakdown & Scam DNA** (5 pillars), **Beginner Mode** toggle, highlighted evidence, and India `1930` / `cybercrime.gov.in` actions.
3. **Lookalike Website URL (`/scanner` → Website URL):**
   - Input: `http://paypa1-security-check.xyz/login`
   - Show: Lookalike brand detection + unencrypted HTTP warning (never fetched by backend).
4. **Fake Offer / Job (`/scanner` → Fake Offer):**
   - Input: `CONGRATULATIONS! You won Rs 50,000 cash prize! Pay Rs 999 processing fee at http://prize-win.top.`
5. **Spoofed Email (`/scanner` → Email):**
   - Sender: `alert@gmail.com` (`HDFC Bank`), Header: `Authentication-Results: spf=fail`, Body: `Verify your ATM PIN immediately.`
6. **History, Scan Comparison & Export (`/history` & `/analysis/:id`):**
   - Search `paypa1`, select 2 scans → click **Compare Selected (2)** for Side-by-Side Comparison → export JSON report.
