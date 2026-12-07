"""GET /api/health — quick check that the service is up and how it will plan."""

from fastapi import APIRouter

from app import __version__
from app.core.config import get_settings
from app.models.health import HealthResponse

router = APIRouter()


@router.get(
    "/health",
    response_model=HealthResponse,
    summary="Check that the API is running",
    description=(
        "Returns the API version, environment and which planning engine is active. "
        "When no model key is configured the API uses the clearly-labelled "
        "rule-based sample planner."
    ),
)
def health_check() -> HealthResponse:
    settings = get_settings()
    configured = settings.agent_configured

    return HealthResponse(
        service=settings.app_name,
        version=__version__,
        environment=settings.app_env,
        model_configured=configured,
        model_name=settings.model_name if configured else None,
        planning_mode="langchain_agent" if configured else "rule_based_sample",
    )
