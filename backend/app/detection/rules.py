"""
Layer 1: Rule-based and sender-anomaly detection engine.

Each rule belongs to a correlation `group` so the scoring engine can cap
correlated indicators instead of double-counting overlapping keywords.
"""

from __future__ import annotations

import re
from dataclasses import dataclass


@dataclass(frozen=True)
class DetectionSignal:
    layer: str
    indicator_type: str
    group: str
    severity: str  # low | medium | high | critical
    title: str
    description: str
    evidence_snippet: str
    weight: float


@dataclass(frozen=True)
class _RuleSpec:
    indicator_type: str
    group: str
    severity: str
    title: str
    description: str
    weight: float
    pattern: re.Pattern[str]


RULE_SPECS: list[_RuleSpec] = [
    _RuleSpec(
        indicator_type="urgency_pressure",
        group="urgency",
        severity="high",
        title="Artificial urgency or countdown pressure",
        description="Uses time-pressured language designed to rush decisions and bypass verification.",
        weight=16.0,
        pattern=re.compile(
            r"\b(urgent|immediately|right away|within \d+ (hours?|minutes?)|act now|expires? (today|tonight|soon)|final notice|last chance|before midnight|asap)\b",
            re.IGNORECASE,
        ),
    ),
    _RuleSpec(
        indicator_type="account_suspension_threat",
        group="urgency",
        severity="high",
        title="Account suspension or service termination threat",
        description="Threatens account lock, KYC freeze, or service disconnection to induce panic.",
        weight=18.0,
        pattern=re.compile(
            r"\b(account (has been )?(suspended|frozen|locked|blocked|compromised)|kyc (is )?(pending|expired|suspended)|will be disconnected|service termination|permanent deletion)\b",
            re.IGNORECASE,
        ),
    ),
    _RuleSpec(
        indicator_type="credential_request",
        group="credentials",
        severity="critical",
        title="Sensitive credential, OTP, or PIN request",
        description="Requests passwords, OTPs, PINs, CVVs, or wallet seed phrases—legitimate organizations never ask for these.",
        weight=28.0,
        pattern=re.compile(
            r"\b(otp|one[- ]time password|atm pin|upi pin|netbanking pin|cvv|seed phrase|12[- ]word|recovery phrase|current password|mfa backup|enter your password|share.{0,15}code)\b",
            re.IGNORECASE,
        ),
    ),
    _RuleSpec(
        indicator_type="financial_coercion",
        group="financial",
        severity="high",
        title="Financial transfer, fee, or payment coercion",
        description="Demands upfront fees, gift cards, crypto transfers, or urgent payments.",
        weight=22.0,
        pattern=re.compile(
            r"\b(gift cards?|bitcoin|crypto|wire transfer|processing fee|registration fee|security deposit|clearance penalty|pay.{0,20}(fee|tax|deposit)|upi collect|send money|transfer.{0,20}urgently)\b",
            re.IGNORECASE,
        ),
    ),
    _RuleSpec(
        indicator_type="unrealistic_reward",
        group="rewards",
        severity="high",
        title="Unrealistic prize, lottery, or guaranteed return claim",
        description="Promises implausible rewards, lottery wins, or guaranteed investment returns.",
        weight=20.0,
        pattern=re.compile(
            r"\b(lucky winner|won a|cash prize|bumper lottery|guaranteed \d+%|double your (money|investment)|free iphone|mystery box|spin the wheel|95% off|zero risk.{0,20}returns?|claim your (reward|prize))\b",
            re.IGNORECASE,
        ),
    ),
    _RuleSpec(
        indicator_type="authority_impersonation",
        group="impersonation",
        severity="critical",
        title="Law enforcement, government, or executive impersonation",
        description="Claims to be police, CBI, customs, tax authorities, bank fraud desk, or a company executive.",
        weight=24.0,
        pattern=re.compile(
            r"\b(cyber crime cell|cbi|narcotics|income tax department|reserve bank|arrest warrant|money laundering|ceo of|hr director|fraud department|legal notice|seized your.{0,20}package)\b",
            re.IGNORECASE,
        ),
    ),
    _RuleSpec(
        indicator_type="remote_access_trap",
        group="social_engineering",
        severity="critical",
        title="Remote desktop software installation request",
        description="Asks the victim to install remote-access tools (AnyDesk/TeamViewer), which scammers use to take over devices.",
        weight=26.0,
        pattern=re.compile(
            r"\b(anydesk|teamviewer|quicksupport|rustdesk|remote support app|screen shar(e|ing))\b",
            re.IGNORECASE,
        ),
    ),
    _RuleSpec(
        indicator_type="secrecy_or_blackmail",
        group="social_engineering",
        severity="critical",
        title="Secrecy demand or extortion/blackmail language",
        description="Pressures the recipient to stay silent, avoid verifying with others, or pay to prevent harm.",
        weight=25.0,
        pattern=re.compile(
            r"\b(keep this (strictly )?confidential|do not tell anyone|don't call|stay on video call|recorded private videos|from your webcam|send it to all contacts)\b",
            re.IGNORECASE,
        ),
    ),
    _RuleSpec(
        indicator_type="fake_job_lure",
        group="fake_job",
        severity="high",
        title="Suspicious easy-money or prepaid-task job offer",
        description="Promises high daily pay for trivial tasks (liking videos, rating hotels) or requires upfront fees.",
        weight=20.0,
        pattern=re.compile(
            r"\b(liking youtube videos|rating hotels|prepaid.{0,15}tasks|no interview|earn.{0,15}per day|telegram.{0,20}(start|job)|visa guaranteed|copy[- ]paste tasks)\b",
            re.IGNORECASE,
        ),
    ),
]

FREE_EMAIL_DOMAINS = {
    "gmail.com",
    "yahoo.com",
    "hotmail.com",
    "outlook.com",
    "proton.me",
    "protonmail.com",
    "yandex.com",
    "mail.com",
}

SENSITIVE_BRANDS = (
    "bank",
    "hdfc",
    "sbi",
    "icici",
    "paypal",
    "amazon",
    "microsoft",
    "apple",
    "google",
    "tax",
    "customs",
    "fedex",
    "dhl",
    "support",
    "security",
)


PROTECTIVE_ADVISORY_PATTERN = re.compile(
    r"\b(never share|do not share|don't share|we (will )?never ask|never ask for|do not disclose)\b",
    re.IGNORECASE,
)

SOLICIT_ACTION_PATTERN = re.compile(
    r"(https?://|www\.|\b(click here|enter (your|the)|reply with|submit (at|on)|send (to|via)|download|install)\b)",
    re.IGNORECASE,
)


def run_rule_detection(
    text: str,
    sender_email: str | None = None,
    sender_name: str | None = None,
    headers_text: str | None = None,
) -> list[DetectionSignal]:
    """Execute Layer 1 rule-based and email sender-anomaly detection."""
    signals: list[DetectionSignal] = []

    if text:
        is_protective_advisory = bool(PROTECTIVE_ADVISORY_PATTERN.search(text)) and not bool(
            SOLICIT_ACTION_PATTERN.search(text)
        )
        for spec in RULE_SPECS:
            # Reduce false positives on legitimate bank/platform security advisories
            if is_protective_advisory and spec.indicator_type in ("credential_request", "remote_access_trap"):
                continue
            match = spec.pattern.search(text)
            if match:
                start = max(0, match.start() - 25)
                end = min(len(text), match.end() + 25)
                snippet = text[start:end].strip()
                signals.append(
                    DetectionSignal(
                        layer="rule_engine",
                        indicator_type=spec.indicator_type,
                        group=spec.group,
                        severity=spec.severity,
                        title=spec.title,
                        description=spec.description,
                        evidence_snippet=snippet,
                        weight=spec.weight,
                    )
                )

    # Sender anomaly checks for email mode
    if sender_email and "@" in sender_email:
        domain = sender_email.rsplit("@", 1)[-1].strip().lower()
        combined_identity = f"{sender_name or ''} {text[:300]}".lower()
        if domain in FREE_EMAIL_DOMAINS and any(b in combined_identity for b in SENSITIVE_BRANDS):
            signals.append(
                DetectionSignal(
                    layer="rule_engine",
                    indicator_type="free_webmail_brand_impersonation",
                    group="sender_anomaly",
                    severity="high",
                    title="Official brand or bank using free webmail domain",
                    description=f"Sender claims or references an official organization while using a free email provider ({domain}).",
                    evidence_snippet=f"Sender: {sender_email}",
                    weight=22.0,
                )
            )

    if headers_text:
        lower_headers = headers_text.lower()
        if "spf=fail" in lower_headers or "dkim=fail" in lower_headers or "dmarc=fail" in lower_headers:
            signals.append(
                DetectionSignal(
                    layer="rule_engine",
                    indicator_type="email_auth_failure",
                    group="sender_anomaly",
                    severity="high",
                    title="Email authentication (SPF/DKIM/DMARC) failure",
                    description="Email headers indicate failed sender authentication, a common sign of spoofed emails.",
                    evidence_snippet="SPF/DKIM/DMARC fail detected in headers",
                    weight=24.0,
                )
            )
        if "reply-to:" in lower_headers and sender_email and "@" in sender_email:
            sender_dom = sender_email.rsplit("@", 1)[-1].lower()
            m = re.search(r"reply-to:\s*[^\n]*@([a-z0-9.-]+)", lower_headers)
            if m and m.group(1) != sender_dom:
                signals.append(
                    DetectionSignal(
                        layer="rule_engine",
                        indicator_type="reply_to_mismatch",
                        group="sender_anomaly",
                        severity="medium",
                        title="Reply-To domain differs from From domain",
                        description=f"Replies are routed to '{m.group(1)}' instead of sender domain '{sender_dom}'.",
                        evidence_snippet=f"Reply-To: @{m.group(1)} vs From: @{sender_dom}",
                        weight=15.0,
                    )
                )

    return signals
