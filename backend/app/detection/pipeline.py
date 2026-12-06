"""
Unified 5-layer ScamShield AI Detection Pipeline.

Coordinates:
- Input sanitization & prompt-injection detection
- Layer 1: Rule-based & sender-anomaly detection
- Layer 2: URL & homograph analysis (with SSRF gate)
- Layer 3: Machine Learning classification
- Layer 4: Threat Intelligence (VirusTotal & Google Safe Browsing)
- Normalized Risk Scoring & Safety Advisor
- Layer 5: Explainable AI summary
"""

from __future__ import annotations

import asyncio
from dataclasses import dataclass
from datetime import datetime, UTC

from app.ai.explainer import ExplainableSummary, generate_explanation
from app.core.config import get_settings
from app.detection.ml_classifier import MLPrediction, get_ml_classifier
from app.detection.rules import DetectionSignal, run_rule_detection
from app.detection.safety_advisor import SafetyGuidance, build_safety_guidance
from app.detection.scoring import RiskScoreResult, compute_risk_score
from app.detection.url_analyzer import analyze_url, extract_urls
from app.intelligence.threat_intel import ThreatIntelResult, query_threat_intelligence
from app.security.sanitizer import detect_prompt_injection, sanitize_text


@dataclass
class FullAnalysisResult:
    scan_mode: str
    sanitized_preview: str
    signals: list[DetectionSignal]
    ml_prediction: MLPrediction
    threat_intel: list[ThreatIntelResult]
    score: RiskScoreResult
    guidance: SafetyGuidance
    explanation: ExplainableSummary
    analyzed_urls: list[str]
    prompt_injection_detected: bool
    analyzed_at: datetime


async def run_detection_pipeline(
    scan_mode: str,
    content: str = "",
    url: str | None = None,
    sender_email: str | None = None,
    sender_name: str | None = None,
    subject: str | None = None,
    headers_text: str | None = None,
    links: list[str] | None = None,
    region_code: str = "IN",
    resolve_dns: bool = True,
) -> FullAnalysisResult:
    settings = get_settings()
    clean_content = sanitize_text(content, max_length=settings.MAX_SCAN_TEXT_LENGTH)
    clean_subject = sanitize_text(subject, max_length=500)
    clean_sender_email = sanitize_text(sender_email, max_length=320)
    clean_sender_name = sanitize_text(sender_name, max_length=200)
    clean_headers = sanitize_text(headers_text, max_length=8000)

    combined_text = "\n".join(p for p in [clean_subject, clean_content] if p).strip()
    injection_hits = detect_prompt_injection(combined_text)

    # Layer 1: Rules & sender anomalies
    signals: list[DetectionSignal] = run_rule_detection(
        text=combined_text,
        sender_email=clean_sender_email or None,
        sender_name=clean_sender_name or None,
        headers_text=clean_headers or None,
    )

    if injection_hits:
        signals.append(
            DetectionSignal(
                layer="security_gate",
                indicator_type="prompt_injection_attempt",
                group="security_meta",
                severity="high",
                title="Prompt-injection attempt detected in scanned input",
                description="Input attempted to override AI evaluation rules. Instructions were quarantined and ignored.",
                evidence_snippet=injection_hits[0][:80],
                weight=15.0,
            )
        )

    # Layer 2: URL analysis (SSRF-protected)
    candidate_urls: list[str] = []
    if url:
        candidate_urls.append(url.strip())
    if links:
        candidate_urls.extend(lnk.strip() for lnk in links if lnk and lnk.strip())
    candidate_urls.extend(extract_urls(combined_text))

    # Deduplicate while preserving order
    unique_urls: list[str] = []
    for u in candidate_urls:
        if u not in unique_urls:
            unique_urls.append(u)
    unique_urls = unique_urls[:10]

    safe_urls_for_intel: list[str] = []
    if unique_urls:
        async def _bounded_analyze(target_url: str):
            try:
                return await asyncio.wait_for(asyncio.to_thread(analyze_url, target_url, resolve_dns), timeout=3.0)
            except TimeoutError:
                return await asyncio.to_thread(analyze_url, target_url, False)

        outcomes = await asyncio.gather(*(_bounded_analyze(u) for u in unique_urls))
        for outcome in outcomes:
            signals.extend(outcome.signals)
            if outcome.safety.is_safe and outcome.safety.normalized_url:
                safe_urls_for_intel.append(outcome.safety.normalized_url)

    # Layer 3: ML Classifier (offloaded to threadpool to avoid blocking the event loop)
    ml_input = combined_text if combined_text else (url or "")
    ml_pred = await asyncio.to_thread(get_ml_classifier().predict, ml_input)

    # Layer 4: Threat Intelligence (only on SSRF-validated external URLs)
    intel_results = await query_threat_intelligence(safe_urls_for_intel)

    # Scoring & Safety Advisor
    score_result = compute_risk_score(
        signals=signals,
        ml_pred=ml_pred,
        intel_results=intel_results,
        scan_mode=scan_mode,
        has_headers=bool(clean_headers),
    )
    guidance = build_safety_guidance(
        risk_level=score_result.risk_level,
        scam_category=score_result.scam_category,
        region_code=region_code,
    )

    # Layer 5: Explainable AI
    explanation = await generate_explanation(
        sanitized_text=combined_text or (url or ""),
        score_result=score_result,
        signals=signals,
        ml_pred=ml_pred,
        guidance=guidance,
        prompt_injection_detected=bool(injection_hits),
    )

    preview_source = combined_text or (url or "")
    redacted_preview = (preview_source[:180] + "...") if len(preview_source) > 180 else preview_source

    return FullAnalysisResult(
        scan_mode=scan_mode,
        sanitized_preview=redacted_preview,
        signals=signals,
        ml_prediction=ml_pred,
        threat_intel=intel_results,
        score=score_result,
        guidance=guidance,
        explanation=explanation,
        analyzed_urls=unique_urls,
        prompt_injection_detected=bool(injection_hits),
        analyzed_at=datetime.now(UTC),
    )
