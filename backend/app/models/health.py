"""Response model for GET /api/health."""

from typing import Literal

from pydantic import BaseModel


class HealthResponse(BaseModel):
    status: Literal["ok"] = "ok"
    service: str
    version: str
    environment: str
    model_configured: bool
    model_name: str | None = None
    planning_mode: Literal["langchain_agent", "rule_based_sample"]
    docs_url: str = "/docs"
