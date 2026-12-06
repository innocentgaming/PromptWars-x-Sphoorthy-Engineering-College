"""Shared dataset utilities for ScamShield AI ML training and evaluation."""

from __future__ import annotations

import csv
from pathlib import Path


def load_split(csv_path: Path) -> tuple[list[str], list[str], list[int]]:
    texts, categories, labels = [], [], []
    with csv_path.open("r", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        for row in reader:
            texts.append(row["text"])
            categories.append(row["category"])
            labels.append(int(row["is_scam"]))
    return texts, categories, labels
