"""
SSRF protection and safe URL validation.

Blocks non-HTTP(S) schemes, embedded credentials, localhost, private IPv4/IPv6 ranges,
link-local addresses, cloud metadata endpoints, and internal DNS resolutions.
"""

from __future__ import annotations

import asyncio
import ipaddress
import socket
from dataclasses import dataclass, field
from urllib.parse import urlparse

BLOCKED_HOSTNAMES = {
    "localhost",
    "localhost.localdomain",
    "ip6-localhost",
    "ip6-loopback",
    "metadata.google.internal",
    "metadata",
    "169.254.169.254",
    "100.100.100.200",
    "fd00:ec2::254",
}

BLOCKED_SUFFIXES = (
    ".localhost",
    ".local",
    ".internal",
    ".lan",
    ".home",
    ".corp",
    ".intranet",
)


@dataclass(frozen=True)
class URLSafetyResult:
    is_safe: bool
    normalized_url: str
    scheme: str
    hostname: str
    port: int | None
    resolved_ips: list[str] = field(default_factory=list)
    blocked_reason: str | None = None
    dns_resolved: bool = False


def _is_forbidden_ip(ip_str: str) -> str | None:
    try:
        ip_obj = ipaddress.ip_address(ip_str)
    except ValueError:
        return "Invalid IP address format"

    # Unwrap IPv4-mapped IPv6 addresses (e.g. ::ffff:127.0.0.1)
    if isinstance(ip_obj, ipaddress.IPv6Address) and ip_obj.ipv4_mapped is not None:
        ip_obj = ip_obj.ipv4_mapped

    if ip_obj.is_loopback:
        return "Loopback IP addresses are blocked (SSRF protection)"
    if ip_obj.is_private:
        return "Private network IP addresses are blocked (SSRF protection)"
    if ip_obj.is_link_local:
        return "Link-local / cloud metadata IP addresses are blocked (SSRF protection)"
    if isinstance(ip_obj, ipaddress.IPv6Address) and ip_obj.is_site_local:
        return "IPv6 site-local addresses are blocked (SSRF protection)"
    if ip_obj.is_multicast:
        return "Multicast IP addresses are blocked"
    if ip_obj.is_reserved:
        return "Reserved IP addresses are blocked"
    if ip_obj.is_unspecified:
        return "Unspecified IP addresses are blocked"
    # Explicit CGNAT 100.64.0.0/10 check
    if isinstance(ip_obj, ipaddress.IPv4Address) and ip_obj in ipaddress.ip_network("100.64.0.0/10"):
        return "Carrier-grade NAT IP range is blocked (SSRF protection)"
    return None


def _evaluate_dns_infos(
    infos: list,
    candidate: str,
    scheme: str,
    hostname: str,
    port: int | None,
) -> URLSafetyResult:
    resolved_ips: list[str] = []
    for info in infos:
        ip_str = info[4][0]
        if ip_str not in resolved_ips:
            resolved_ips.append(ip_str)
        ip_err = _is_forbidden_ip(ip_str)
        if ip_err:
            return URLSafetyResult(
                is_safe=False,
                normalized_url=candidate,
                scheme=scheme,
                hostname=hostname,
                port=port,
                resolved_ips=resolved_ips,
                blocked_reason=f"DNS resolved to restricted IP {ip_str}: {ip_err}",
                dns_resolved=True,
            )
    return URLSafetyResult(
        is_safe=True,
        normalized_url=candidate,
        scheme=scheme,
        hostname=hostname,
        port=port,
        resolved_ips=resolved_ips,
        dns_resolved=True,
    )


def validate_url_safety(raw_url: str, resolve_dns: bool = True) -> URLSafetyResult:
    """
    Validate a user-supplied URL against SSRF and dangerous scheme rules.
    Does NOT make any HTTP request to the target URL.
    """
    url = (raw_url or "").strip()
    if not url:
        return URLSafetyResult(
            is_safe=False,
            normalized_url="",
            scheme="",
            hostname="",
            port=None,
            blocked_reason="Empty URL",
        )

    if len(url) > 2048:
        return URLSafetyResult(
            is_safe=False,
            normalized_url=url[:200],
            scheme="",
            hostname="",
            port=None,
            blocked_reason="URL exceeds maximum allowed length (2048 characters)",
        )

    # Reject control characters / whitespace inside URL
    if any(ord(ch) < 32 or ch in (" ", "\t", "\n", "\r") for ch in url):
        return URLSafetyResult(
            is_safe=False,
            normalized_url=url,
            scheme="",
            hostname="",
            port=None,
            blocked_reason="URL contains invalid control or whitespace characters",
        )

    # Prepend http:// only if no scheme is present (e.g., "example.com/login")
    if "://" not in url and not url.lower().startswith(("javascript:", "data:", "vbscript:", "file:")):
        candidate = f"https://{url}"
    else:
        candidate = url

    parsed = urlparse(candidate)
    scheme = (parsed.scheme or "").lower()

    if scheme not in ("http", "https"):
        return URLSafetyResult(
            is_safe=False,
            normalized_url=candidate,
            scheme=scheme,
            hostname="",
            port=None,
            blocked_reason=f"Protocol '{scheme or 'unknown'}' is not allowed; only HTTP/HTTPS are permitted",
        )

    if parsed.username or parsed.password:
        return URLSafetyResult(
            is_safe=False,
            normalized_url=candidate,
            scheme=scheme,
            hostname=(parsed.hostname or "").lower(),
            port=parsed.port,
            blocked_reason="Embedded credentials in URL are blocked",
        )

    hostname = (parsed.hostname or "").lower().rstrip(".")
    if not hostname:
        return URLSafetyResult(
            is_safe=False,
            normalized_url=candidate,
            scheme=scheme,
            hostname="",
            port=parsed.port,
            blocked_reason="URL is missing a valid hostname",
        )

    if hostname in BLOCKED_HOSTNAMES or any(hostname.endswith(sfx) for sfx in BLOCKED_SUFFIXES):
        return URLSafetyResult(
            is_safe=False,
            normalized_url=candidate,
            scheme=scheme,
            hostname=hostname,
            port=parsed.port,
            blocked_reason=f"Internal or restricted hostname '{hostname}' is blocked (SSRF protection)",
        )

    # Block integer/hex/octal obfuscated IPv4 hostnames (e.g., 2130706433, 0x7f000001, 0177.0.0.1)
    if hostname.isdigit() or hostname.startswith("0x") or any(
        part.startswith("0") and len(part) > 1 and part.isdigit() for part in hostname.split(".")
    ):
        return URLSafetyResult(
            is_safe=False,
            normalized_url=candidate,
            scheme=scheme,
            hostname=hostname,
            port=parsed.port,
            blocked_reason="Obfuscated numeric/hex/octal IP hostname is blocked (SSRF protection)",
        )

    # Check if hostname is a direct IP literal (including IPv4-mapped IPv6)
    try:
        ipaddress.ip_address(hostname)
        ip_err = _is_forbidden_ip(hostname)
        if ip_err:
            return URLSafetyResult(
                is_safe=False,
                normalized_url=candidate,
                scheme=scheme,
                hostname=hostname,
                port=parsed.port,
                resolved_ips=[hostname],
                blocked_reason=ip_err,
            )
        return URLSafetyResult(
            is_safe=True,
            normalized_url=candidate,
            scheme=scheme,
            hostname=hostname,
            port=parsed.port,
            resolved_ips=[hostname],
            dns_resolved=False,
        )
    except ValueError:
        pass

    # Safe DNS resolution check (optional, bounded, no HTTP fetch)
    if resolve_dns:
        try:
            infos = socket.getaddrinfo(hostname, parsed.port or (443 if scheme == "https" else 80), type=socket.SOCK_STREAM)
            return _evaluate_dns_infos(infos, candidate, scheme, hostname, parsed.port)
        except OSError:
            pass

    return URLSafetyResult(
        is_safe=True,
        normalized_url=candidate,
        scheme=scheme,
        hostname=hostname,
        port=parsed.port,
        resolved_ips=[],
        dns_resolved=False,
    )


async def async_validate_url_safety(
    raw_url: str,
    resolve_dns: bool = True,
    dns_timeout: float = 2.0,
) -> URLSafetyResult:
    """Non-blocking async SSRF URL validator using event-loop getaddrinfo with strict timeout."""
    static_res = validate_url_safety(raw_url, resolve_dns=False)
    if not static_res.is_safe or not resolve_dns:
        return static_res
    try:
        ipaddress.ip_address(static_res.hostname)
        return static_res
    except ValueError:
        pass

    loop = asyncio.get_running_loop()
    target_port = static_res.port or (443 if static_res.scheme == "https" else 80)
    try:
        infos = await asyncio.wait_for(
            loop.getaddrinfo(static_res.hostname, target_port, type=socket.SOCK_STREAM),
            timeout=dns_timeout,
        )
        return _evaluate_dns_infos(
            infos,
            static_res.normalized_url,
            static_res.scheme,
            static_res.hostname,
            static_res.port,
        )
    except (OSError, TimeoutError):
        return static_res
