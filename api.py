"""HTTP API for review dataset evaluation and sentiment prediction."""

from __future__ import annotations

import os
import secrets
from io import BytesIO
from pathlib import Path
from typing import Any
from urllib.parse import urlencode

import pandas as pd
from httpx import HTTPError
from authlib.integrations.starlette_client import OAuth, OAuthError
from fastapi import Depends, FastAPI, File, Form, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from starlette.concurrency import run_in_threadpool
from starlette.middleware.sessions import SessionMiddleware
from starlette.responses import RedirectResponse

from sentiment_analyzer import DEFAULT_DATASET, LABELS, load_dataset, train_and_evaluate

MAX_UPLOAD_BYTES = 10 * 1024 * 1024
ALLOWED_TEST_PERCENTAGES = {20, 25, 30, 35, 40}
FRONTEND_DIST = Path(__file__).parent / "frontend" / "dist"

app = FastAPI(title="AmazSense API", version="1.0.0")
session_secret = os.getenv("SESSION_SECRET", "").strip()
auth0_domain = os.getenv("AUTH0_DOMAIN", "").strip().rstrip("/")
auth0_host = auth0_domain.removeprefix("https://").removeprefix("http://").strip("/")
auth0_issuer = f"https://{auth0_host}" if auth0_host else ""
auth0_client_id = os.getenv("AUTH0_CLIENT_ID", "").strip()
auth0_client_secret = os.getenv("AUTH0_CLIENT_SECRET", "").strip()
auth0_callback_url = os.getenv(
    "AUTH0_CALLBACK_URL", "http://localhost:5173/api/auth/callback"
).strip()
frontend_url = os.getenv("FRONTEND_URL", "http://localhost:5173").rstrip("/")
auth_configured = bool(
    session_secret and auth0_host and auth0_client_id and auth0_client_secret
)
oauth = OAuth()
if auth_configured:
    oauth.register(
        name="auth0",
        client_id=auth0_client_id,
        client_secret=auth0_client_secret,
        server_metadata_url=f"{auth0_issuer}/.well-known/openid-configuration",
        client_kwargs={"scope": "openid email profile"},
    )

app.add_middleware(
    SessionMiddleware,
    secret_key=session_secret or secrets.token_urlsafe(32),
    same_site="lax",
    https_only=os.getenv("SESSION_COOKIE_SECURE", "false").lower() == "true",
)
allowed_origins = [
    origin.strip()
    for origin in os.getenv(
        "FRONTEND_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
    ).split(",")
    if origin.strip()
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


def require_user(request: Request) -> dict[str, str]:
    if not auth_configured:
        raise HTTPException(
            status_code=503,
            detail="Auth0 is not configured. Set the required environment variables.",
        )
    user = request.session.get("user")
    if not isinstance(user, dict) or not user.get("sub"):
        raise HTTPException(status_code=401, detail="Sign in to use AmazSense.")
    return user


@app.get("/api/auth/me")
async def current_session(request: Request) -> dict[str, Any]:
    user = request.session.get("user") if auth_configured else None
    return {
        "configured": auth_configured,
        "authenticated": bool(user),
        "user": user,
    }


@app.get("/api/auth/login")
async def auth0_login(request: Request) -> RedirectResponse:
    if not auth_configured:
        raise HTTPException(
            status_code=503,
            detail="Auth0 is not configured. Set the required environment variables.",
        )
    try:
        return await oauth.auth0.authorize_redirect(request, auth0_callback_url)
    except HTTPError:
        return RedirectResponse(
            f"{frontend_url}/?{urlencode({'auth_error': 'auth0_connection_failed'})}",
            status_code=303,
        )


@app.get("/api/auth/signup")
async def auth0_signup(request: Request) -> RedirectResponse:
    if not auth_configured:
        raise HTTPException(
            status_code=503,
            detail="Auth0 is not configured. Set the required environment variables.",
        )
    try:
        return await oauth.auth0.authorize_redirect(
            request,
            auth0_callback_url,
            screen_hint="signup",
        )
    except HTTPError:
        return RedirectResponse(
            f"{frontend_url}/?{urlencode({'auth_error': 'auth0_connection_failed'})}",
            status_code=303,
        )


@app.get("/api/auth/callback")
async def auth0_callback(request: Request) -> RedirectResponse:
    if not auth_configured:
        raise HTTPException(
            status_code=503,
            detail="Auth0 is not configured. Set the required environment variables.",
        )
    try:
        token = await oauth.auth0.authorize_access_token(request)
    except HTTPError:
        return RedirectResponse(
            f"{frontend_url}/?{urlencode({'auth_error': 'auth0_connection_failed'})}",
            status_code=303,
        )
    except OAuthError:
        return RedirectResponse(
            f"{frontend_url}/?{urlencode({'auth_error': 'auth0_sign_in_failed'})}",
            status_code=303,
        )

    userinfo = token.get("userinfo")
    if not userinfo or not userinfo.get("sub"):
        return RedirectResponse(
            f"{frontend_url}/?{urlencode({'auth_error': 'auth0_profile_unavailable'})}",
            status_code=303,
        )

    request.session.clear()
    request.session["user"] = {
        "sub": str(userinfo["sub"]),
        "email": str(userinfo.get("email", "")),
        "name": str(userinfo.get("name") or userinfo.get("email", "AmazSense user")),
        "picture": str(userinfo.get("picture", "")),
    }
    return RedirectResponse(frontend_url, status_code=303)


@app.post("/api/auth/logout")
async def logout(request: Request) -> dict[str, Any]:
    request.session.clear()
    logout_url = None
    if auth_configured:
        logout_url = (
            f"{auth0_issuer}/v2/logout?"
            f"{urlencode({'client_id': auth0_client_id, 'returnTo': frontend_url})}"
        )
    return {"ok": True, "logout_url": logout_url}


def _validate_test_percent(test_percent: int) -> None:
    if test_percent not in ALLOWED_TEST_PERCENTAGES:
        raise HTTPException(
            status_code=422,
            detail="Holdout percentage must be 20, 25, 30, 35, or 40.",
        )


async def _get_dataset(file: UploadFile | None) -> tuple[pd.DataFrame, str]:
    if file is None:
        try:
            return load_dataset(DEFAULT_DATASET), f"Example collection · {DEFAULT_DATASET.name}"
        except (OSError, pd.errors.ParserError, pd.errors.EmptyDataError, UnicodeDecodeError, ValueError) as error:
            raise HTTPException(
                status_code=500,
                detail=f"The bundled example dataset could not be loaded: {error}",
            ) from error

    content = await file.read(MAX_UPLOAD_BYTES + 1)
    if len(content) > MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=413,
            detail="CSV uploads must be 10 MB or smaller.",
        )

    try:
        dataset = load_dataset(BytesIO(content))
    except (OSError, pd.errors.ParserError, pd.errors.EmptyDataError, UnicodeDecodeError, ValueError) as error:
        raise HTTPException(
            status_code=400,
            detail=f"We couldn't read that CSV: {error}",
        ) from error

    filename = Path(file.filename or "uploaded.csv").name
    return dataset, f"Your collection · {filename}"


def _train(dataset: pd.DataFrame, test_percent: int):
    _validate_test_percent(test_percent)
    try:
        return train_and_evaluate(
            dataset["review"].tolist(),
            dataset["sentiment"].tolist(),
            test_size=test_percent / 100,
        )
    except ValueError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error


def _evaluation_payload(dataset: pd.DataFrame, source: str, test_percent: int) -> dict[str, Any]:
    result = _train(dataset, test_percent)
    counts = dataset["sentiment"].value_counts().reindex(LABELS, fill_value=0)
    return {
        "source": source,
        "review_count": len(dataset),
        "counts": {label: int(counts[label]) for label in LABELS},
        "metrics": result.metrics,
        "report": result.report,
        "labels": list(LABELS),
        "confusion": result.confusion.values.tolist(),
    }


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/api/evaluate")
async def evaluate(
    file: UploadFile | None = File(default=None),
    test_percent: int = Form(default=25),
    _user: dict[str, str] = Depends(require_user),
) -> dict[str, Any]:
    dataset, source = await _get_dataset(file)
    return await run_in_threadpool(_evaluation_payload, dataset, source, test_percent)


def _prediction_payload(dataset: pd.DataFrame, review: str, test_percent: int) -> dict[str, Any]:
    result = _train(dataset, test_percent)
    prediction = str(result.model.predict([review])[0])
    probabilities = result.model.predict_proba([review])[0]
    return {
        "sentiment": prediction,
        "confidence": float(max(probabilities)),
        "probabilities": {
            str(label): float(probability)
            for label, probability in zip(result.model.classes_, probabilities)
        },
    }


@app.post("/api/predict")
async def predict(
    review: str = Form(...),
    test_percent: int = Form(default=25),
    file: UploadFile | None = File(default=None),
    _user: dict[str, str] = Depends(require_user),
) -> dict[str, Any]:
    if not review.strip():
        raise HTTPException(status_code=422, detail="Add a few words from a review.")

    dataset, _ = await _get_dataset(file)
    return await run_in_threadpool(
        _prediction_payload,
        dataset,
        review.strip(),
        test_percent,
    )


if FRONTEND_DIST.is_dir():
    app.mount("/", StaticFiles(directory=FRONTEND_DIST, html=True), name="frontend")
