import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  BedDouble,
  BrainCircuit,
  CalendarRange,
  CloudSun,
  Compass,
  MapPinned,
  Plane,
  Sparkles,
  Star,
  Wallet,
  Workflow,
} from "lucide-react";
import SiteHeader from "../components/layout/SiteHeader.jsx";
import DestinationImage from "../components/ui/DestinationImage.jsx";
import { destinations } from "../data/destinations.js";

const heroImage =
  "https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=2200&q=85";

const modules = [
  {
    to: "/ai-planner",
    icon: BrainCircuit,
    title: "AI Trip Planner",
    copy: "A LangChain agent that turns your brief into a paced day-by-day plan.",
    tag: "Agent core",
  },
  {
    to: "/flights",
    icon: Plane,
    title: "Flight Search",
    copy: "Compare sample fares, stops and durations for the route you pick.",
    tag: "Tool: flights",
  },
  {
    to: "/hotels",
    icon: BedDouble,
    title: "Hotel Recommendations",
    copy: "Curated stays by area, style and nightly budget.",
    tag: "Tool: stays",
  },
  {
    to: "/explore",
    icon: MapPinned,
    title: "Explore Places",
    copy: "Highlights, seasons and local experiences for every destination.",
    tag: "Tool: places",
  },
  {
    to: "/weather",
    icon: CloudSun,
    title: "Weather",
    copy: "A five-day outlook and packing cues before you commit.",
    tag: "Tool: weather",
  },
  {
    to: "/budget",
    icon: Wallet,
    title: "Budget Planner",
    copy: "See where the money goes with live category splits and charts.",
    tag: "Tool: budget",
  },
];

const steps = [
  {
    number: "01",
    title: "Describe the trip",
    copy: "Source, destination, dates, travellers, budget and preferences become a structured request.",
  },
  {
    number: "02",
    title: "Agent chooses tools",
    copy: "The LangChain agent calls flight, hotel, places, weather and budget tools, then reasons over results.",
  },
  {
    number: "03",
    title: "Review the plan",
    copy: "A critic pass checks pacing and cost, and the itinerary comes back as editable, validated data.",
  },
];

export default function Landing() {
  return (
    <div className="bg-sand text-ink">
      <SiteHeader />

      {/* Hero */}
      <section className="relative isolate min-h-[94vh] overflow-hidden bg-ink">
        <img
          src={heroImage}
          alt="Mountain lake at dawn"
          className="absolute inset-0 h-full w-full object-cover opacity-90"
          onError={(event) => {
            event.currentTarget.style.opacity = "0";
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/85 to-ink/25" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-transparent to-ink/60" />

        <div className="relative mx-auto grid w-full max-w-7xl gap-12 px-5 pb-16 pt-32 sm:px-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:pb-24 lg:pt-36">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-white/80 backdrop-blur">
              <Sparkles size={12} className="text-amber" />
              Agentic AI · LangChain · College project
            </span>

            <h1 className="mt-6 font-display text-[2.7rem] leading-[1.03] text-white sm:text-6xl lg:text-[4.4rem]">
              Plan trips with
              <span className="italic text-amber-soft"> reasoning</span>,
              <br className="hidden sm:block" /> not twenty tabs.
            </h1>

            <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-white/65 sm:text-base">
              Wayfarer is a travel planning workspace where an AI agent assembles
              flights, stays, places, weather and a realistic budget — and
              explains every choice it makes.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                to="/planner"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-amber px-6 py-3 text-sm font-semibold text-ink transition hover:bg-amber-soft"
              >
                Start planning a trip
                <ArrowRight size={16} />
              </Link>
              <a
                href="#agent"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-white/25 px-6 py-3 text-sm font-semibold text-white/85 transition hover:border-white/50 hover:text-white"
              >
                See how the agent works
              </a>
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs text-white/50">
              <span className="flex items-center gap-1.5">
                <BadgeCheck size={14} className="text-amber" /> 8 seed destinations
              </span>
              <span className="flex items-center gap-1.5">
                <Workflow size={14} className="text-amber" /> 5 tools in the agent belt
              </span>
              <span className="flex items-center gap-1.5">
                <Compass size={14} className="text-amber" /> Frontend prototype build
              </span>
            </div>
          </div>

          {/* Product mock */}
          <div className="relative mx-auto w-full max-w-sm lg:mx-0 lg:ml-auto">
            <div className="rounded-[26px] border border-white/15 bg-white/[0.08] p-2.5 shadow-lift backdrop-blur-xl">
              <div className="rounded-[20px] bg-white p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-ink/40">
                      Trip brief
                    </p>
                    <p className="mt-1 font-display text-xl text-ink">
                      Mumbai → Kyoto
                    </p>
                  </div>
                  <span className="rounded-full bg-pine/[0.08] px-2.5 py-1 text-[10px] font-semibold text-pine">
                    6 nights
                  </span>
                </div>

                <dl className="mt-5 space-y-2.5 text-xs">
                  {[
                    ["Dates", "12 Apr – 18 Apr"],
                    ["Travellers", "2 adults"],
                    ["Budget", "₹1,80,000 total"],
                    ["Preferences", "Culture · Food · Slow pace"],
                  ].map(([label, value]) => (
                    <div
                      key={label}
                      className="flex items-center justify-between gap-3 border-b border-dashed border-ink/10 pb-2.5 last:border-0"
                    >
                      <dt className="text-ink/45">{label}</dt>
                      <dd className="font-medium text-ink">{value}</dd>
                    </div>
                  ))}
                </dl>

                <div className="mt-4 rounded-2xl bg-cloud p-3.5">
                  <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-pine">
                    <Sparkles size={11} /> Agent draft
                  </p>
                  <div className="mt-2.5 space-y-2">
                    {[
                      ["Day 1", "Arrive · Gion evening walk", "₹4,200"],
                      ["Day 2", "Fushimi Inari · Nishiki market", "₹5,800"],
                      ["Day 3", "Arashiyama · Kamo river", "₹3,900"],
                    ].map(([day, plan, cost]) => (
                      <div key={day} className="flex items-center gap-2.5 text-[11px]">
                        <span className="w-8 shrink-0 font-semibold text-ink/40">{day}</span>
                        <span className="min-w-0 flex-1 truncate text-ink/75">{plan}</span>
                        <span className="font-medium text-ink">{cost}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <p className="mt-3 flex items-center gap-1.5 text-[10px] text-ink/35">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber" />
                  Preview mock · sample itinerary, not a live response
                </p>
              </div>
            </div>

            <div className="absolute -bottom-6 -left-4 hidden rounded-2xl border border-white/15 bg-ink/80 px-4 py-3 text-white backdrop-blur sm:block">
              <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.16em] text-white/50">
                <Wallet size={11} className="text-amber" /> Budget fit
              </p>
              <p className="mt-1 font-display text-lg">94% matched</p>
            </div>
          </div>
        </div>
      </section>

      {/* Modules */}
      <section id="modules" className="mx-auto w-full max-w-7xl px-5 py-20 sm:px-8 lg:py-28">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-xl">
            <p className="eyebrow">The workspace</p>
            <h2 className="mt-2 text-3xl leading-tight sm:text-[2.6rem]">
              Six screens, one trip.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-ink/55">
              Every module shares the same trip brief, so the agent never asks you
              for the same detail twice.
            </p>
          </div>
          <Link
            to="/planner"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-pine hover:text-pine-deep"
          >
            Open the planner
            <ArrowUpRight size={15} />
          </Link>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {modules.map((module) => {
            const Icon = module.icon;
            return (
              <Link
                key={module.to}
                to={module.to}
                className="group relative flex flex-col rounded-3xl border border-ink/[0.07] bg-white p-6 shadow-soft transition duration-300 hover:-translate-y-1 hover:shadow-lift"
              >
                <div className="flex items-start justify-between">
                  <span className="grid h-11 w-11 place-items-center rounded-2xl bg-pine/[0.08] text-pine transition group-hover:bg-pine group-hover:text-white">
                    <Icon size={19} strokeWidth={1.9} />
                  </span>
                  <span className="rounded-full border border-ink/10 px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider text-ink/40">
                    {module.tag}
                  </span>
                </div>
                <h3 className="mt-5 text-lg text-ink">{module.title}</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-ink/55">
                  {module.copy}
                </p>
                <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-pine">
                  Open module
                  <ArrowRight
                    size={13}
                    className="transition group-hover:translate-x-0.5"
                  />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Agent flow */}
      <section id="agent" className="relative overflow-hidden bg-ink py-20 text-sand lg:py-28">
        <div
          className="pointer-events-none absolute inset-0 bg-grain opacity-30"
          style={{ backgroundSize: "22px 22px" }}
          aria-hidden="true"
        />
        <div className="absolute -right-24 top-10 h-72 w-72 rounded-full bg-pine-light/20 blur-3xl" />
        <div className="relative mx-auto w-full max-w-7xl px-5 sm:px-8">
          <div className="grid gap-12 lg:grid-cols-[0.95fr_1.05fr] lg:items-center">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-soft">
                Architecture
              </p>
              <h2 className="mt-3 text-3xl leading-tight text-white sm:text-[2.6rem]">
                An agent, not a search box.
              </h2>
              <p className="mt-4 max-w-lg text-sm leading-relaxed text-white/55">
                The LangChain layer plans, calls tools, inspects the results and
                revises its own itinerary before it reaches this interface. The
                screens you see here are the presentation layer built to receive
                that structured output.
              </p>

              <div className="mt-8 space-y-4">
                {steps.map((step) => (
                  <div key={step.number} className="flex gap-4">
                    <span className="mt-0.5 font-display text-sm text-amber">
                      {step.number}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-sand">{step.title}</p>
                      <p className="mt-1 text-xs leading-relaxed text-white/45">
                        {step.copy}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-6 backdrop-blur">
              <div className="flex items-center justify-between">
                <p className="flex items-center gap-2 text-xs font-semibold text-sand">
                  <Workflow size={14} className="text-amber" />
                  Planned agent loop
                </p>
                <span className="rounded-full border border-white/15 px-2.5 py-1 text-[10px] text-white/45">
                  design, not wired yet
                </span>
              </div>

              <div className="mt-6 space-y-3">
                {[
                  ["User brief", "TripRequest (validated)", "done"],
                  ["Planner agent", "chooses tools + order", "next"],
                  ["Tool calls", "flights · stays · places · weather · budget", "next"],
                  ["Critic pass", "pacing + total cost check", "next"],
                  ["Itinerary", "days, costs, notes, sources", "contract"],
                ].map(([label, detail, state]) => (
                  <div
                    key={label}
                    className="flex items-center gap-3 rounded-xl border border-white/10 bg-ink/40 px-3.5 py-3"
                  >
                    <span
                      className={`h-2 w-2 shrink-0 rounded-full ${
                        state === "done"
                          ? "bg-emerald-400"
                          : state === "contract"
                            ? "bg-amber"
                            : "bg-white/25"
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-sand">{label}</p>
                      <p className="truncate text-[11px] text-white/40">{detail}</p>
                    </div>
                    <span className="text-[10px] uppercase tracking-wider text-white/30">
                      {state}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-5 flex flex-wrap gap-2 text-[10px] text-white/45">
                {["LangChain", "FastAPI", "Pydantic", "Tool calling", "Streaming"].map(
                  (tech) => (
                    <span
                      key={tech}
                      className="rounded-full border border-white/10 px-2.5 py-1"
                    >
                      {tech}
                    </span>
                  )
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Destinations */}
      <section id="destinations" className="mx-auto w-full max-w-7xl px-5 py-20 sm:px-8 lg:py-24">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow">Seed data</p>
            <h2 className="mt-2 text-3xl leading-tight sm:text-[2.6rem]">
              Places worth the jet lag.
            </h2>
          </div>
          <Link
            to="/explore"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-pine hover:text-pine-deep"
          >
            Explore all destinations
            <ArrowUpRight size={15} />
          </Link>
        </div>

        <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {destinations.slice(0, 4).map((destination) => (
            <Link
              key={destination.id}
              to="/explore"
              className="group overflow-hidden rounded-3xl bg-ink shadow-soft"
            >
              <DestinationImage
                src={destination.image}
                alt={`${destination.city}, ${destination.country}`}
                className="h-64 w-full transition duration-500 group-hover:scale-[1.04]"
                imgClassName="transition duration-700 group-hover:scale-105"
              >
                <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/25 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-5 text-white">
                  <p className="flex items-center gap-1 text-[10px] uppercase tracking-[0.16em] text-white/60">
                    <MapPinned size={11} /> {destination.country}
                  </p>
                  <div className="mt-1 flex items-baseline justify-between gap-2">
                    <h3 className="text-xl">{destination.city}</h3>
                    <span className="flex items-center gap-1 text-[11px] text-white/75">
                      <Star size={11} className="fill-amber text-amber" />
                      {destination.rating}
                    </span>
                  </div>
                  <p className="mt-2 flex items-center gap-1.5 text-[11px] text-white/55">
                    <CalendarRange size={11} /> Best {destination.bestSeasonShort.toLowerCase()}
                  </p>
                </div>
              </DestinationImage>
            </Link>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="px-5 pb-20 sm:px-8 lg:pb-24">
        <div className="relative mx-auto w-full max-w-7xl overflow-hidden rounded-[32px] bg-pine px-7 py-14 text-white sm:px-12">
          <div className="absolute -right-10 -top-16 h-64 w-64 rounded-full border border-white/15" />
          <div className="absolute -bottom-24 right-16 h-64 w-64 rounded-full border border-white/10" />
          <div className="relative flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/55">
                Ready when you are
              </p>
              <h2 className="mt-3 text-3xl leading-tight sm:text-4xl">
                Bring a destination. Leave with a plan.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-white/60">
                Fill one brief and the workspace carries it across flights, stays,
                places, weather and budget.
              </p>
            </div>
            <Link
              to="/planner"
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-amber px-6 py-3 text-sm font-semibold text-ink transition hover:bg-amber-soft"
            >
              Open the trip planner
              <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-ink/10 px-5 py-10 sm:px-8">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="flex items-center gap-2 font-display text-lg">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-ink text-amber">
                <Compass size={16} />
              </span>
              Wayfarer AI
            </p>
            <p className="mt-2 max-w-md text-xs leading-relaxed text-ink/45">
              Agentic AI-Based Travel Planning Assistant Using LangChain · academic
              project. Frontend prototype with sample data; no live bookings,
              payments or external API claims.
            </p>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-ink/45">
            <Link to="/planner" className="hover:text-ink">Planner</Link>
            <Link to="/ai-planner" className="hover:text-ink">AI planner</Link>
            <Link to="/explore" className="hover:text-ink">Explore</Link>
            <Link to="/budget" className="hover:text-ink">Budget</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
