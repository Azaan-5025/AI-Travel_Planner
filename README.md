# Wayfarer AI · Agentic AI-Based Travel Planning Assistant

A college project exploring how a LangChain agent can assemble a complete trip plan —
flights, stays, places, weather and a realistic budget — inside a single workspace.

> **Current status: frontend + FastAPI backend.**
> The website is fully built and responsive, and `backend/` now exposes
> `GET /api/health` and `POST /api/itinerary`. There is **no live provider and no
> booking flow**: flight, hotel, weather and fare data are clearly-labelled sample
> data. Without a model key the API returns a flagged rule-based plan rather than
> pretending to be AI.

---

## What's in the box

```
AI-Travel_Planner/
├─ frontend/                 React + Vite + Tailwind UI (the deliverable)
│  ├─ index.html             Page shell, fonts (Fraunces + Inter)
│  ├─ vite.config.js         Dev server on 127.0.0.1:5173, API proxy ready
│  ├─ tailwind.config.js     Colour palette, fonts, shadows
│  ├─ postcss.config.js      Tailwind/autoprefixer pipeline
│  └─ src/
│     ├─ main.jsx            React root + HashRouter
│     ├─ App.jsx             Route table (landing + 7 workspace screens)
│     ├─ index.css           Tailwind layers + shared `.surface`, `.chip`, `.field`
│     ├─ components/
│     │  ├─ layout/
│     │  │  ├─ AppShell.jsx        Sidebar + mobile drawer + top bar + footer
│     │  │  └─ SiteHeader.jsx      Transparent-to-solid navbar for the landing page
│     │  ├─ forms/
│     │  │  └─ TripPlannerForm.jsx Source, destination, dates, travellers, budget,
│     │  │                          preferences, travel style, pace + validation
│     │  ├─ charts/
│     │  │  ├─ BudgetCharts.jsx    Donut + bar split (Recharts)
│     │  │  └─ WeatherChart.jsx    High/low lines + rain probability (Recharts)
│     │  └─ ui/
│     │     ├─ DestinationImage.jsx  Image with gradient fallback
│     │     ├─ PageHeader.jsx        Consistent screen heading
│     │     ├─ SampleDataNote.jsx    Reusable "this is sample data" banner
│     │     └─ StatCard.jsx          Small KPI tile (light/dark)
│     ├─ data/
│     │  ├─ destinations.js  Seed destinations, preferences, travel styles
│     │  └─ demoData.js      Sample flights, hotels, weather, budget, agent steps
│     ├─ lib/
│     │  ├─ budget.js        Category split maths + chart tooltip style
│     │  ├─ format.js        INR/date/nights helpers
│     │  └─ tripStore.js     localStorage draft hand-off between pages
│     └─ pages/
│        ├─ Landing.jsx       Hero, product mock, module grid, agent flow,
│        │                    destinations, CTA, footer
│        ├─ TripPlanner.jsx   Form + live trip summary card
│        ├─ AiPlanner.jsx     Request payload, agent pipeline, static example
│        ├─ Flights.jsx       Route filter, fare cards, fare-trend chart
│        ├─ Hotels.jsx        Stays by city/style
│        ├─ ExplorePlaces.jsx Destination explorer + experience ideas
│        ├─ Weather.jsx       Summary stats, 5-day chart, packing cues
│        └─ BudgetPlanner.jsx Interactive budget splits + charts
│
└─ backend/                  FastAPI + LangChain service (see backend/README.md)
   ├─ README.md              Setup, endpoints, tests, architecture
   ├─ requirements.txt       Python dependencies
   ├─ .env.example           Environment template (model key optional)
   ├─ data/destinations.json Seed destinations, climate norms, sample stays
   └─ app/                   api · models · agents · tools · services · core
```

## Run the frontend

```bash
cd frontend
npm install
npm run dev          # http://127.0.0.1:5173
npm run build        # production build in frontend/dist
```

Requires Node 18+ (built and tested on Node 22).

## Screens

| Route            | Screen                 | What it does                                                        |
| ---------------- | ---------------------- | ------------------------------------------------------------------- |
| `/`              | Landing                | Premium travel hero, workspace overview, agent architecture, CTA    |
| `/planner`       | Trip Planner           | Full brief form with validation and a live summary card             |
| `/ai-planner`    | AI Trip Planner        | Request payload, agent pipeline, clearly-marked static example plan |
| `/flights`       | Flight Search          | Stop filters, sorting, fare cards, sample fare trend                |
| `/hotels`        | Hotel Recommendations  | City/style filters, stay cards with amenities and nightly rates     |
| `/explore`       | Explore Places         | Interest filters, featured destination, highlights, experiences     |
| `/weather`       | Weather                | 5-day sample outlook, rain/temperature chart, packing cues          |
| `/budget`        | Budget Planner         | Live budget splits with donut and bar charts, per-person metrics     |

## Design system

- **Palette** — deep ink `#0B1D26`, pine `#0E5A54`, sand `#F7F2E8`, amber `#E9A23B`,
  cloud `#F4F7F6`.
- **Type** — Fraunces (display headings) with Inter (UI and body).
- **Shape** — 24–32 px radii, soft low-contrast shadows, dashed dividers, pill chips.
- **Layout** — fixed 276 px sidebar on laptop, slide-over drawer on mobile; landing
  page uses a full-bleed hero with a transparent-to-blurred navbar.

## Honesty rules baked into the UI

- Every sample-data screen carries a visible note explaining that the data is
  illustrative and no provider is connected.
- There are **no** "Book now", payment or confirmation flows.
- The AI Planner's generate button is disabled and its itinerary is labelled
  `Static example` so no one mistakes it for model output.
- The landing hero card is labelled as a design mock, not a live agent response.

## Backend

Run it from `backend/` (see that folder's README for full details):

```bash
python -m venv .venv
source .venv/Scripts/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Endpoints: `GET /api/health`, `POST /api/itinerary`, Swagger at `/docs`. The
frontend is not wired to the API yet — that is the next integration step.
