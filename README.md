# Amazon Product Review Sentiment Analyzer

A React and FastAPI application for exploring labeled product reviews, evaluating
a TF-IDF/logistic-regression sentiment model, and predicting the sentiment of a
review. The frontend uses Vite, Tailwind CSS, shadcn-style UI components, and
Framer Motion for animated navigation and transitions.

The bundled `data/reviews.csv` contains synthetic, hand-written examples only.
It is included to make the app runnable and to test the pipeline; it is not
collected Amazon data, and its metrics should not be treated as evidence of
real-world performance.

## Requirements

- Python 3.10 or later
- Node.js 24 or later

## Run locally

Install the Python dependencies:

```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
```

In one terminal, start the API:

```powershell
python -m uvicorn api:app --reload --env-file .env
```

In a second terminal, start the React app:

```powershell
cd frontend
npm install
npm run dev
```

Open the Vite URL shown in the terminal (usually `http://localhost:5173`).
Vite forwards `/api` requests to FastAPI on port 8000.

## Auth0 sign-in

The review API requires a signed-in user. In the Auth0 Dashboard, create an
application of type **Regular Web Application**. Add these URLs in the
application settings:

```text
Allowed Callback URLs: http://localhost:5173/api/auth/callback
Allowed Logout URLs:   http://localhost:5173
```

Copy `.env.example` to `.env`. Fill in the Auth0 domain (without
`https://`), client ID, client secret, and a random session secret:

```powershell
Copy-Item .env.example .env
python -c "import secrets; print(secrets.token_urlsafe(32))"
```

Start the API with the environment file enabled:

```powershell
python -m uvicorn api:app --reload --env-file .env
```

For the built frontend served by FastAPI on port 8000, set
`AUTH0_CALLBACK_URL=http://127.0.0.1:8000/api/auth/callback` and
`FRONTEND_URL=http://127.0.0.1:8000`; add the callback and logout URLs to
Auth0 as well. In production, use your HTTPS domain for both values and set
`SESSION_COOKIE_SECURE=true`.

The app redirects users to Auth0 Universal Login and handles the OpenID Connect
authorization-code callback on the server. AmazSense requests only the basic
profile and email, then keeps the signed-in identity in a signed, HTTP-only
session cookie. Sign-out clears the local session and the Auth0 session.

To serve the built frontend through FastAPI instead:

```powershell
cd frontend
npm run build
cd ..
python -m uvicorn api:app
```

Then open `http://127.0.0.1:8000`.

## Tests and checks

Run backend tests from the project root:

```powershell
python -m unittest discover -s tests -v
```

Check and build the frontend:

```powershell
cd frontend
npm run lint
npm run build
```

## Uploading data

Upload a UTF-8 CSV in the Evaluation view with these columns:

| Column | Contents |
| --- | --- |
| `review` | Non-empty review text |
| `sentiment` | `positive`, `negative`, or `neutral` |

Uploads are limited to 10 MB. The dataset must contain all three labels, at
least two examples per sentiment, and enough rows for a stratified holdout.
The holdout percentage can be adjusted in the interface.

Use labeled data you have permission to use. The project does not scrape Amazon
or fetch review data from the web.

## Methodology and limitations

1. Strip HTML markup, remove URLs, normalize whitespace, and lowercase text.
2. Convert text to unigram and bigram TF-IDF features.
3. Train a class-balanced logistic-regression model.
4. Evaluate a stratified holdout using accuracy, macro precision, macro recall,
   macro F1, a per-class report, and a confusion matrix.
5. Fit the prediction model on all uploaded rows and classify the entered
   review.

The holdout scores describe only the supplied dataset and split. Results depend
on label quality, dataset size, domain, and class balance. TF-IDF and logistic
regression are simple baselines and may miss context, sarcasm, or nuanced
opinions. Predictions are experimental and should not be used as a substitute
for careful review or moderation.
