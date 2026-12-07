"""POST /api/itinerary — build a trip plan from a validated brief.

Honesty rules:
* If a model key is configured, the LangChain agent runs and the response says so.
* If it is not, the deterministic rule-based planner runs and the response says so
  (``source="rule_based_sample"``, ``is_ai_generated=False``).
The endpoint never pretends sample data is live or AI-generated.
"""

from fastapi import APIRouter

from app.core.config import get_settings
from app.core.logging import get_logger
from app.models.itinerary import ItineraryResponse
from app.models.trip import TripRequest
from app.services.destinations import find_destination
from app.services.fallback_planner import build_rule_based_itinerary

router = APIRouter()
logger = get_logger(__name__)


@router.post(
    "/itinerary",
    response_model=ItineraryResponse,
    summary="Create a trip itinerary",
    description=(
        "Validates the trip brief, looks up the destination and returns a day-by-day "
        "plan with a category budget split. With a configured model key the plan is "
        "produced by the LangChain agent; otherwise a deterministic rule-based sample "
        "plan is returned and flagged with `source: rule_based_sample`."
    ),
    responses={
        404: {"description": "Destination is not in the seed dataset"},
        422: {"description": "The trip brief failed validation"},
        502: {"description": "The configured LangChain agent failed"},
        503: {"description": "The agent is requested but not configured"},
    },
)
def create_itinerary(trip: TripRequest) -> ItineraryResponse:
    destination = find_destination(trip.destination)
    settings = get_settings()

    if not settings.agent_configured:
        logger.info(
            "Itinerary request for %s: using rule-based planner (no model configured)",
            destination["city"],
        )
        return build_rule_based_itinerary(trip, destination)

    # Imported here so the API still boots without the LangChain packages.
    from app.agents.travel_agent import run_langchain_agent

    logger.info(
        "Itinerary request for %s: running LangChain agent with %s",
        destination["city"],
        settings.model_name,
    )
    return run_langchain_agent(trip, destination)
