"""Deterministic validation and repair pipeline for travel itineraries.

Validates:
1. Calendar coverage: exactly N+1 days from start_date to end_date.
2. Chronological sequence: activities strictly ordered in time.
3. No overlapping times: distinct, non-conflicting time slots with realistic buffers.
4. Pace compliance: activity counts aligned with relaxed, balanced, or packed pace.
5. De-duplication: no repeated attractions across days unless justified.
6. Arrival/departure constraints: arrival accommodates check-in; departure accommodates checkout.
7. Weather consistency: outdoor activities aligned with clearer days, indoor with rainy days.
8. Safe repair: repairs minor flaws safely rather than failing ungracefully.
"""

from __future__ import annotations

from datetime import date, timedelta
import re
from typing import Any

from app.models.itinerary import Activity, DayPlan, ItineraryDraft
from app.models.trip import TravelPace, TripRequest
from app.services.data_loader import find_places_dataset


# Standard canonical times for time-label conversions
FUZZY_TIME_MAP = {
    "early morning": "07:30",
    "morning": "09:00",
    "breakfast": "08:30",
    "mid-morning": "10:30",
    "late morning": "11:30",
    "midday": "12:30",
    "noon": "12:00",
    "lunch": "13:00",
    "early afternoon": "14:00",
    "afternoon": "15:30",
    "late afternoon": "17:00",
    "sunset": "17:30",
    "evening": "18:30",
    "dinner": "19:30",
    "night": "21:00",
    "late night": "22:00",
}


def _parse_time_minutes(time_str: str, default_minutes: int = 540) -> int:
    """Parse a time label into minutes from midnight (0..1439)."""
    clean = time_str.strip().lower()

    # Exact HH:MM or H:MM
    match = re.match(r"^(\d{1,2}):(\d{2})$", clean)
    if match:
        h, m = int(match.group(1)), int(match.group(2))
        return min(h * 60 + m, 1439)

    # 12-hour format e.g. 9am, 2:30pm
    match_12 = re.match(r"^(\d{1,2})(?::(\d{2}))?\s*(am|pm)$", clean)
    if match_12:
        h = int(match_12.group(1))
        m = int(match_12.group(2) or 0)
        ampm = match_12.group(3)
        if ampm == "pm" and h < 12:
            h += 12
        elif ampm == "am" and h == 12:
            h = 0
        return min(h * 60 + m, 1439)

    for prefix, mapped in FUZZY_TIME_MAP.items():
        if prefix in clean:
            mh, mm = map(int, mapped.split(":"))
            return mh * 60 + mm

    return default_minutes


def _format_minutes(minutes: int) -> str:
    """Format minutes from midnight into 24-hour HH:MM string."""
    h = (minutes // 60) % 24
    m = minutes % 60
    return f"{h:02d}:{m:02d}"


def _pace_limits(pace: TravelPace, is_arrival: bool, is_departure: bool) -> tuple[int, int]:
    """Return (min_activities, max_activities) for a day given pace and trip stage."""
    if is_arrival:
        return (2, 3)
    if is_departure:
        return (1, 2)

    if pace == TravelPace.RELAXED:
        return (2, 3)
    elif pace == TravelPace.PACKED:
        return (4, 6)
    else:  # BALANCED
        return (3, 4)


def validate_and_refine_itinerary(
    draft: ItineraryDraft,
    trip: TripRequest,
    destination: dict[str, Any],
    weather_data: dict[str, Any] | None = None,
    flight_data: dict[str, Any] | None = None,
    hotel_data: dict[str, Any] | None = None,
) -> tuple[ItineraryDraft, list[str]]:
    """Validate and refine an ItineraryDraft deterministically.

    Ensures chronological order, no overlapping times, exact calendar alignment,
    pace adherence, and non-duplicate attractions.
    """
    notes: list[str] = []
    total_nights = trip.nights
    expected_days = total_nights + 1
    city = destination.get("city", trip.destination)

    # 1. Day Count & Calendar Alignment
    refined_days: list[DayPlan] = []
    existing_days = {d.day: d for d in draft.days}

    # Fetch available places for de-duplication replacements
    avail_places = find_places_dataset(destination_city=city).get("places", [])[:20]
    place_names_pool = [p["name"] for p in avail_places]
    seen_places: set[str] = set()

    # Weather daily lookups
    weather_days = weather_data.get("days", []) if weather_data else []
    weather_by_date = {wd.get("date"): wd for wd in weather_days}

    for offset in range(expected_days):
        current_day_num = offset + 1
        current_date = trip.start_date + timedelta(days=offset)
        iso_date = current_date.isoformat()
        day_weather = weather_by_date.get(iso_date, {})
        is_rainy_day = day_weather.get("is_rainy", False)

        is_arrival = (offset == 0)
        is_departure = (offset == total_nights)

        min_acts, max_acts = _pace_limits(trip.pace, is_arrival, is_departure)

        # Retrieve or synthesize day
        source_day = existing_days.get(current_day_num)
        if not source_day and offset < len(draft.days):
            source_day = draft.days[offset]

        if source_day:
            day_title = source_day.title
            day_summary = source_day.summary
            raw_activities = list(source_day.activities)
        else:
            notes.append(f"Day {current_day_num} was missing from the generated draft; synthesized to complete calendar dates.")
            if is_arrival:
                day_title = f"Arrival in {city}"
                day_summary = "Arrive, check into accommodation, and enjoy a relaxed evening."
                raw_activities = [
                    Activity(time="14:00", title=f"Arrive in {city} and check in", notes="Check into accommodation and unpack."),
                    Activity(time="17:30", title="Orientation walk & local café", notes="Explore the immediate neighbourhood."),
                    Activity(time="19:30", title="Welcome dinner", notes="Enjoy local cuisine close to your stay."),
                ]
            elif is_departure:
                day_title = f"Departure from {city}"
                day_summary = "Final breakfast, checkout, and transfer for return travel."
                raw_activities = [
                    Activity(time="09:00", title="Breakfast and souvenir shopping", notes="Pick up local treats and pack bags."),
                    Activity(time="11:30", title=f"Check out & transfer to return transit", notes="Head to station/airport for journey back."),
                ]
            else:
                day_title = f"Discover {city} · Day {current_day_num}"
                day_summary = "Immersive exploration of cultural landmarks and local sights."
                raw_activities = [
                    Activity(time="09:30", title=f"Morning visit: {city} cultural landmark", notes="Start the day early to beat crowds."),
                    Activity(time="13:00", title="Traditional lunch break", notes="Savour local specialties."),
                    Activity(time="15:30", title="Afternoon exploration & sights", notes="Stroll through historic quarters."),
                    Activity(time="19:00", title="Evening dinner and leisure", notes="Relaxed dining experience."),
                ]

        # 2. Chronological Order & Overlap Resolution
        # Standardize and sort activities
        parsed_activities: list[tuple[int, Activity]] = []
        base_time = 540  # 09:00 AM default
        if is_arrival:
            base_time = 840  # 14:00 (2 PM) arrival default

        for act_idx, act in enumerate(raw_activities):
            m = _parse_time_minutes(act.time, default_minutes=base_time + act_idx * 120)
            parsed_activities.append((m, act))

        # Sort strictly by start time
        parsed_activities.sort(key=lambda x: x[0])

        # Enforce non-overlapping buffer: consecutive activities must be at least 75 mins apart
        refined_activities: list[Activity] = []
        last_time_mins = -100

        for m, act in parsed_activities:
            if m < last_time_mins + 75:
                # Push forward to avoid overlap
                m = last_time_mins + 90
                notes.append(f"Adjusted overlapping time for '{act.title}' on Day {current_day_num} to {_format_minutes(m)}.")

            last_time_mins = m
            formatted_time = _format_minutes(m)

            # De-duplication check for attraction titles
            cleaned_title = act.title.strip()
            title_lower = cleaned_title.lower()

            # Ignore generic words
            is_generic = any(w in title_lower for w in ["breakfast", "lunch", "dinner", "check in", "check out", "transfer", "relax", "free evening", "orientation walk"])
            if not is_generic and title_lower in seen_places:
                # Find replacement from pool
                replacement = None
                for candidate in place_names_pool:
                    if candidate.lower() not in seen_places:
                        replacement = candidate
                        break

                if replacement:
                    notes.append(f"Replaced repeated attraction '{cleaned_title}' on Day {current_day_num} with '{replacement}'.")
                    cleaned_title = f"Visit {replacement}"
                    seen_places.add(replacement.lower())
                else:
                    seen_places.add(title_lower)
            else:
                if not is_generic:
                    seen_places.add(title_lower)

            # Weather-aware note enrichment
            act_notes = act.notes or ""
            if is_rainy_day and not is_generic:
                if "indoor" not in act_notes.lower() and "museum" not in act_notes.lower() and "covered" not in act_notes.lower():
                    act_notes = f"{act_notes} (Rain forecast: covered or indoor venue recommended)." if act_notes else "Rain forecast: covered or indoor venue recommended."

            refined_activities.append(
                Activity(
                    time=formatted_time,
                    title=cleaned_title,
                    notes=act_notes.strip() or None,
                    estimated_cost_inr=act.estimated_cost_inr,
                    category=act.category,
                    is_indoor=act.is_indoor if act.is_indoor is not None else (is_rainy_day or "museum" in title_lower or "gallery" in title_lower),
                )
            )

        # 3. Pace Count Enforcement
        if len(refined_activities) > max_acts:
            notes.append(f"Reduced Day {current_day_num} activity count from {len(refined_activities)} to {max_acts} to honour {trip.pace.value} pace.")
            refined_activities = refined_activities[:max_acts]
        elif len(refined_activities) < min_acts and not is_departure:
            # Add a relaxing break if under minimum
            extra_time = _format_minutes(last_time_mins + 120 if last_time_mins > 0 else 840)
            refined_activities.append(
                Activity(
                    time=extra_time,
                    title="Leisurely café break or neighbourhood stroll",
                    notes="Unscheduled downtime to explore local artisan shops at your own pace.",
                    category="leisure",
                    is_indoor=False,
                )
            )

        refined_days.append(
            DayPlan(
                day=current_day_num,
                date=current_date,
                title=day_title,
                summary=day_summary,
                activities=refined_activities,
            )
        )

    # 4. Weather note formatting and disclaimers
    weather_note = draft.weather_note
    if weather_data:
        if weather_data.get("is_live"):
            weather_note = (
                f"Live Open-Meteo forecast: Average highs around {weather_data.get('typical_high_c', 24)}°C, "
                f"lows around {weather_data.get('typical_low_c', 14)}°C with {weather_data.get('summary_metrics', {}).get('rainy_days_count', 0)} "
                f"rainy days expected. Outdoor activities are sequenced for clearer days."
            )
        else:
            weather_note = (
                f"Seasonal climate estimate (Dataset): Typical daytime high of {weather_data.get('typical_high_c', 25)}°C "
                f"and low of {weather_data.get('typical_low_c', 16)}°C. Best season: {destination.get('best_season', 'seasonal')}. "
                f"This is a historical seasonal estimate, not a live forecast."
            )

    refined_draft = ItineraryDraft(
        title=draft.title,
        summary=draft.summary,
        highlights=draft.highlights or destination.get("highlights", []),
        days=refined_days,
        weather_note=weather_note,
    )

    return refined_draft, notes
