"""
Layer 2: URL, domain, and homograph/lookalike analyzer.

Extracts URLs safely and evaluates structural risk signals without
ever issuing outbound HTTP requests to user-supplied targets.
"""

from __future__ import annotations

import ipaddress
import re
from dataclasses import dataclass
from urllib.parse import urlparse

from app.detection.rules import DetectionSignal
from app.security.ssrf import URLSafetyResult, async_validate_url_safety, validate_url_safety

URL_EXTRACT_REGEX = re.compile(
    r"(?:https?://|www\.)[^\s<>\"'\)\]]+",
    re.IGNORECASE,
)

SUSPICIOUS_TLDS = {
    "tk", "ml", "ga", "cf", "gq", "xyz", "top", "click", "zip", "mov",
    "work", "buzz", "rest", "cam", "icu", "monster", "support",
}

URL_SHORTENERS = {
    "bit.ly", "tinyurl.com", "t.co", "goo.gl", "ow.ly", "is.gd",
    "buff.ly", "rb.gy", "cutt.ly", "shorturl.at", "tiny.cc",
}

PROTECTED_BRANDS = [
    "paypal", "amazon", "microsoft", "google", "apple", "netflix",
    "hdfcbank", "icicibank", "onlinesbi", "sbi", "axisbank", "kotak",
    "fedex", "dhl", "facebook", "instagram", "whatsapp", "coinbase", "binance",
]

SUSPICIOUS_URL_KEYWORDS = (
    "login", "verify", "secure", "update", "kyc", "account", "confirm",
    "banking", "wallet", "reset", "prize", "claim", "reward", "auth",
)


def _levenshtein(a: str, b: str) -> int:
    if a == b:
        return 0
    if not a:
        return len(b)
    if not b:
        return len(a)
    prev = list(range(len(b) + 1))
    for i, ca in enumerate(a, start=1):
        curr = [i]
        for j, cb in enumerate(b, start=1):
            cost = 0 if ca == cb else 1
            curr.append(min(curr[-1] + 1, prev[j] + 1, prev[j - 1] + cost))
        prev = curr
    return prev[-1]


def _normalize_leet(label: str) -> str:
    return (
        label.replace("0", "o")
        .replace("1", "l")
        .replace("3", "e")
        .replace("5", "s")
        .replace("@", "a")
        .replace("rn", "m")
    )


def extract_urls(text: str) -> list[str]:
    if not text:
        return []
    found = URL_EXTRACT_REGEX.findall(text)
    seen: list[str] = []
    for u in found:
        cleaned = u.rstrip(".,;:!?")
        if cleaned.lower().startswith("www."):
            cleaned = f"https://{cleaned}"
        if cleaned not in seen:
            seen.append(cleaned)
    return seen[:15]


@dataclass
class URLAnalysisOutcome:
    url: str
    safety: URLSafetyResult
    signals: list[DetectionSignal]


def analyze_url(raw_url: str, resolve_dns: bool = True) -> URLAnalysisOutcome:
    """Analyze a single URL for SSRF safety and phishing/scam characteristics."""
    safety = validate_url_safety(raw_url, resolve_dns=resolve_dns)
    return _analyze_with_safety(raw_url, safety)


async def async_analyze_url(raw_url: str, resolve_dns: bool = True, dns_timeout: float = 2.0) -> URLAnalysisOutcome:
    """Async non-blocking URL analysis with bounded async DNS SSRF validation."""
    safety = await async_validate_url_safety(raw_url, resolve_dns=resolve_dns, dns_timeout=dns_timeout)
    return _analyze_with_safety(raw_url, safety)


def _analyze_with_safety(raw_url: str, safety: URLSafetyResult) -> URLAnalysisOutcome:
    signals: list[DetectionSignal] = []

    if not safety.is_safe:
        signals.append(
            DetectionSignal(
                layer="url_analyzer",
                indicator_type="unsafe_or_restricted_url",
                group="url_security",
                severity="high",
                title="Blocked or restricted URL target",
                description=safety.blocked_reason or "URL targets a restricted or unsafe destination.",
                evidence_snippet=raw_url[:120],
                weight=20.0,
            )
        )
        return URLAnalysisOutcome(url=raw_url, safety=safety, signals=signals)

    parsed = urlparse(safety.normalized_url)
    hostname = safety.hostname
    scheme = safety.scheme

    # 1. Insecure HTTP
    if scheme == "http":
        signals.append(
            DetectionSignal(
                layer="url_analyzer",
                indicator_type="insecure_http",
                group="url_transport",
                severity="medium",
                title="Unencrypted HTTP link (no HTTPS)",
                description="Connection is not encrypted with TLS/HTTPS; credentials or data entered here can be intercepted.",
                evidence_snippet=safety.normalized_url[:120],
                weight=14.0,
            )
        )

    # 2. Direct IP address URL
    try:
        ipaddress.ip_address(hostname)
        signals.append(
            DetectionSignal(
                layer="url_analyzer",
                indicator_type="ip_literal_url",
                group="url_structure",
                severity="high",
                title="Direct IP address used instead of domain name",
                description="Legitimate services rarely direct users to raw IP addresses; this is a common phishing tactic.",
                evidence_snippet=hostname,
                weight=24.0,
            )
        )
    except ValueError:
        pass

    labels = [lbl for lbl in hostname.split(".") if lbl]
    tld = labels[-1] if labels else ""

    # 3. Suspicious TLD
    if tld in SUSPICIOUS_TLDS:
        signals.append(
            DetectionSignal(
                layer="url_analyzer",
                indicator_type="suspicious_tld",
                group="url_reputation",
                severity="medium",
                title=f"High-abuse top-level domain (.{tld})",
                description=f"The '.{tld}' TLD is frequently used in disposable phishing and scam campaigns.",
                evidence_snippet=hostname,
                weight=14.0,
            )
        )

    # 4. URL shortener
    if hostname in URL_SHORTENERS:
        signals.append(
            DetectionSignal(
                layer="url_analyzer",
                indicator_type="url_shortener",
                group="url_obfuscation",
                severity="medium",
                title="URL shortener hides final destination",
                description=f"Uses '{hostname}' to mask the true destination URL.",
                evidence_snippet=safety.normalized_url[:120],
                weight=14.0,
            )
        )

    # 5. Excessive subdomains or hyphens
    if len(labels) >= 4 or hostname.count("-") >= 3:
        signals.append(
            DetectionSignal(
                layer="url_analyzer",
                indicator_type="suspicious_subdomain_structure",
                group="url_structure",
                severity="medium",
                title="Complex or deceptive subdomain structure",
                description="Uses excessive subdomains or hyphens, often to mimic a trusted brand name.",
                evidence_snippet=hostname,
                weight=14.0,
            )
        )

    # 6. Punycode / IDN homograph
    if any(lbl.startswith("xn--") for lbl in labels):
        signals.append(
            DetectionSignal(
                layer="url_analyzer",
                indicator_type="punycode_homograph",
                group="url_homograph",
                severity="high",
                title="Internationalized (Punycode) domain detected",
                description="Punycode domains ('xn--') can visually impersonate trusted brands using lookalike characters.",
                evidence_snippet=hostname,
                weight=24.0,
            )
        )

    # 7. Lookalike / typosquatting check on registrable labels and hyphenated tokens
    domain_body = ".".join(labels[:-1]) if len(labels) > 1 else hostname
    subtokens = [tok for lbl in labels[:-1] for tok in lbl.split("-") if tok]
    official_suffixes = (".com", ".co.in", ".in", ".org", ".net", ".sbi")
    brand_hit = False
    for brand in PROTECTED_BRANDS:
        is_official = any(
            hostname == f"{brand}{sfx}" or hostname.endswith(f".{brand}{sfx}")
            for sfx in official_suffixes
        )
        if brand in hostname and not is_official:
            # Check for trusted-domain-as-subdomain spoofing (e.g., paypal.com.verify-login.xyz)
            if f"{brand}.com." in hostname or f"{brand}.in." in hostname:
                signals.append(
                    DetectionSignal(
                        layer="url_analyzer",
                        indicator_type="domain_subdomain_spoofing",
                        group="url_homograph",
                        severity="critical",
                        title=f"Trusted domain '{brand}' spoofed as subdomain",
                        description=f"Domain '{hostname}' places '{brand}.com' in a subdomain to deceive users.",
                        evidence_snippet=hostname,
                        weight=28.0,
                    )
                )
                break
            signals.append(
                DetectionSignal(
                    layer="url_analyzer",
                    indicator_type="brand_in_non_official_domain",
                    group="url_homograph",
                    severity="high",
                    title=f"Brand keyword '{brand}' inside non-official domain",
                    description=f"Domain '{hostname}' embeds '{brand}' without being the official '{brand}.com' domain.",
                    evidence_snippet=hostname,
                    weight=24.0,
                )
            )
            break
        # Check typosquatting / leetspeak against individual domain tokens
        for tok in subtokens:
            norm = _normalize_leet(tok)
            if norm == brand and tok != brand:
                signals.append(
                    DetectionSignal(
                        layer="url_analyzer",
                        indicator_type="lookalike_character_substitution",
                        group="url_homograph",
                        severity="critical",
                        title=f"Lookalike character substitution impersonating '{brand}'",
                        description=f"Domain token '{tok}' uses lookalike characters (e.g., 1/l or 0/o) to imitate '{brand}'.",
                        evidence_snippet=hostname,
                        weight=28.0,
                    )
                )
                brand_hit = True
                break
            if len(tok) >= 5 and tok != brand and _levenshtein(tok, brand) == 1:
                signals.append(
                    DetectionSignal(
                        layer="url_analyzer",
                        indicator_type="typosquatting_domain",
                        group="url_homograph",
                        severity="high",
                        title=f"Possible typosquatting domain resembling '{brand}'",
                        description=f"Domain token '{tok}' differs from '{brand}' by a single character.",
                        evidence_snippet=hostname,
                        weight=22.0,
                    )
                )
                brand_hit = True
                break
        if brand_hit:
            break

    # 8. Phishing path/host keywords
    full_lower = f"{domain_body}{parsed.path}".lower()
    matched_kw = [kw for kw in SUSPICIOUS_URL_KEYWORDS if kw in full_lower]
    if len(matched_kw) >= 2:
        signals.append(
            DetectionSignal(
                layer="url_analyzer",
                indicator_type="phishing_url_keywords",
                group="url_structure",
                severity="medium",
                title="Credential/verification keywords in URL",
                description=f"URL contains multiple sensitive action keywords ({', '.join(matched_kw[:4])}).",
                evidence_snippet=safety.normalized_url[:120],
                weight=12.0,
            )
        )

    return URLAnalysisOutcome(url=safety.normalized_url, safety=safety, signals=signals)
