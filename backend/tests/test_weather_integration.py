"""Comprehensive unit and integration tests for Open-Meteo weather service and endpoint."""

from datetime import date, timedelta
import unittest
from unittest.mock import MagicMock, patch

from fastapi.testclient import TestClient
import httpx

from app.main import app
from app.services.destinations import DestinationNotFound
from app.services.weather_service import (
    KNOWN_COORDINATES,
    _generate_packing_tips,
    fetch_weather_forecast,
    get_coordinates,
    get_wmo_description,
)
from app.tools.weather import get_climate_normals


class TestWeatherService(unittest.TestCase):
    """Test core weather fetching, parsing, geocoding and fallback logic."""

    def test_coordinates_registry(self):
        delhi_coords = get_coordinates("Delhi")
        self.assertIsNotNone(delhi_coords)
        self.assertAlmostEqual(delhi_coords[0], 28.6139, places=2)
        self.assertAlmostEqual(delhi_coords[1], 77.2090, places=2)

        kyoto_coords = get_coordinates("kyoto")
        self.assertIsNotNone(kyoto_coords)
        self.assertAlmostEqual(kyoto_coords[0], 35.0116, places=2)

    def test_wmo_descriptions(self):
        desc, is_adverse = get_wmo_description(0)
        self.assertEqual(desc, "Clear sky")
        self.assertFalse(is_adverse)

        desc, is_adverse = get_wmo_description(63)
        self.assertEqual(desc, "Moderate rain")
        self.assertTrue(is_adverse)

        desc, is_adverse = get_wmo_description(95)
        self.assertEqual(desc, "Thunderstorm")
        self.assertTrue(is_adverse)

    def test_packing_tips_logic(self):
        warm_dry = _generate_packing_tips(32, 22, False)
        self.assertTrue(any("Lightweight" in tip or "breathable" in tip.lower() for tip in warm_dry))
        self.assertFalse(any("umbrella" in tip.lower() for tip in warm_dry))

        cool_rainy = _generate_packing_tips(15, 8, True)
        self.assertTrue(any("umbrella" in tip.lower() or "water-resistant" in tip.lower() for tip in cool_rainy))
        self.assertTrue(any("fleece" in tip.lower() or "jacket" in tip.lower() for tip in cool_rainy))

    @patch("httpx.Client.get")
    def test_mocked_live_open_meteo_forecast(self, mock_get):
        today = date.today()
        dates = [(today + timedelta(days=i)).isoformat() for i in range(3)]
        mock_response = MagicMock()
        mock_response.status_code = 200
        mock_response.json.return_value = {
            "daily": {
                "time": dates,
                "temperature_2m_max": [29.5, 30.1, 27.0],
                "temperature_2m_min": [18.2, 19.0, 17.5],
                "precipitation_probability_max": [10, 65, 20],
                "weather_code": [1, 63, 2],
            }
        }
        mock_get.return_value = mock_response

        res = fetch_weather_forecast(
            city_name="Delhi",
            start_date=dates[0],
            end_date=dates[2],
        )

        self.assertTrue(res["is_live"])
        self.assertEqual(res["source"], "open_meteo_forecast")
        self.assertEqual(res["destination"], "Delhi")
        self.assertEqual(len(res["days"]), 3)
        self.assertEqual(res["days"][1]["condition"], "Moderate rain")
        self.assertTrue(res["days"][1]["is_rainy"])
        self.assertEqual(res["summary_metrics"]["rainy_days_count"], 1)
        self.assertGreater(len(res["packing_suggestions"]), 0)
        self.assertGreater(len(res["itinerary_tips"]), 0)

    def test_dates_outside_16_day_window_returns_climate_normals(self):
        future_start = (date.today() + timedelta(days=40)).isoformat()
        future_end = (date.today() + timedelta(days=44)).isoformat()

        res = fetch_weather_forecast(
            city_name="Kyoto",
            start_date=future_start,
            end_date=future_end,
        )

        self.assertFalse(res["is_live"])
        self.assertFalse(res["is_live_forecast"])
        self.assertEqual(res["source"], "climate_normals_dataset")
        self.assertEqual(res["destination"], "Kyoto")
        self.assertIn("16-day", res["note"])
        self.assertEqual(res["typical_high_c"], 23)
        self.assertEqual(len(res["days"]), 5)

    def test_past_dates_returns_climate_normals(self):
        res = fetch_weather_forecast(
            city_name="Lisbon",
            start_date="2020-01-01",
            end_date="2020-01-05",
        )
        self.assertFalse(res["is_live"])
        self.assertEqual(res["source"], "climate_normals_dataset")
        self.assertIn("Past travel dates", res["note"])

    def test_missing_dates_without_default_to_today(self):
        res = fetch_weather_forecast("Delhi", start_date=None, default_to_today=False)
        self.assertFalse(res["is_live"])
        self.assertEqual(res["destination"], "Delhi")
        self.assertEqual(res["typical_high_c"], 32)
        self.assertEqual(res["typical_low_c"], 18)

    @patch("httpx.Client.get")
    def test_open_meteo_api_error_falls_back_gracefully(self, mock_get):
        mock_response = MagicMock()
        mock_response.status_code = 500
        mock_response.text = "Internal Server Error"
        mock_get.return_value = mock_response

        tomorrow = (date.today() + timedelta(days=1)).isoformat()
        res = fetch_weather_forecast("Goa", start_date=tomorrow)

        self.assertFalse(res["is_live"])
        self.assertEqual(res["source"], "climate_normals_dataset")
        self.assertEqual(res["destination"], "Goa")
        self.assertIn("error", res["note"].lower())

    @patch("httpx.Client.get")
    def test_open_meteo_timeout_falls_back_gracefully(self, mock_get):
        mock_get.side_effect = httpx.ConnectTimeout("Connection timed out")

        tomorrow = (date.today() + timedelta(days=1)).isoformat()
        res = fetch_weather_forecast("Mumbai", start_date=tomorrow)

        self.assertFalse(res["is_live"])
        self.assertEqual(res["source"], "climate_normals_dataset")
        self.assertEqual(res["destination"], "Mumbai")
        self.assertIn("failed", res["note"].lower())

    def test_unknown_destination_raises_exception(self):
        with self.assertRaises(DestinationNotFound):
            fetch_weather_forecast("AtlantisCityUnknown")


class TestWeatherTool(unittest.TestCase):
    """Test LangChain tool interface and backward compatibility."""

    def test_weather_tool_without_dates(self):
        res = get_climate_normals.invoke({"destination_city": "Delhi"})
        self.assertEqual(res["destination"], "Delhi")
        self.assertEqual(res["typical_high_c"], 32)
        self.assertEqual(res["typical_low_c"], 18)
        self.assertFalse(res["is_live"])

    def test_weather_tool_with_future_dates(self):
        future_date = (date.today() + timedelta(days=30)).isoformat()
        res = get_climate_normals.invoke({
            "destination_city": "Lisbon",
            "start_date": future_date,
            "end_date": future_date,
        })
        self.assertEqual(res["destination"], "Lisbon")
        self.assertEqual(res["typical_high_c"], 26)
        self.assertFalse(res["is_live"])
        self.assertIn("16-day", res["note"])


class TestWeatherRoute(unittest.TestCase):
    """Test FastAPI GET /api/weather endpoint."""

    def setUp(self):
        self.client = TestClient(app)

    def test_get_weather_success(self):
        res = self.client.get("/api/weather?destination=Delhi")
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(data["destination"], "Delhi")
        self.assertIn("days", data)
        self.assertIn("packing_suggestions", data)
        self.assertIn("itinerary_tips", data)
        self.assertIn("is_live", data)

    def test_get_weather_with_dates(self):
        future_start = (date.today() + timedelta(days=40)).isoformat()
        future_end = (date.today() + timedelta(days=44)).isoformat()
        res = self.client.get(f"/api/weather?destination=Kyoto&start_date={future_start}&end_date={future_end}")
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(data["destination"], "Kyoto")
        self.assertFalse(data["is_live"])
        self.assertIn("16-day", data["note"])

    def test_get_weather_not_found(self):
        res = self.client.get("/api/weather?destination=NonExistentCityXYZ")
        self.assertEqual(res.status_code, 404)
        data = res.json()
        self.assertEqual(data["error"]["code"], "destination_not_found")


if __name__ == "__main__":
    unittest.main()

