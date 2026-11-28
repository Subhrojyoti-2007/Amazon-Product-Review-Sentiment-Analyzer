"""Reusable data loading, text processing, and model training for the app."""

from __future__ import annotations

import re
from dataclasses import dataclass
from math import ceil
from pathlib import Path
from typing import IO, Sequence

import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, classification_report, confusion_matrix
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline

LABELS = ("positive", "negative", "neutral")
DEFAULT_DATASET = Path(__file__).parent / "data" / "reviews.csv"


@dataclass
class TrainingResult:
    model: Pipeline
    metrics: dict[str, float]
    report: dict[str, dict[str, float] | float]
    confusion: pd.DataFrame


def preprocess_text(text: str) -> str:
    """Normalize review text before TF-IDF tokenization."""
    text = re.sub(r"<[^>]*>", " ", text)
    text = re.sub(r"https?://\S+|www\.\S+", " ", text)
    text = re.sub(r"\s+", " ", text)
    return text.lower().strip()


def load_dataset(source: str | Path | IO[bytes]) -> pd.DataFrame:
    """Load and validate a CSV containing review and sentiment columns."""
    frame = pd.read_csv(source)
    required = {"review", "sentiment"}
    missing = required.difference(frame.columns)
    if missing:
        raise ValueError(
            "CSV must contain 'review' and 'sentiment' columns. "
            f"Missing: {', '.join(sorted(missing))}."
        )
    if frame.empty:
        raise ValueError("The dataset has no rows.")

    frame = frame.loc[:, ["review", "sentiment"]].copy()
    frame["review"] = frame["review"].astype("string").str.strip()
    frame["sentiment"] = frame["sentiment"].astype("string").str.strip().str.lower()

    if frame.isna().any().any() or frame["review"].eq("").any():
        raise ValueError("Reviews and sentiment labels must not be empty.")

    invalid = sorted(set(frame["sentiment"]) - set(LABELS))
    if invalid:
        raise ValueError(
            "Sentiment labels must be positive, negative, or neutral. "
            f"Invalid labels: {', '.join(invalid)}."
        )
    return frame


def train_and_evaluate(
    reviews: Sequence[str],
    labels: Sequence[str],
    test_size: float = 0.25,
) -> TrainingResult:
    """Evaluate on a stratified holdout, then train a predictor on all rows."""
    if len(reviews) != len(labels):
        raise ValueError("Reviews and labels must have the same number of rows.")
    if not 0 < test_size < 1:
        raise ValueError("test_size must be greater than 0 and less than 1.")

    label_counts = pd.Series(labels).value_counts()
    if set(label_counts.index) != set(LABELS):
        raise ValueError("The dataset must contain all three sentiment labels.")
    if label_counts.min() < 2:
        raise ValueError("At least two reviews per sentiment are required.")

    test_rows = ceil(len(reviews) * test_size)
    train_rows = len(reviews) - test_rows
    if test_rows < len(LABELS) or train_rows < len(LABELS):
        raise ValueError("The dataset is too small for a stratified train/test split.")

    train_reviews, test_reviews, train_labels, test_labels = train_test_split(
        list(reviews),
        list(labels),
        test_size=test_size,
        random_state=42,
        stratify=list(labels),
    )
    evaluator = _new_pipeline()
    evaluator.fit(train_reviews, train_labels)
    predictions = evaluator.predict(test_reviews)

    report = classification_report(
        test_labels,
        predictions,
        labels=list(LABELS),
        output_dict=True,
        zero_division=0,
    )
    metrics = {
        "accuracy": float(accuracy_score(test_labels, predictions)),
        "precision_macro": float(report["macro avg"]["precision"]),
        "recall_macro": float(report["macro avg"]["recall"]),
        "f1_macro": float(report["macro avg"]["f1-score"]),
    }
    confusion = pd.DataFrame(
        confusion_matrix(test_labels, predictions, labels=list(LABELS)),
        index=pd.Index(LABELS, name="Actual"),
        columns=pd.Index(LABELS, name="Predicted"),
    )

    model = _new_pipeline()
    model.fit(list(reviews), list(labels))
    return TrainingResult(model, metrics, report, confusion)


def _new_pipeline() -> Pipeline:
    return Pipeline(
        [
            (
                "tfidf",
                TfidfVectorizer(
                    preprocessor=preprocess_text,
                    lowercase=False,
                    ngram_range=(1, 2),
                    min_df=1,
                ),
            ),
            (
                "classifier",
                LogisticRegression(
                    max_iter=1000,
                    class_weight="balanced",
                    random_state=42,
                ),
            ),
        ]
    )
