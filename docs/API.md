# ScamShield AI — REST API Reference

Base Prefix: `/api/v1`

## Authentication
- `POST /api/v1/auth/register` — Register user (sets HttpOnly cookie + returns Bearer JWT).
- `POST /api/v1/auth/login` — Authenticate and create tracked `user_sessions` entry.
- `POST /api/v1/auth/logout` — Revoke current JWT `jti` and clear cookie.
- `GET /api/v1/auth/me` — Return current authenticated user profile.

## Scanner & History
- `POST /api/v1/scans` — Run 5-layer detection (`text`, `url`, `email`, `offer`, `social_engineering`). Rate-limited.
- `GET /api/v1/scans` — Paginated, user-isolated scan history (`risk_level`, `scan_mode` filters).
- `GET /api/v1/scans/{scan_id}` — Detailed explainable report for a user's scan.
- `DELETE /api/v1/scans/{scan_id}` — Delete a user's scan record (`204 No Content`).

## Dashboard, Threat Intel, Reports, Settings & Admin
- `GET /api/v1/dashboard/stats` — Real DB-backed KPIs, distributions, daily trends, and engine health.
- `GET /api/v1/threat-intel/status` — Provider configuration status and recent user lookups.
- `POST /api/v1/reports` & `GET /api/v1/reports` — Submit and list user feedback reports.
- `GET /api/v1/settings` & `PUT /api/v1/settings` — Manage theme, retention days, raw-content opt-in, and region (`IN` / `GLOBAL`).
- `GET /api/v1/admin/overview` — Admin-only (`role == "admin"`) system totals, audit events, and reports.
