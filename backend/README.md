# Wayfarer AI — Backend (FastAPI + LangChain)

The API behind the Agentic AI-Based Travel Planning Assistant. It validates a trip
brief, looks up seed destination data, and returns a day-by-day itinerary with a
category budget split.

**Honest default:** without a model key the API does **not** pretend to use AI. It runs
a deterministic rule-based planner and labels the response with
`source: "rule_based_sample"` and `is_ai_generated: false`. Add `OPENAI_API_KEY` to
enable the LangChain agent.

No live flights, hotels, weather or bookings exist in this build. The tools read a
static seed file (`data/destinations.json`).

---

## 1. Setup (Windows / macOS / Linux)

```bash
cd backend
python -m venv .venv
```

Activate the virtual environment:

```bash
# Windows Git Bash
source .venv/Scripts/activate

# Windows PowerShell
.venv\Scripts\Activate.ps1

# macOS / Linux
source .venv/bin/activate
```

Install dependencies and create your env file:

```bash
pip install -r requirements.txt
cp .env.example .env          # optional: the API runs without it
```

`.env` is optional. If you want the real LangChain agent, open `.env` and set:

```env
OPENAI_API_KEY=sk-...your key...
MODEL_NAME=gpt-4o-mini
```

Never commit `.env`; it is already ignored by `.gitignore`.

## 2. Run

```bash
# from the backend/ directory, with the venv active
uvicorn app.main:app --reload --port 8000
```

| URL | Purpose |
| --- | --- |
| http://127.0.0.1:8000/api/health | service + planner status |
| http://127.0.0.1:8000/docs | Swagger UI, with "Try it out" |
| http://127.0.0.1:8000/redoc | ReDoc reference |
| http://127.0.0.1:8000/api/itinerary | POST endpoint |

The frontend dev server (`npm run dev` in `frontend/`, port 5173) is allowed by CORS.

## 3. Endpoints

### `GET /api/health`

```json
{
  "status": "ok",
  "service": "Wayfarer AI Travel Agent API",
  "version": "1.0.0",
  "environment": "development",
  "model_configured": false,
  "model_name": null,
  "planning_mode": "rule_based_sample",
  "docs_url": "/docs"
}
```

`planning_mode` is `langchain_agent` once a key is configured.

### `POST /api/itinerary`

Body (`TripRequest`):

```json
{
  "source_city": "Mumbai",
  "destination": "Kyoto",
  "start_date": "2026-04-12",
  "end_date": "2026-04-18",
  "travellers": 2,
  "budget_inr": 180000,
  "preferences": ["culture", "food"],
  "pace": "balanced",
  "travel_style": "comfort"
}
```

Rules enforced:

| Field | Rule |
| --- | --- |
| `source_city`, `destination` | 2–80 chars, must contain a letter, must differ |
| `start_date`, `end_date` | ISO dates; end must be after start; max 45 nights |
| `travellers` | 1–16 |
| `budget_inr` | ₹5,000 – ₹50,00,000 |
| `preferences` | ≤10 tags; lowercased, trimmed, de-duplicated |
| `pace` | `relaxed` \| `balanced` \| `packed` |
| `travel_style` | `budget` \| `comfort` \| `premium` |

An N-night trip returns N+1 day entries: arrival day, the full days between, and a
departure day dated on `end_date`.

Response (`ItineraryResponse`) — shortened:

```json
{
  "source": "rule_based_sample",
  "is_ai_generated": false,
  "generated_by": "Wayfarer rule-based sample planner (no model call)",
  "notice": "Rule-based sample plan. No AI model was used for this response...",
  "source_city": "Mumbai",
  "destination": "Kyoto",
  "start_date": "2026-04-12",
  "end_date": "2026-04-18",
  "nights": 6,
  "travellers": 2,
  "title": "6-night comfort trip to Kyoto",
  "summary": "A 6-night outline for 2 traveller(s)...",
  "highlights": ["Fushimi Inari shrine at sunrise", "..."],
  "days": [
    {
      "day": 1,
      "date": "2026-04-12",
      "title": "Arrive in Kyoto",
      "summary": "Travel day with a gentle introduction to the city.",
      "activities": [
        { "time": "Afternoon", "title": "Arrive in Kyoto and check in", "notes": "..." }
      ]
    }
  ],
  "budget": {
    "currency": "INR",
    "total_inr": 180000,
    "per_person_inr": 90000,
    "per_day_inr": 30000,
    "lines": [{ "category": "Stay", "share": 0.34, "amount_inr": 61200, "note": "..." }]
  },
  "weather_note": "Seed climate note: ... This is not a forecast.",
  "agent_trace": [
    { "step": "langchain_agent", "status": "skipped", "detail": "OPENAI_API_KEY is not set" }
  ]
}
```

Error shape (all handled errors):

```json
{
  "error": {
    "code": "destination_not_found",
    "message": "Destination 'Atlantis' is not in the sample dataset.",
    "details": { "requested": "Atlantis", "available_destinations": ["Bali", "Kyoto"] }
  }
}
```

| Status | Code | Meaning |
| --- | --- | --- |
| 404 | `destination_not_found` | city not in the seed dataset |
| 422 | `validation_error` | invalid field; `details` lists field + message |
| 502 | `agent_execution_failed` | model configured but the agent failed |
| 503 | `agent_not_configured` | key/deps missing while the agent was required |
| 500 | `internal_error` | unexpected exception (details logged, not leaked) |

## 4. Test it

With the server running on port 8000:

```bash
# 1. Health
curl http://127.0.0.1:8000/api/health

# 2. Valid itinerary (rule-based while no key is set)
curl -X POST http://127.0.0.1:8000/api/itinerary \
  -H "Content-Type: application/json" \
  -d '{
    "source_city": "Mumbai",
    "destination": "Kyoto",
    "start_date": "2026-04-12",
    "end_date": "2026-04-18",
    "travellers": 2,
    "budget_inr": 180000,
    "preferences": ["culture", "food"]
  }'

# 3. Validation error (end before start -> 422)
curl -i -X POST http://127.0.0.1:8000/api/itinerary \
  -H "Content-Type: application/json" \
  -d '{"source_city":"Mumbai","destination":"Kyoto","start_date":"2026-04-18","end_date":"2026-04-12","budget_inr":180000}'

# 4. Unknown destination (404)
curl -i -X POST http://127.0.0.1:8000/api/itinerary \
  -H "Content-Type: application/json" \
  -d '{"source_city":"Mumbai","destination":"Atlantis","start_date":"2026-04-12","end_date":"2026-04-18","budget_inr":180000}'

# 5. CORS preflight from the frontend origin
curl -i -X OPTIONS http://127.0.0.1:8000/api/itinerary \
  -H "Origin: http://localhost:5173" \
  -H "Access-Control-Request-Method: POST"
```

In PowerShell, use `Invoke-RestMethod`:

```powershell
Invoke-RestMethod http://127.0.0.1:8000/api/health
```

## 5. How the code is organised

```
backend/
├─ app/
│  ├─ main.py                 create_app(), CORS, error handlers, root route
│  ├─ api/
│  │  ├─ router.py            mounts the routers under /api
│  │  ├─ routes_health.py     GET /api/health
│  │  └─ routes_itinerary.py  POST /api/itinerary (chooses planner, no logic)
│  ├─ models/
│  │  ├─ trip.py              TripRequest + validation rules
│  │  ├─ itinerary.py         Activity, DayPlan, Budget*, ItineraryDraft/Response
│  │  └─ health.py            HealthResponse
│  ├─ agents/
│  │  ├─ prompts.py           research + structuring prompts
│  │  └─ travel_agent.py      AgentExecutor + with_structured_output(model)
│  ├─ tools/
│  │  ├─ flights.py           search_flights
│  │  ├─ hotels.py            recommend_hotels
│  │  ├─ places.py            find_places
│  │  ├─ weather.py           get_climate_normals
│  │  ├─ budget.py            plan_budget
│  │  └─ registry.py          get_tools()
│  ├─ services/
│  │  ├─ destinations.py      load + cache seed JSON, 404 handling
│  │  ├─ budget_service.py    deterministic 34/26/18/14/8 split
│  │  └─ fallback_planner.py  rule-based sample itinerary (clearly flagged)
│  └─ core/
│     ├─ config.py            Settings from .env (pydantic-settings)
│     ├─ errors.py            APIError + subclasses
│     └─ logging.py           console logging setup
├─ data/destinations.json     seed destinations, climate norms, sample stays
├─ requirements.txt
└─ .env.example
```

### Request flow

1. FastAPI validates the body into `TripRequest`; failures become a 422 with field details.
2. `find_destination()` resolves the city (aliases supported) or raises 404.
3. If `OPENAI_API_KEY` is set, the agent runs:
   - research phase calls tools (`search_flights`, `recommend_hotels`, `find_places`,
     `get_climate_normals`, `plan_budget`);
   - structuring phase returns a validated `ItineraryDraft`;
   - the server recalculates the budget itself and adds honest metadata.
4. Otherwise `build_rule_based_itinerary()` returns a deterministic plan flagged as
   not AI-generated.
5. All responses share `ItineraryResponse`, so the frontend never needs two shapes.

## 6. Notes and limits

- The seed dataset covers 8 cities; add cities to `data/destinations.json` to expand.
- Tools never claim live prices or availability, and their payloads include
  `"is_live": false`.
- No booking, payment or user-account endpoints exist in this project.
- If you change `.env`, restart the server (settings are cached).
- To let the frontend call the API later, add a Vite proxy or use
  `VITE_API_BASE_URL` — the frontend is intentionally untouched for now.
