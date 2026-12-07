"""Hotel tool: actual hotel stays from the hotels dataset."""

from langchain_core.tools import tool

from app.services.data_loader import recommend_hotels_dataset


@tool
def recommend_hotels(
    destination_city: str,
    nightly_budget_inr: float = 0,
    min_rating: float = 0,
    sort_by: str = "recommended",
) -> dict:
    """Recommend hotels for a destination from the static hotels dataset.

    Data comes from hotels.json. Includes actual star ratings, prices per night,
    and amenities. Stays can be filtered by nightly budget and minimum star rating.
    Not live availability and nothing can be booked.

    Args:
        destination_city: Destination city to find hotels for.
        nightly_budget_inr: Optional max budget per night in INR.
        min_rating: Optional minimum star rating (e.g. 3, 4, 5).
        sort_by: 'recommended' (default), 'price_asc', 'price_desc', or 'rating'.
    """
    return recommend_hotels_dataset(
        destination_city=destination_city,
        nightly_budget_inr=nightly_budget_inr,
        min_rating=min_rating,
        sort_by=sort_by,
    )
