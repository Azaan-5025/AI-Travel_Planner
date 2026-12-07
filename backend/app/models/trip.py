"""Request model for POST /api/itinerary, with beginner-friendly validation."""

from datetime import date
from enum import Enum

from pydantic import BaseModel, Field, field_validator, model_validator

# Limits shared with the frontend and documented in the README.
MAX_TRAVELLERS = 16
MAX_TRIP_NIGHTS = 45
MIN_BUDGET_INR = 5_000
MAX_BUDGET_INR = 5_000_000


class TravelPace(str, Enum):
    RELAXED = "relaxed"
    BALANCED = "balanced"
    PACKED = "packed"


class TravelStyle(str, Enum):
    BUDGET = "budget"
    COMFORT = "comfort"
    PREMIUM = "premium"


class TripRequest(BaseModel):
    """The trip brief sent by the frontend."""

    source_city: str = Field(
        ...,
        min_length=2,
        max_length=80,
        description="City the traveller starts from",
        examples=["Mumbai"],
    )
    destination: str = Field(
        ...,
        min_length=2,
        max_length=80,
        description="Destination city; must exist in the seed dataset",
        examples=["Kyoto"],
    )
    start_date: date = Field(..., description="Departure date (YYYY-MM-DD)")
    end_date: date = Field(..., description="Return date (YYYY-MM-DD)")
    travellers: int = Field(
        default=1,
        ge=1,
        le=MAX_TRAVELLERS,
        description=f"Number of travellers (1-{MAX_TRAVELLERS})",
    )
    budget_inr: float = Field(
        ...,
        ge=MIN_BUDGET_INR,
        le=MAX_BUDGET_INR,
        description="Total trip budget in Indian rupees",
    )
    preferences: list[str] = Field(
        default_factory=list,
        max_length=10,
        description="Interest tags such as culture, food, nature",
        examples=[["culture", "food"]],
    )
    pace: TravelPace = Field(
        default=TravelPace.BALANCED,
        description="How packed each day should be",
    )
    travel_style: TravelStyle = Field(
        default=TravelStyle.COMFORT,
        description="Budget, comfort or premium",
    )

    model_config = {
        "json_schema_extra": {
            "example": {
                "source_city": "Mumbai",
                "destination": "Kyoto",
                "start_date": "2026-04-12",
                "end_date": "2026-04-18",
                "travellers": 2,
                "budget_inr": 180000,
                "preferences": ["culture", "food"],
                "pace": "balanced",
                "travel_style": "comfort",
            }
        }
    }

    @field_validator("source_city", "destination")
    @classmethod
    def clean_city(cls, value: str) -> str:
        """Collapse whitespace and reject values that are only punctuation."""
        cleaned = " ".join(value.split())
        if not any(character.isalpha() for character in cleaned):
            raise ValueError("must contain at least one letter")
        return cleaned

    @field_validator("preferences")
    @classmethod
    def clean_preferences(cls, values: list[str]) -> list[str]:
        """Lowercase, trim and de-duplicate tags while keeping their order."""
        seen: set[str] = set()
        cleaned: list[str] = []
        for item in values:
            slug = item.strip().lower()
            if slug and slug not in seen:
                seen.add(slug)
                cleaned.append(slug)
        return cleaned

    @model_validator(mode="after")
    def validate_trip_window(self) -> "TripRequest":
        """Cross-field rules that need both dates at once."""
        if self.end_date <= self.start_date:
            raise ValueError("end_date must be after start_date")
        if self.nights > MAX_TRIP_NIGHTS:
            raise ValueError(
                f"trips longer than {MAX_TRIP_NIGHTS} nights are not supported"
            )
        if self.source_city.casefold() == self.destination.casefold():
            raise ValueError("source_city and destination must be different cities")
        return self

    @property
    def nights(self) -> int:
        """Number of nights between departure and return."""
        return (self.end_date - self.start_date).days
