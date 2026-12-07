"""Read-only access to destination records, combining destinations.json and dataset cities.

The seed file lives at ``backend/data/destinations.json`` and is preserved as-is.
In addition, destinations present in ``hotels.json`` and ``places.json`` are indexed
so travellers can plan trips to all destinations covered by the actual datasets.
"""

import json
from functools import lru_cache
from pathlib import Path
from typing import Any

from app.core.errors import DestinationNotFound

def _resolve_destinations_file() -> Path:
    """Resolve destinations.json regardless of whether CWD is backend/ or repo root."""
    candidate = Path(__file__).resolve().parents[2] / "data" / "destinations.json"
    if candidate.exists():
        return candidate
    candidate_sub = Path(__file__).resolve().parents[2] / "backend" / "data" / "destinations.json"
    if candidate_sub.exists():
        return candidate_sub
    cwd_data = Path.cwd() / "data" / "destinations.json"
    if cwd_data.exists():
        return cwd_data
    cwd_backend_data = Path.cwd() / "backend" / "data" / "destinations.json"
    if cwd_backend_data.exists():
        return cwd_backend_data
    return candidate


DATA_FILE = _resolve_destinations_file()

# Editorial climate and season metadata for domestic dataset cities
DOMESTIC_METADATA: dict[str, dict[str, Any]] = {
    "delhi": {
        "city": "Delhi",
        "country": "India",
        "aliases": ["delhi", "new delhi", "del"],
        "best_season": "October to March",
        "climate": {
            "high_c": 32,
            "low_c": 18,
            "humidity": 50,
            "summary": "Pleasant sunny winter days and cool evenings; hot summers.",
        },
        "flight": {"hours": 2.5, "base_fare_inr": 4500},
    },
    "mumbai": {
        "city": "Mumbai",
        "country": "India",
        "aliases": ["mumbai", "bombay", "bom"],
        "best_season": "November to February",
        "climate": {
            "high_c": 33,
            "low_c": 24,
            "humidity": 70,
            "summary": "Warm tropical coastal climate with pleasant sea breezes.",
        },
        "flight": {"hours": 2.0, "base_fare_inr": 4200},
    },
    "goa": {
        "city": "Goa",
        "country": "India",
        "aliases": ["goa", "panaji", "goi"],
        "best_season": "November to March",
        "climate": {
            "high_c": 32,
            "low_c": 22,
            "humidity": 72,
            "summary": "Sunny tropical beach weather with warm water and coastal breeze.",
        },
        "flight": {"hours": 1.5, "base_fare_inr": 3800},
    },
    "bangalore": {
        "city": "Bangalore",
        "country": "India",
        "aliases": ["bangalore", "bengaluru", "blr"],
        "best_season": "September to March",
        "climate": {
            "high_c": 28,
            "low_c": 17,
            "humidity": 60,
            "summary": "Moderate, pleasant climate year-round with cool evenings.",
        },
        "flight": {"hours": 1.5, "base_fare_inr": 3600},
    },
    "chennai": {
        "city": "Chennai",
        "country": "India",
        "aliases": ["chennai", "madras", "maa"],
        "best_season": "November to February",
        "climate": {
            "high_c": 34,
            "low_c": 24,
            "humidity": 75,
            "summary": "Warm coastal weather with pleasant sea breeze during winter.",
        },
        "flight": {"hours": 2.0, "base_fare_inr": 3900},
    },
    "hyderabad": {
        "city": "Hyderabad",
        "country": "India",
        "aliases": ["hyderabad", "hyd"],
        "best_season": "October to March",
        "climate": {
            "high_c": 32,
            "low_c": 20,
            "humidity": 55,
            "summary": "Pleasant semi-arid climate with comfortable winter mornings and nights.",
        },
        "flight": {"hours": 1.8, "base_fare_inr": 3700},
    },
    "kolkata": {
        "city": "Kolkata",
        "country": "India",
        "aliases": ["kolkata", "calcutta", "ccu"],
        "best_season": "October to March",
        "climate": {
            "high_c": 31,
            "low_c": 20,
            "humidity": 68,
            "summary": "Mild, pleasant winter weather with rich cultural celebrations.",
        },
        "flight": {"hours": 2.5, "base_fare_inr": 4400},
    },
    "jaipur": {
        "city": "Jaipur",
        "country": "India",
        "aliases": ["jaipur", "jai", "pink city"],
        "best_season": "October to March",
        "climate": {
            "high_c": 31,
            "low_c": 16,
            "humidity": 45,
            "summary": "Dry sunny days with chilly desert winter nights and clear skies.",
        },
        "flight": {"hours": 2.0, "base_fare_inr": 4100},
    },
}


@lru_cache
def _load() -> tuple[dict[str, dict[str, Any]], dict[str, Any]]:
    """Load destinations.json and merge domestic dataset records."""
    if not DATA_FILE.exists():  # pragma: no cover - setup mistake
        raise RuntimeError(f"Seed dataset not found at {DATA_FILE}")

    raw = json.loads(DATA_FILE.read_text(encoding="utf-8"))
    records = list(raw.get("destinations", []))
    index: dict[str, dict[str, Any]] = {}

    for record in records:
        index[record["city"].casefold()] = record
        for alias in record.get("aliases", []):
            index[alias.casefold()] = record

    # Lazy import to avoid circular dependency
    from app.services.data_loader import _index_hotels, _index_places

    hotels_by_city, _ = _index_hotels()
    places_by_city, _ = _index_places()

    all_dataset_cities = set(hotels_by_city.keys()) | set(places_by_city.keys())

    for city_key in all_dataset_cities:
        if city_key not in index:
            # Build destination entry from actual dataset
            meta = DOMESTIC_METADATA.get(
                city_key,
                {
                    "city": city_key.title(),
                    "country": "India",
                    "aliases": [city_key],
                    "best_season": "October to March",
                    "climate": {
                        "high_c": 30,
                        "low_c": 19,
                        "humidity": 60,
                        "summary": "Pleasant seasonal conditions.",
                    },
                    "flight": {"hours": 2.0, "base_fare_inr": 4000},
                },
            )

            city_places = places_by_city.get(city_key, [])
            highlights = [p["name"] for p in city_places] or ["Local city tour"]

            city_hotels = hotels_by_city.get(city_key, [])
            hotels_entry = [
                {
                    "name": h["name"],
                    "area": h["city"],
                    "price_per_night_inr": h["price_per_night"],
                    "stars": h["stars"],
                    "style": "comfort" if h["stars"] >= 3 else "budget",
                }
                for h in city_hotels
            ]

            entry: dict[str, Any] = {
                "city": meta["city"],
                "country": meta["country"],
                "aliases": meta.get("aliases", [city_key]),
                "best_season": meta.get("best_season", "October to March"),
                "climate": meta.get("climate", {}),
                "flight": meta.get("flight", {"hours": 2.0, "base_fare_inr": 4000}),
                "highlights": highlights,
                "hotels": hotels_entry,
            }

            index[city_key] = entry
            for alias in entry.get("aliases", []):
                index[alias.casefold()] = entry

    return index, raw


def list_destinations() -> list[dict[str, Any]]:
    """Unique destination records, in dataset order."""
    index, _ = _load()
    seen: set[str] = set()
    unique: list[dict[str, Any]] = []
    for record in index.values():
        city = record["city"]
        if city not in seen:
            seen.add(city)
            unique.append(record)
    return unique


def available_cities() -> list[str]:
    return sorted(record["city"] for record in list_destinations())


def find_destination(name: str) -> dict[str, Any]:
    """Case-insensitive lookup, raising a clean 404 when unknown."""
    index, _ = _load()
    record = index.get(name.strip().casefold())
    if record is None:
        raise DestinationNotFound(name, available_cities())
    return record


def dataset_meta() -> dict[str, Any]:
    """Dataset name/version/disclaimer shown in health details if needed."""
    _, raw = _load()
    return {
        "name": raw.get("dataset_name", "unknown"),
        "version": raw.get("version"),
        "disclaimer": raw.get("disclaimer"),
    }
