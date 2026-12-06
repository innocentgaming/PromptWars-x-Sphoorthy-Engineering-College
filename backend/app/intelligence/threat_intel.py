"""
Layer 4: Threat Intelligence integration (VirusTotal & Google Safe Browsing).

- Bounded timeouts and graceful degradation.
- Distinguishes `unavailable` (missing key / timeout / error) from `clean`.
- Never sends SSRF-blocked or private URLs to external providers.
"""

from __future__ import annotations

import asyncio
import base64
from dataclasses import dataclass, field
import time
from typing import Any

import httpx

from app.core.config import get_settings

_INTEL_CACHE_TTL_SECONDS = 60.0
_INTEL_CACHE_MAX_ENTRIES = 256
_intel_cache: dict[str, tuple[float, list[ThreatIntelResult]]] = {}


def clear_threat_intel_cache() -> None:
    _intel_cache.clear()


@dataclass(frozen=True)
class ThreatIntelResult:
    provider: str
    status: str  # "available" | "unavailable" | "skipped"
    verdict: str  # "malicious" | "suspicious" | "clean" | "unknown"
    details: dict[str, Any] = field(default_factory=dict)


async def check_virustotal_url(url: str, api_key: str, timeout: float) -> ThreatIntelResult:
    if not api_key:
        return ThreatIntelResult(
            provider="virustotal",
            status="unavailable",
            verdict="unknown",
            details={"reason": "VIRUSTOTAL_API_KEY not configured"},
        )
    url_id = base64.urlsafe_b64encode(url.encode("utf-8")).decode("ascii").rstrip("=")
    endpoint = f"https://www.virustotal.com/api/v3/urls/{url_id}"
    headers = {"x-apikey": api_key}
    try:
        async with httpx.AsyncClient(timeout=timeout) as client:
            resp = await client.get(endpoint, headers=headers)
            if resp.status_code == 404:
                return ThreatIntelResult(
                    provider="virustotal",
                    status="available",
                    verdict="unknown",
                    details={"reason": "URL not previously indexed in VirusTotal"},
                )
            if resp.status_code != 200:
                return ThreatIntelResult(
                    provider="virustotal",
                    status="unavailable",
                    verdict="unknown",
                    details={"reason": f"HTTP {resp.status_code}"},
                )
            stats = resp.json().get("data", {}).get("attributes", {}).get("last_analysis_stats", {})
            malicious = int(stats.get("malicious", 0))
            suspicious = int(stats.get("suspicious", 0))
            if malicious > 0:
                verdict = "malicious"
            elif suspicious > 0:
                verdict = "suspicious"
            else:
                verdict = "clean"
            return ThreatIntelResult(
                provider="virustotal",
                status="available",
                verdict=verdict,
                details={"stats": stats},
            )
    except (httpx.HTTPError, ValueError) as exc:
        return ThreatIntelResult(
            provider="virustotal",
            status="unavailable",
            verdict="unknown",
            details={"reason": f"Request failed: {type(exc).__name__}"},
        )


async def check_google_safe_browsing(url: str, api_key: str, timeout: float) -> ThreatIntelResult:
    if not api_key:
        return ThreatIntelResult(
            provider="google_safe_browsing",
            status="unavailable",
            verdict="unknown",
            details={"reason": "GOOGLE_SAFE_BROWSING_API_KEY not configured"},
        )
    endpoint = f"https://safebrowsing.googleapis.com/v4/threatMatches:find?key={api_key}"
    payload = {
        "client": {"clientId": "scamshield-ai", "clientVersion": "1.0.0"},
        "threatInfo": {
            "threatTypes": ["MALWARE", "SOCIAL_ENGINEERING", "UNWANTED_SOFTWARE", "POTENTIALLY_HARMFUL_APPLICATION"],
            "platformTypes": ["ANY_PLATFORM"],
            "threatEntryTypes": ["URL"],
            "threatEntries": [{"url": url}],
        },
    }
    try:
        async with httpx.AsyncClient(timeout=timeout) as client:
            resp = await client.post(endpoint, json=payload)
            if resp.status_code != 200:
                return ThreatIntelResult(
                    provider="google_safe_browsing",
                    status="unavailable",
                    verdict="unknown",
                    details={"reason": f"HTTP {resp.status_code}"},
                )
            matches = resp.json().get("matches", [])
            if matches:
                return ThreatIntelResult(
                    provider="google_safe_browsing",
                    status="available",
                    verdict="malicious",
                    details={"matches": [m.get("threatType") for m in matches]},
                )
            return ThreatIntelResult(
                provider="google_safe_browsing",
                status="available",
                verdict="clean",
                details={"matches": []},
            )
    except (httpx.HTTPError, ValueError) as exc:
        return ThreatIntelResult(
            provider="google_safe_browsing",
            status="unavailable",
            verdict="unknown",
            details={"reason": f"Request failed: {type(exc).__name__}"},
        )


async def query_threat_intelligence(urls: list[str], safe_urls_only: bool = True) -> list[ThreatIntelResult]:
    """Query configured threat intelligence providers concurrently for the primary safe URL."""
    settings = get_settings()
    if not urls:
        return [
            ThreatIntelResult(
                provider="virustotal",
                status="skipped",
                verdict="unknown",
                details={"reason": "No external URL provided"},
            ),
            ThreatIntelResult(
                provider="google_safe_browsing",
                status="skipped",
                verdict="unknown",
                details={"reason": "No external URL provided"},
            ),
        ]

    target_url = urls[0]
    now = time.monotonic()
    cached = _intel_cache.get(target_url)
    if cached and (now - cached[0]) < _INTEL_CACHE_TTL_SECONDS:
        return cached[1]

    vt_task = check_virustotal_url(target_url, settings.VIRUSTOTAL_API_KEY, settings.THREAT_INTEL_TIMEOUT_SECONDS)
    gsb_task = check_google_safe_browsing(target_url, settings.GOOGLE_SAFE_BROWSING_API_KEY, settings.THREAT_INTEL_TIMEOUT_SECONDS)
    results = list(await asyncio.gather(vt_task, gsb_task))
    if len(_intel_cache) >= _INTEL_CACHE_MAX_ENTRIES:
        _intel_cache.pop(next(iter(_intel_cache)))
    _intel_cache[target_url] = (now, results)
    return results
