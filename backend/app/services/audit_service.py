"""Audit logging service for security-relevant events."""

from __future__ import annotations

from sqlalchemy.ext.asyncio import AsyncSession

from app.models.db_models import AuditEvent
from app.security.auth import hash_ip


async def log_audit_event(
    db: AsyncSession,
    action: str,
    resource_type: str,
    resource_id: str = "",
    user_id: str | None = None,
    client_ip: str | None = None,
    details: dict | None = None,
) -> None:
    event = AuditEvent(
        user_id=user_id,
        action=action,
        resource_type=resource_type,
        resource_id=resource_id,
        ip_hash=hash_ip(client_ip),
        details_json=details or {},
    )
    db.add(event)
