"""CORS configuration. Origins come from settings (env-driven)."""
from __future__ import annotations

from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings


def setup_cors(app) -> None:  # noqa: ANN001
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )