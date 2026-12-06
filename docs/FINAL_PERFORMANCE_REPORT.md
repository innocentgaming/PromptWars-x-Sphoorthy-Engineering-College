# ScamShield AI — Final Performance Report

- **Dashboard Charts Bundle Optimization (Measured):**
  - **Before:** `charts-CquY5Oov.js` = `435.12 kB` (`116.79 kB` gzip), `2452` modules.
  - **After:** Native accessible SVG `DashboardCharts-BYbjgtwd.js` = **`5.65 kB` (`1.92 kB` gzip)** (`98.7%` reduction), `2037` modules, `0 kB` loaded on non-dashboard routes.
  - Main `index` chunk: `296.46 kB` (`86.33 kB` gzip); `vendor`: `52.65 kB` (`18.56 kB` gzip); `motion`: `125.49 kB` (`41.16 kB` gzip).
- **Detection Pipeline Latency & Memory (Measured):**
  - Cold-start first scan (before `lifespan` warmup): `5777.75 ms`.
  - First scan after `lifespan` ML warmup (`warmup_ms=3998.72`): **`51.48 ms`** (~112x faster).
  - Under parallel test load + `tracemalloc` (10 sequential + 10 concurrent `asyncio.gather`): `p50=208.31 ms`, `p95=443.03 ms`, `10x concurrent=3136.72 ms`, peak traced memory `49.89 MB`.
- **Database & API Efficiency:** `pool_pre_ping=True`, PostgreSQL `pool_size=10`/`max_overflow=20`, SQL-level `GROUP BY` aggregations, `250ms` search debouncing in `HistoryPage`, `60s` threat-intel TTL cache, and `X-Process-Time-Ms` response header.
