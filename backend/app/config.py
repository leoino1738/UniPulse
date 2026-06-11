# ── TVISHA'S INTEGRATION POINT ────────────────────────────────────────────────
# This file owns all Pydantic Settings for the app.
# CLAUDE.md specifies app/core/config.py — Tvisha to decide whether to add the
# core/ layer and update imports across the codebase (all use `from config import settings`).
# Do NOT rename the `settings` singleton — it's imported everywhere.
# ──────────────────────────────────────────────────────────────────────────────
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    # App
    APP_ENV: str = "development"
    DEBUG: bool = True

    # Database
    DATABASE_URL: str = "postgresql://postgres:postgres@localhost:5432/unipulse"

    # Redis
    REDIS_URL: str = "redis://localhost:6379"

    # Auth
    JWT_SECRET_KEY: str = "change-me-in-production"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 120  # 2 hours
    REFRESH_TOKEN_EXPIRE_DAYS: int = 30

    # Google OAuth
    GOOGLE_CLIENT_ID: str = ""
    GOOGLE_CLIENT_SECRET: str = ""
    GOOGLE_REDIRECT_URI: str = "http://localhost:8000/api/auth/google/callback"
    FRONTEND_URL: str = "http://localhost:3000"

    # AI
    OPENAI_API_KEY: str = ""
    ANTHROPIC_API_KEY: str = ""
    GEMINI_API_KEY: str = ""
    # E2E/testing only: when true, call_ai() returns a schema-valid stub instead
    # of hitting OpenAI. Must never be enabled in production.
    AI_STUB_MODE: bool = False

    # Storage (DigitalOcean Spaces / S3-compatible)
    SPACES_KEY: str = ""
    SPACES_SECRET: str = ""
    SPACES_BUCKET: str = "unipulse"
    SPACES_REGION: str = "syd1"
    SPACES_ENDPOINT: str = "https://syd1.digitaloceanspaces.com"

    # Email (SMTP)
    SMTP_HOST: str = ""
    SMTP_PORT: int = 587
    SMTP_USER: str = ""
    SMTP_PASSWORD: str = ""
    SMTP_FROM: str = "noreply@unipulse.app"

    # CORS
    CORS_ORIGINS: list[str] = ["http://localhost:3000"]

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


settings = Settings()
