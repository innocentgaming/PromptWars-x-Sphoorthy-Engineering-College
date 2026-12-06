"""
Contextual Safety Advisor.

Provides actionable, non-technical safety guidance, clearly separating
Emergency Actions from General Awareness, and including Indian cybercrime
reporting guidance (cybercrime.gov.in and helpline 1930) where appropriate.
"""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class SafetyGuidance:
    emergency_actions: list[str]
    general_awareness: list[str]
    reporting_channels: list[str]


def build_safety_guidance(
    risk_level: str,
    scam_category: str,
    region_code: str = "IN",
) -> SafetyGuidance:
    emergency: list[str] = []
    general: list[str] = [
        "Never share OTPs, ATM/UPI PINs, CVVs, passwords, or wallet seed phrases with anyone.",
        "Verify unexpected requests by contacting the organization via its official website or app—never through links or phone numbers in the message.",
        "Enable multi-factor authentication (MFA) on your email, banking, and social accounts.",
    ]
    reporting: list[str] = []

    if risk_level in ("High", "Critical"):
        emergency.extend([
            "Do NOT click any links, download attachments, or install remote-access apps (such as AnyDesk or TeamViewer).",
            "Do NOT reply to the sender or send any money, gift cards, or cryptocurrency.",
        ])
        if scam_category in ("credential_theft", "phishing"):
            emergency.append(
                "If you already entered a password or OTP, change your password immediately on the official website and revoke active sessions."
            )
        if scam_category in ("financial_fraud", "impersonation", "fake_offer", "fake_job"):
            emergency.append(
                "If you shared banking details or transferred funds, call your bank's official fraud helpline immediately to freeze your card/account."
            )
    elif risk_level == "Moderate":
        emergency.append(
            "Pause before acting: treat this content as unverified until independently confirmed through an official channel."
        )

    # Regional & international reporting channels
    if region_code.upper() == "IN" or risk_level in ("Moderate", "High", "Critical"):
        reporting.append(
            "India Cyber Crime Helpline: Call 1930 immediately if financial fraud occurred, and file a report at https://cybercrime.gov.in (National Cyber Crime Reporting Portal)."
        )
    reporting.append(
        "Report phishing emails/SMS to your email provider, telecom carrier, or local cybercrime authority."
    )

    return SafetyGuidance(
        emergency_actions=emergency,
        general_awareness=general,
        reporting_channels=reporting,
    )
