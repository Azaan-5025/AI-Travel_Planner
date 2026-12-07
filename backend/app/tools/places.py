"""Places tool: actual attractions and categories from the places dataset."""

from langchain_core.tools import tool

from app.services.data_loader import find_places_dataset


@tool
def find_places(
    destination_city: str,
    interests: str = "",
    min_rating: float = 0.0,
    category: str = "",
) -> dict:
    """Find attractions for a destination from the static places dataset.

    Data comes from places.json. Allows discovery by city, category
    (e.g. fort, museum, park, lake, beach, temple, market, monument), and rating.
    Verify opening hours and tickets before visiting.

    Args:
        destination_city: Destination city in the dataset.
        interests: Optional comma-separated interest tags or categories.
        min_rating: Optional minimum rating (e.g. 4.0).
        category: Optional specific category filter (e.g. 'museum', 'fort').
    """
    return find_places_dataset(
        destination_city=destination_city,
        interests=interests,
        min_rating=min_rating,
        category=category,
    )
