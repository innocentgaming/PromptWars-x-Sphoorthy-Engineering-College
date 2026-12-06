# ScamShield AI — Dataset Provenance & Versioning

- **Generator:** `ml/datasets/generate_dataset.py` (`SEED = 42`, deterministic split `60%` train / `20%` val / `20%` test).
- **Splits:**
  - `ml/datasets/train.csv`: `660` samples across 8 classes (`phishing`, `credential_theft`, `financial_fraud`, `fake_offer`, `impersonation`, `social_engineering`, `fake_job`, `legitimate`).
  - `ml/datasets/val.csv`: `220` samples.
  - `ml/datasets/test.csv`: `220` samples.
  - `ml/datasets/unseen_stress_test.csv`: `90` hand-crafted, zero-template-overlap adversarial & hard-negative samples (`70` scam, `20` legitimate).
- **Leakage Controls:** `evaluate_model.py` asserts exact text overlap (`train_test_text_overlap == 0`, `train_stress_text_overlap == 0`).
- **Privacy:** Zero real user-submitted scan records are collected or used in training.
- **Limitation:** Primary training corpus is synthetic; integrating licensed real-world feeds (e.g., PhishTank/OpenPhish under their respective terms) remains a future data-ops enhancement.
