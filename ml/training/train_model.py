"""
Training pipeline for ScamShield AI ML classifiers.

Feature engineering:
- FeatureUnion combining word n-grams (1, 2) and character n-grams (3, 5)
  to capture both semantic phrasing and obfuscated/lookalike tokens.
- Binary scam detector wrapped in CalibratedClassifierCV (sigmoid, 5-fold)
  for calibrated probability estimates.
"""

from __future__ import annotations

import csv
from pathlib import Path

import joblib
from sklearn.calibration import CalibratedClassifierCV
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import FeatureUnion, Pipeline


def load_split(csv_path: Path) -> tuple[list[str], list[str], list[int]]:
    texts, categories, labels = [], [], []
    with csv_path.open("r", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        for row in reader:
            texts.append(row["text"])
            categories.append(row["category"])
            labels.append(int(row["is_scam"]))
    return texts, categories, labels


def _build_features() -> FeatureUnion:
    return FeatureUnion([
        (
            "word_tfidf",
            TfidfVectorizer(
                ngram_range=(1, 2),
                sublinear_tf=True,
                min_df=2,
                max_features=12000,
            ),
        ),
        (
            "char_tfidf",
            TfidfVectorizer(
                analyzer="char_wb",
                ngram_range=(3, 5),
                sublinear_tf=True,
                min_df=3,
                max_features=15000,
            ),
        ),
    ])


def train_and_save(ml_root: Path) -> dict[str, str]:
    datasets_dir = ml_root / "datasets"
    models_dir = ml_root / "models"
    models_dir.mkdir(parents=True, exist_ok=True)

    train_texts, train_cats, train_labels = load_split(datasets_dir / "train.csv")

    base_binary_lr = LogisticRegression(C=1.5, max_iter=1000, random_state=42)
    calibrated_binary = CalibratedClassifierCV(estimator=base_binary_lr, cv=5, method="sigmoid")

    binary_pipeline = Pipeline([
        ("features", _build_features()),
        ("clf", calibrated_binary),
    ])
    binary_pipeline.fit(train_texts, train_labels)

    category_pipeline = Pipeline([
        ("features", _build_features()),
        ("clf", LogisticRegression(class_weight="balanced", C=1.5, max_iter=1000, random_state=42)),
    ])
    category_pipeline.fit(train_texts, train_cats)

    binary_path = models_dir / "scam_binary_model.joblib"
    category_path = models_dir / "scam_category_model.joblib"
    joblib.dump(binary_pipeline, binary_path)
    joblib.dump(category_pipeline, category_path)

    return {
        "binary_model": str(binary_path),
        "category_model": str(category_path),
    }


if __name__ == "__main__":
    root = Path(__file__).resolve().parent.parent
    paths = train_and_save(root)
    print(f"Trained and saved calibrated models: {paths}")
