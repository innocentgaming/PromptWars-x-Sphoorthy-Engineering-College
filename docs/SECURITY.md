# ScamShield AI — Security Architecture

## 1. SSRF Prevention (`app/security/ssrf.py`)
- Only `http://` and `https://` schemes are permitted.
- Embedded URL credentials (`user:pass@host`) are rejected.
- `localhost`, `.local`, `.internal`, cloud metadata (`169.254.169.254`, `metadata.google.internal`), loopback, private, link-local, multicast, reserved, and CGNAT IP ranges are blocked both on literals and after DNS resolution.
- Arbitrary user-supplied URLs are **never** fetched by the backend server.

## 2. Prompt Injection & XSS (`app/security/sanitizer.py`)
- Untrusted text is stripped of null bytes, control characters, and HTML tags via `bleach`.
- Prompt-injection patterns are detected, logged as a security signal, and quarantined inside `<untrusted_content>` delimiters.

## 3. Authentication, RBAC & Privacy
- Passwords hashed with `bcrypt` (cost 12).
- JWTs carry a unique `jti` tracked in `user_sessions` for immediate server-side revocation on logout.
- All scan queries filter by `ScanRecord.user_id == current_user.id` to prevent IDOR.
- Raw scanned content is **not** stored by default (`store_raw_content = false`).
