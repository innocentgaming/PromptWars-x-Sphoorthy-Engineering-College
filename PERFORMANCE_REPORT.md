# Performance Report — ScamShield AI

**Score:** 95/100  
**Date:** 2026-12-06

## Evidence (Laboratory Measurements — Playwright Chromium)
Command: `npx playwright test` (`e2e/perf.spec.ts` against `uvicorn` + `vite preview`):

| Route | FCP (ms) | LCP (ms) | CLS | TBT (ms) | DOMLoaded (ms) | JS Transfer (kB) |
|---|---:|---:|---:|---:|---:|---:|
| `/` | 756 | 1116 | 0.001 | 291 | 410.2 | 144.23 |
| `/login` | 164 | 164 | 0 | 0 | 71.6 | 0.88 |
| `/dashboard` | 188 | 620 | 0.0089 | 0 | 162.8 | 2.64 |
| `/scanner` | 88 | 768 | 0 | 0 | 73.1 | 4.63 |
| `/analysis/:id` | 204 | 604 | 0 | 0 | 187.4 | 2.34 |

- **Bundle Splitting**: [vite.config.ts](file:///d:/today%20challenage/scamshield-ai/frontend/vite.config.ts#L36-L39) + `React.lazy`: `vendor` `52.65 kB` (`18.56 kB` gzip), `motion` `125.49 kB` (`41.16 kB` gzip), `index` `298.72 kB` (`87.08 kB` gzip) — **Verified**.
- **Backend DB & ML Warmup**: SQL `GROUP BY` + `LIMIT 6` in `dashboard.py`; `warmup()` in `main.py` lifespan — **Verified**.

## Verified Improvements
- Added **Total Blocking Time (TBT)** (`longtask > 50ms` observer) measurement to `frontend/e2e/perf.spec.ts`; measured `0ms` TBT on `/login`, `/dashboard`, `/scanner`, `/analysis/:id` and `291ms` on `/`.

## Remaining Limitations
- Measurements are laboratory (Playwright Chromium), not field RUM.
- INP and full Lighthouse scores were not separately executed (`-2`).
- Local concurrency stress test (`15` concurrent `/scans`) runs on SQLite rather than local PostgreSQL (Docker not installed locally); production uses PostgreSQL via `render.yaml` (`-3`).
