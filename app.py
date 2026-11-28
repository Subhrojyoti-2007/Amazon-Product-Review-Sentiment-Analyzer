"""A small, human-friendly interface for the review sentiment baseline."""

from pathlib import Path

import pandas as pd
import streamlit as st

from sentiment_analyzer import DEFAULT_DATASET, LABELS, load_dataset, train_and_evaluate

st.set_page_config(
    page_title="Review Notes",
    page_icon=":material/analytics:",
    layout="wide",
    initial_sidebar_state="expanded",
)


@st.cache_data(ttl="1h")
def load_example_dataset() -> pd.DataFrame:
    return load_dataset(DEFAULT_DATASET)


@st.cache_resource
def train_model(reviews: tuple[str, ...], labels: tuple[str, ...], test_size: float):
    return train_and_evaluate(reviews, labels, test_size=test_size)


with st.sidebar:
    st.title("Review Notes", anchor=False)
    st.caption("A clear read on customer feedback.")
    st.caption("TF-IDF + logistic regression")
    st.divider()

    uploaded_file = st.file_uploader(
        "Labeled CSV",
        type="csv",
        help="Include review and sentiment columns.",
        key="dataset_upload",
    )
    test_percent = st.slider(
        "Holdout set",
        min_value=20,
        max_value=40,
        value=25,
        step=5,
        format="%d%%",
        key="test_percent",
    )

    st.divider()
    st.caption("Labels: positive, negative, or neutral")


st.title("Make sense of customer feedback", icon=":material/insights:")
st.caption("Amazon product review sentiment, explained by a simple supervised model.")

try:
    if uploaded_file is None:
        dataset = load_example_dataset()
        source_label = f"Example collection · {Path(DEFAULT_DATASET).name}"
    else:
        dataset = load_dataset(uploaded_file)
        source_label = f"Your collection · {uploaded_file.name}"
except (OSError, pd.errors.ParserError, UnicodeDecodeError, ValueError) as error:
    st.error("We couldn't read that CSV", icon=":material/error:")
    st.caption(str(error))
    st.stop()

counts = dataset["sentiment"].value_counts().reindex(LABELS, fill_value=0)
count_table = pd.DataFrame(
    {"Sentiment": LABELS, "Reviews": [counts[label] for label in LABELS]}
)

source_col, count_col = st.columns([3, 1])
with source_col:
    st.caption(source_label)
with count_col:
    st.caption(f"{len(dataset)} labeled reviews")

if uploaded_file is None:
    st.info(
        "This is a synthetic, hand-written sample. It is for demonstrating the workflow, "
        "not for benchmarking real Amazon sentiment.",
        icon=":material/info:",
    )

try:
    result = train_model(
        tuple(dataset["review"].tolist()),
        tuple(dataset["sentiment"].tolist()),
        test_percent / 100,
    )
except ValueError as error:
    st.error("We couldn't train on this collection", icon=":material/error:")
    st.caption(str(error))
    st.stop()

st.subheader("Dataset overview", icon=":material/dataset:")
metric_row = st.columns(3)
for col, label in zip(metric_row, LABELS):
    col.metric(label.title(), int(counts[label]), border=True)

overview_col, evaluation_col = st.columns([1, 1.35], gap="large")

with overview_col:
    with st.container(border=True):
        st.subheader("Label distribution", anchor=False)
        st.bar_chart(
            count_table,
            x="Sentiment",
            y="Reviews",
            color="Sentiment",
            height=260,
            alt="Number of reviews by sentiment label",
        )

with evaluation_col:
    with st.container(border=True):
        st.subheader("Model performance", anchor=False)
        st.caption(f"Evaluated on a {test_percent}% stratified holdout.")
        metric_items = list(result.metrics.items())
        metric_cols = st.columns(4)
        for col, (name, value) in zip(metric_cols, metric_items):
            col.metric(name.replace("_", " ").title(), f"{value:.2f}", border=True)

        report_tab, matrix_tab = st.tabs(["Classification report", "Confusion matrix"])
        with report_tab:
            report_table = pd.DataFrame(result.report).T.round(2)
            st.dataframe(
                report_table,
                hide_index=False,
                alt="Per-class sentiment classification report",
            )
        with matrix_tab:
            st.dataframe(
                result.confusion,
                hide_index=False,
                alt="Confusion matrix with actual sentiments as rows and predictions as columns",
            )

st.subheader("Try it yourself", icon=":material/edit_note:")
st.caption("Paste a review and let the model make a best-effort prediction.")

review_col, action_col = st.columns([4, 1], vertical_alignment="bottom")
with review_col:
    review = st.text_area(
        "Your review",
        placeholder="The headphones sound great, though the ear pads got uncomfortable after an hour.",
        height=120,
        label_visibility="collapsed",
        key="review_text",
    )
with action_col:
    analyze = st.button(
        "Analyze review",
        type="primary",
        icon=":material/arrow_forward:",
        width="stretch",
        key="analyze_review",
    )

if analyze:
    if not review.strip():
        st.warning("Add a few words from a review and try again.", icon=":material/edit:")
    else:
        prediction = result.model.predict([review])[0]
        probabilities = result.model.predict_proba([review])[0]
        confidence = float(max(probabilities))

        with st.container(border=True):
            prediction_col, confidence_col = st.columns([2, 1])
            with prediction_col:
                st.caption("Predicted sentiment")
                st.markdown(f"### {prediction.title()}")
            with confidence_col:
                st.metric(
                    "Model confidence",
                    f"{confidence:.0%}",
                    border=True,
                )
            st.caption("A useful signal, not the whole story.")

st.caption(
    "Predictions reflect the quality and balance of the labeled data.",
    text_alignment="center",
)
