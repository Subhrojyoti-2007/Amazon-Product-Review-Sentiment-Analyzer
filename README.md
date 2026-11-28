# Amazon Product Review Sentiment Analyzer

A small Streamlit application demonstrating a classic supervised NLP workflow:
clean review text, extract TF-IDF features, train a logistic-regression
classifier, evaluate it on a stratified holdout, and predict a review's
sentiment as positive, negative, or neutral.

## Run locally

Use Python 3.10 or later:

```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python -m streamlit run app.py
```

To run the tests:

```powershell
python -m unittest discover -s tests -v
```

## Dataset

The bundled `data/reviews.csv` contains synthetic, hand-written examples only.
It is included to make the app runnable and to test the pipeline; it is not
collected Amazon data, and metrics computed from it should not be treated as
evidence of real-world performance.

To train with a real labeled dataset, upload a UTF-8 CSV in the app with:

| Column | Contents |
| --- | --- |
| `review` | Review text |
| `sentiment` | `positive`, `negative`, or `neutral` |

Use labeled data you have permission to use. The app requires at least two
examples per sentiment and enough rows for a stratified holdout. The test
fraction can be adjusted in the interface.

## Methodology

1. Strip HTML markup, remove URLs, normalize whitespace, and lowercase text.
2. Convert text to unigram and bigram TF-IDF features.
3. Train a class-balanced logistic-regression model.
4. Evaluate a stratified holdout using accuracy, macro precision, macro recall,
   macro F1, a per-class report, and a confusion matrix.
5. Fit the prediction model on all uploaded rows and classify the entered
   review.

The holdout scores describe only the supplied dataset and split. For a credible
project evaluation, use a sufficiently large, representative, correctly labeled
dataset and check for duplicate reviews and class imbalance.

## Limitations

- Results depend on label quality, dataset size, domain, and class balance.
- TF-IDF and logistic regression are simple baselines; they may miss context,
  sarcasm, and nuanced opinions.
- The project does not scrape Amazon or fetch data from the web.
- Predictions are experimental and should not be used as a substitute for
  careful review or moderation.
