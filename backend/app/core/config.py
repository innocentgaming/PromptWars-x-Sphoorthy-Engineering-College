"""Application configuration loaded from environment variables."""

from __future__ import annotations

from functools import lru_cache
from pathlib import Path

from pydantic import Field, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

_DEV_JWT_DEFAULT = "dev-only-change-this-in-production-to-64-char-random-secret-key"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    APP_NAME: str = "ScamShield AI"
    APP_ENV: str = "development"
    DEBUG: bool = False
    API_V1_PREFIX: str = "/api/v1"

    # Security
    JWT_SECRET_KEY: str = Field(
        default=_DEV_JWT_DEFAULT,
        min_length=32,
    )
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    COOKIE_SECURE: bool = False
    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"
    CORS_ORIGIN_REGEX: str = ""

    # Database
    DATABASE_URL: str = "sqlite+aiosqlite:///./scamshield_dev.db"

    # Rate Limiting & Input Limits
    REDIS_URL: str = ""
    RATE_LIMIT_PER_MINUTE: int = 120
    SCAN_RATE_LIMIT_PER_MINUTE: int = 30
    AUTH_RATE_LIMIT_PER_MINUTE: int = 15
    MAX_REQUEST_SIZE_BYTES: int = 131072  # 128 KB
    MAX_SCAN_TEXT_LENGTH: int = 20000

    # Threat Intelligence
    VIRUSTOTAL_API_KEY: str = ""
    GOOGLE_SAFE_BROWSING_API_KEY: str = ""
    THREAT_INTEL_TIMEOUT_SECONDS: float = 4.0

    # AI Reasoning
    LLM_PROVIDER: str = "none"  # "none" | "openai"
    LLM_API_KEY: str = ""
    LLM_MODEL: str = "gpt-4o-mini"
    LLM_BASE_URL: str = "https://api.openai.com/v1"
    LLM_TIMEOUT_SECONDS: float = 8.0

    # Privacy & Retention
    DEFAULT_RETENTION_DAYS: int = 30
    STORE_RAW_CONTENT_DEFAULT: bool = False

    # ML Model Paths
    ML_MODELS_DIR: str = str(
        Path(__file__).resolve().parents[3] / "ml" / "models"
    )

    @model_validator(mode="after")
    def validate_production_secrets(self) -> Settings:
        if self.DATABASE_URL.startswith("postgres://"):
            object.__setattr__(self, "DATABASE_URL", self.DATABASE_URL.replace("postgres://", "postgresql+asyncpg://", 1))
        elif self.DATABASE_URL.startswith("postgresql://"):
            object.__setattr__(self, "DATABASE_URL", self.DATABASE_URL.replace("postgresql://", "postgresql+asyncpg://", 1))
        if self.CORS_ORIGINS.strip() == "*" and not self.CORS_ORIGIN_REGEX:
            object.__setattr__(
                self,
                "CORS_ORIGIN_REGEX",
                r"^https://scamshield-ai-frontend(-[a-z0-9]+)?\.onrender\.com$",
            )
        if self.APP_ENV.lower() == "production":
            if self.JWT_SECRET_KEY == _DEV_JWT_DEFAULT or "change_this" in self.JWT_SECRET_KEY.lower():
                raise ValueError("Insecure JWT_SECRET_KEY is not allowed when APP_ENV=production")
            if not self.COOKIE_SECURE:
                object.__setattr__(self, "COOKIE_SECURE", True)
        return self

    @property
    def cors_origins_list(self) -> list[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip() and o.strip() != "*"]


@lru_cache
def get_settings() -> Settings:
    return Settings()
