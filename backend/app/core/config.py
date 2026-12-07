"""Application settings loaded from environment variables / backend/.env.

Only settings the app actually uses are declared here. Nothing secret is ever
sent to the frontend or logged.
"""

from functools import lru_cache
from pathlib import Path

from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    """Runtime configuration, read from env vars or a local `.env` file."""

    model_config = SettingsConfigDict(
        env_file=(str(BACKEND_DIR / ".env"), ".env"),
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    app_name: str = "Wayfarer AI Travel Agent API"
    app_env: str = "development"

    # Browser origin allowed to call this API (the Vite dev server / Vercel domain).
    app_origin: str = "http://localhost:5173"
    app_origins: str | None = None

    # Google Gemini model settings
    google_api_key: str | None = None
    gemini_model: str = "gemini-3.5-flash-lite"

    # Agent hyperparameters
    agent_temperature: float = 0.2
    agent_verbose: bool = False
    request_timeout_seconds: int = 60

    # Optional alternative provider (OpenAI)
    openai_api_key: str | None = None
    model_name: str = "gemini-3.5-flash-lite"

    @model_validator(mode="after")
    def resolve_model_name(self) -> "Settings":
        """Keep model_name aligned with gemini_model when Google Gemini is active."""
        if self.google_api_key and self.google_api_key.strip():
            self.model_name = self.gemini_model
        elif not self.openai_api_key or not self.openai_api_key.strip():
            self.model_name = self.gemini_model
        return self

    @property
    def cors_origins(self) -> list[str]:
        """Both spellings of loopback and configured production domains are accepted."""
        origins = {
            "http://localhost:5173",
            "http://127.0.0.1:5173",
            "http://localhost:3000",
            "http://127.0.0.1:3000",
        }
        for raw in (self.app_origin, self.app_origins):
            if raw:
                for item in raw.split(","):
                    cleaned = item.strip().rstrip("/")
                    if cleaned:
                        origins.add(cleaned)
        return sorted(origins)

    @property
    def agent_configured(self) -> bool:
        """True only if a valid API key is present for Gemini or OpenAI."""
        return bool(
            (self.google_api_key and self.google_api_key.strip())
            or (self.openai_api_key and self.openai_api_key.strip())
        )

    @property
    def active_provider(self) -> str | None:
        if self.google_api_key and self.google_api_key.strip():
            return "google_gemini"
        if self.openai_api_key and self.openai_api_key.strip():
            return "openai"
        return None


@lru_cache
def get_settings() -> Settings:
    """Cached settings instance (re-read after changing `.env` + restarting)."""
    return Settings()
