"""Application settings loaded from environment / .env file (pydantic-settings)."""
from __future__ import annotations

from functools import lru_cache
from pathlib import Path

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parents[2]  # backend/


class Settings(BaseSettings):
    """Central configuration object. All values can be overridden via env vars."""

    model_config = SettingsConfigDict(
        env_file=str(BASE_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    # ─── Core ────────────────────────────────────────────────
    app_name: str = "Company & Product Directory"
    app_env: str = "development"
    debug: bool = False
    api_v1_prefix: str = "/api/v1"

    # ─── Security ────────────────────────────────────────────
    secret_key: str = "change-me-in-production"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 30
    refresh_token_expire_days: int = 14

    # ─── Database ────────────────────────────────────────────
    database_url: str = (
        "postgresql+psycopg://postgres:postgres@localhost:5432/marketplace3"
    )

    # ─── CORS ────────────────────────────────────────────────
    cors_origins: list[str] = [
        "http://localhost:8000",
        "http://127.0.0.1:8000",
    ]

    # ─── Uploads ─────────────────────────────────────────────
    upload_dir: Path = BASE_DIR / "app" / "uploads"
    frontend_dir: Path = BASE_DIR.parent / "frontend"
    max_image_size_mb: int = 10
    max_video_size_mb: int = 200
    max_doc_size_mb: int = 50

    # ─── SMTP ────────────────────────────────────────────────
    smtp_host: str = ""
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: str = ""
    smtp_from: str = "Company Directory <no-reply@example.com>"

    @field_validator("cors_origins", mode="before")
    @classmethod
    def _parse_cors(cls, value: object) -> object:
        if isinstance(value, str):
            import json

            try:
                return json.loads(value)
            except json.JSONDecodeError:
                return [item.strip() for item in value.split(",") if item.strip()]
        return value

    @property
    def access_token_expire_seconds(self) -> int:
        return self.access_token_expire_minutes * 60

    @property
    def refresh_token_expire_seconds(self) -> int:
        return self.refresh_token_expire_days * 24 * 60 * 60


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()