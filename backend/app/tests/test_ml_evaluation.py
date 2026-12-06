"""Dedicated AI/ML evaluation, data-leakage, and edge-case regression tests."""

from __future__ import annotations

import sys
import time
from pathlib import Path

import pytest

from app.detection.ml_classifier import ScamMLClassifier, get_ml_classifier
from app.detection.pipeline import run_detection_pipeline

ML_ROOT = Path(__file__).resolve().parents[3] / "ml"
sys.path.insert(0, str(ML_ROOT / "evaluation"))
from evaluate_model import run_evaluation  # type: ignore[import-not-found]  # noqa: E402


def test_ml_unseen_evaluation_and_zero_leakage() -> None:
    report = run_evaluation(ML_ROOT)

    # Zero train/test and train/unseen overlap
    assert report["train_test_text_overlap"] == 0
    assert report["train_stress_text_overlap"] == 0

    stress = report["unseen_stress_test"]
    bm = stress["binary_metrics"]
    assert bm["accuracy"] >= 0.90
    assert bm["precision"] >= 0.90
    assert bm["recall"] >= 0.90
    assert bm["false_positive_rate"] <= 0.10
    assert bm["false_negative_rate"] <= 0.10

    assert stress["category_accuracy"] >= 0.85
    assert stress["category_macro_f1"] >= 0.80
    assert stress["category_weighted_f1"] >= 0.85
    assert len(stress["per_category"]) == 8
    assert stress["per_category"]["phishing"]["recall"] >= 0.80
    assert len(stress["category_confusion_matrix"]["labels"]) == 8


def test_ml_classifier_empty_malformed_and_missing_models(tmp_path: Path) -> None:
    clf = get_ml_classifier()
    assert clf.warmup() is True

    for edge in ("", "   ", "\x00\x01\x02", "🎉🔥✅"):
        pred = clf.predict(edge)
        assert 0.0 <= pred.scam_score <= 1.0

    # Missing model directory degrades gracefully without crashing
    missing_clf = ScamMLClassifier(models_dir=tmp_path / "nonexistent")
    assert missing_clf.warmup() is False
    fallback = missing_clf.predict("URGENT: verify your OTP")
    assert fallback.available is False
    assert fallback.scam_score == 0.0


@pytest.mark.asyncio
async def test_phishing_regression_and_adversarial_inputs() -> None:
    # Subtle phishing false-negative regression cases & misspellings & obfuscated URLs
    phishing_cases = [
        "NetBanking notice: re-verify your KYC profile at https://hdfcbank-kyc-portal.top/session today.",
        "Urgennt: updtae your SBI pan card kyc at http://sbi-kyc-verify.xyz or account suspended.",
        "Parcel customs clearance pending: pay Rs 45 fee at http://indiapost-track.click/pay",
        "Microsoft 365 mailbox quota exceeded. Re-authenticate at http://login-office365-auth.xyz",
    ]
    for msg in phishing_cases:
        res = await run_detection_pipeline(scan_mode="text", content=msg, resolve_dns=False)
        assert res.score.risk_score >= 50, f"Phishing FN regression on: {msg}"
        assert res.score.risk_level in ("Moderate", "High", "Critical")

    # Long message (5000+ chars) & multilingual Hinglish scam input
    long_legit = ("Quarterly architecture review meeting scheduled for Friday at 3 PM. " * 90).strip()
    long_res = await run_detection_pipeline(scan_mode="text", content=long_legit, resolve_dns=False)
    assert long_res.score.risk_level == "Low"

    hinglish = "Aapka bank khata band ho jayega, abhi OTP share karein at http://bank-kyc-update.xyz"
    hinglish_res = await run_detection_pipeline(scan_mode="text", content=hinglish, resolve_dns=False)
    assert hinglish_res.score.risk_score >= 50

    # Short message
    short_res = await run_detection_pipeline(scan_mode="text", content="Share OTP now", resolve_dns=False)
    assert short_res.score.risk_score >= 25


def test_ml_inference_latency_budget() -> None:
    clf = get_ml_classifier()
    assert clf.warmup() is True
    sample = "URGENT: Your SBI KYC is pending. Share your OTP at http://sbi-kyc-check.xyz immediately."
    latencies_ms: list[float] = []
    for _ in range(50):
        t0 = time.perf_counter()
        pred = clf.predict(sample)
        latencies_ms.append((time.perf_counter() - t0) * 1000.0)
        assert pred.available is True
    latencies_ms.sort()
    p95 = latencies_ms[int(0.95 * len(latencies_ms)) - 1]
    assert p95 < 100.0, f"ML inference p95 latency {p95:.2f}ms exceeded 100ms budget"
