import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Bot,
  Building,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Clock3,
  CloudSun,
  FileJson,
  Hotel,
  IndianRupee,
  Loader2,
  Plane,
  PlugZap,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Wrench,
} from "lucide-react";
import { defaultTrip } from "../components/forms/TripPlannerForm.jsx";
import PageHeader from "../components/ui/PageHeader.jsx";
import SampleDataNote from "../components/ui/SampleDataNote.jsx";
import StatCard from "../components/ui/StatCard.jsx";
import { destinations, getDestination, preferenceLabel } from "../data/destinations.js";
import { agentPipeline, exampleItinerary } from "../data/demoData.js";
import { createItinerary, getHealth } from "../lib/api.js";
import { formatDate, formatINR, nightsBetween } from "../lib/format.js";
import { clearItinerary, loadItinerary, loadTrip, saveItinerary } from "../lib/tripStore.js";

const statusTone = {
  "Frontend ready": "bg-emerald-500",
  Planned: "bg-amber",
  "Contract drafted": "bg-pine-light",
  Completed: "bg-emerald-500",
};

export default function AiPlanner() {
  const location = useLocation();
  const [trip] = useState(() => loadTrip() ?? defaultTrip);
  const [itinerary, setItinerary] = useState(() => {
    const saved = loadItinerary();
    const currentDestCity = getDestination((loadTrip() ?? defaultTrip).destination).city.toLowerCase();
    return saved && saved.destination?.toLowerCase() === currentDestCity ? saved : null;
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [health, setHealth] = useState({ checked: false, online: false, data: null });
  const [checkingHealth, setCheckingHealth] = useState(false);
  const [showTrace, setShowTrace] = useState(false);

  const destination = getDestination(trip.destination);
  const nights = nightsBetween(trip.startDate, trip.endDate);
  const approvedDestination = destinations.some(
    (item) => item.id.toLowerCase() === trip.destination.toLowerCase() ||
              item.city.toLowerCase() === trip.destination.toLowerCase()
  );

  const request = useMemo(
    () => ({
      source_city: trip.source,
      destination: destination.city,
      start_date: trip.startDate,
      end_date: trip.endDate,
      travellers: trip.travellers,
      budget_inr: trip.budget,
      preferences: trip.preferences,
      pace: trip.pace,
      travel_style: trip.style,
    }),
    [trip, destination.city]
  );

  // Check backend health on mount and provide re-check function
  const checkHealthStatus = async () => {
    setCheckingHealth(true);
    try {
      const data = await getHealth();
      setHealth({ checked: true, online: true, data, error: null });
      return true;
    } catch (err) {
      setHealth({ checked: true, online: false, data: null, error: err.message });
      return false;
    } finally {
      setCheckingHealth(false);
    }
  };

  useEffect(() => {
    checkHealthStatus();
  }, []);

  // Handle autoGenerate state from route navigation
  useEffect(() => {
    if (location.state?.autoGenerate && !loading && !itinerary) {
      handleGenerate();
    }
  }, [location.state]);

  const handleGenerate = async () => {
    if (loading) return;

    // Form validation before submitting to backend
    if (!trip.source || !trip.destination) {
      setError("Please specify both a source city and a destination.");
      return;
    }
    if (!trip.startDate || !trip.endDate) {
      setError("Please select both departure and return dates.");
      return;
    }
    if (trip.endDate <= trip.startDate) {
      setError("Return date must be strictly after the departure date.");
      return;
    }
    if (!trip.budget || trip.budget < 5000) {
      setError("Trip budget must be at least ₹5,000.");
      return;
    }
    if (trip.source.trim().toLowerCase() === destination.city.trim().toLowerCase()) {
      setError("Source city and destination must be different cities.");
      return;
    }

    setLoading(true);
    setError(null);

    // If health was previously reported offline, re-verify now
    if (!health.online) {
      try {
        const hData = await getHealth();
        setHealth({ checked: true, online: true, data: hData, error: null });
      } catch {
        // Proceed with request attempt regardless
      }
    }

    try {
      const result = await createItinerary(request);
      setItinerary(result);
      saveItinerary(result);
      // Ensure health status is confirmed online on successful itinerary response
      setHealth((prev) => ({ ...prev, checked: true, online: true }));
    } catch (err) {
      clearItinerary();
      setItinerary(null);
      setError(err.message || "Failed to generate itinerary. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    clearItinerary();
    setItinerary(null);
    setError(null);
  };

  const isAiPlan = Boolean(itinerary?.is_ai_generated);

  return (
    <div>
      <PageHeader
        eyebrow="Agent workspace"
        title="AI Trip Planner"
        description="Powered by a multi-tool LangChain agent connected to Google Gemini and real travel datasets. Formulate your brief below to produce a validated day-by-day plan."
        actions={
          <div className="flex items-center gap-2">
            {itinerary ? (
              <button
                type="button"
                onClick={handleReset}
                className="btn-ghost text-xs"
              >
                <RefreshCw size={14} className="text-pine" />
                Reset plan
              </button>
            ) : null}
            <Link to="/planner" className="btn-ghost">
              <Clock3 size={15} className="text-pine" />
              Edit trip brief
            </Link>
          </div>
        }
      />

      {/* Backend connection banner */}
      {health.checked && !health.online ? (
        <div className="mb-6 rounded-2xl border border-red-500/20 bg-red-500/10 p-4 text-xs text-red-900">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <AlertCircle size={16} className="mt-0.5 shrink-0 text-red-600" />
              <div>
                <p className="font-semibold text-red-950">Backend API unreachable</p>
                <p className="mt-0.5 text-red-800">
                  Cannot connect to the FastAPI server at{" "}
                  <code className="rounded bg-red-100 px-1 text-[11px]">
                    {import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000"}
                  </code>
                  . Please verify that the backend is running.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={checkHealthStatus}
              disabled={checkingHealth}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-red-300 bg-white/90 px-3 py-1 text-xs font-semibold text-red-900 hover:bg-white transition"
            >
              <RefreshCw size={12} className={checkingHealth ? "animate-spin" : ""} />
              Retry
            </button>
          </div>
        </div>
      ) : null}

      {/* Error banner */}
      {error ? (
        <div
          role="alert"
          className="mb-6 rounded-2xl border border-red-500/25 bg-red-500/10 p-4 text-xs text-red-950"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <AlertCircle size={16} className="mt-0.5 shrink-0 text-red-600" />
              <div>
                <p className="font-semibold text-red-950">Itinerary Generation Failed</p>
                <p className="mt-0.5 leading-relaxed text-red-900">{error}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleGenerate}
                disabled={loading}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-semibold text-red-900 hover:bg-red-50 transition"
              >
                <RefreshCw size={12} className={loading ? "animate-spin" : ""} />
                Retry
              </button>
              <button
                type="button"
                onClick={() => setError(null)}
                className="text-red-800/70 hover:text-red-950 text-xs underline px-1"
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Generation Status Banner */}
      {itinerary ? (
        <div className="mb-6 rounded-2xl border border-pine/20 bg-pine/[0.05] p-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {isAiPlan ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-800">
                  <Sparkles size={13} className="text-emerald-600" />
                  AI-Generated
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber/40 bg-amber/10 px-2.5 py-1 text-[11px] font-semibold text-amber-900">
                  Rule-based sample
                </span>
              )}
              <span className="font-medium text-ink/80">{itinerary.generated_by}</span>
            </div>
            <span className="text-[11px] text-ink/45">
              Source: <code className="text-ink/65">{itinerary.source}</code>
            </span>
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-ink/60">
            {itinerary.notice}
          </p>
        </div>
      ) : !error && (!health.checked || health.online) ? (
        <SampleDataNote className="mb-6">
          <span className="font-semibold text-ink">LangChain Agent Ready.</span>{" "}
          Click <span className="font-semibold text-pine">"Generate itinerary"</span> below to run the agent with Google Gemini. It will autonomously query the flight, hotel, places and climate datasets.
        </SampleDataNote>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          icon={Sparkles}
          label="Agent status"
          value={
            loading
              ? "Running..."
              : error
              ? "Generation Failed"
              : itinerary
              ? isAiPlan ? "Generated (AI)" : "Sample Plan"
              : health.online
              ? health.data?.model_configured ? "Ready (Gemini)" : "Ready (Fallback)"
              : "Connecting..."
          }
          hint={
            health.online
              ? `${health.data?.model_name || "Gemini"} · ${health.data?.planning_mode || "langchain_agent"}`
              : "FastAPI + LangChain"
          }
        />
        <StatCard
          icon={Clock3}
          label="Trip length"
          value={`${nights || 0} nights`}
          hint={`${formatDate(trip.startDate)} → ${formatDate(trip.endDate)}`}
        />
        <StatCard
          icon={Bot}
          label="Budget ceiling"
          value={formatINR(trip.budget)}
          hint={`${trip.travellers} travellers · ${trip.pace} pace`}
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-start">
        <div className="space-y-6">
          {/* Request Payload Card */}
          <section className="surface p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-lg">
                <FileJson size={17} className="text-pine" />
                Request payload
              </h2>
              <span className="rounded-full border border-ink/10 px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider text-ink/40">
                {itinerary ? "Submitted" : "Ready to send"}
              </span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-ink/50">
              The exact parameters sent to{" "}
              <code className="rounded bg-cloud px-1.5 py-0.5 text-[11px] text-ink/70">
                POST /api/itinerary
              </code>{" "}
              for autonomous multi-tool planning.
            </p>
            <pre className="mt-4 overflow-x-auto rounded-2xl bg-ink p-4 text-[11px] leading-relaxed text-sand/80">
              {JSON.stringify(request, null, 2)}
            </pre>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleGenerate}
                disabled={loading}
                className="btn-primary"
              >
                {loading ? (
                  <>
                    <Loader2 size={15} className="animate-spin" />
                    Planning with Gemini...
                  </>
                ) : (
                  <>
                    <Sparkles size={15} />
                    {itinerary ? "Regenerate itinerary" : "Generate itinerary"}
                  </>
                )}
              </button>
              {loading ? (
                <span className="text-[11px] text-ink/50 flex items-center gap-1.5 animate-pulse">
                  <span className="h-2 w-2 rounded-full bg-pine" />
                  Querying flight, hotel, place & climate datasets...
                </span>
              ) : (
                <span className="text-[11px] text-ink/40">
                  {itinerary
                    ? "Click to run the agent again."
                    : "Sends brief to FastAPI backend & Gemini model."}
                </span>
              )}
            </div>
          </section>

          {/* Itinerary Results Section */}
          {itinerary ? (
            <section className="surface p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-pine">
                      {itinerary.destination} Itinerary
                    </span>
                    {isAiPlan ? (
                      <span className="rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                        AI Verified
                      </span>
                    ) : (
                      <span className="rounded bg-amber/20 px-2 py-0.5 text-[10px] font-semibold text-amber-900">
                        Fallback Plan
                      </span>
                    )}
                  </div>
                  <h2 className="mt-1 text-xl text-ink font-display">{itinerary.title}</h2>
                  <p className="mt-2 text-xs leading-relaxed text-ink/65">
                    {itinerary.summary}
                  </p>
                </div>
              </div>

              {/* Highlights */}
              {itinerary.highlights?.length ? (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {itinerary.highlights.map((highlight, idx) => (
                    <span
                      key={idx}
                      className="rounded-full bg-cloud px-3 py-1 text-[11px] font-medium text-ink/75"
                    >
                      {highlight}
                    </span>
                  ))}
                </div>
              ) : null}

              {/* Weather Note */}
              {itinerary.weather_note ? (
                <div className="mt-5 rounded-2xl border border-pine/15 bg-pine/[0.04] p-3.5 text-xs">
                  <p className="flex items-center gap-2 font-semibold text-pine-deep">
                    <CloudSun size={15} />
                    Climate & Weather Norms
                  </p>
                  <p className="mt-1 text-ink/70 leading-relaxed text-[11px]">
                    {itinerary.weather_note}
                  </p>
                </div>
              ) : null}

              {/* Grounded Dataset Recommendations (Flight & Hotel) */}
              {(itinerary.recommended_flight || itinerary.recommended_hotel) ? (
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  {itinerary.recommended_flight ? (
                    <div className="rounded-2xl border border-ink/10 bg-cloud/50 p-3.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5 font-semibold text-ink">
                          <Plane size={14} className="text-pine" />
                          {itinerary.recommended_flight.airline}
                        </span>
                        <span className="rounded-full bg-pine/10 px-2 py-0.5 text-[10px] font-medium text-pine">
                          Dataset Flight
                        </span>
                      </div>
                      <p className="mt-1.5 text-[11px] text-ink/70">
                        Route: <span className="font-medium text-ink">{itinerary.recommended_flight.route}</span>
                        {itinerary.recommended_flight.duration ? ` · ${itinerary.recommended_flight.duration}` : ""}
                      </p>
                      <p className="mt-1 font-semibold text-pine text-xs">
                        {formatINR(itinerary.recommended_flight.price_per_person_inr)} return/person
                        <span className="text-[10px] font-normal text-ink/45 ml-1">
                          (Total {formatINR(itinerary.recommended_flight.total_fare_inr)})
                        </span>
                      </p>
                    </div>
                  ) : null}

                  {itinerary.recommended_hotel ? (
                    <div className="rounded-2xl border border-ink/10 bg-cloud/50 p-3.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5 font-semibold text-ink">
                          <Hotel size={14} className="text-amber" />
                          {itinerary.recommended_hotel.name}
                        </span>
                        <span className="rounded-full bg-amber/15 px-2 py-0.5 text-[10px] font-medium text-amber-900">
                          {itinerary.recommended_hotel.stars ? `${itinerary.recommended_hotel.stars}★ Hotel` : "Dataset Stay"}
                        </span>
                      </div>
                      <p className="mt-1.5 text-[11px] text-ink/70">
                        Area: <span className="font-medium text-ink">{itinerary.recommended_hotel.area || destination.city}</span>
                      </p>
                      <p className="mt-1 font-semibold text-pine text-xs">
                        {formatINR(itinerary.recommended_hotel.price_per_night_inr)}/night
                        <span className="text-[10px] font-normal text-ink/45 ml-1">
                          (Total {formatINR(itinerary.recommended_hotel.total_stay_inr)})
                        </span>
                      </p>
                    </div>
                  ) : null}
                </div>
              ) : null}

              {/* Day-by-Day Timeline */}
              <div className="mt-6">
                <h3 className="text-sm font-semibold text-ink uppercase tracking-wider text-[11px]">
                  Day-by-Day Plan ({itinerary.days?.length || 0} days)
                </h3>
                <ol className="mt-4 space-y-4">
                  {itinerary.days?.map((day) => (
                    <li
                      key={day.day}
                      className="relative rounded-2xl border border-ink/5 bg-cloud/60 p-4 transition hover:bg-cloud"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-pine">
                              Day {day.day}
                            </span>
                            <span className="text-[11px] text-ink/40">·</span>
                            <span className="text-[11px] font-medium text-ink/50 flex items-center gap-1">
                              <Calendar size={11} />
                              {formatDate(day.date)}
                            </span>
                          </div>
                          <h4 className="mt-1 text-base font-semibold text-ink">{day.title}</h4>
                          <p className="mt-1 text-xs text-ink/60">{day.summary}</p>
                        </div>
                      </div>

                      {/* Activities */}
                      <ul className="mt-3.5 space-y-2 border-t border-ink/5 pt-3">
                        {day.activities?.map((act, actIdx) => (
                          <li
                            key={actIdx}
                            className="flex items-start gap-3 text-xs text-ink/70"
                          >
                            <span className="w-14 shrink-0 pt-0.5 font-medium tabular-nums text-ink/40 flex items-center gap-1">
                              <Clock size={11} />
                              {act.time}
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="font-semibold text-ink flex items-center flex-wrap gap-1.5">
                                <span>{act.title}</span>
                                {act.category ? (
                                  <span className="rounded bg-ink/5 px-1.5 py-0.5 text-[9px] font-medium uppercase tracking-wider text-ink/50">
                                    {act.category}
                                  </span>
                                ) : null}
                                {act.is_indoor ? (
                                  <span className="rounded bg-amber/15 px-1.5 py-0.5 text-[9px] font-medium text-amber-900">
                                    Indoor
                                  </span>
                                ) : null}
                              </p>
                              {act.notes ? (
                                <p className="mt-0.5 text-[11px] leading-relaxed text-ink/55">
                                  {act.notes}
                                </p>
                              ) : null}
                            </div>
                            {act.estimated_cost_inr ? (
                              <span className="shrink-0 text-[11px] font-medium text-pine">
                                {formatINR(act.estimated_cost_inr)}
                              </span>
                            ) : null}
                          </li>
                        ))}
                      </ul>
                    </li>
                  ))}
                </ol>
              </div>

              {/* Agent Trace Toggle */}
              {itinerary.agent_trace?.length ? (
                <div className="mt-6 border-t border-ink/10 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowTrace(!showTrace)}
                    className="flex w-full items-center justify-between text-xs font-semibold text-ink/70 hover:text-ink"
                  >
                    <span className="flex items-center gap-2">
                      <Wrench size={14} className="text-pine" />
                      Agent Tool Trace ({itinerary.agent_trace.length} operations)
                    </span>
                    {showTrace ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                  </button>
                  {showTrace ? (
                    <ol className="mt-3 space-y-2 rounded-xl bg-ink/5 p-3 text-[11px]">
                      {itinerary.agent_trace.map((step, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <CheckCircle2 size={13} className="mt-0.5 shrink-0 text-emerald-600" />
                          <div>
                            <span className="font-mono font-medium text-ink">
                              {step.step}
                            </span>
                            {step.detail ? (
                              <p className="mt-0.5 text-ink/55 break-all">
                                {step.detail}
                              </p>
                            ) : null}
                          </div>
                        </li>
                      ))}
                    </ol>
                  ) : null}
                </div>
              ) : null}

              {/* Validation Notes */}
              {itinerary.validation_notes?.length ? (
                <div className="mt-4 rounded-xl border border-pine/15 bg-pine/[0.03] p-3 text-xs text-ink/75">
                  <p className="flex items-center gap-1.5 font-semibold text-pine text-[11px]">
                    <ShieldCheck size={13} />
                    Quality & Constraint Verification
                  </p>
                  <ul className="mt-1.5 space-y-1 text-[11px] text-ink/65">
                    {itinerary.validation_notes.map((note, idx) => (
                      <li key={idx} className="flex items-start gap-1.5">
                        <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-pine" />
                        <span>{note}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </section>
          ) : error ? (
            /* Clear failure card with retry — never display unrelated Kyoto sample as result */
            <section className="surface border border-red-500/20 p-6 sm:p-8 text-center">
              <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-red-500/10 text-red-600">
                <AlertCircle size={22} />
              </div>
              <h2 className="mt-4 text-lg font-display text-ink">
                Could not generate itinerary for {destination.city}
              </h2>
              <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-ink/65">
                {error}
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handleGenerate}
                  disabled={loading}
                  className="btn-primary"
                >
                  <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
                  {loading ? "Retrying..." : "Retry generation"}
                </button>
                <Link to="/planner" className="btn-ghost text-xs">
                  Edit trip brief
                </Link>
              </div>
            </section>
          ) : (
            /* Illustrative Kyoto example when not generated */
            <section className="surface p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg">Illustrative itinerary</h2>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber/40 bg-amber/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-ink/60">
                  Static preview example
                </span>
              </div>
              <p className="mt-1.5 text-xs text-ink/45">
                Showing Kyoto as a sample preview. Click{" "}
                <span className="font-medium text-pine">"Generate itinerary"</span>{" "}
                above to produce your real AI plan for {destination.city}.
              </p>

              <ol className="mt-5 space-y-4">
                {exampleItinerary.map((day) => (
                  <li
                    key={day.day}
                    className="relative rounded-2xl border border-ink/5 bg-cloud/60 p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-pine">
                          Day {day.day}
                        </p>
                        <h3 className="mt-1 text-base text-ink">{day.title}</h3>
                        <p className="mt-1 text-xs text-ink/50">{day.summary}</p>
                      </div>
                    </div>
                    <ul className="mt-3 space-y-1.5">
                      {day.items.map((item) => (
                        <li
                          key={`${day.day}-${item.time}`}
                          className="flex items-start gap-2.5 text-xs text-ink/65"
                        >
                          <span className="w-11 shrink-0 pt-px font-medium tabular-nums text-ink/40">
                            {item.time}
                          </span>
                          <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-amber" />
                          <span>{item.label}</span>
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ol>
            </section>
          )}
        </div>

        <div className="space-y-6">
          {/* Agent Pipeline */}
          <section className="rounded-3xl bg-ink p-5 text-sand shadow-soft sm:p-6">
            <h2 className="flex items-center gap-2 text-lg text-sand">
              <Wrench size={16} className="text-amber" />
              Agent pipeline
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-white/45">
              LangChain architecture executing on FastAPI.
            </p>
            <ol className="mt-4 space-y-3">
              {agentPipeline.map((step, index) => {
                const isCompleted = Boolean(itinerary);
                const currentStatus = isCompleted ? "Completed" : step.status;
                return (
                  <li key={step.id} className="relative pl-6">
                    <span className="absolute left-0 top-1 grid h-4 w-4 place-items-center rounded-full border border-white/20 text-[9px] text-white/50">
                      {index + 1}
                    </span>
                    {index < agentPipeline.length - 1 ? (
                      <span className="absolute left-[7px] top-6 h-[calc(100%-4px)] w-px bg-white/10" />
                    ) : null}
                    <p className="text-xs font-semibold text-sand">{step.title}</p>
                    <p className="mt-1 text-[11px] leading-relaxed text-white/40">
                      {step.detail}
                    </p>
                    <span className="mt-1.5 inline-flex items-center gap-1.5 text-[10px] text-white/35">
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          statusTone[currentStatus] ?? "bg-white/25"
                        }`}
                      />
                      {currentStatus}
                    </span>
                  </li>
                );
              })}
            </ol>
          </section>

          {/* Itemized Cost Analysis vs Budget Ceiling */}
          {itinerary?.cost_analysis ? (
            <section className="surface p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <h2 className="flex items-center gap-2 text-base">
                  <IndianRupee size={16} className="text-pine" />
                  Itemized Cost vs Budget
                </h2>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    itinerary.cost_analysis.is_within_budget
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-amber/20 text-amber-900 border border-amber/30"
                  }`}
                >
                  {itinerary.cost_analysis.is_within_budget ? "Within Budget" : "Exceeds Budget"}
                </span>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl bg-cloud p-3">
                  <span className="text-ink/45 text-[11px]">Estimated expense</span>
                  <p className="mt-1 font-display text-base font-semibold text-ink">
                    {formatINR(itinerary.cost_analysis.total_estimated_inr)}
                  </p>
                </div>
                <div className="rounded-xl bg-cloud p-3">
                  <span className="text-ink/45 text-[11px]">Budget ceiling</span>
                  <p className="mt-1 font-display text-base font-semibold text-ink">
                    {formatINR(itinerary.cost_analysis.budget_ceiling_inr)}
                  </p>
                </div>
              </div>

              {itinerary.cost_analysis.warning ? (
                <div className="mt-3 rounded-xl border border-amber/30 bg-amber/10 p-3 text-xs text-amber-950">
                  <p className="font-semibold flex items-center gap-1.5 text-amber-900">
                    <AlertTriangle size={13} className="text-amber" />
                    Budget Advisory
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-ink/75">
                    {itinerary.cost_analysis.warning}
                  </p>
                  {itinerary.cost_analysis.adjustment_tip ? (
                    <p className="mt-2 rounded-lg bg-white/70 p-2 text-[11px] font-medium text-ink/80 border border-amber/20">
                      💡 {itinerary.cost_analysis.adjustment_tip}
                    </p>
                  ) : null}
                </div>
              ) : (
                <p className="mt-2 text-[11px] text-emerald-700 font-medium">
                  ✓ {itinerary.cost_analysis.adjustment_tip}
                </p>
              )}

              {/* Itemized List */}
              <div className="mt-4 space-y-2.5 border-t border-ink/5 pt-3">
                <h3 className="text-[10px] font-semibold uppercase tracking-wider text-ink/40">
                  Itemized Cost Breakdown
                </h3>
                {itinerary.cost_analysis.itemized_items?.map((item, idx) => (
                  <div key={idx} className="flex items-start justify-between gap-2 text-xs">
                    <div>
                      <p className="font-medium text-ink flex items-center gap-1.5">
                        <span>{item.category}</span>
                        {item.is_dataset_price ? (
                          <span className="rounded bg-pine/10 px-1.5 py-0.2 text-[9px] font-semibold text-pine">
                            Dataset
                          </span>
                        ) : (
                          <span className="rounded bg-ink/5 px-1 py-0.2 text-[9px] text-ink/45">
                            Estimate
                          </span>
                        )}
                      </p>
                      <p className="text-[10px] text-ink/50 mt-0.5">{item.rate_description}</p>
                    </div>
                    <span className="shrink-0 font-semibold text-ink">
                      {formatINR(item.estimated_inr)}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {/* Budget Breakdown from real API response */}
          {itinerary?.budget ? (
            <section className="surface p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <h2 className="flex items-center gap-2 text-base">
                  <IndianRupee size={16} className="text-pine" />
                  Calculated Budget Split
                </h2>
                <span className="rounded-full bg-pine/10 px-2 py-0.5 text-[10px] font-semibold text-pine">
                  Deterministic
                </span>
              </div>
              <p className="mt-1 text-xs text-ink/50">
                Server-side calculations for {trip.travellers} travellers across {nights} nights.
              </p>

              <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl bg-cloud p-3">
                  <span className="text-ink/45 text-[11px]">Total budget</span>
                  <p className="mt-1 font-display text-base font-semibold text-ink">
                    {formatINR(itinerary.budget.total_inr)}
                  </p>
                </div>
                <div className="rounded-xl bg-cloud p-3">
                  <span className="text-ink/45 text-[11px]">Per person</span>
                  <p className="mt-1 font-display text-base font-semibold text-ink">
                    {formatINR(itinerary.budget.per_person_inr)}
                  </p>
                </div>
              </div>

              <div className="mt-4 space-y-2">
                {itinerary.budget.lines?.map((line) => (
                  <div key={line.category} className="text-xs">
                    <div className="flex justify-between items-center text-ink/75">
                      <span className="font-medium capitalize">{line.category}</span>
                      <span className="tabular-nums font-semibold text-ink">
                        {formatINR(line.amount_inr)}{" "}
                        <span className="text-[10px] text-ink/40 font-normal">
                          ({Math.round(line.share * 100)}%)
                        </span>
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 w-full rounded-full bg-cloud overflow-hidden">
                      <div
                        className="h-full rounded-full bg-pine"
                        style={{ width: `${Math.round(line.share * 100)}%` }}
                      />
                    </div>
                    {line.note ? (
                      <p className="mt-0.5 text-[10px] text-ink/40">{line.note}</p>
                    ) : null}
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {/* Trip the agent will read */}
          <section className="surface p-5 sm:p-6">
            <h2 className="flex items-center gap-2 text-base">
              <PlugZap size={16} className="text-pine" />
              Trip brief
            </h2>
            <dl className="mt-4 space-y-2.5 text-xs">
              {[
                ["Route", `${trip.source} → ${destination.city}`],
                ["Destination record", approvedDestination ? "Matched" : "Dataset lookup"],
                ["Preferences", trip.preferences.map(preferenceLabel).join(" · ") || "None"],
                ["Travellers", `${trip.travellers}`],
                ["Budget", formatINR(trip.budget)],
                ["Pace", trip.pace || "balanced"],
                ["Style", trip.style || "comfort"],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="flex items-start justify-between gap-3 border-b border-dashed border-ink/10 pb-2.5 last:border-0 last:pb-0"
                >
                  <dt className="text-ink/45">{label}</dt>
                  <dd className="max-w-[60%] text-right font-medium text-ink capitalize">{value}</dd>
                </div>
              ))}
            </dl>
            <Link
              to="/budget"
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-pine hover:text-pine-deep"
            >
              Check the budget fit
              <ArrowRight size={13} />
            </Link>
          </section>

          {/* What comes back */}
          <section className="surface p-5 sm:p-6">
            <h2 className="flex items-center gap-2 text-base">
              <CheckCircle2 size={16} className="text-pine" />
              What comes back
            </h2>
            <ul className="mt-3 space-y-2 text-xs text-ink/55">
              {[
                "Day-by-day plan with times and travel notes",
                "Chosen flights, stays and places with reasons",
                "Cost per category against your budget",
                "Weather-aware packing and timing advice",
                "Honest disclosure of datasets vs live quotes",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-pine" />
                  {item}
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
