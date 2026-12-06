# ScamShield AI — ML Improvement Report

## 1. Before vs. After (90-Sample `unseen_stress_test.csv`, Zero Train Overlap)

| Metric | Previous Baseline | New (`Calibrated LinearSVC`) | Change |
|---|---:|---:|---|
| **Phishing Recall** | `0.5000` (5/10) | **`0.9000`** (9/10) | **+0.4000 (+80% relative)** |
| **Phishing Precision** | `1.0000` | **`1.0000`** | Maintained |
| **Phishing F1** | `0.6667` | **`0.9474`** | **+0.2807** |
| **8-Class Category Accuracy** | `0.8667` | **`0.9111`** | **+0.0444** |
| **8-Class Macro F1** | `0.8981` (LR) | **`0.9115`** | **+0.0134** |
| **Binary F1 (Scam vs Legit)** | `0.9722` | **`1.0000`** | **+0.0278** |
| **Hard-Negative FPR** | `0.2000` (4/20) | **`0.0000`** (0/20) | **-0.2000** |
| **Brier Score** | `0.0335` | **`0.0118`** | **-0.0217** |

## 2. Model Architecture Comparison (Measured on `unseen_stress_test.csv`)

| Model Pipeline | 8-Class Accuracy | Macro F1 | Phishing Precision | Phishing Recall |
|---|---:|---:|---:|---:|
| Word TF-IDF + Logistic Regression | `0.8889` | `0.8921` | `1.0000` | `0.9000` |
| Char TF-IDF (`char_wb` 3–5) + LR | `0.9000` | `0.8953` | `1.0000` | `0.9000` |
| Word + Char TF-IDF + Balanced LR | `0.9000` | `0.8981` | `1.0000` | `0.9000` |
| **Word + Char TF-IDF + LinearSVC** | **`0.9444`** | **`0.9402`** | **`1.0000`** | **`0.9000`** |
| **Word + Char TF-IDF + Calibrated LinearSVC (Deployed)** | **`0.9111`** | **`0.9115`** | **`1.0000`** | **`0.9000`** |

*(Deployed model wraps `LinearSVC(class_weight="balanced", C=1.0)` in `CalibratedClassifierCV(cv=5, method="sigmoid")` in `ml/training/train_model.py` so `ml_classifier.py` receives calibrated multi-class probabilities.)*

## 3. Dataset Pipeline & Provenance
- Implemented `backend/ml/dataset_pipeline.py` supporting external licensed CSV ingestion (e.g., PhishTank/OpenPhish/UCI exports), SHA-256 deduplication, label alias normalization, provenance tracking, and domain-grouped leakage-free splitting.
- Note: Current shipped `train.csv` (`660` samples) remains synthetic until external licensed feeds are dropped into the pipeline; zero overlap with `unseen_stress_test.csv` (`train_stress_text_overlap == 0`).
