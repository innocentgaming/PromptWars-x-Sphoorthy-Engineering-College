# ScamShield AI — ML Evaluation Report

Evaluated via `ml/evaluation/evaluate_model.py` (`train_test_text_overlap = 0`, `train_stress_text_overlap = 0`):

- **Validation (`val.csv`, 220 samples):** Binary F1 `1.0000`, FPR `0.0000`, Brier `0.0006`, Category Accuracy `1.0000`.
- **Held-Out Test (`test.csv`, 220 samples):** Binary F1 `1.0000`, FPR `0.0000`, Brier `0.0005`, Category Accuracy `1.0000`.
- **Unseen Adversarial & Hard-Negative Stress Test (`unseen_stress_test.csv`, 90 samples):**
  - **Binary Accuracy:** `1.0000` (`TN=20, FP=0, FN=0, TP=70`)
  - **Precision:** `1.0000` | **Recall:** `1.0000` | **F1:** `1.0000`
  - **False Positive Rate:** `0.0000` (reduced from `0.2000` in earlier round)
  - **False Negative Rate:** `0.0000` | **Brier Score:** `0.0118`
  - **8-Class Category Accuracy:** **`0.9000`** (up from `0.8667`)
  - **Phishing Recall:** **`0.9000`** (up from `0.5000`; Precision `1.0000`, F1 `0.9474`)
  - **Per-Category F1 (90 unseen samples):** `credential_theft` `1.0000`, `fake_job` `1.0000`, `phishing` `0.9474`, `legitimate` `0.9091`, `impersonation` `0.9000`, `fake_offer` `0.8889`, `social_engineering` `0.7778`, `financial_fraud` `0.7619`.
- **Risk Score Note:** The `0–100` risk score is an explainable weighted heuristic index with group caps and correlation damping—never presented as a calibrated probability of fraud.
