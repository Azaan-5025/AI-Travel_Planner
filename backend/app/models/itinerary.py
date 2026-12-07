"""Response models for the itinerary endpoint.

Two shapes live here:

* ``ItineraryDraft`` — what the LLM is asked to return (days + narrative only).
* ``ItineraryResponse`` — the complete API response, including budget maths and
  honest metadata about how the plan was produced.
"""

from datetime import date
from typing import Literal

from pydantic import BaseModel, Field


class Activity(BaseModel):
    """One block inside a day plan."""

    time: str = Field(..., description="Local time label, e.g. '09:00'", examples=["09:00"])
    title: str = Field(..., description="What the traveller does")
    notes: str | None = Field(
        default=None,
        description="Practical note, booking hint, preference match, or weather context",
    )
    estimated_cost_inr: float | None = Field(
        default=None,
        ge=0,
        description="Optional cost estimate; omitted when unknown",
    )
    category: str | None = Field(
        default=None,
        description="Category such as 'sightseeing', 'meal', 'transit', 'leisure', 'stay'",
    )
    is_indoor: bool | None = Field(
        default=None,
        description="True for indoor attractions/museums, False for outdoor parks/walks",
    )


class DayPlan(BaseModel):
    """A single day of the itinerary."""

    day: int = Field(..., ge=1, description="Day number, starting at 1")
    date: date
    title: str
    summary: str
    activities: list[Activity] = Field(default_factory=list)


class BudgetLine(BaseModel):
    """One category of the budget split."""

    category: str
    share: float = Field(..., ge=0, le=1, description="Fraction of the total budget")
    amount_inr: float = Field(..., ge=0)
    note: str | None = None


class BudgetBreakdown(BaseModel):
    """Deterministic budget maths, independent of the model output."""

    currency: Literal["INR"] = "INR"
    total_inr: float = Field(..., ge=0)
    per_person_inr: float = Field(..., ge=0)
    per_day_inr: float = Field(..., ge=0)
    lines: list[BudgetLine] = Field(default_factory=list)


class ItemizedCostItem(BaseModel):
    """One itemized expense component distinguishing dataset prices from estimates."""

    category: str
    item_name: str
    rate_description: str
    estimated_inr: float = Field(..., ge=0)
    is_dataset_price: bool = False
    source: str = "estimate"


class ItineraryCostAnalysis(BaseModel):
    """Deterministic itemized cost calculation vs user budget allocation."""

    total_estimated_inr: float = Field(..., ge=0)
    budget_ceiling_inr: float = Field(..., ge=0)
    difference_inr: float
    is_within_budget: bool
    status: Literal["within_budget", "exceeds_budget"]
    warning: str | None = None
    adjustment_tip: str | None = None
    itemized_items: list[ItemizedCostItem] = Field(default_factory=list)


class RecommendedFlight(BaseModel):
    """Grounding details for flight recommended from flights dataset."""

    airline: str
    flight_id: str
    route: str
    departure_time: str | None = None
    arrival_time: str | None = None
    duration: str | None = None
    price_per_person_inr: float = Field(..., ge=0)
    total_fare_inr: float = Field(..., ge=0)
    source: str = "flights_dataset"


class RecommendedHotel(BaseModel):
    """Grounding details for hotel recommended from hotels dataset."""

    name: str
    stars: int | None = None
    area: str | None = None
    price_per_night_inr: float = Field(..., ge=0)
    total_stay_inr: float = Field(..., ge=0)
    amenities: list[str] = Field(default_factory=list)
    source: str = "hotels_dataset"


class AgentTraceStep(BaseModel):
    """A short, safe record of what the backend did (no hidden reasoning)."""

    step: str
    status: str
    detail: str | None = None


class ItineraryDraft(BaseModel):
    """Structured output requested from the LLM."""

    title: str = Field(..., min_length=3, max_length=120)
    summary: str = Field(..., min_length=10, max_length=600)
    highlights: list[str] = Field(default_factory=list, max_length=8)
    days: list[DayPlan] = Field(default_factory=list)
    weather_note: str | None = Field(default=None, max_length=400)


class ItineraryResponse(BaseModel):
    """The complete, self-describing response returned to the frontend."""

    source: Literal["langchain_agent", "rule_based_sample"] = Field(
        ...,
        description="Which planner produced this itinerary",
    )
    is_ai_generated: bool = Field(
        ...,
        description="True only when an LLM actually produced the plan",
    )
    generated_by: str = Field(..., description="Human-readable generator label")
    notice: str = Field(
        ...,
        description="Always shown to the user: data source and limitations",
    )

    source_city: str
    destination: str
    start_date: date
    end_date: date
    nights: int = Field(..., ge=1)
    travellers: int = Field(..., ge=1)

    title: str
    summary: str
    highlights: list[str] = Field(default_factory=list)
    days: list[DayPlan] = Field(default_factory=list)
    budget: BudgetBreakdown
    weather_note: str | None = None
    agent_trace: list[AgentTraceStep] = Field(default_factory=list)
    cost_analysis: ItineraryCostAnalysis | None = None
    recommended_flight: RecommendedFlight | None = None
    recommended_hotel: RecommendedHotel | None = None
    validation_notes: list[str] = Field(default_factory=list)
