"""
Reproducible dataset ingestion, cleaning, deduplication, provenance tracking,
and leakage-free splitting pipeline for ScamShield AI.

Supports merging external licensed CSV datasets (e.g., PhishTank/OpenPhish/UCI exports)
with supplementary synthetic data while preventing duplicate text or domain leakage
across train, validation, and test splits.
"""

from __future__ import annotations

import csv
import hashlib
import re
from collections import Counter
from dataclasses import dataclass, field
from pathlib import Path
from urllib.parse import urlparse

VALID_CATEGORIES = {
    "phishing",
    "credential_theft",
    "financial_fraud",
    "fake_offer",
    "impersonation",
    "social_engineering",
    "fake_job",
    "legitimate",
}

CATEGORY_ALIASES = {
    "ham": "legitimate",
    "benign": "legitimate",
    "safe": "legitimate",
    "legit": "legitimate",
    "phish": "phishing",
    "smishing": "phishing",
    "spam": "financial_fraud",
    "scam": "financial_fraud",
}

_URL_RE = re.compile(r"https?://[^\s<>'\"]+", re.IGNORECASE)


@dataclass(frozen=True)
class DatasetRecord:
    text: str
    category: str
    is_scam: int
    source: str
    license_name: str
    group_key: str


@dataclass
class ProvenanceEntry:
    source: str
    license_name: str
    raw_rows: int
    kept_rows: int
    duplicates_removed: int
    invalid_rows_dropped: int


@dataclass
class DatasetReport:
    total_kept: int
    class_distribution: dict[str, int]
    binary_distribution: dict[str, int]
    provenance: list[ProvenanceEntry] = field(default_factory=list)


def normalize_text(raw: str) -> str:
    return re.sub(r"\s+", " ", (raw or "").replace("\x00", "")).strip()


def normalize_category(raw_cat: str, raw_label: str | int | None = None) -> str | None:
    cat = (raw_cat or "").strip().lower().replace(" ", "_").replace("-", "_")
    cat = CATEGORY_ALIASES.get(cat, cat)
    if cat in VALID_CATEGORIES:
        return cat
    if raw_label is not None and str(raw_label).strip() in ("0", "1"):
        return "legitimate" if int(raw_label) == 0 else "phishing"
    return None


def extract_domain_group(text: str) -> str:
    """Group records sharing the same external domain to prevent split leakage."""
    match = _URL_RE.search(text)
    if match:
        parsed = urlparse(match.group(0))
        host = (parsed.hostname or "").lower().removeprefix("www.")
        if host:
            return f"domain:{host}"
    digest = hashlib.sha256(text.lower().encode("utf-8")).hexdigest()[:16]
    return f"text:{digest}"


def load_and_clean_csv(
    csv_path: Path,
    source_name: str,
    license_name: str,
    seen_hashes: set[str],
) -> tuple[list[DatasetRecord], ProvenanceEntry]:
    records: list[DatasetRecord] = []
    raw_rows = 0
    dups = 0
    invalid = 0

    with csv_path.open("r", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            raw_rows += 1
            text = normalize_text(row.get("text", ""))
            if len(text) < 8:
                invalid += 1
                continue
            cat = normalize_category(row.get("category", ""), row.get("is_scam"))
            if not cat:
                invalid += 1
                continue
            is_scam = 0 if cat == "legitimate" else 1
            text_hash = hashlib.sha256(text.lower().encode("utf-8")).hexdigest()
            if text_hash in seen_hashes:
                dups += 1
                continue
            seen_hashes.add(text_hash)
            records.append(
                DatasetRecord(
                    text=text,
                    category=cat,
                    is_scam=is_scam,
                    source=source_name,
                    license_name=license_name,
                    group_key=extract_domain_group(text),
                )
            )

    entry = ProvenanceEntry(
        source=source_name,
        license_name=license_name,
        raw_rows=raw_rows,
        kept_rows=len(records),
        duplicates_removed=dups,
        invalid_rows_dropped=invalid,
    )
    return records, entry


def build_merged_splits(
    sources: list[tuple[Path, str, str]],
    val_ratio: float = 0.2,
    test_ratio: float = 0.2,
) -> tuple[list[DatasetRecord], list[DatasetRecord], list[DatasetRecord], DatasetReport]:
    """
    Merge multiple labeled CSV sources with exact deduplication and group-aware
    train/val/test splitting so identical domains never leak across splits.
    """
    seen_hashes: set[str] = set()
    all_records: list[DatasetRecord] = []
    provenance: list[ProvenanceEntry] = []

    for path, source_name, license_name in sources:
        recs, entry = load_and_clean_csv(path, source_name, license_name, seen_hashes)
        all_records.extend(recs)
        provenance.append(entry)

    # Group by domain/text hash for deterministic leakage-free assignment
    grouped: dict[str, list[DatasetRecord]] = {}
    for r in all_records:
        grouped.setdefault(r.group_key, []).append(r)

    train: list[DatasetRecord] = []
    val: list[DatasetRecord] = []
    test: list[DatasetRecord] = []

    for gkey in sorted(grouped):
        bucket = int(hashlib.sha256(gkey.encode("utf-8")).hexdigest()[:8], 16) % 100
        val_cut = int(val_ratio * 100)
        test_cut = val_cut + int(test_ratio * 100)
        if bucket < val_cut:
            val.extend(grouped[gkey])
        elif bucket < test_cut:
            test.extend(grouped[gkey])
        else:
            train.extend(grouped[gkey])

    cat_dist = dict(sorted(Counter(r.category for r in all_records).items()))
    bin_dist = {
        "legitimate": sum(1 for r in all_records if r.is_scam == 0),
        "scam": sum(1 for r in all_records if r.is_scam == 1),
    }
    report = DatasetReport(
        total_kept=len(all_records),
        class_distribution=cat_dist,
        binary_distribution=bin_dist,
        provenance=provenance,
    )
    return train, val, test, report
