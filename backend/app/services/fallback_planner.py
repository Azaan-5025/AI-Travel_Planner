"""Rule-based smart planner.

Used when no model key is configured. Builds a realistic, grounded day-by-day plan
from the project's flight, hotel, places and weather datasets with deterministic
cost calculations, pace limits, and calendar validation.

Responses are always flagged with ``source="rule_based_sample"`` and
``is_ai_generated=False`` so the caller can never mistake this for model output.
"""

from __future__ import annotations

from datetime import timedelta
from typing import Any

from app.models.itinerary import (
    Activity,
    AgentTraceStep,
    DayPlan,
    ItineraryDraft,
    ItineraryResponse,
    RecommendedFlight,
    RecommendedHotel,
)
from app.models.trip import TravelPace, TravelStyle, TripRequest
from app.services.budget_service import build_budget, calculate_itemized_cost
from app.services.data_loader import (
    find_places_dataset,
    recommend_hotels_dataset,
    search_flights_dataset,
)
from app.services.itinerary_validator import validate_and_refine_itinerary
from app.services.weather_service import fetch_weather_forecast


def _stay_info(destination: dict, hotels: list[dict[str, Any]]) -> tuple[str, RecommendedHotel | None]:
    if hotels:
        h = hotels[0]
        nightly = float(h.get("price_per_night_inr", h.get("price_per_night", 3500)))
        rec = RecommendedHotel(
            name=h["name"],
            stars=h.get("stars", 3),
            area=h.get("area") or h.get("city"),
            price_per_night_inr=nightly,
            total_stay_inr=nightly,
            amenities=list(h.get("amenities", [])),
            source="hotels_dataset",
        )
        return h["name"], rec

    hotels_seed = destination.get("hotels") or []
    if hotels_seed:
        hotel = hotels_seed[0]
        area = hotel.get("area")
        name = hotel["name"]
        rec = RecommendedHotel(
            name=name,
            stars=4,
            area=area,
            price_per_night_inr=float(hotel.get("price_per_night_inr", 6000)),
            total_stay_inr=float(hotel.get("price_per_night_inr", 6000)),
            amenities=["WiFi", "Breakfast"],
            source="destinations_seed",
        )
        return (f"{name} ({area})" if area else name), rec

    return "a hotel in the city centre", None


def build_rule_based_itinerary(
    trip: TripRequest, destination: dict
) -> ItineraryResponse:
    """Create a clearly-labelled, grounded, and validated itinerary."""
    city = destination["city"]
    nights = trip.nights
    travellers = trip.travellers
    budget = build_budget(trip.budget_inr, travellers, nights)

    # 1. Look up flights, hotels, and places from datasets
    flight_res = search_flights_dataset(trip.source_city, trip.destination)
    flight_options = flight_res.get("options", [])
    selected_flight = flight_options[0] if flight_options else None
    rec_flight: RecommendedFlight | None = None
    if selected_flight:
        fare = float(selected_flight.get("fare_inr_per_person", selected_flight.get("price", 0)))
        dur_fmt = selected_flight.get("duration_formatted", "Direct")
        rec_flight = RecommendedFlight(
            airline=selected_flight.get("airline", "Airline"),
            flight_id=selected_flight.get("flight_id", "Flight"),
            route=f"{trip.source_city} → {trip.destination}",
            departure_time=selected_flight.get("departure_time"),
            arrival_time=selected_flight.get("arrival_time"),
            duration=dur_fmt,
            price_per_person_inr=fare * 2,
            total_fare_inr=fare * 2 * travellers,
            source="flights_dataset",
        )
    elif destination.get("flight"):
        df = destination["flight"]
        base_fare = float(df.get("base_fare_inr", df.get("baseFare", 4500)))
        dur_h = float(df.get("hours", 2.5))
        rec_flight = RecommendedFlight(
            airline="Air India",
            flight_id="AI-801",
            route=f"{trip.source_city} → {trip.destination}",
            departure_time="09:30",
            arrival_time="12:00",
            duration=f"{dur_h:.1f}h direct",
            price_per_person_inr=base_fare * 2,
            total_fare_inr=base_fare * 2 * travellers,
            source="destinations_seed",
        )

    # Hotels
    hotel_res = recommend_hotels_dataset(destination_city=city)
    hotel_options = hotel_res.get("hotels") or hotel_res.get("results") or []
    stay_name, rec_hotel = _stay_info(destination, hotel_options)
    if rec_hotel:
        rooms = max(1, (travellers + 1) // 2)
        rec_hotel.total_stay_inr = rec_hotel.price_per_night_inr * nights * rooms

    # Weather
    weather = fetch_weather_forecast(city, trip.start_date, trip.end_date)

    # Places based on preferences
    matched_places = []
    for pref in trip.preferences:
        pref_places = find_places_dataset(destination_city=city, category=pref, min_rating=3.5).get("places", [])
        for p in pref_places:
            if p not in matched_places:
                matched_places.append(p)

    general_places = find_places_dataset(destination_city=city, min_rating=4.0).get("places", [])
    for p in general_places:
        if p not in matched_places:
            matched_places.append(p)

    highlights = [p["name"] for p in matched_places[:6]] or list(destination.get("highlights", []))

    # 2. Build initial day plans
    days: list[DayPlan] = []
    place_cursor = 0

    for offset in range(nights + 1):
        current_date = trip.start_date + timedelta(days=offset)
        day_number = offset + 1

        if offset == 0:
            title = f"Arrive in {city}"
            summary = "Arrival day with check-in and an easy evening introduction."
            dep_note = f"Arrival via {selected_flight['airline']} flight." if selected_flight else "Arrival and transfer from airport/station."
            activities = [
                Activity(
                    time="14:00",
                    title=f"Arrive in {city} and check in",
                    notes=f"{dep_note} Suggested stay: {stay_name} (from dataset).",
                    category="stay",
                ),
                Activity(
                    time="17:30",
                    title=f"Orientation walk: {highlights[0] if highlights else 'City Centre'}",
                    notes=f"Gentle walk to acclimatise and explore nearby lanes without fatigue.",
                    category="sightseeing",
                    is_indoor=False,
                ),
                Activity(
                    time="19:30",
                    title="Welcome dinner featuring regional cuisine",
                    notes="Dine at a restaurant near the stay to keep arrival day restful.",
                    category="meal",
                    is_indoor=True,
                ),
            ]
        elif offset == nights:
            title = f"Depart {city}"
            summary = "Checkout and the return journey home."
            activities = [
                Activity(
                    time="08:30",
                    title="Breakfast and a final neighbourhood walk",
                    notes="Pick up local souvenirs or baked goods near the hotel.",
                    category="meal",
                ),
                Activity(
                    time="11:30",
                    title=f"Check out and transfer for return travel to {trip.source_city}",
                    notes="Allow ample buffer for baggage check and transit to transit terminal.",
                    category="transit",
                ),
            ]
        else:
            title = f"Explore {city} · Day {day_number}"
            summary = "Balanced sightseeing tailored to your preferences."

            p1 = matched_places[place_cursor % len(matched_places)]["name"] if matched_places else (highlights[0] if highlights else "City Landmark")
            place_cursor += 1
            p2 = matched_places[place_cursor % len(matched_places)]["name"] if matched_places else (highlights[1] if len(highlights) > 1 else "Historic Quarter")
            place_cursor += 1

            activities = [
                Activity(
                    time="09:00",
                    title=f"Morning visit: {p1}",
                    notes=f"Selected to match your travel interests in {trip.preferences[0] if trip.preferences else 'heritage'}.",
                    category="sightseeing",
                ),
                Activity(
                    time="13:00",
                    title="Authentic local lunch stop",
                    notes="Sample seasonal specialties at a recommended neighbourhood eatery.",
                    category="meal",
                    is_indoor=True,
                ),
                Activity(
                    time="15:30",
                    title=f"Afternoon discovery: {p2}",
                    notes=f"Walk through the area, capturing photos and exploring artisan crafts.",
                    category="sightseeing",
                ),
            ]

            if trip.pace in (TravelPace.BALANCED, TravelPace.PACKED):
                activities.append(
                    Activity(
                        time="19:00",
                        title="Evening dinner and relaxed leisure walk",
                        notes="Unwind over an evening meal and observe nighttime city illumination.",
                        category="meal",
                        is_indoor=True,
                    )
                )

            if trip.pace == TravelPace.PACKED:
                p3 = matched_places[place_cursor % len(matched_places)]["name"] if matched_places else "Scenic Lookout"
                place_cursor += 1
                activities.insert(
                    2,
                    Activity(
                        time="11:30",
                        title=f"Mid-day highlight: {p3}",
                        notes="Added for a packed, high-energy itinerary pace.",
                        category="sightseeing",
                    )
                )

        days.append(
            DayPlan(
                day=day_number,
                date=current_date,
                title=title,
                summary=summary,
                activities=activities,
            )
        )

    # 3. Create Draft and Run Deterministic Validator
    raw_draft = ItineraryDraft(
        title=f"{nights}-Night {trip.travel_style.value.title()} Trip to {city}",
        summary=(
            f"A thoughtfully sequenced {nights}-night itinerary ({nights + 1} days) for {travellers} "
            f"traveller(s) from {trip.source_city} at a {trip.pace.value} pace, emphasizing "
            f"{', '.join(trip.preferences) if trip.preferences else 'general sightseeing'}."
        ),
        highlights=highlights,
        days=days,
        weather_note=weather.get("summary"),
    )

    refined_draft, val_notes = validate_and_refine_itinerary(
        draft=raw_draft,
        trip=trip,
        destination=destination,
        weather_data=weather,
        flight_data=selected_flight,
        hotel_data=hotel_options[0] if hotel_options else None,
    )

    # 4. Itemized Cost Analysis
    cost_analysis = calculate_itemized_cost(
        trip=trip,
        destination=destination,
        flight_data=selected_flight,
        hotel_data=hotel_options[0] if hotel_options else None,
        activities_count=sum(len(d.activities) for d in refined_draft.days),
    )

    preference_text = ", ".join(trip.preferences) if trip.preferences else "general sightseeing"
    notice = (
        "Rule-based sample plan. No AI model was used for this response: GOOGLE_API_KEY "
        "is not configured, so the backend built the days deterministically from the "
        "project's dataset. Prices are planning estimates, not live quotes, and "
        "nothing here is bookable."
    )

    trace = [
        AgentTraceStep(
            step="validate_request",
            status="ok",
            detail=f"{nights} nights · {travellers} traveller(s) · {trip.pace.value} pace",
        ),
        AgentTraceStep(
            step="lookup_destination",
            status="ok",
            detail=f"Matched {city}, {destination.get('country', '')} in dataset",
        ),
        AgentTraceStep(
            step="query_flights_dataset",
            status="ok" if selected_flight else "no_direct_route",
            detail=(
                f"{selected_flight['airline']} ({selected_flight['flight_id']}) fare ₹{selected_flight.get('fare_inr_per_person', selected_flight.get('price', 0))}"
                if selected_flight
                else "No direct flight record in flights.json; using baseline"
            ),
        ),
        AgentTraceStep(
            step="query_hotels_dataset",
            status="ok" if hotel_options else "baseline",
            detail=f"Matched stay: {stay_name}" if hotel_options else "Using seed hotel",
        ),
        AgentTraceStep(
            step="query_weather_service",
            status="live" if weather.get("is_live") else "climate_norm",
            detail=weather.get("label", "Weather profile loaded"),
        ),
        AgentTraceStep(
            step="deterministic_validator",
            status="ok",
            detail=f"Validated {len(refined_draft.days)} days, chronological order, non-overlapping times and pace",
        ),
    ]

    return ItineraryResponse(
        source="rule_based_sample",
        is_ai_generated=False,
        generated_by="Wayfarer rule-based sample planner (grounded dataset engine)",
        notice=notice,
        source_city=trip.source_city,
        destination=city,
        start_date=trip.start_date,
        end_date=trip.end_date,
        nights=nights,
        travellers=travellers,
        title=refined_draft.title,
        summary=refined_draft.summary,
        highlights=refined_draft.highlights,
        days=refined_draft.days,
        budget=budget,
        weather_note=refined_draft.weather_note,
        agent_trace=trace,
        cost_analysis=cost_analysis,
        recommended_flight=rec_flight,
        recommended_hotel=rec_hotel,
        validation_notes=val_notes,
    )
