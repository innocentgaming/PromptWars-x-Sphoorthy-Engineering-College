"""Structured JSON logging helpers (never log secrets, tokens, or raw scan payloads)."""

from __future__ import annotations

import json
import logging
from datetime import datetime, UTC
from typing import Any

_logger = logging.getLogger("scamshield.security")
if not _logger.handlers:
    _handler = logging.StreamHandler()
    _handler.setFormatter(logging.Formatter("%(message)s"))
    _logger.addHandler(_handler)
    _logger.setLevel(logging.INFO)


def log_security_event(event: str, level: int = logging.INFO, **fields: Any) -> None:
    """Emit a structured JSON log line for security, rate-limit, and latency telemetry."""
    payload = {
        "ts": datetime.now(UTC).isoformat(),
        "event": event,
        **fields,
    }
    _logger.log(level, json.dumps(payload, default=str))
