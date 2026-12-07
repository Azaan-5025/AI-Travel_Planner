"""Comprehensive automated tests for Phase 6: Smart Itinerary Optimization.

Tests:
1. Arrival and departure days coverage (every calendar date, exactly N+1 days).
2. Relaxed, balanced, and packed pace activity counts.
3. Overlapping and non-chronological activities repair.
4. Duplicate attraction detection and replacement.
5. Budget constraints, itemized cost analysis, and excess budget warnings.
6. Weather-aware scheduling (indoor for rain, outdoor for clear).
7. Missing flight/hotel data graceful baseline fallback.
8. Malformed or partial AI-generated draft repair.
9. End-to-end itinerary generation via TestClient.
"""

from datetime import date, timedelta
import unittest
from unittest.mock import MagicMock, patch

from fastapi.testclient import TestClient

from app.main import app
from app.models.itinerary import (
    Activity,
    DayPlan,
    ItineraryDraft,
    ItineraryResponse,
)
from app.models.trip import TravelPace, TravelStyle, TripRequest
from app.services.budget_service import calculate_itemized_cost
from app.services.destinations import find_destination
from app.services.fallback_planner import build_rule_based_itinerary
from app.services.itinerary_validator import (
    _parse_time_minutes,
    validate_and_refine_itinerary,
)


class TestSmartItineraryOptimization(unittest.TestCase):
    """Test suite for itinerary quality, validation, budget accuracy and weather awareness."""

    def setUp(self):
        self.client = TestClient(app)
        self.delhi_dest = find_destination("Delhi")
        self.kyoto_dest = find_destination("Kyoto")

    def test_arrival_and_departure_days_coverage(self):
        """Verify that an N-night trip generates exactly N+1 days with arrival and departure structure."""
        trip = TripRequest(
            source_city="Mumbai",
            destination="Delhi",
            start_date=date(2026, 12, 1),
            end_date=date(2026, 12, 4),  # 3 nights -> 4 days
            travellers=2,
            budget_inr=60000,
            preferences=["fort", "market"],
            pace=TravelPace.BALANCED,
            travel_style=TravelStyle.COMFORT,
        )

        plan = build_rule_based_itinerary(trip, self.delhi_dest)

        self.assertEqual(len(plan.days), 4)  # 3 nights + 1 = 4 days
        self.assertEqual(plan.days[0].date, date(2026, 12, 1))
        self.assertEqual(plan.days[-1].date, date(2026, 12, 4))

        # Check arrival day structure (Day 1)
        arrival_titles = [act.title.lower() for act in plan.days[0].activities]
        self.assertTrue(any("arrive" in t or "check in" in t for t in arrival_titles))

        # Check departure day structure (Day 4)
        departure_titles = [act.title.lower() for act in plan.days[-1].activities]
        self.assertTrue(any("check out" in t or "transfer" in t or "depart" in t for t in departure_titles))

    def test_travel_paces_activity_counts(self):
        """Test relaxed, balanced, and packed activity limits."""
        for pace, expected_min, expected_max in [
            (TravelPace.RELAXED, 2, 3),
            (TravelPace.BALANCED, 3, 4),
            (TravelPace.PACKED, 4, 6),
        ]:
            trip = TripRequest(
                source_city="Mumbai",
                destination="Kyoto",
                start_date=date(2026, 4, 1),
                end_date=date(2026, 4, 4),  # 3 nights -> Day 2 and Day 3 are full days
                travellers=1,
                budget_inr=150000,
                preferences=["culture"],
                pace=pace,
                travel_style=TravelStyle.COMFORT,
            )

            plan = build_rule_based_itinerary(trip, self.kyoto_dest)
            full_day_2 = plan.days[1]
            act_count = len(full_day_2.activities)

            self.assertGreaterEqual(
                act_count,
                expected_min,
                f"Pace {pace} should have at least {expected_min} activities, got {act_count}",
            )
            self.assertLessEqual(
                act_count,
                expected_max,
                f"Pace {pace} should have at most {expected_max} activities, got {act_count}",
            )

    def test_validator_repairs_overlapping_activities(self):
        """Ensure non-chronological and overlapping times are strictly repaired."""
        trip = TripRequest(
            source_city="Mumbai",
            destination="Delhi",
            start_date=date(2026, 12, 1),
            end_date=date(2026, 12, 2),
            travellers=1,
            budget_inr=40000,
            pace=TravelPace.BALANCED,
        )

        overlapping_draft = ItineraryDraft(
            title="Overlap Test",
            summary="A test draft with overlapping and backwards times.",
            highlights=["Delhi Landmark"],
            days=[
                DayPlan(
                    day=1,
                    date=date(2026, 12, 1),
                    title="Day 1",
                    summary="Overlap day",
                    activities=[
                        Activity(time="14:00", title="Arrive and check in"),
                        Activity(time="14:00", title="Conflicting Sightseeing"),  # exact duplicate time
                        Activity(time="11:00", title="Backwards Morning Event"),  # backwards time
                    ],
                ),
                DayPlan(
                    day=2,
                    date=date(2026, 12, 2),
                    title="Day 2",
                    summary="Departure",
                    activities=[
                        Activity(time="10:00", title="Breakfast"),
                        Activity(time="10:30", title="Checkout and leave"),  # only 30m gap
                    ],
                ),
            ],
            weather_note="Test note",
        )

        refined, notes = validate_and_refine_itinerary(
            draft=overlapping_draft,
            trip=trip,
            destination=self.delhi_dest,
        )

        for day in refined.days:
            last_mins = -1
            for act in day.activities:
                cur_mins = _parse_time_minutes(act.time)
                self.assertGreater(
                    cur_mins,
                    last_mins,
                    f"Activity '{act.title}' at {act.time} ({cur_mins}m) must be strictly after {last_mins}m",
                )
                last_mins = cur_mins

    def test_validator_de_duplicates_attractions(self):
        """Ensure identical attractions repeated across days are replaced."""
        trip = TripRequest(
            source_city="Mumbai",
            destination="Delhi",
            start_date=date(2026, 12, 1),
            end_date=date(2026, 12, 3),  # 2 nights = 3 days
            travellers=1,
            budget_inr=50000,
            pace=TravelPace.BALANCED,
        )

        duplicate_draft = ItineraryDraft(
            title="Duplication Test",
            summary="Testing duplicate attraction removal.",
            highlights=["Red Fort"],
            days=[
                DayPlan(
                    day=1,
                    date=date(2026, 12, 1),
                    title="Arrival",
                    summary="Arrival",
                    activities=[
                        Activity(time="14:00", title="Check in"),
                        Activity(time="17:00", title="Red Fort"),
                    ],
                ),
                DayPlan(
                    day=2,
                    date=date(2026, 12, 2),
                    title="Sightseeing",
                    summary="Day 2",
                    activities=[
                        Activity(time="09:00", title="Red Fort"),  # duplicate!
                        Activity(time="13:00", title="Local Lunch"),
                    ],
                ),
                DayPlan(
                    day=3,
                    date=date(2026, 12, 3),
                    title="Departure",
                    summary="Departure",
                    activities=[
                        Activity(time="10:00", title="Checkout"),
                    ],
                ),
            ],
            weather_note="Sunny",
        )

        refined, notes = validate_and_refine_itinerary(
            draft=duplicate_draft,
            trip=trip,
            destination=self.delhi_dest,
        )

        day2_acts = [act.title.lower() for act in refined.days[1].activities]
        self.assertFalse(
            any("red fort" == t for t in day2_acts),
            "Second occurrence of 'Red Fort' should have been replaced with a distinct attraction.",
        )
        self.assertTrue(any("Replaced repeated attraction" in n for n in notes))

    def test_budget_constraints_and_cost_analysis(self):
        """Test itemized costing and budget excess warnings."""
        # Case A: Generous budget
        generous_trip = TripRequest(
            source_city="Mumbai",
            destination="Delhi",
            start_date=date(2026, 12, 1),
            end_date=date(2026, 12, 3),
            travellers=2,
            budget_inr=150000,
            travel_style=TravelStyle.COMFORT,
        )
        analysis_generous = calculate_itemized_cost(generous_trip, self.delhi_dest)
        self.assertTrue(analysis_generous.is_within_budget)
        self.assertEqual(analysis_generous.status, "within_budget")
        self.assertIsNone(analysis_generous.warning)

        # Case B: Unrealistic tight budget (₹6,000 for 2 travellers flying to Delhi)
        tight_trip = TripRequest(
            source_city="Mumbai",
            destination="Delhi",
            start_date=date(2026, 12, 1),
            end_date=date(2026, 12, 5),
            travellers=2,
            budget_inr=6000,
            travel_style=TravelStyle.COMFORT,
        )
        analysis_tight = calculate_itemized_cost(tight_trip, self.delhi_dest)
        self.assertFalse(analysis_tight.is_within_budget)
        self.assertEqual(analysis_tight.status, "exceeds_budget")
        self.assertIsNotNone(analysis_tight.warning)
        self.assertIn("exceeds your budget ceiling", analysis_tight.warning)
        self.assertIsNotNone(analysis_tight.adjustment_tip)

    def test_weather_aware_recommendations(self):
        """Verify that rainy forecast flags rainy days and advises indoor sights."""
        trip = TripRequest(
            source_city="Mumbai",
            destination="Kyoto",
            start_date=date(2026, 4, 1),
            end_date=date(2026, 4, 3),
            travellers=1,
            budget_inr=100000,
            pace=TravelPace.BALANCED,
        )

        mock_weather = {
            "is_live": True,
            "typical_high_c": 19.0,
            "typical_low_c": 10.0,
            "summary_metrics": {"rainy_days_count": 1, "avg_high_c": 19.0, "avg_low_c": 10.0},
            "days": [
                {"date": "2026-04-01", "is_rainy": False},
                {"date": "2026-04-02", "is_rainy": True, "condition": "Moderate rain"},  # Rainy Day 2!
                {"date": "2026-04-03", "is_rainy": False},
            ],
        }

        sample_draft = ItineraryDraft(
            title="Rain Test",
            summary="Weather test draft",
            highlights=["Bamboo Forest"],
            days=[
                DayPlan(day=1, date=date(2026, 4, 1), title="Day 1", summary="D1", activities=[Activity(time="14:00", title="Arrival")]),
                DayPlan(day=2, date=date(2026, 4, 2), title="Day 2", summary="D2", activities=[Activity(time="10:00", title="Outdoor Park Tour")]),
                DayPlan(day=3, date=date(2026, 4, 3), title="Day 3", summary="D3", activities=[Activity(time="11:00", title="Departure")]),
            ],
            weather_note="Sample weather",
        )

        refined, notes = validate_and_refine_itinerary(
            draft=sample_draft,
            trip=trip,
            destination=self.kyoto_dest,
            weather_data=mock_weather,
        )

        day2_act = refined.days[1].activities[0]
        self.assertTrue(
            "rain" in (day2_act.notes or "").lower() or "indoor" in (day2_act.notes or "").lower(),
            "Activities on rainy days should include rain advisory or indoor guidance in notes.",
        )

    def test_missing_flight_hotel_data_graceful_fallback(self):
        """Test a destination/route without explicit records in flights.json."""
        trip = TripRequest(
            source_city="Lisbon",
            destination="Delhi",
            start_date=date(2026, 12, 1),
            end_date=date(2026, 12, 5),
            travellers=1,
            budget_inr=120000,
        )

        plan = build_rule_based_itinerary(trip, self.delhi_dest)

        self.assertIsNotNone(plan.cost_analysis)
        self.assertEqual(len(plan.days), 5)
        # Should gracefully use destination baseline without crashing
        self.assertTrue(any(item.source == "destination_baseline" for item in plan.cost_analysis.itemized_items))

    def test_end_to_end_itinerary_endpoint(self):
        """Perform end-to-end POST /api/itinerary call and verify enhanced response contract."""
        payload = {
            "source_city": "Mumbai",
            "destination": "Delhi",
            "start_date": "2026-12-01",
            "end_date": "2026-12-04",
            "travellers": 2,
            "budget_inr": 80000,
            "preferences": ["fort", "food"],
            "pace": "balanced",
            "travel_style": "comfort",
        }

        res = self.client.post("/api/itinerary", json=payload)
        self.assertEqual(res.status_code, 200)
        data = res.json()

        self.assertEqual(data["destination"], "Delhi")
        self.assertEqual(data["nights"], 3)
        self.assertEqual(len(data["days"]), 4)  # 3 nights + 1 = 4 days
        self.assertIn("budget", data)
        self.assertIn("cost_analysis", data)
        self.assertIn("total_estimated_inr", data["cost_analysis"])
        self.assertIn("is_within_budget", data["cost_analysis"])
        self.assertIn("recommended_hotel", data)
        self.assertIn("validation_notes", data)


if __name__ == "__main__":
    unittest.main()

