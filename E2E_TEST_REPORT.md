# ScamShield AI — End-to-End (E2E) Test Report

**Runner:** Playwright (`npx playwright test`) against live `uvicorn` (`127.0.0.1:8000`) + `vite preview` (`127.0.0.1:5173`)  
**Result:** **5 passed in 54.2s** (0 failures, 0 retries)

---

## Executed Test Suites

1. **Landing Page & Responsive Interactions** (`e2e/app.spec.ts`):
   - Desktop (`1280x800`) and mobile (`375x812`) rendering with zero `pageerror` exceptions and zero horizontal overflow.
   - Interactive scanner preview tabs, FAQ accordion, dark/light theme toggle, and mobile navigation menu.
2. **Core Web Vitals & Bundle Budgets** (`e2e/perf.spec.ts`):
   - Measured across `/`, `/login`, `/dashboard`, `/scanner`, and `/analysis/:id`:
     - `/` — FCP `1640ms`, LCP `1640ms`, CLS `0`, JS transfer `144.23 kB`
     - `/login` — FCP `212ms`, LCP `212ms`, CLS `0.0009`, JS transfer `0.88 kB`
     - `/dashboard` — FCP `120ms`, LCP `544ms`, CLS `0.0089`, JS transfer `2.64 kB`
     - `/scanner` — FCP `88ms`, LCP `796ms`, CLS `0`, JS transfer `4.63 kB`
     - `/analysis/:id` — FCP `300ms`, LCP `692ms`, CLS `0`, JS transfer `2.34 kB`
3. **Real-Browser WCAG Contrast & Keyboard Navigation** (`e2e/app.spec.ts`):
   - Verified `main` landmark, single `h1`, `Tab` keyboard focus, and `>= 4.5:1` computed contrast in both dark and light themes.
4. **Critical User Journeys 1–12** (`e2e/app.spec.ts`):
   - Unauthenticated redirect, invalid login error, forgot-password, verify-email, registration, dashboard, 5-mode scanning (text/URL/email/fake-offer/social-engineering), Beginner Mode, Trust Breakdown, JSON export download, history search & side-by-side comparison, reports, awareness center, and logout.
5. **Extended User Journeys 13–18** (`e2e/app.spec.ts`):
   - Empty scan submission stays on `/scanner`, API `500` failure recovery, mobile (`375x812`) authenticated dashboard with zero overflow, expired/cleared session redirect to `/login`, and strict cross-user data isolation (User B sees `No matching scans`).
