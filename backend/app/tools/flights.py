"""Flight tool: actual routes and options from the flights dataset."""

from langchain_core.tools import tool

from app.services.data_loader import search_flights_dataset


@tool
def search_flights(
    origin_city: str,
    destination_city: str,
    travellers: int = 1,
    sort_by: str = "fare",
) -> dict:
    """Search flight options for a route from the static flights dataset.

    Returns actual flight records from flights.json ranked by fare or duration.
    These are from a static dataset, NOT live airline availability or quotes,
    and nothing is bookable. Never describe the output as live availability.

    Args:
        origin_city: City the traveller departs from.
        destination_city: Destination city to fly to.
        travellers: Number of travellers (context and total fare calculation).
        sort_by: Ranking strategy: 'fare' (default, cheapest first) or 'duration' (fastest first).
    """
    return search_flights_dataset(
        origin=origin_city,
        destination=destination_city,
        travellers=travellers,
        sort_by=sort_by,
    )
