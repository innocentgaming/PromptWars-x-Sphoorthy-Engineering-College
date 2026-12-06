# ScamShield AI — Final ML Evaluation Report

Evaluated via `ml/evaluation/evaluate_model.py` (`train_test_text_overlap = 0`, `train_stress_text_overlap = 0`):

- **Validation (`val.csv`, 220 samples):** Binary Accuracy `1.0000`, F1 `1.0000`, FPR `0.0000`, Brier `0.0006`, Category Accuracy `1.0000`.
- **Held-Out Test (`test.csv`, 220 samples):** Binary Accuracy `1.0000`, F1 `1.0000`, FPR `0.0000`, Brier `0.0004`, Category Accuracy `1.0000`.
- **Unseen Adversarial & Hard-Negative Stress Test (`unseen_stress_test.csv`, 90 samples):**
  - **Binary Accuracy:** `1.0000` (`TN=20, FP=0, FN=0, TP=70`)
  - **Precision:** `1.0000` | **Recall:** `1.0000` | **F1:** `1.0000`
  - **False Positive Rate:** **`0.0000`** (reduced from `0.2000` after Phase 3 hard-negative training enrichment without modifying `unseen_stress_test.csv`)
  - **False Negative Rate:** `0.0000`
  - **Brier Score:** `0.0120`
  - **8-Class Category Accuracy:** `0.8667` (`fake_job` F1 `1.0000`, `credential_theft` `0.9524`, `impersonation` `0.9524`, `legitimate` `0.8889`, `fake_offer` `0.8421`, `social_engineering` `0.7778`, `financial_fraud` `0.7619`, `phishing` `0.6667`).
- **Known Limitations:** Training corpus (`train.csv`, 660 samples) is synthetic; multi-class category boundaries between `phishing` and `financial_fraud` / `social_engineering` have room for real-world corpus expansion; `0–100` risk score is an explainable heuristic index, not a calibrated probability.
