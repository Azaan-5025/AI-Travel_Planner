"""Tests for Google Gemini LangChain agent integration.

Covers:
1. Gemini configuration (GOOGLE_API_KEY, GEMINI_MODEL, temperature, timeout).
2. Missing API key fallback to rule-based planner.
3. Tool registration for the LangChain agent.
4. Structured itinerary validation (ItineraryDraft schema).
5. AI execution errors and fallback behavior.
"""

import unittest
from datetime import date
from unittest.mock import MagicMock, patch

from fastapi.testclient import TestClient
from langchain_core.tools import BaseTool

from app.agents.travel_agent import _build_model, run_langchain_agent
from app.core.config import Settings, get_settings
from app.core.errors import AgentExecutionError, AgentNotConfigured
from app.main import app
from app.models.itinerary import Activity, DayPlan, ItineraryDraft, ItineraryResponse
from app.models.trip import TripRequest
from app.services.budget_service import build_budget
from app.services.destinations import find_destination
from app.tools.registry import get_tools


class TestGeminiConfiguration(unittest.TestCase):
    """Test environment variable loading and Gemini configuration."""

    def test_default_configuration_without_key(self):
        settings = Settings(google_api_key=None, openai_api_key=None)
        self.assertFalse(settings.agent_configured)
        self.assertIsNone(settings.google_api_key)
        self.assertEqual(settings.gemini_model, "gemini-3.5-flash-lite")
        self.assertEqual(settings.agent_temperature, 0.2)
        self.assertEqual(settings.request_timeout_seconds, 60)
        self.assertIsNone(settings.active_provider)

    def test_configuration_with_gemini_key(self):
        settings = Settings(
            google_api_key="AIzaSyDummyTestKeyForTestingOnly",
            gemini_model="gemini-1.5-pro",
            agent_temperature=0.4,
            request_timeout_seconds=90,
        )
        self.assertTrue(settings.agent_configured)
        self.assertEqual(settings.google_api_key, "AIzaSyDummyTestKeyForTestingOnly")
        self.assertEqual(settings.gemini_model, "gemini-1.5-pro")
        self.assertEqual(settings.model_name, "gemini-1.5-pro")
        self.assertEqual(settings.agent_temperature, 0.4)
        self.assertEqual(settings.request_timeout_seconds, 90)
        self.assertEqual(settings.active_provider, "google_gemini")

    def test_build_model_with_gemini(self):
        settings = Settings(
            google_api_key="dummy-test-key",
            gemini_model="gemini-1.5-flash",
            agent_temperature=0.1,
            request_timeout_seconds=45,
        )
        llm, model_name = _build_model(settings)
        self.assertEqual(model_name, "gemini-1.5-flash")
        self.assertEqual(type(llm).__name__, "ChatGoogleGenerativeAI")
        self.assertIn("gemini-1.5-flash", llm.model)
        self.assertEqual(llm.temperature, 0.1)

    def test_build_model_raises_when_no_key(self):
        settings = Settings(google_api_key=None, openai_api_key=None)
        with self.assertRaises(AgentNotConfigured):
            _build_model(settings)


class TestMissingApiKeyFallback(unittest.TestCase):
    """Verify fallback when GOOGLE_API_KEY is not configured."""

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

    def test_missing_key_itinerary_returns_rule_based_sample(self):
        payload = {
            "source_city": "Mumbai",
            "destination": "Delhi",
            "start_date": "2026-12-01",
            "end_date": "2026-12-04",
            "travellers": 2,
            "budget_inr": 60000,
            "preferences": ["lake", "fort"],
        }
        res = self.client.post("/api/itinerary", json=payload)
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(data["source"], "rule_based_sample")
        self.assertFalse(data["is_ai_generated"])
        self.assertIn("Rule-based sample plan", data["notice"])
        self.assertIn("GOOGLE_API_KEY is not configured", data["notice"])

    def test_missing_key_health_check_reports_rule_based(self):
        res = self.client.get("/api/health")
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertFalse(data["model_configured"])
        self.assertIsNone(data["model_name"])
        self.assertEqual(data["planning_mode"], "rule_based_sample")

    def test_direct_agent_call_raises_when_not_configured(self):
        trip = TripRequest(
            source_city="Mumbai",
            destination="Delhi",
            start_date=date(2026, 12, 1),
            end_date=date(2026, 12, 4),
            travellers=2,
            budget_inr=60000,
        )
        dest = find_destination("Delhi")
        with patch("app.agents.travel_agent.get_settings") as mock_settings:
            mock_settings.return_value = Settings(google_api_key=None, openai_api_key=None)
            with self.assertRaises(AgentNotConfigured):
                run_langchain_agent(trip, dest)


class TestToolRegistration(unittest.TestCase):
    """Verify tools registered for the LangChain agent."""

    def test_all_five_tools_registered(self):
        tools = get_tools()
        self.assertEqual(len(tools), 5)
        tool_names = [t.name for t in tools]
        expected_names = [
            "search_flights",
            "recommend_hotels",
            "find_places",
            "get_climate_normals",
            "plan_budget",
        ]
        self.assertEqual(tool_names, expected_names)
        for t in tools:
            self.assertIsInstance(t, BaseTool)
            self.assertTrue(len(t.description) > 10)


class TestStructuredItineraryValidation(unittest.TestCase):
    """Verify ItineraryDraft structured output validation."""

    def test_valid_itinerary_draft(self):
        draft = ItineraryDraft(
            title="3-Day Historical Journey in Delhi",
            summary="An immersive 3-day exploration of iconic forts, temples and lakeside walks in Delhi.",
            highlights=["Famous Fort", "Beautiful Temple"],
            days=[
                DayPlan(
                    day=1,
                    date=date(2026, 12, 1),
                    title="Arrival & Welcome",
                    summary="Arrive in Delhi and check into the Grand Palace Hotel.",
                    activities=[
                        Activity(
                            time="14:00",
                            title="Check-in at Grand Palace Hotel",
                            notes="Rest and refresh",
                        ),
                        Activity(
                            time="17:00",
                            title="Visit Beautiful Temple",
                            notes="Evening prayer ceremony",
                        ),
                    ],
                )
            ],
            weather_note="Typical daytime high of 32°C. Climate norms, not a forecast.",
        )
        self.assertEqual(draft.title, "3-Day Historical Journey in Delhi")
        self.assertEqual(len(draft.days), 1)
        self.assertEqual(len(draft.days[0].activities), 2)

    def test_itinerary_draft_from_dict_with_iso_dates(self):
        data = {
            "title": "Delhi Explorer",
            "summary": "Exploring Delhi sights and heritage at a comfortable pace.",
            "highlights": ["Famous Fort"],
            "days": [
                {
                    "day": 1,
                    "date": "2026-12-01",
                    "title": "Day 1",
                    "summary": "First day exploring",
                    "activities": [
                        {"time": "09:00", "title": "Breakfast and orient"}
                    ],
                }
            ],
            "weather_note": "Pleasant conditions.",
        }
        draft = ItineraryDraft.model_validate(data)
        self.assertEqual(draft.days[0].date, date(2026, 12, 1))

    def test_deterministic_budget_split_preserved(self):
        budget = build_budget(total_inr=100000, travellers=2, nights=4)
        self.assertEqual(budget.total_inr, 100000)
        self.assertEqual(budget.per_person_inr, 50000)
        self.assertEqual(budget.per_day_inr, 25000)
        sum_lines = sum(line.amount_inr for line in budget.lines)
        self.assertAlmostEqual(sum_lines, 100000, places=1)


class TestAIExecutionErrorsAndBehavior(unittest.TestCase):
    """Test agent execution error handling and HTTP 502 responses."""

    def setUp(self):
        self.client = TestClient(app)
        self.trip = TripRequest(
            source_city="Mumbai",
            destination="Delhi",
            start_date=date(2026, 12, 1),
            end_date=date(2026, 12, 4),
            travellers=2,
            budget_inr=60000,
        )
        self.dest = find_destination("Delhi")

    def test_agent_research_failure_raises_agent_execution_error(self):
        mock_settings = Settings(
            google_api_key="test-key",
            gemini_model="gemini-1.5-flash",
        )
        with patch("app.agents.travel_agent.get_settings", return_value=mock_settings):
            with patch("app.agents.travel_agent._build_executor") as mock_build:
                mock_executor = MagicMock()
                mock_executor.invoke.side_effect = RuntimeError("Google API network timeout")
                mock_build.return_value = (mock_executor, MagicMock(), "gemini-1.5-flash", 5)

                with self.assertRaises(AgentExecutionError) as ctx:
                    run_langchain_agent(self.trip, self.dest)
                self.assertEqual(ctx.exception.status_code, 502)
                self.assertEqual(ctx.exception.code, "agent_execution_failed")
                self.assertEqual(ctx.exception.details["stage"], "research")

    def test_agent_formatting_failure_raises_agent_execution_error(self):
        mock_settings = Settings(
            google_api_key="test-key",
            gemini_model="gemini-1.5-flash",
        )
        with patch("app.agents.travel_agent.get_settings", return_value=mock_settings):
            with patch("app.agents.travel_agent._build_executor") as mock_build:
                mock_executor = MagicMock()
                mock_executor.invoke.return_value = {
                    "output": "Found flights and hotels",
                    "intermediate_steps": [],
                }
                mock_llm = MagicMock()
                mock_structured = MagicMock()
                mock_structured.invoke.side_effect = ValueError("Invalid structured output JSON")
                mock_structured.side_effect = ValueError("Invalid structured output JSON")
                mock_llm.with_structured_output.return_value = mock_structured
                mock_build.return_value = (mock_executor, mock_llm, "gemini-1.5-flash", 5)

                with self.assertRaises(AgentExecutionError) as ctx:
                    run_langchain_agent(self.trip, self.dest)
                self.assertEqual(ctx.exception.status_code, 502)
                self.assertEqual(ctx.exception.details["stage"], "format")

    def test_api_endpoint_handles_agent_execution_error_as_502(self):
        mock_settings = Settings(
            google_api_key="test-key",
            gemini_model="gemini-1.5-flash",
        )
        with patch("app.core.config.get_settings", return_value=mock_settings):
            with patch("app.api.routes_itinerary.get_settings", return_value=mock_settings):
                with patch("app.agents.travel_agent.run_langchain_agent") as mock_run:
                    mock_run.side_effect = AgentExecutionError(
                        "The agent could not complete the itinerary.",
                        details={"stage": "research", "reason": "RuntimeError"},
                    )
                    payload = {
                        "source_city": "Mumbai",
                        "destination": "Delhi",
                        "start_date": "2026-12-01",
                        "end_date": "2026-12-04",
                        "travellers": 2,
                        "budget_inr": 60000,
                    }
                    res = self.client.post("/api/itinerary", json=payload)
                    self.assertEqual(res.status_code, 502)
                    err = res.json()["error"]
                    self.assertEqual(err["code"], "agent_execution_failed")
                    self.assertEqual(err["details"]["stage"], "research")


if __name__ == "__main__":
    unittest.main()
