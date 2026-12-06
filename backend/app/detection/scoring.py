"""
Normalized Risk Scoring Engine (0-100).

- Combines Layer 1 (Rules), Layer 2 (URLs), Layer 3 (ML), and Layer 4 (Threat Intel).
- Prevents double-counting correlated indicators via per-group caps.
- Separates unavailable intelligence sources from clean results.
- Explicitly notes that the score is a heuristic risk index, not a calibrated probability.
"""

from __future__ import annotations

from dataclasses import dataclass

from app.detection.ml_classifier import MLPrediction
from app.detection.rules import DetectionSignal
from app.intelligence.threat_intel import ThreatIntelResult

# Maximum contribution per correlated signal group to avoid double-counting
GROUP_CAPS: dict[str, float] = {
    "urgency": 22.0,
    "credentials": 30.0,
    "financial": 26.0,
    "rewards": 22.0,
    "impersonation": 28.0,
    "social_engineering": 28.0,
    "fake_job": 22.0,
    "sender_anomaly": 28.0,
    "url_security": 24.0,
    "url_transport": 14.0,
    "url_structure": 24.0,
    "url_reputation": 16.0,
    "url_obfuscation": 16.0,
    "url_homograph": 30.0,
    "threat_intel": 40.0,
    "security_meta": 15.0,
}

CATEGORY_LABELS = {
    "phishing": "Phishing",
    "credential_theft": "Credential Theft",
    "financial_fraud": "Financial Fraud",
    "fake_offer": "Fake Offer / Lottery",
    "impersonation": "Impersonation Attack",
    "social_engineering": "Social Engineering",
    "fake_job": "Fake Job Opportunity",
    "legitimate": "Low Risk / Likely Legitimate",
    "unknown": "Unclassified",
}


@dataclass(frozen=True)
class RiskScoreResult:
    risk_score: int  # 0 to 100
    risk_level: str  # Low | Moderate | High | Critical
    scam_category: str
    confidence_level: str  # High | Medium | Low
    missing_information: list[str]
    score_disclaimer: str


def _risk_level_from_score(score: int) -> str:
    if score <= 24:
        return "Low"
    if score <= 49:
        return "Moderate"
    if score <= 74:
        return "High"
    return "Critical"


def _infer_category(
    signals: list[DetectionSignal],
    ml_pred: MLPrediction,
    score: int,
) -> str:
    if score <= 24 and (not ml_pred.available or ml_pred.predicted_category == "legitimate"):
        return "legitimate"

    indicator_types = {s.indicator_type for s in signals}
    if "credential_request" in indicator_types:
        return "credential_theft"
    if "authority_impersonation" in indicator_types or "free_webmail_brand_impersonation" in indicator_types:
        return "impersonation"
    if "fake_job_lure" in indicator_types:
        return "fake_job"
    if "unrealistic_reward" in indicator_types:
        return "fake_offer"
    if "remote_access_trap" in indicator_types or "secrecy_or_blackmail" in indicator_types:
        return "social_engineering"
    if "financial_coercion" in indicator_types:
        return "financial_fraud"
    if any(s.layer == "url_analyzer" and s.severity in ("high", "critical") for s in signals):
        return "phishing"

    if ml_pred.available and ml_pred.predicted_category != "legitimate":
        return ml_pred.predicted_category
    if score >= 25:
        return "social_engineering"
    return "legitimate"


def compute_risk_score(
    signals: list[DetectionSignal],
    ml_pred: MLPrediction,
    intel_results: list[ThreatIntelResult],
    scan_mode: str,
    has_headers: bool = False,
) -> RiskScoreResult:
    # 1. Group-capped aggregation of rule & URL signals
    group_totals: dict[str, float] = {}
    for sig in signals:
        cap = GROUP_CAPS.get(sig.group, 25.0)
        current = group_totals.get(sig.group, 0.0)
        # Diminishing returns for additional signals in the same group
        added = sig.weight if current == 0 else sig.weight * 0.45
        group_totals[sig.group] = min(cap, current + added)

    heuristic_score = sum(group_totals.values())

    # 2. Threat intelligence contribution
    missing_info: list[str] = []
    intel_boost = 0.0
    available_intel_count = 0
    for ti in intel_results:
        if ti.status == "unavailable":
            reason = ti.details.get("reason", "Unavailable")
            missing_info.append(f"{ti.provider.replace('_', ' ').title()}: {reason}")
        elif ti.status == "available":
            available_intel_count += 1
            if ti.verdict == "malicious":
                intel_boost = max(intel_boost, 40.0)
            elif ti.verdict == "suspicious":
                intel_boost = max(intel_boost, 22.0)

    # 3. ML classifier contribution (bounded to 0-28 points so it complements rules/URLs)
    ml_boost = 0.0
    if ml_pred.available:
        if ml_pred.scam_score >= 0.5:
            ml_boost = (ml_pred.scam_score - 0.5) * 2.0 * 28.0
    else:
        missing_info.append("ML text classifier unavailable or insufficient text input")

    if scan_mode == "email" and not has_headers:
        missing_info.append("Email authentication headers (SPF/DKIM/DMARC) were not provided")

    if scan_mode == "url":
        missing_info.append("Live webpage DOM/content was not fetched (blocked for SSRF safety)")

    raw_total = heuristic_score + intel_boost + ml_boost
    normalized_score = int(max(0, min(100, round(raw_total))))
    risk_level = _risk_level_from_score(normalized_score)
    scam_category = _infer_category(signals, ml_pred, normalized_score)

    # 4. Calibrated confidence assessment (layer agreement)
    strong_signals = sum(1 for s in signals if s.severity in ("high", "critical"))
    ml_scam = ml_pred.available and ml_pred.scam_score >= 0.6
    ml_clean = ml_pred.available and ml_pred.scam_score <= 0.25

    if (strong_signals >= 2 and ml_scam) or intel_boost >= 40.0 or not signals and ml_clean:
        confidence = "High"
    elif (strong_signals >= 1 and not ml_scam and ml_pred.available) or (ml_scam and not signals):
        confidence = "Medium"
        missing_info.append("Detection layers partially disagreed; manual verification is recommended")
    elif signals or ml_scam or available_intel_count > 0:
        confidence = "Medium"
    else:
        confidence = "Low"

    return RiskScoreResult(
        risk_score=normalized_score,
        risk_level=risk_level,
        scam_category=scam_category,
        confidence_level=confidence,
        missing_information=missing_info,
        score_disclaimer=(
            "This 0-100 risk score is a weighted heuristic index combining rule, URL, ML, and threat-intel signals. "
            "It is not a statistically calibrated probability."
        ),
    )
