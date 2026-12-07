"""Comprehensive test suite for dataset integration, tools, and endpoints.

Tests:
1. Flights tool search, ranking by fare and duration, route matching, invalid routes.
2. Hotels tool filtering by city, nightly budget, star rating, sorting, unknown cities.
3. Places tool attraction discovery by category, interests, rating, unknown cities.
4. Weather tool climate normals for domestic and seed cities.
5. Budget tool deterministic calculation.
6. Destinations service integration (domestic + seed cities preserved).
7. FastAPI endpoints: GET /api/health and POST /api/itinerary.
"""

import unittest
from datetime import date
from unittest.mock import patch
from fastapi.testclient import TestClient

from app.core.config import Settings
from app.main import app
from app.services.destinations import available_cities, find_destination, DestinationNotFound
from app.services.data_loader import (
    search_flights_dataset,
    recommend_hotels_dataset,
    find_places_dataset,
    _load_flights_raw,
    _load_hotels_raw,
    _load_places_raw,
)
from app.tools.flights import search_flights
from app.tools.hotels import recommend_hotels
from app.tools.places import find_places
from app.tools.weather import get_climate_normals
from app.tools.budget import plan_budget


class TestDataLoaderAndIntegrity(unittest.TestCase):
    """Test raw dataset loading, schema adherence, and caching."""

    def test_datasets_load_successfully(self):
        flights = _load_flights_raw()
        hotels = _load_hotels_raw()
        places = _load_places_raw()

        self.assertEqual(len(flights), 30)
        self.assertEqual(len(hotels), 40)
        self.assertEqual(len(places), 40)

    def test_flights_schema(self):
        flights = _load_flights_raw()
        for f in flights:
            self.assertIn("flight_id", f)
            self.assertIn("airline", f)
            self.assertIn("from", f)
            self.assertIn("to", f)
            self.assertIn("departure_time", f)
            self.assertIn("arrival_time", f)
            self.assertIn("price", f)
            self.assertIsInstance(f["price"], int)

    def test_hotels_schema(self):
        hotels = _load_hotels_raw()
        for h in hotels:
            self.assertIn("hotel_id", h)
            self.assertIn("name", h)
            self.assertIn("city", h)
            self.assertIn("stars", h)
            self.assertIn("price_per_night", h)
            self.assertIn("amenities", h)
            self.assertIsInstance(h["stars"], int)
            self.assertIsInstance(h["price_per_night"], int)
            self.assertIsInstance(h["amenities"], list)

    def test_places_schema(self):
        places = _load_places_raw()
        for p in places:
            self.assertIn("place_id", p)
            self.assertIn("name", p)
            self.assertIn("city", p)
            self.assertIn("type", p)
            self.assertIn("rating", p)
            self.assertIsInstance(p["rating"], (float, int))


class TestFlightsTool(unittest.TestCase):
    """Test search_flights tool and search_flights_dataset service."""

    def test_search_flights_valid_route(self):
        # Hyderabad -> Delhi has FL0001 (IndiGo, price 2907)
        res = search_flights.invoke({
            "origin_city": "Hyderabad",
            "destination_city": "Delhi",
            "travellers": 2,
        })
        self.assertEqual(res["tool"], "search_flights")
        self.assertFalse(res["is_live"])
        self.assertEqual(res["source"], "flights_dataset")
        self.assertGreaterEqual(res["total_found"], 1)

        flight = res["options"][0]
        self.assertEqual(flight["flight_id"], "FL0001")
        self.assertEqual(flight["airline"], "IndiGo")
        self.assertEqual(flight["from"], "Hyderabad")
        self.assertEqual(flight["to"], "Delhi")
        self.assertEqual(flight["fare_inr_per_person"], 2907)
        self.assertEqual(flight["total_fare_inr"], 5814)  # 2 travellers
        self.assertEqual(flight["duration_hours"], 4.0)

    def test_flights_ranking_by_fare_vs_duration(self):
        # Bangalore -> Delhi has 2 flights:
        # FL0009: 3 hours, price 8603
        # FL0012: 4 hours, price 6913
        by_fare = search_flights.invoke({
            "origin_city": "Bangalore",
            "destination_city": "Delhi",
            "sort_by": "fare",
        })
        self.assertEqual(by_fare["options"][0]["flight_id"], "FL0012")  # cheaper
        self.assertEqual(by_fare["options"][1]["flight_id"], "FL0009")

        by_duration = search_flights.invoke({
            "origin_city": "Bangalore",
            "destination_city": "Delhi",
            "sort_by": "duration",
        })
        self.assertEqual(by_duration["options"][0]["flight_id"], "FL0009")  # faster (3h)
        self.assertEqual(by_duration["options"][1]["flight_id"], "FL0012")  # 4h

    def test_flights_case_insensitivity_and_whitespace(self):
        res = search_flights.invoke({
            "origin_city": "  hyderabad ",
            "destination_city": "DELHI  ",
        })
        self.assertGreaterEqual(res["total_found"], 1)

    def test_flights_same_city_selection_rejected(self):
        # Mumbai -> Mumbai must never return flights
        res = search_flights.invoke({
            "origin_city": "Mumbai",
            "destination_city": "Mumbai",
        })
        self.assertEqual(res["total_found"], 0)
        self.assertEqual(res["options"], [])
        self.assertIn("cannot be the same city", res["note"])

    def test_flights_unavailable_route_mumbai_to_delhi(self):
        # Mumbai -> Delhi is not present in flights.json
        res = search_flights.invoke({
            "origin_city": "Mumbai",
            "destination_city": "Delhi",
        })
        self.assertEqual(res["total_found"], 0)
        self.assertEqual(res["options"], [])
        self.assertIn("No direct flights found", res["note"])

    def test_flights_valid_route_mumbai_to_goa(self):
        # Mumbai -> Goa has FL0024 (SpiceJet, price 3304)
        res = search_flights.invoke({
            "origin_city": "Mumbai",
            "destination_city": "Goa",
        })
        self.assertGreaterEqual(res["total_found"], 1)
        self.assertEqual(res["options"][0]["flight_id"], "FL0024")
        self.assertEqual(res["options"][0]["airline"], "SpiceJet")
        self.assertEqual(res["options"][0]["fare_inr_per_person"], 3304)

    def test_flights_invalid_route(self):
        # Jaipur -> Goa is not in the dataset
        res = search_flights.invoke({
            "origin_city": "Jaipur",
            "destination_city": "Goa",
        })
        self.assertEqual(res["total_found"], 0)
        self.assertEqual(res["options"], [])
        self.assertIn("No direct flights found", res["note"])

    def test_flights_unknown_cities(self):
        res = search_flights.invoke({
            "origin_city": "Atlantis",
            "destination_city": "ElDorado",
        })
        self.assertEqual(res["total_found"], 0)
        self.assertEqual(res["options"], [])


class TestHotelsTool(unittest.TestCase):
    """Test recommend_hotels tool and recommend_hotels_dataset service."""

    def test_recommend_hotels_valid_city(self):
        res = recommend_hotels.invoke({"destination_city": "Delhi"})
        self.assertEqual(res["tool"], "recommend_hotels")
        self.assertFalse(res["is_live"])
        self.assertEqual(res["source"], "hotels_dataset")
        self.assertEqual(res["total_found"], 5)
        for h in res["hotels"]:
            self.assertEqual(h["city"], "Delhi")
            self.assertIn("hotel_id", h)
            self.assertIn("price_per_night_inr", h)
            self.assertIn("amenities", h)

    def test_hotels_budget_check(self):
        # In Delhi, hotels have prices: 2743, 3650, 3897, 4783, 6123
        res = recommend_hotels.invoke({
            "destination_city": "Delhi",
            "nightly_budget_inr": 3700,
        })
        for h in res["hotels"]:
            if h["price_per_night_inr"] <= 3700:
                self.assertTrue(h["within_nightly_budget"])
            else:
                self.assertFalse(h["within_nightly_budget"])

    def test_hotels_filter_by_min_rating(self):
        res = recommend_hotels.invoke({
            "destination_city": "Delhi",
            "min_rating": 5,
        })
        self.assertEqual(res["total_found"], 1)
        self.assertEqual(res["hotels"][0]["name"], "Comfort Suites")
        self.assertEqual(res["hotels"][0]["stars"], 5)

    def test_hotels_sorting(self):
        by_price = recommend_hotels.invoke({
            "destination_city": "Delhi",
            "sort_by": "price_asc",
        })
        prices = [h["price_per_night_inr"] for h in by_price["hotels"]]
        self.assertEqual(prices, sorted(prices))

    def test_hotels_unknown_city(self):
        res = recommend_hotels.invoke({"destination_city": "Atlantis"})
        self.assertEqual(res["total_found"], 0)
        self.assertEqual(res["hotels"], [])


class TestPlacesTool(unittest.TestCase):
    """Test find_places tool and find_places_dataset service."""

    def test_find_places_valid_city(self):
        res = find_places.invoke({"destination_city": "Delhi"})
        self.assertEqual(res["tool"], "find_places")
        self.assertFalse(res["is_live"])
        self.assertEqual(res["source"], "places_dataset")
        self.assertEqual(res["total_found"], 5)

    def test_find_places_category_filter(self):
        # Delhi has:
        # PLC0001 (lake), PLC0002 (temple), PLC0003 (museum), PLC0004 (lake), PLC0005 (lake)
        res = find_places.invoke({
            "destination_city": "Delhi",
            "category": "temple",
        })
        self.assertEqual(res["total_found"], 1)
        self.assertEqual(res["places"][0]["name"], "Beautiful Temple")
        self.assertEqual(res["places"][0]["type"], "temple")

    def test_find_places_interests_matching(self):
        res = find_places.invoke({
            "destination_city": "Delhi",
            "interests": "museum, lake",
        })
        self.assertEqual(res["total_found"], 4)
        types = {p["type"] for p in res["places"]}
        self.assertEqual(types, {"lake", "museum"})

    def test_find_places_rating_filter(self):
        res = find_places.invoke({
            "destination_city": "Delhi",
            "min_rating": 4.5,
        })
        self.assertEqual(res["total_found"], 2)  # 4.6 and 4.5
        for p in res["places"]:
            self.assertGreaterEqual(p["rating"], 4.5)

    def test_find_places_unknown_city(self):
        res = find_places.invoke({"destination_city": "Atlantis"})
        self.assertEqual(res["total_found"], 0)
        self.assertEqual(res["places"], [])


class TestDestinationsAndOtherTools(unittest.TestCase):
    """Test destinations lookup service, weather tool, and budget tool."""

    def test_seed_destinations_preserved(self):
        kyoto = find_destination("Kyoto")
        self.assertEqual(kyoto["city"], "Kyoto")
        self.assertEqual(kyoto["country"], "Japan")

    def test_domestic_destinations_available(self):
        delhi = find_destination("Delhi")
        self.assertEqual(delhi["city"], "Delhi")
        self.assertEqual(delhi["country"], "India")
        self.assertGreaterEqual(len(delhi["highlights"]), 1)
        self.assertGreaterEqual(len(delhi["hotels"]), 1)

    def test_unknown_destination_raises_404(self):
        with self.assertRaises(DestinationNotFound) as ctx:
            find_destination("Atlantis")
        self.assertEqual(ctx.exception.status_code, 404)
        self.assertIn("Atlantis", str(ctx.exception))

    def test_weather_climate_normals(self):
        res_delhi = get_climate_normals.invoke({"destination_city": "Delhi"})
        self.assertEqual(res_delhi["destination"], "Delhi")
        self.assertEqual(res_delhi["typical_high_c"], 32)
        self.assertEqual(res_delhi["typical_low_c"], 18)

        res_kyoto = get_climate_normals.invoke({"destination_city": "Kyoto"})
        self.assertEqual(res_kyoto["destination"], "Kyoto")
        self.assertEqual(res_kyoto["typical_high_c"], 23)

    def test_budget_planner(self):
        res = plan_budget.invoke({
            "total_budget_inr": 100000,
            "travellers": 2,
            "nights": 4,
        })
        self.assertEqual(res["tool"], "plan_budget")
        b = res["budget"]
        self.assertEqual(b["total_inr"], 100000)
        self.assertEqual(b["per_person_inr"], 50000)
        self.assertEqual(b["per_day_inr"], 25000)
        self.assertEqual(len(b["lines"]), 5)


class TestApiEndpoints(unittest.TestCase):
    """Test GET /api/health and POST /api/itinerary via FastAPI TestClient."""

    def setUp(self):
        self.settings_patcher = patch(
            "app.api.routes_itinerary.get_settings",
            return_value=Settings(google_api_key=None, openai_api_key=None),
        )
        self.health_settings_patcher = patch(
            "app.api.routes_health.get_settings",
            return_value=Settings(google_api_key=None, openai_api_key=None),
        )
        self.settings_patcher.start()
        self.health_settings_patcher.start()
        self.client = TestClient(app)

    def tearDown(self):
        self.settings_patcher.stop()
        self.health_settings_patcher.stop()

    def test_health_check(self):
        response = self.client.get("/api/health")
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertIn("service", data)
        self.assertIn("version", data)
        self.assertIn("planning_mode", data)

    def test_itinerary_domestic_city(self):
        payload = {
            "source_city": "Mumbai",
            "destination": "Delhi",
            "start_date": "2026-12-01",
            "end_date": "2026-12-05",
            "travellers": 2,
            "budget_inr": 80000,
            "preferences": ["lake", "temple"],
            "pace": "balanced",
            "travel_style": "comfort",
        }
        response = self.client.post("/api/itinerary", json=payload)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["destination"], "Delhi")
        self.assertEqual(data["nights"], 4)
        self.assertEqual(len(data["days"]), 5)  # 4 nights = 5 calendar days
        self.assertIn("budget", data)
        self.assertEqual(data["budget"]["total_inr"], 80000)
        self.assertEqual(data["source"], "rule_based_sample")  # without OpenAI key

    def test_itinerary_seed_city(self):
        payload = {
            "source_city": "Mumbai",
            "destination": "Kyoto",
            "start_date": "2026-04-10",
            "end_date": "2026-04-15",
            "travellers": 1,
            "budget_inr": 150000,
            "preferences": ["culture"],
            "pace": "relaxed",
            "travel_style": "comfort",
        }
        response = self.client.post("/api/itinerary", json=payload)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["destination"], "Kyoto")
        self.assertEqual(data["nights"], 5)
        self.assertEqual(len(data["days"]), 6)

    def test_itinerary_unknown_city_returns_404(self):
        payload = {
            "source_city": "Mumbai",
            "destination": "UnknownCityXYZ",
            "start_date": "2026-12-01",
            "end_date": "2026-12-05",
            "travellers": 1,
            "budget_inr": 50000,
        }
        response = self.client.post("/api/itinerary", json=payload)
        self.assertEqual(response.status_code, 404)
        err = response.json()["error"]
        self.assertEqual(err["code"], "destination_not_found")
        self.assertIn("available_destinations", err["details"])

    def test_itinerary_validation_error_returns_422(self):
        # Invalid date: end_date before start_date
        payload = {
            "source_city": "Mumbai",
            "destination": "Delhi",
            "start_date": "2026-12-05",
            "end_date": "2026-12-01",
            "travellers": 1,
            "budget_inr": 50000,
        }
        response = self.client.post("/api/itinerary", json=payload)
        self.assertEqual(response.status_code, 422)


if __name__ == "__main__":
    unittest.main()

