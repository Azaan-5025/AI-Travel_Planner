"""The tool belt handed to the LangChain agent."""

from langchain_core.tools import BaseTool

from app.tools.budget import plan_budget
from app.tools.flights import search_flights
from app.tools.hotels import recommend_hotels
from app.tools.places import find_places
from app.tools.weather import get_climate_normals


def get_tools() -> list[BaseTool]:
    """Return a fresh list of tools for one agent executor."""
    return [
        search_flights,
        recommend_hotels,
        find_places,
        get_climate_normals,
        plan_budget,
    ]
