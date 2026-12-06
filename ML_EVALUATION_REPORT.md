# ScamShield AI — ML Evaluation Report

**Evaluated By:** `ml/evaluation/evaluate_model.py` & `backend/app/tests/test_ml_evaluation.py`  
**Output File:** `ml/evaluation/evaluation_report.json`

---

## 1. Data Leakage Verification

- `train_test_text_overlap`: **0**
- `train_stress_text_overlap`: **0**

---

## 2. Unseen Stress Test (`unseen_stress_test.csv`, `n = 90`)

### Binary Classification Metrics (Scam vs. Legitimate)
- **Accuracy**: `1.0000` (100%)
- **Precision**: `1.0000`
- **Recall**: `1.0000`
- **F1 Score**: `1.0000`
- **False Positive Rate (FPR)**: `0.0000`
- **False Negative Rate (FNR)**: `0.0000`
- **Brier Score**: `0.0118`
- **Confusion Matrix**: `TN=20, FP=0, FN=0, TP=70`

### 8-Class Category Metrics
- **Category Accuracy**: `0.9111` (91.11%)
- **Macro F1**: `0.9114`
- **Weighted F1**: `0.9089`

| Category | Precision | Recall | F1 Score | Support |
|---|---:|---:|---:|---:|
| `credential_theft` | 1.0000 | 1.0000 | 1.0000 | 10 |
| `fake_job` | 1.0000 | 1.0000 | 1.0000 | 10 |
| `fake_offer` | 1.0000 | 0.9000 | 0.9474 | 10 |
| `financial_fraud` | 0.8750 | 0.7000 | 0.7778 | 10 |
| `impersonation` | 0.9091 | 1.0000 | 0.9524 | 10 |
| `legitimate` | 0.8000 | 1.0000 | 0.8889 | 20 |
| `phishing` | 1.0000 | 0.9000 | 0.9474 | 10 |
| `social_engineering` | 0.8750 | 0.7000 | 0.7778 | 10 |

---

## 3. Adversarial & Edge-Case Regression Suite (`test_ml_evaluation.py`)

Verified via `pytest`:
- Subtle phishing false-negative regression cases (KYC portals, parcel customs, Microsoft 365 SSO, misspelled `"Urgennt: updtae"`).
- Long legitimate inputs (`5,000+` chars) and short inputs (`"Share OTP now"`).
- Multilingual / Hinglish scam text (`"Aapka bank khata band ho jayega..."`).
- Empty, whitespace, control-character (`\x00\x01\x02`), emoji-only inputs, and missing model directory graceful fallback.
