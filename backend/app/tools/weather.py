"""Weather tool: live Open-Meteo forecasts with climate normals fallback."""

from langchain_core.tools import tool

from app.services.weather_service import fetch_weather_forecast


@tool
def get_climate_normals(
    destination_city: str,
    start_date: str | None = None,
    end_date: str | None = None,
) -> dict:
    """Get weather forecast or historical climate norms for a destination city.

    Fetches live daily forecasts from Open-Meteo if travel dates are provided and
    within the 16-day forecast window. If dates are missing, outside the window,
    or the weather service is unreachable, returns historical climate normals from
    the project dataset clearly labelled as seasonal averages.

    Args:
        destination_city: Name of the destination city (e.g. 'Kyoto', 'Delhi', 'Lisbon').
        start_date: Optional trip start date (YYYY-MM-DD).
        end_date: Optional trip end date (YYYY-MM-DD).
    """
    return fetch_weather_forecast(
        city_name=destination_city,
        start_date=start_date,
        end_date=end_date,
        default_to_today=False,
    )
