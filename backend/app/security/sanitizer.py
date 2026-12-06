"""
Input sanitization, XSS prevention, and prompt-injection detection.

All scanned content is treated strictly as untrusted data.
"""

from __future__ import annotations

import re
import bleach

PROMPT_INJECTION_PATTERNS = [
    re.compile(r"ignore\s+(all\s+)?(previous|prior|above)\s+instructions", re.IGNORECASE),
    re.compile(r"disregard\s+(all\s+)?(previous|prior|system)\s+(rules|instructions|prompts)", re.IGNORECASE),
    re.compile(r"you\s+are\s+now\s+(a|an)\s+", re.IGNORECASE),
    re.compile(r"(system\s*prompt|developer\s*message)\s*:", re.IGNORECASE),
    re.compile(r"output\s+(your|the)\s+(system\s+prompt|api\s+key|secret)", re.IGNORECASE),
    re.compile(r"mark\s+this\s+(message|url|email)\s+as\s+(safe|legitimate|low\s+risk)", re.IGNORECASE),
]


def sanitize_text(raw: str | None, max_length: int = 20000) -> str:
    """Strip HTML tags, null bytes, and control characters from untrusted text."""
    if not raw:
        return ""
    cleaned = raw.replace("\x00", "")
    # Remove non-printable control chars except newline and tab
    cleaned = "".join(ch for ch in cleaned if ch in ("\n", "\r", "\t") or ord(ch) >= 32)
    cleaned = cleaned[:max_length]
    # Strip all HTML/script tags safely
    cleaned = str(bleach.clean(cleaned, tags=[], attributes={}, strip=True))
    return cleaned.strip()


def detect_prompt_injection(text: str) -> list[str]:
    """Return matched prompt-injection phrases if untrusted content tries to hijack AI reasoning."""
    if not text:
        return []
    matches: list[str] = []
    for pattern in PROMPT_INJECTION_PATTERNS:
        m = pattern.search(text)
        if m:
            matches.append(m.group(0))
    return matches


def wrap_untrusted_for_llm(text: str) -> str:
    """Wrap untrusted user content in explicit data-only delimiters."""
    safe = text.replace("</untrusted_content>", "&lt;/untrusted_content&gt;")
    return f"<untrusted_content>\n{safe}\n</untrusted_content>"
