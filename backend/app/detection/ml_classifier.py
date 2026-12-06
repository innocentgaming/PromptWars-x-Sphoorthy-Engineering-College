"""
Layer 3: Machine Learning text and scam-category classifier.

Loads trained Scikit-learn TF-IDF + LogisticRegression pipelines lazily.
Reports an uncalibrated ML score alongside the predicted scam category.
"""

from __future__ import annotations

import threading
from dataclasses import dataclass
from pathlib import Path

import joblib

from app.core.config import get_settings


@dataclass(frozen=True)
class MLPrediction:
    available: bool
    scam_score: float  # 0.0 to 1.0 (uncalibrated model output)
    predicted_category: str
    category_confidence: float
    top_categories: dict[str, float]


class ScamMLClassifier:
    def __init__(self, models_dir: str | Path | None = None) -> None:
        self._models_dir = Path(models_dir or get_settings().ML_MODELS_DIR)
        self._lock = threading.Lock()
        self._loaded = False
        self._binary_model = None
        self._category_model = None

    def _ensure_loaded(self) -> bool:
        if self._loaded:
            return self._binary_model is not None and self._category_model is not None
        with self._lock:
            if self._loaded:
                return self._binary_model is not None and self._category_model is not None
            bin_path = self._models_dir / "scam_binary_model.joblib"
            cat_path = self._models_dir / "scam_category_model.joblib"
            if bin_path.exists() and cat_path.exists():
                self._binary_model = joblib.load(bin_path)
                self._category_model = joblib.load(cat_path)
            self._loaded = True
            return self._binary_model is not None and self._category_model is not None

    def warmup(self) -> bool:
        """Preload serialized ML models so first-scan latency stays low."""
        return self._ensure_loaded()

    def predict(self, text: str) -> MLPrediction:
        if not text or not text.strip():
            return MLPrediction(
                available=False,
                scam_score=0.0,
                predicted_category="unknown",
                category_confidence=0.0,
                top_categories={},
            )

        if not self._ensure_loaded():
            return MLPrediction(
                available=False,
                scam_score=0.0,
                predicted_category="unknown",
                category_confidence=0.0,
                top_categories={},
            )

        assert self._binary_model is not None and self._category_model is not None
        bin_probs = self._binary_model.predict_proba([text])[0]
        classes = list(self._binary_model.classes_)
        scam_idx = classes.index(1) if 1 in classes else 1
        scam_score = float(bin_probs[scam_idx])

        cat_probs = self._category_model.predict_proba([text])[0]
        cat_classes = list(self._category_model.classes_)
        paired = sorted(zip(cat_classes, cat_probs, strict=True), key=lambda x: x[1], reverse=True)
        top_cat, top_prob = paired[0]

        return MLPrediction(
            available=True,
            scam_score=round(scam_score, 4),
            predicted_category=str(top_cat),
            category_confidence=round(float(top_prob), 4),
            top_categories={str(c): round(float(p), 4) for c, p in paired[:3]},
        )


_default_classifier: ScamMLClassifier | None = None


def get_ml_classifier() -> ScamMLClassifier:
    global _default_classifier
    if _default_classifier is None:
        _default_classifier = ScamMLClassifier()
    return _default_classifier
