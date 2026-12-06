"""
Evaluation script for ScamShield AI ML models.

Evaluates on validation, held-out test, and independent unseen_stress_test splits.
Reports Precision, Recall, F1, FPR, FNR, Brier Score, and per-category metrics.
"""

from __future__ import annotations

import csv
import json
from pathlib import Path

import joblib
from sklearn.metrics import (
    accuracy_score,
    brier_score_loss,
    classification_report,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
)


def load_split(csv_path: Path) -> tuple[list[str], list[str], list[int]]:
    texts, categories, labels = [], [], []
    with csv_path.open("r", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        for row in reader:
            texts.append(row["text"])
            categories.append(row["category"])
            labels.append(int(row["is_scam"]))
    return texts, categories, labels


def evaluate_split(
    split_name: str,
    csv_path: Path,
    binary_model: object,
    category_model: object,
) -> dict:
    texts, true_cats, true_labels = load_split(csv_path)

    pred_labels = binary_model.predict(texts)
    probs = binary_model.predict_proba(texts)
    classes = list(binary_model.classes_)
    pos_idx = classes.index(1) if 1 in classes else 1
    pos_probs = probs[:, pos_idx]

    pred_cats = category_model.predict(texts)

    tn, fp, fn, tp = confusion_matrix(true_labels, pred_labels, labels=[0, 1]).ravel()
    fpr = float(fp / (fp + tn)) if (fp + tn) > 0 else 0.0
    fnr = float(fn / (fn + tp)) if (fn + tp) > 0 else 0.0

    cat_report = classification_report(true_cats, pred_cats, output_dict=True, zero_division=0)

    return {
        "split": split_name,
        "sample_count": len(texts),
        "binary_metrics": {
            "accuracy": round(float(accuracy_score(true_labels, pred_labels)), 4),
            "precision": round(float(precision_score(true_labels, pred_labels, zero_division=0)), 4),
            "recall": round(float(recall_score(true_labels, pred_labels, zero_division=0)), 4),
            "f1_score": round(float(f1_score(true_labels, pred_labels, zero_division=0)), 4),
            "false_positive_rate": round(fpr, 4),
            "false_negative_rate": round(fnr, 4),
            "brier_score": round(float(brier_score_loss(true_labels, pos_probs)), 4),
            "confusion_matrix": {"tn": int(tn), "fp": int(fp), "fn": int(fn), "tp": int(tp)},
        },
        "category_accuracy": round(float(accuracy_score(true_cats, pred_cats)), 4),
        "per_category": {
            k: {
                "precision": round(float(v["precision"]), 4),
                "recall": round(float(v["recall"]), 4),
                "f1_score": round(float(v["f1-score"]), 4),
                "support": int(v["support"]),
            }
            for k, v in cat_report.items()
            if isinstance(v, dict) and k not in ("macro avg", "weighted avg")
        },
    }


def run_evaluation(ml_root: Path) -> dict:
    datasets_dir = ml_root / "datasets"
    models_dir = ml_root / "models"
    eval_dir = ml_root / "evaluation"

    binary_model = joblib.load(models_dir / "scam_binary_model.joblib")
    category_model = joblib.load(models_dir / "scam_category_model.joblib")

    train_texts, _, _ = load_split(datasets_dir / "train.csv")
    test_texts, _, _ = load_split(datasets_dir / "test.csv")
    stress_texts, _, _ = load_split(datasets_dir / "unseen_stress_test.csv")

    report = {
        "train_test_text_overlap": len(set(train_texts) & set(test_texts)),
        "train_stress_text_overlap": len(set(train_texts) & set(stress_texts)),
        "validation": evaluate_split("val", datasets_dir / "val.csv", binary_model, category_model),
        "test": evaluate_split("test", datasets_dir / "test.csv", binary_model, category_model),
        "unseen_stress_test": evaluate_split(
            "unseen_stress_test", datasets_dir / "unseen_stress_test.csv", binary_model, category_model
        ),
    }

    report_path = eval_dir / "evaluation_report.json"
    report_path.write_text(json.dumps(report, indent=2), encoding="utf-8")
    return report


if __name__ == "__main__":
    root = Path(__file__).resolve().parent.parent
    result = run_evaluation(root)
    print(json.dumps(result, indent=2))
