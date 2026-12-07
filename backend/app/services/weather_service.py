"""Open-Meteo Weather Service with Historical Climate Fallback.

Fetches live daily forecasts from the free Open-Meteo API (https://open-meteo.com/)
when travel dates are within the supported 16-day forecast window.

If dates are outside the forecast window or the network request fails,
it falls back to historical climate normals from the project datasets, clearly
labelled as historical seasonal estimates.
"""

from datetime import date, datetime, timedelta
import logging
import time
from typing import Any

import httpx

from app.services.destinations import find_destination

logger = logging.getLogger(__name__)

OPEN_METEO_FORECAST_URL = "https://api.open-meteo.com/v1/forecast"
OPEN_METEO_GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search"

# In-memory cache: {cache_key: (timestamp, data)}
_CACHE: dict[str, tuple[float, dict[str, Any]]] = {}
CACHE_TTL_SECONDS = 900  # 15 minutes

# Predefined coordinates for known destinations
KNOWN_COORDINATES: dict[str, tuple[float, float]] = {
    "kyoto": (35.0116, 135.7681),
    "lisbon": (38.7223, -9.1393),
    "reykjavik": (64.1466, -21.9426),
    "reykjavík": (64.1466, -21.9426),
    "marrakech": (31.6295, -7.9811),
    "queenstown": (-45.0312, 168.6626),
    "bali": (-8.4095, 115.1889),
    "rome": (41.9028, 12.4964),
    "vancouver": (49.2827, -123.1207),
    "delhi": (28.6139, 77.2090),
    "new delhi": (28.6139, 77.2090),
    "mumbai": (19.0760, 72.8777),
    "goa": (15.2993, 74.1240),
    "bangalore": (12.9716, 77.5946),
    "bengaluru": (12.9716, 77.5946),
    "chennai": (13.0827, 80.2707),
    "hyderabad": (17.3850, 78.4867),
    "kolkata": (22.5726, 88.3639),
    "jaipur": (26.9124, 75.7873),
    "agra": (27.1767, 78.0081),
    "varanasi": (25.3176, 82.9739),
    "shimla": (31.1048, 77.1734),
    "manali": (32.2432, 77.1892),
    "srinagar": (34.0837, 74.7973),
    "kochi": (9.9312, 76.2673),
    "udaipur": (24.5854, 73.7125),
    "amritsar": (31.6340, 74.8723),
}

# WMO Weather interpretation codes: code -> (description, is_rainy/adverse)
WMO_CODES: dict[int, tuple[str, bool]] = {
    0: ("Clear sky", False),
    1: ("Mainly clear", False),
    2: ("Partly cloudy", False),
    3: ("Overcast", False),
    45: ("Foggy", False),
    48: ("Depositing rime fog", False),
    51: ("Light drizzle", True),
    53: ("Moderate drizzle", True),
    55: ("Dense drizzle", True),
    56: ("Light freezing drizzle", True),
    57: ("Dense freezing drizzle", True),
    61: ("Slight rain", True),
    63: ("Moderate rain", True),
    65: ("Heavy rain", True),
    66: ("Light freezing rain", True),
    67: ("Heavy freezing rain", True),
    71: ("Slight snow fall", True),
    73: ("Moderate snow fall", True),
    75: ("Heavy snow fall", True),
    77: ("Snow grains", True),
    80: ("Slight rain showers", True),
    81: ("Moderate rain showers", True),
    82: ("Violent rain showers", True),
    85: ("Slight snow showers", True),
    86: ("Heavy snow showers", True),
    95: ("Thunderstorm", True),
    96: ("Thunderstorm with slight hail", True),
    99: ("Thunderstorm with heavy hail", True),
}


def get_coordinates(city_name: str, client: httpx.Client | None = None) -> tuple[float, float] | None:
    """Look up coordinates from static registry or via Open-Meteo geocoding."""
    normalized = city_name.strip().casefold()
    if normalized in KNOWN_COORDINATES:
        return KNOWN_COORDINATES[normalized]

    # Geocoding API lookup
    try:
        should_close = False
        if client is None:
            client = httpx.Client(timeout=4.0)
            should_close = True

        response = client.get(
            OPEN_METEO_GEOCODING_URL,
            params={"name": city_name, "count": 1, "language": "en", "format": "json"},
        )
        if response.status_code == 200:
            data = response.json()
            results = data.get("results")
            if results and len(results) > 0:
                lat = float(results[0]["latitude"])
                lon = float(results[0]["longitude"])
                KNOWN_COORDINATES[normalized] = (lat, lon)
                return (lat, lon)
    except Exception as exc:
        logger.warning("Geocoding lookup failed for %s: %s", city_name, exc)
    finally:
        if should_close and client:
            client.close()

    return None


def get_wmo_description(code: int | None) -> tuple[str, bool]:
    """Return human readable weather condition and boolean indicating adverse/rainy."""
    if code is None:
        return ("Fair", False)
    return WMO_CODES.get(code, (f"Weather code {code}", False))


def _generate_packing_tips(high: float, low: float, has_rain: bool) -> list[str]:
    """Generate deterministic, helpful packing suggestions."""
    tips: list[str] = []
    if high >= 28:
        tips.append("Lightweight breathable clothes, hat and sunglasses")
        tips.append("Reef-safe sunscreen and high SPF protection")
    elif high >= 20:
        tips.append("Comfortable walking layers and breathable daytime clothing")
        tips.append("Light cardigan or denim jacket for breezy hours")
    elif high >= 12:
        tips.append("Warm fleece or mid-layer jacket")
        tips.append("Comfortable walking boots or closed shoes")
    else:
        tips.append("Heavy warm coat, thermal base layers, and gloves/beanie")
        tips.append("Insulated walking footwear")

    if low < 12 and high >= 18:
        tips.append("Evening sweater or wrap for brisk temperatures after sundown")

    if has_rain:
        tips.append("Compact travel umbrella and water-resistant outer jacket")
        tips.append("Quick-dry clothing and waterproof footwear")

    return tips


def _build_climate_fallback(
    destination: dict[str, Any],
    start_date: date | None = None,
    end_date: date | None = None,
    note_prefix: str = "Historical seasonal climate estimate.",
) -> dict[str, Any]:
    """Construct a clean, honest response based on static climate normals."""
    climate = destination.get("climate", {})
    high = climate.get("high_c", 25)
    low = climate.get("low_c", 16)
    humidity = climate.get("humidity", 55)
    summary = climate.get("summary", "Pleasant seasonal conditions.")
    best_season = destination.get("best_season", "Seasonal travel")

    # Generate 5 representative days
    wobble = [-1, 1, 0, 2, -1]
    rain_wobble = [10, 20, 15, 30, 10]
    days: list[dict[str, Any]] = []

    base_date = start_date or date.today()
    num_days = 5
    if start_date and end_date and end_date >= start_date:
        num_days = min((end_date - start_date).days + 1, 10)

    for i in range(num_days):
        d = base_date + timedelta(days=i)
        offset = i % 5
        d_high = round(float(high) + wobble[offset], 1)
        d_low = round(float(low) + wobble[offset], 1)
        rain_prob = rain_wobble[offset]
        days.append({
            "date": d.isoformat(),
            "day_label": d.strftime("%a"),
            "high_c": d_high,
            "low_c": d_low,
            "precipitation_probability": rain_prob,
            "weather_code": 1 if rain_prob < 25 else 2,
            "condition": "Mainly clear" if rain_prob < 25 else "Partly cloudy",
            "is_rainy": rain_prob >= 40,
        })

    has_rain = any(day["is_rainy"] for day in days)
    tips = _generate_packing_tips(float(high), float(low), has_rain)

    itinerary_tips = [
        f"Typical daytime high around {int(high)}°C and evening low around {int(low)}°C.",
        f"Best season for visit: {best_season}.",
        "Indoor cultural sights (museums, galleries) are ideal backup plans if unseasonal rain occurs.",
    ]

    return {
        "tool": "get_climate_normals",
        "destination": destination["city"],
        "country": destination.get("country", "Unknown"),
        "is_live": False,
        "is_live_forecast": False,
        "source": "climate_normals_dataset",
        "label": "Seasonal Climate Estimate",
        "note": f"{note_prefix} (Not a live weather forecast).",
        "best_season": best_season,
        "typical_high_c": high,
        "typical_low_c": low,
        "typical_humidity_percent": humidity,
        "summary": summary,
        "days": days,
        "summary_metrics": {
            "avg_high_c": high,
            "avg_low_c": low,
            "rainy_days_count": sum(1 for d in days if d["is_rainy"]),
            "total_days": len(days),
        },
        "packing_suggestions": tips,
        "itinerary_tips": itinerary_tips,
    }


def fetch_weather_forecast(
    city_name: str,
    start_date: str | date | None = None,
    end_date: str | date | None = None,
    client: httpx.Client | None = None,
    default_to_today: bool = False,
) -> dict[str, Any]:
    """Fetch live weather from Open-Meteo or fall back cleanly to climate normals."""
    destination = find_destination(city_name)
    city = destination["city"]

    # Parse dates if strings
    s_date: date | None = None
    e_date: date | None = None
    if isinstance(start_date, str) and start_date.strip():
        try:
            s_date = datetime.strptime(start_date.strip(), "%Y-%m-%d").date()
        except ValueError:
            s_date = None
    elif isinstance(start_date, date):
        s_date = start_date

    if isinstance(end_date, str) and end_date.strip():
        try:
            e_date = datetime.strptime(end_date.strip(), "%Y-%m-%d").date()
        except ValueError:
            e_date = None
    elif isinstance(end_date, date):
        e_date = end_date

    today = date.today()
    max_forecast_date = today + timedelta(days=16)

    # Check cache
    cache_key = f"{city.casefold()}_{s_date}_{e_date}_{default_to_today}"
    now = time.time()
    if cache_key in _CACHE:
        cached_time, cached_val = _CACHE[cache_key]
        if now - cached_time < CACHE_TTL_SECONDS:
            return cached_val

    # If travel dates are not specified
    if s_date is None:
        if default_to_today:
            s_date = today
            e_date = today + timedelta(days=6)
        else:
            res = _build_climate_fallback(
                destination,
                None,
                None,
                note_prefix="Travel dates not specified. Using historical climate averages from the dataset.",
            )
            _CACHE[cache_key] = (now, res)
            return res

    # If travel dates are in the past
    if s_date < today:
        res = _build_climate_fallback(
            destination,
            s_date,
            e_date,
            note_prefix="Past travel dates are not supported by the live forecast API. Using historical climate averages.",
        )
        _CACHE[cache_key] = (now, res)
        return res

    # If travel dates are strictly outside the 16-day window, use climate fallback
    if s_date > max_forecast_date:
        res = _build_climate_fallback(
            destination,
            s_date,
            e_date,
            note_prefix="Travel dates exceed the 16-day live forecast window. Using historical climate averages from the dataset.",
        )
        _CACHE[cache_key] = (now, res)
        return res

    coords = get_coordinates(city, client=client)
    if not coords:
        res = _build_climate_fallback(
            destination,
            s_date,
            e_date,
            note_prefix="Location coordinates not resolved. Using historical climate averages.",
        )
        _CACHE[cache_key] = (now, res)
        return res

    lat, lon = coords
    params: dict[str, Any] = {
        "latitude": lat,
        "longitude": lon,
        "daily": [
            "temperature_2m_max",
            "temperature_2m_min",
            "precipitation_probability_max",
            "weather_code",
        ],
        "timezone": "auto",
    }

    # Request date range within allowed window
    params["start_date"] = s_date.isoformat()
    if e_date and e_date >= s_date:
        valid_end = min(e_date, max_forecast_date)
        params["end_date"] = valid_end.isoformat()
    else:
        params["end_date"] = min(s_date + timedelta(days=4), max_forecast_date).isoformat()

    should_close = False
    if client is None:
        client = httpx.Client(timeout=5.0)
        should_close = True

    try:
        response = client.get(OPEN_METEO_FORECAST_URL, params=params)
        if response.status_code != 200:
            logger.warning(
                "Open-Meteo returned status %s for %s: %s",
                response.status_code,
                city,
                response.text[:120],
            )
            res = _build_climate_fallback(
                destination,
                s_date,
                e_date,
                note_prefix="Open-Meteo API returned an error. Using historical climate estimates.",
            )
            _CACHE[cache_key] = (now, res)
            return res

        data = response.json()
        daily = data.get("daily", {})
        times = daily.get("time", [])
        highs = daily.get("temperature_2m_max", [])
        lows = daily.get("temperature_2m_min", [])
        precips = daily.get("precipitation_probability_max", [])
        codes = daily.get("weather_code", [])

        if not times or len(times) == 0:
            res = _build_climate_fallback(
                destination,
                s_date,
                e_date,
                note_prefix="No forecast records returned. Using historical climate estimates.",
            )
            _CACHE[cache_key] = (now, res)
            return res

        days: list[dict[str, Any]] = []
        for i, t_str in enumerate(times):
            d_obj = datetime.strptime(t_str, "%Y-%m-%d").date()
            h = float(highs[i]) if i < len(highs) and highs[i] is not None else 20.0
            l = float(lows[i]) if i < len(lows) and lows[i] is not None else 12.0
            p = int(precips[i]) if i < len(precips) and precips[i] is not None else 0
            c = int(codes[i]) if i < len(codes) and codes[i] is not None else 0
            cond_desc, is_adverse = get_wmo_description(c)
            is_rainy = is_adverse or p >= 40

            days.append({
                "date": t_str,
                "day_label": d_obj.strftime("%a"),
                "high_c": round(h, 1),
                "low_c": round(l, 1),
                "precipitation_probability": p,
                "weather_code": c,
                "condition": cond_desc,
                "is_rainy": is_rainy,
            })

        avg_h = round(sum(d["high_c"] for d in days) / len(days), 1)
        avg_l = round(sum(d["low_c"] for d in days) / len(days), 1)
        rainy_count = sum(1 for d in days if d["is_rainy"])
        has_rain = rainy_count > 0

        tips = _generate_packing_tips(avg_h, avg_l, has_rain)

        # Build agent & itinerary tips
        itinerary_tips = []
        rainy_days_labels = [d["day_label"] for d in days if d["is_rainy"]]
        clear_days_labels = [d["day_label"] for d in days if not d["is_rainy"]]

        if clear_days_labels:
            itinerary_tips.append(
                f"Outdoor highlights and walking tours are best scheduled on clearer days ({', '.join(clear_days_labels)})."
            )
        if rainy_days_labels:
            itinerary_tips.append(
                f"Rain or precipitation expected on {', '.join(rainy_days_labels)}: prioritize indoor attractions, museums, and covered markets."
            )
        else:
            itinerary_tips.append("No significant rainfall forecast; conditions are suitable for outdoor sightseeing.")

        summary_text = (
            f"Live forecast indicates average highs around {int(avg_h)}°C and lows of {int(avg_l)}°C "
            f"with {rainy_count} of {len(days)} days showing rain probability."
        )

        res = {
            "tool": "get_climate_normals",
            "destination": city,
            "country": destination.get("country", "Unknown"),
            "is_live": True,
            "is_live_forecast": True,
            "source": "open_meteo_forecast",
            "label": "Live Open-Meteo Forecast",
            "note": "Live weather forecast retrieved from Open-Meteo API.",
            "best_season": destination.get("best_season", "Seasonal"),
            "typical_high_c": avg_h,
            "typical_low_c": avg_l,
            "typical_humidity_percent": destination.get("climate", {}).get("humidity", 50),
            "summary": summary_text,
            "days": days,
            "summary_metrics": {
                "avg_high_c": avg_h,
                "avg_low_c": avg_l,
                "rainy_days_count": rainy_count,
                "total_days": len(days),
            },
            "packing_suggestions": tips,
            "itinerary_tips": itinerary_tips,
        }

        _CACHE[cache_key] = (now, res)
        return res

    except Exception as exc:
        logger.warning("Open-Meteo network request failed for %s: %s", city, exc)
        res = _build_climate_fallback(
            destination,
            s_date,
            e_date,
            note_prefix="Weather network query failed. Using historical seasonal climate estimates.",
        )
        _CACHE[cache_key] = (now, res)
        return res
    finally:
        if should_close and client:
            client.close()
