"""Deterministic budget maths.

This is intentionally *not* AI output. The same split is used by the fallback
planner and is returned alongside every itinerary so costs are always explainable.
"""

from typing import Any

from app.models.itinerary import (
    BudgetBreakdown,
    BudgetLine,
    ItemizedCostItem,
    ItineraryCostAnalysis,
)
from app.models.trip import TravelStyle, TripRequest

# category, share of total budget, explanation
BUDGET_SPLIT: list[tuple[str, float, str]] = [
    ("Stay", 0.34, "Hotels, hostels and homestays"),
    ("Flights & transit", 0.26, "Return airfare, trains and local passes"),
    ("Food", 0.18, "Breakfasts, cafés and dinners"),
    ("Activities", 0.14, "Tickets, tours and guided walks"),
    ("Buffer", 0.08, "Visa, insurance and unexpected costs"),
]


def build_budget(total_inr: float, travellers: int, nights: int) -> BudgetBreakdown:
    """Split a total budget into the five planning categories."""
    total = float(total_inr)
    safe_nights = max(int(nights), 1)
    safe_travellers = max(int(travellers), 1)

    lines = [
        BudgetLine(
            category=category,
            share=share,
            amount_inr=round(total * share, 2),
            note=note,
        )
        for category, share, note in BUDGET_SPLIT
    ]

    return BudgetBreakdown(
        total_inr=round(total, 2),
        per_person_inr=round(total / safe_travellers, 2),
        per_day_inr=round(total / safe_nights, 2),
        lines=lines,
    )


def category_amount(budget: BudgetBreakdown, category: str) -> float:
    """Look up one category amount without repeating the search logic."""
    for line in budget.lines:
        if line.category == category:
            return line.amount_inr
    return 0.0


def calculate_itemized_cost(
    trip: TripRequest,
    destination: dict[str, Any],
    flight_data: dict[str, Any] | None = None,
    hotel_data: dict[str, Any] | None = None,
    activities_count: int = 0,
) -> ItineraryCostAnalysis:
    """Deterministic itemized cost calculation.

    Distinguishes dataset records from estimates, checks against user budget,
    and returns actionable adjustment tips when budget is exceeded.
    """
    days = max(trip.nights + 1, 1)
    travellers = max(trip.travellers, 1)
    nights = max(trip.nights, 1)
    rooms = max(1, (travellers + 1) // 2)

    items: list[ItemizedCostItem] = []

    # 1. Transportation / Flights
    if flight_data:
        single_fare = float(flight_data.get("price", 0))
        # Round trip
        flight_total = single_fare * 2 * travellers
        items.append(
            ItemizedCostItem(
                category="Transportation",
                item_name=f"Round-trip airfare ({flight_data.get('airline', 'Flight')} {flight_data.get('flight_id', '')})",
                rate_description=f"₹{single_fare * 2:,.0f} return per person × {travellers} traveller(s)",
                estimated_inr=flight_total,
                is_dataset_price=True,
                source="flights_dataset",
            )
        )
    else:
        base_flight = float(destination.get("flight", {}).get("base_fare_inr", 8500))
        flight_total = base_flight * 2 * travellers
        items.append(
            ItemizedCostItem(
                category="Transportation",
                item_name=f"Round-trip airfare ({trip.source_city} → {destination.get('city')})",
                rate_description=f"₹{base_flight * 2:,.0f} estimated return × {travellers} traveller(s)",
                estimated_inr=flight_total,
                is_dataset_price=False,
                source="destination_baseline",
            )
        )

    # 2. Accommodation / Hotel
    if hotel_data:
        nightly_rate = float(hotel_data.get("price_per_night", 4000))
        hotel_total = nightly_rate * nights * rooms
        items.append(
            ItemizedCostItem(
                category="Accommodation",
                item_name=f"Hotel stay: {hotel_data.get('name', 'Hotel')} ({hotel_data.get('stars', 3)}★)",
                rate_description=f"₹{nightly_rate:,.0f}/night × {nights} nights × {rooms} room(s)",
                estimated_inr=hotel_total,
                is_dataset_price=True,
                source="hotels_dataset",
            )
        )
    else:
        style_hotel_rates = {
            TravelStyle.BUDGET: 2500.0,
            TravelStyle.COMFORT: 5000.0,
            TravelStyle.PREMIUM: 12000.0,
        }
        nightly_rate = style_hotel_rates.get(trip.travel_style, 5000.0)
        hotel_total = nightly_rate * nights * rooms
        items.append(
            ItemizedCostItem(
                category="Accommodation",
                item_name=f"Hotel ({trip.travel_style.value.title()} accommodation estimate)",
                rate_description=f"₹{nightly_rate:,.0f}/night × {nights} nights × {rooms} room(s)",
                estimated_inr=hotel_total,
                is_dataset_price=False,
                source="style_estimate",
            )
        )

    # 3. Food & Dining
    style_food_rates = {
        TravelStyle.BUDGET: 750.0,
        TravelStyle.COMFORT: 1600.0,
        TravelStyle.PREMIUM: 3200.0,
    }
    daily_food = style_food_rates.get(trip.travel_style, 1600.0)
    food_total = daily_food * days * travellers
    items.append(
        ItemizedCostItem(
            category="Food & Dining",
            item_name=f"Meals & dining ({trip.travel_style.value} daily allowance)",
            rate_description=f"₹{daily_food:,.0f}/day × {days} days × {travellers} traveller(s)",
            estimated_inr=food_total,
            is_dataset_price=False,
            source="estimated_allowance",
        )
    )

    # 4. Activities & Entry Tickets
    style_activity_rates = {
        TravelStyle.BUDGET: 300.0,
        TravelStyle.COMFORT: 650.0,
        TravelStyle.PREMIUM: 1500.0,
    }
    activity_rate = style_activity_rates.get(trip.travel_style, 650.0)
    act_count = max(activities_count, days * 2)
    activities_total = activity_rate * act_count * travellers
    items.append(
        ItemizedCostItem(
            category="Activities & Sightseeing",
            item_name="Entry tickets, guided tours & admission fees",
            rate_description=f"₹{activity_rate:,.0f}/ticket × {act_count} planned activities × {travellers} traveller(s)",
            estimated_inr=activities_total,
            is_dataset_price=False,
            source="estimated_entry_fees",
        )
    )

    # 5. Local transit & transfers
    daily_local_transit = 450.0
    transit_total = daily_local_transit * days * travellers
    items.append(
        ItemizedCostItem(
            category="Local Transit",
            item_name="Local metro, cabs & airport transfers",
            rate_description=f"₹{daily_local_transit:,.0f}/day × {days} days × {travellers} traveller(s)",
            estimated_inr=transit_total,
            is_dataset_price=False,
            source="estimated_local_transit",
        )
    )

    # 6. Miscellaneous & contingency buffer (5% of subtotal)
    subtotal = flight_total + hotel_total + food_total + activities_total + transit_total
    buffer_total = round(subtotal * 0.06, 2)
    items.append(
        ItemizedCostItem(
            category="Buffer & Contingency",
            item_name="Emergency buffer, visa, tips & incidental expenses",
            rate_description="6% of estimated trip subtotal",
            estimated_inr=buffer_total,
            is_dataset_price=False,
            source="contingency_calculation",
        )
    )

    total_estimated = round(subtotal + buffer_total, 2)
    diff = round(trip.budget_inr - total_estimated, 2)
    is_within = diff >= 0

    if is_within:
        status = "within_budget"
        warning = None
        adjustment_tip = (
            f"Estimated trip expenses (₹{total_estimated:,.0f}) are comfortably within "
            f"your budget allocation of ₹{trip.budget_inr:,.0f} (₹{diff:,.0f} surplus)."
        )
    else:
        status = "exceeds_budget"
        overage = abs(diff)
        warning = (
            f"Estimated itemized trip cost (₹{total_estimated:,.0f}) exceeds your budget ceiling of "
            f"₹{trip.budget_inr:,.0f} by ₹{overage:,.0f}."
        )
        # Construct helpful, practical tips
        night_cost = hotel_total / nights
        saved_nights = min(max(1, int(overage / (night_cost + (daily_food * travellers)))), nights - 1) if nights > 1 else 0
        tip_parts = []
        if trip.travel_style != TravelStyle.BUDGET:
            tip_parts.append("switch to 'budget' travel style for more affordable stays & meals")
        if saved_nights > 0:
            tip_parts.append(f"reduce trip by {saved_nights} night(s)")
        tip_parts.append(f"increase budget to at least ₹{total_estimated:,.0f}")

        adjustment_tip = (
            f"Budget adjustment suggestions: consider {' or '.join(tip_parts)}."
        )

    return ItineraryCostAnalysis(
        total_estimated_inr=total_estimated,
        budget_ceiling_inr=round(float(trip.budget_inr), 2),
        difference_inr=diff,
        is_within_budget=is_within,
        status=status,
        warning=warning,
        adjustment_tip=adjustment_tip,
        itemized_items=items,
    )
