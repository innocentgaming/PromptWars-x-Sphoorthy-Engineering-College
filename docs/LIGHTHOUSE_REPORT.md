# ScamShield AI — Browser Core Web Vitals & Performance Report

## 1. Synthetic Browser Lab Measurements (Playwright Chromium, `e2e/perf.spec.ts`)

| Route | FCP (ms) | LCP (ms) | CLS | DOM Loaded (ms) | JS Transfer (KB) |
|---|---:|---:|---:|---:|---:|
| `/` | 1124 | 1448 | 0.002 | 752 | 143.76 |
| `/login` | 168 | 168 | 0 | 67.5 | 0.88 |
| `/dashboard` | 100 | 568 | **0.0089** | 85.3 | 2.64 |
| `/scanner` | 164 | 660 | 0 | 143.7 | 4.17 |
| `/analysis/:id` | 204 | 716 | 0 | 185.7 | 2.34 |

- **CLS Optimization Verified:** Replacing the centered spinner in `DashboardPage.tsx` with dimension-matched KPI/chart skeletons reduced `/dashboard` CLS from **`0.1757` → `0.0089`** (`94.9%` reduction).
- **Charts Bundle Optimization Verified:** Replacing `recharts` (`435.12 kB` / `116.79 kB` gzip) with native accessible SVG charts in `DashboardCharts.tsx` reduced the chunk to **`5.65 kB` (`1.92 kB` gzip)** (`98.7%` reduction).
- **Backend Scan Latency:** `lifespan` ML warmup cuts first scan from `5777.75 ms` → **`51.48 ms`**.
- **Limitation:** Real-user Field RUM (CrUX / production telemetry) and standalone Lighthouse CLI scores are not collected in this local headless test environment.
