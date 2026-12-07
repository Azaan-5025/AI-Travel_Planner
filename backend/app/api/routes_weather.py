"""Weather endpoint: live Open-Meteo forecasts with historical climate fallback."""

from fastapi import APIRouter, Query

from app.core.logging import get_logger
from app.services.weather_service import fetch_weather_forecast

router = APIRouter()
logger = get_logger(__name__)


@router.get("/weather")
def get_weather(
    destination: str = Query(..., description="Destination city name (e.g. Kyoto, Delhi, Lisbon)"),
    start_date: str | None = Query(None, description="Optional trip start date (YYYY-MM-DD)"),
    end_date: str | None = Query(None, description="Optional trip end date (YYYY-MM-DD)"),
):
    """Retrieve weather forecast or climate norms for a destination.

    Returns live Open-Meteo forecast if dates are within the 16-day forecast
    window, or historical seasonal climate estimates if dates are outside or
    the weather service is unreachable.
    """
    logger.info("Weather request for %s (dates: %s to %s)", destination, start_date, end_date)
    return fetch_weather_forecast(
        city_name=destination,
        start_date=start_date,
        end_date=end_date,
        default_to_today=True,
    )

