"""High-performance cached loader and query engine for project datasets.

Loads and indexes:
- ``backend/data/flights.json``
- ``backend/data/hotels.json``
- ``backend/data/places.json``

All datasets are loaded once using ``@lru_cache`` and indexed for O(1) route,
city, and category queries. Never invents data or live availability.
"""

from __future__ import annotations

import json
from datetime import datetime
from functools import lru_cache
from pathlib import Path
from typing import Any

def _resolve_data_dir() -> Path:
    """Resolve data directory regardless of whether CWD is backend/ or repo root."""
    candidate = Path(__file__).resolve().parents[2] / "data"
    if candidate.exists() and (candidate / "flights.json").exists():
        return candidate
    candidate_sub = Path(__file__).resolve().parents[2] / "backend" / "data"
    if candidate_sub.exists() and (candidate_sub / "flights.json").exists():
        return candidate_sub
    cwd_data = Path.cwd() / "data"
    if cwd_data.exists() and (cwd_data / "flights.json").exists():
        return cwd_data
    cwd_backend_data = Path.cwd() / "backend" / "data"
    if cwd_backend_data.exists() and (cwd_backend_data / "flights.json").exists():
        return cwd_backend_data
    return candidate


DATA_DIR = _resolve_data_dir()
FLIGHTS_FILE = DATA_DIR / "flights.json"
HOTELS_FILE = DATA_DIR / "hotels.json"
PLACES_FILE = DATA_DIR / "places.json"


# Category synonyms for robust attraction discovery
CATEGORY_SYNONYMS: dict[str, str] = {
    "forts": "fort",
    "fortress": "fort",
    "castle": "fort",
    "museums": "museum",
    "gallery": "museum",
    "galleries": "museum",
    "lakes": "lake",
    "water": "lake",
    "beaches": "beach",
    "coast": "beach",
    "parks": "park",
    "gardens": "park",
    "garden": "park",
    "nature": "park",
    "temples": "temple",
    "shrine": "temple",
    "shrines": "temple",
    "markets": "market",
    "bazaar": "market",
    "shopping": "market",
    "monuments": "monument",
    "monument": "monument",
}


def _parse_duration(dep_iso: str | None, arr_iso: str | None) -> tuple[int, float, str]:
    """Calculate flight duration in minutes and formatted string."""
    if not dep_iso or not arr_iso:
        return 0, 0.0, "0h 0m"
    try:
        dep = datetime.fromisoformat(dep_iso)
        arr = datetime.fromisoformat(arr_iso)
        diff_mins = int((arr - dep).total_seconds() / 60)
        if diff_mins < 0:
            diff_mins += 24 * 60  # wrapped next day
        hours = round(diff_mins / 60, 1)
        h = diff_mins // 60
        m = diff_mins % 60
        return diff_mins, hours, f"{h}h {m}m"
    except Exception:
        return 0, 0.0, "0h 0m"


# ---------------------------------------------------------------------------
# Raw loading with lru_cache
# ---------------------------------------------------------------------------


@lru_cache(maxsize=1)
def _load_flights_raw() -> list[dict[str, Any]]:
    if not FLIGHTS_FILE.exists():
        raise FileNotFoundError(f"Flights dataset not found at {FLIGHTS_FILE}")
    with open(FLIGHTS_FILE, "r", encoding="utf-8") as f:
        data = json.load(f)
    if not isinstance(data, list):
        raise ValueError("flights.json must contain a list of records")
    return data


@lru_cache(maxsize=1)
def _load_hotels_raw() -> list[dict[str, Any]]:
    if not HOTELS_FILE.exists():
        raise FileNotFoundError(f"Hotels dataset not found at {HOTELS_FILE}")
    with open(HOTELS_FILE, "r", encoding="utf-8") as f:
        data = json.load(f)
    if not isinstance(data, list):
        raise ValueError("hotels.json must contain a list of records")
    return data


@lru_cache(maxsize=1)
def _load_places_raw() -> list[dict[str, Any]]:
    if not PLACES_FILE.exists():
        raise FileNotFoundError(f"Places dataset not found at {PLACES_FILE}")
    with open(PLACES_FILE, "r", encoding="utf-8") as f:
        data = json.load(f)
    if not isinstance(data, list):
        raise ValueError("places.json must contain a list of records")
    return data


# ---------------------------------------------------------------------------
# Pre-indexed dataset lookups
# ---------------------------------------------------------------------------


@lru_cache(maxsize=1)
def _index_flights() -> tuple[dict[tuple[str, str], list[dict[str, Any]]], list[dict[str, Any]]]:
    """Index flights by (origin_clean, destination_clean)."""
    raw_list = _load_flights_raw()
    by_route: dict[tuple[str, str], list[dict[str, Any]]] = {}
    normalized: list[dict[str, Any]] = []

    for item in raw_list:
        origin = str(item.get("from", "")).strip()
        dest = str(item.get("to", "")).strip()
        if not origin or not dest:
            continue

        dep_time = item.get("departure_time")
        arr_time = item.get("arrival_time")
        dur_mins, dur_hours, dur_fmt = _parse_duration(dep_time, arr_time)
        price = int(item.get("price", 0))

        record = {
            "flight_id": str(item.get("flight_id", "")),
            "airline": str(item.get("airline", "Unknown Airline")),
            "from": origin,
            "to": dest,
            "departure_time": dep_time,
            "arrival_time": arr_time,
            "price": price,
            "duration_minutes": dur_mins,
            "duration_hours": dur_hours,
            "duration_formatted": dur_fmt,
            "stops": 0,
        }
        normalized.append(record)
        key = (origin.casefold(), dest.casefold())
        by_route.setdefault(key, []).append(record)

    return by_route, normalized


@lru_cache(maxsize=1)
def _index_hotels() -> tuple[dict[str, list[dict[str, Any]]], list[dict[str, Any]]]:
    """Index hotels by city_clean."""
    raw_list = _load_hotels_raw()
    by_city: dict[str, list[dict[str, Any]]] = {}
    normalized: list[dict[str, Any]] = []

    for item in raw_list:
        city = str(item.get("city", "")).strip()
        if not city:
            continue

        record = {
            "hotel_id": str(item.get("hotel_id", "")),
            "name": str(item.get("name", "Unnamed Hotel")),
            "city": city,
            "stars": int(item.get("stars", 0)),
            "price_per_night": int(item.get("price_per_night", 0)),
            "amenities": list(item.get("amenities", [])),
        }
        normalized.append(record)
        by_city.setdefault(city.casefold(), []).append(record)

    return by_city, normalized


@lru_cache(maxsize=1)
def _index_places() -> tuple[dict[str, list[dict[str, Any]]], list[dict[str, Any]]]:
    """Index places by city_clean."""
    raw_list = _load_places_raw()
    by_city: dict[str, list[dict[str, Any]]] = {}
    normalized: list[dict[str, Any]] = []

    for item in raw_list:
        city = str(item.get("city", "")).strip()
        if not city:
            continue

        record = {
            "place_id": str(item.get("place_id", "")),
            "name": str(item.get("name", "Unnamed Place")),
            "city": city,
            "type": str(item.get("type", "attraction")).strip().lower(),
            "rating": float(item.get("rating", 0.0)),
        }
        normalized.append(record)
        by_city.setdefault(city.casefold(), []).append(record)

    return by_city, normalized


# ---------------------------------------------------------------------------
# Public Query Functions
# ---------------------------------------------------------------------------


def search_flights_dataset(
    origin: str,
    destination: str,
    travellers: int = 1,
    sort_by: str = "fare",
) -> dict[str, Any]:
    """Search actual flights by route and rank by fare or duration.

    Args:
        origin: City the traveller departs from.
        destination: Destination city to fly to.
        travellers: Number of travellers.
        sort_by: 'fare' (default, cheapest first), 'duration' (shortest first),
                 or 'departure' (earliest departure first).
    """
    by_route, _ = _index_flights()
    norm_origin = origin.strip()
    norm_dest = destination.strip()
    key = (norm_origin.casefold(), norm_dest.casefold())

    matching = by_route.get(key, [])
    safe_travellers = max(1, int(travellers))

    # Format options for output
    options: list[dict[str, Any]] = []
    for f in matching:
        fare = f["price"]
        options.append(
            {
                "flight_id": f["flight_id"],
                "airline": f["airline"],
                "from": f["from"],
                "to": f["to"],
                "departure_time": f["departure_time"],
                "arrival_time": f["arrival_time"],
                "duration_hours": f["duration_hours"],
                "duration_formatted": f["duration_formatted"],
                "duration_minutes": f["duration_minutes"],
                "fare_inr_per_person": fare,
                "total_fare_inr": fare * safe_travellers,
                "stops": f["stops"],
            }
        )

    # Ranking
    sort_key = (sort_by or "fare").strip().lower()
    if sort_key in ("duration", "fastest", "time"):
        options.sort(key=lambda x: (x["duration_minutes"], x["fare_inr_per_person"]))
        ranked_by = "duration"
    elif sort_key in ("departure", "departure_time", "earliest"):
        options.sort(key=lambda x: str(x.get("departure_time", "")))
        ranked_by = "departure_time"
    else:  # default fare / price
        options.sort(key=lambda x: (x["fare_inr_per_person"], x["duration_minutes"]))
        ranked_by = "fare"

    if norm_origin.casefold() == norm_dest.casefold():
        note = (
            f"Origin and destination cannot be the same city ({norm_origin}). "
            "Commercial flights are not operated within the same city."
        )
    elif options:
        note = (
            f"Found {len(options)} flight(s) in dataset for {norm_origin} -> {norm_dest}. "
            "Static dataset results from flights.json. Not live availability, booking, or live quote."
        )
    else:
        note = (
            f"No direct flights found in dataset for route {norm_origin} -> {norm_dest}. "
            "Never invent flight availability. Consider connecting via major hubs."
        )

    return {
        "tool": "search_flights",
        "is_live": False,
        "source": "flights_dataset",
        "note": note,
        "origin": norm_origin,
        "destination": norm_dest,
        "travellers": safe_travellers,
        "ranked_by": ranked_by,
        "total_found": len(options),
        "options": options,
    }


def recommend_hotels_dataset(
    destination_city: str,
    nightly_budget_inr: float = 0,
    min_rating: float = 0,
    sort_by: str = "recommended",
) -> dict[str, Any]:
    """Filter and rank hotels for a city from hotels.json.

    Args:
        destination_city: City to search hotels in.
        nightly_budget_inr: Optional max budget per night in INR.
        min_rating: Optional minimum star rating (e.g. 3, 4, 5).
        sort_by: 'recommended' (budget fit + stars), 'price_asc', 'price_desc', 'rating'.
    """
    by_city, _ = _index_hotels()
    city_clean = destination_city.strip()
    matching = by_city.get(city_clean.casefold(), [])

    budget = float(nightly_budget_inr) if nightly_budget_inr > 0 else None
    min_stars = float(min_rating) if min_rating > 0 else None

    results: list[dict[str, Any]] = []
    for h in matching:
        stars = h["stars"]
        price = h["price_per_night"]

        # Filter by min_rating if requested
        if min_stars is not None and stars < min_stars:
            continue

        within_budget = (price <= budget) if budget is not None else None

        results.append(
            {
                "hotel_id": h["hotel_id"],
                "name": h["name"],
                "city": h["city"],
                "stars": stars,
                "rating": stars,
                "price_per_night_inr": price,
                "amenities": h["amenities"],
                "within_nightly_budget": within_budget,
            }
        )

    # Ranking
    sort_key = (sort_by or "recommended").strip().lower()
    if sort_key in ("price_asc", "price", "cheapest"):
        results.sort(key=lambda x: (x["price_per_night_inr"], -x["stars"]))
    elif sort_key in ("price_desc", "expensive"):
        results.sort(key=lambda x: (-x["price_per_night_inr"], -x["stars"]))
    elif sort_key in ("rating", "stars", "highest_rated"):
        results.sort(key=lambda x: (-x["stars"], x["price_per_night_inr"]))
    else:  # recommended
        results.sort(
            key=lambda x: (
                0 if x["within_nightly_budget"] is True else (1 if x["within_nightly_budget"] is None else 2),
                -x["stars"],
                x["price_per_night_inr"],
            )
        )

    note = (
        f"Found {len(results)} hotel(s) in {city_clean}. "
        "Static dataset results from hotels.json. No live availability or booking."
        if results
        else (
            f"No hotels matching criteria found in dataset for {city_clean}. "
            "Never invent hotel rates or availability."
        )
    )

    return {
        "tool": "recommend_hotels",
        "is_live": False,
        "source": "hotels_dataset",
        "note": note,
        "destination": city_clean,
        "nightly_budget_inr": budget,
        "min_rating": min_stars,
        "total_found": len(results),
        "hotels": results,
    }


def find_places_dataset(
    destination_city: str,
    interests: str = "",
    min_rating: float = 0.0,
    category: str = "",
) -> dict[str, Any]:
    """Find attractions in destination_city from places.json by category and rating.

    Args:
        destination_city: City to search places in.
        interests: Optional comma-separated interest tags or categories.
        min_rating: Optional minimum rating (e.g. 4.0).
        category: Optional specific category filter (e.g. 'museum', 'fort').
    """
    by_city, _ = _index_places()
    city_clean = destination_city.strip()
    matching = by_city.get(city_clean.casefold(), [])

    # Normalize category / interests filter
    requested_tags: list[str] = []
    if category.strip():
        cat_norm = category.strip().lower()
        requested_tags.append(CATEGORY_SYNONYMS.get(cat_norm, cat_norm))

    if interests.strip():
        for item in interests.split(","):
            raw_tag = item.strip().lower()
            if raw_tag:
                normalized_tag = CATEGORY_SYNONYMS.get(raw_tag, raw_tag)
                if normalized_tag not in requested_tags:
                    requested_tags.append(normalized_tag)

    min_rate = float(min_rating) if min_rating > 0.0 else 0.0

    filtered: list[dict[str, Any]] = []
    for p in matching:
        p_type = p["type"]
        p_rating = p["rating"]

        if min_rate > 0.0 and p_rating < min_rate:
            continue

        if requested_tags:
            # Check if place type matches any of the requested tags or synonyms
            type_match = any(
                tag == p_type or tag in p_type or p_type in tag
                for tag in requested_tags
            )
            if not type_match:
                continue

        filtered.append(
            {
                "place_id": p["place_id"],
                "name": p["name"],
                "city": p["city"],
                "type": p_type,
                "category": p_type,
                "rating": p_rating,
            }
        )

    # Sort by rating desc, then name asc
    filtered.sort(key=lambda x: (-x["rating"], x["name"]))

    highlights = [
        {"name": p["name"], "category": p["type"], "rating": p["rating"]}
        for p in filtered
    ]

    note = (
        f"Found {len(filtered)} attraction(s) in {city_clean}. "
        "Static dataset results from places.json. Verify opening hours and tickets before visiting."
        if filtered
        else (
            f"No attractions matching criteria found in dataset for {city_clean}. "
            "Never invent attractions or ratings."
        )
    )

    return {
        "tool": "find_places",
        "is_live": False,
        "source": "places_dataset",
        "note": note,
        "destination": city_clean,
        "requested_interests": requested_tags,
        "min_rating": min_rate if min_rate > 0.0 else None,
        "total_found": len(filtered),
        "places": filtered,
        "highlights": highlights,
    }


# ---------------------------------------------------------------------------
# Metadata and helpers
# ---------------------------------------------------------------------------


def get_available_routes() -> list[dict[str, str]]:
    """Return all unique direct flight routes available in flights.json."""
    _, flights = _index_flights()
    seen = set()
    routes = []
    for f in flights:
        pair = (f["from"], f["to"])
        if pair not in seen:
            seen.add(pair)
            routes.append({"origin": f["from"], "destination": f["to"]})
    return sorted(routes, key=lambda x: (x["origin"], x["destination"]))


def get_available_hotel_cities() -> list[str]:
    by_city, _ = _index_hotels()
    return sorted(c.title() for c in by_city.keys())


def get_available_place_cities() -> list[str]:
    by_city, _ = _index_places()
    return sorted(c.title() for c in by_city.keys())


def get_domestic_cities() -> list[str]:
    """Cities present in the Indian domestic travel datasets."""
    hotel_cities = set(_index_hotels()[0].keys())
    place_cities = set(_index_places()[0].keys())
    return sorted(c.title() for c in (hotel_cities | place_cities))

