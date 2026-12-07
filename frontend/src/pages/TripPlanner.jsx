import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  IndianRupee,
  Moon,
  Sparkles,
  Users,
} from "lucide-react";
import TripPlannerForm, { defaultTrip } from "../components/forms/TripPlannerForm.jsx";
import DestinationImage from "../components/ui/DestinationImage.jsx";
import PageHeader from "../components/ui/PageHeader.jsx";
import {
  getDestination,
  preferenceLabel,
  travelStyles,
} from "../data/destinations.js";
import { formatDate, formatINR, nightsBetween } from "../lib/format.js";
import { saveTrip, loadTrip } from "../lib/tripStore.js";

export default function TripPlanner() {
  const stored = loadTrip();
  const [trip, setTrip] = useState(() => (stored ? { ...defaultTrip, ...stored } : defaultTrip));
  const [saved, setSaved] = useState(false);

  const destination = getDestination(trip.destination);
  const nights = nightsBetween(trip.startDate, trip.endDate);
  const totalBudget = Number(trip.budget) || 0;
  const perPerson = totalBudget / Math.max(trip.travellers, 1);
  const perDay = perPerson / Math.max(nights, 1);
  const style = travelStyles.find((item) => item.id === trip.style);
  const preferences = trip.preferences.map(preferenceLabel);

  const handleSubmit = (nextTrip) => {
    saveTrip(nextTrip);
    setSaved(true);
  };

  const checklist = useMemo(
    () => [
      { label: "Route & dates", done: Boolean(trip.source && nights > 0) },
      { label: "Traveller count", done: trip.travellers > 0 },
      { label: "Budget", done: totalBudget >= 5000 },
      { label: "Preferences", done: trip.preferences.length > 0 },
    ],
    [trip.source, trip.travellers, trip.preferences.length, nights, totalBudget]
  );

  return (
    <div>
      <PageHeader
        eyebrow="Step 1 · Trip brief"
        title="Tell the agent where you're going."
        description="This brief is the single input for every module in the workspace. Nothing is sent anywhere yet — the form validates locally and saves the draft in your browser."
        actions={
          <Link to="/ai-planner" className="btn-ghost">
            <Sparkles size={15} className="text-pine" />
            Open AI planner
          </Link>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr] lg:items-start">
        <section className="surface order-2 p-5 sm:p-7 lg:order-1">
          <TripPlannerForm trip={trip} onChange={setTrip} onSubmit={handleSubmit} />
        </section>

        <aside className="order-1 space-y-4 lg:order-2 lg:sticky lg:top-24">
          <div className="overflow-hidden rounded-3xl border border-ink/5 bg-white shadow-soft">
            <DestinationImage
              src={destination.image}
              alt={`${destination.city}, ${destination.country}`}
              className="h-40 w-full"
            >
              <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/30 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4 text-white">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.18em] text-white/60">
                    {destination.country}
                  </p>
                  <h2 className="text-xl leading-tight">{destination.city}</h2>
                </div>
                <span className="rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-medium backdrop-blur">
                  {destination.bestSeason}
                </span>
              </div>
            </DestinationImage>

            <div className="space-y-4 p-5">
              <div className="flex items-center gap-1.5 text-xs text-ink/50">
                <span className="font-medium text-ink">{trip.source}</span>
                <ArrowRight size={12} className="text-pine" />
                <span className="font-medium text-ink">
                  {destination.city}, {destination.country}
                </span>
              </div>

              <dl className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl bg-cloud px-3 py-2.5">
                  <dt className="flex items-center gap-1.5 text-ink/45">
                    <Clock size={12} /> Duration
                  </dt>
                  <dd className="mt-1 text-sm font-semibold text-ink">
                    {nights > 0 ? `${nights} nights` : "—"}
                  </dd>
                </div>
                <div className="rounded-xl bg-cloud px-3 py-2.5">
                  <dt className="flex items-center gap-1.5 text-ink/45">
                    <Users size={12} /> Travellers
                  </dt>
                  <dd className="mt-1 text-sm font-semibold text-ink">{trip.travellers}</dd>
                </div>
                <div className="col-span-2 rounded-xl bg-cloud px-3 py-2.5">
                  <dt className="flex items-center gap-1.5 text-ink/45">
                    <Moon size={12} /> Dates
                  </dt>
                  <dd className="mt-1 text-sm font-semibold text-ink">
                    {formatDate(trip.startDate, { year: undefined })} —{" "}
                    {formatDate(trip.endDate, { year: undefined })}
                  </dd>
                </div>
              </dl>

              <div className="rounded-xl border border-pine/15 bg-pine/[0.05] px-3.5 py-3">
                <p className="flex items-center justify-between text-xs text-ink/55">
                  <span className="flex items-center gap-1.5">
                    <IndianRupee size={12} /> Per person
                  </span>
                  <span className="font-display text-base text-ink">
                    {formatINR(perPerson)}
                  </span>
                </p>
                <p className="mt-1 flex items-center justify-between text-[11px] text-ink/45">
                  <span>Daily spend</span>
                  <span className="font-medium text-ink/70">
                    {formatINR(perDay)} / day
                  </span>
                </p>
              </div>

              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink/40">
                  Preferences
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {preferences.length ? (
                    preferences.map((label) => (
                      <span
                        key={label}
                        className="rounded-full bg-cloud px-2.5 py-1 text-[11px] font-medium text-ink/65"
                      >
                        {label}
                      </span>
                    ))
                  ) : (
                    <span className="text-[11px] text-ink/40">No preferences selected</span>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between rounded-xl bg-cloud px-3 py-2.5 text-[11px]">
                <span className="text-ink/45">Travel style</span>
                <span className="font-semibold text-ink">{style?.label}</span>
              </div>

              <div className="space-y-1.5 border-t border-ink/5 pt-3">
                {checklist.map((item) => (
                  <p
                    key={item.label}
                    className={`flex items-center gap-2 text-[11px] ${
                      item.done ? "text-pine" : "text-ink/35"
                    }`}
                  >
                    <CheckCircle2
                      size={12}
                      className={item.done ? "text-pine" : "text-ink/20"}
                    />
                    {item.label}
                  </p>
                ))}
              </div>

              <div className="space-y-2">
                <Link
                  to="/ai-planner"
                  state={{ autoGenerate: true }}
                  className="btn-primary w-full justify-center"
                  onClick={() => saveTrip(trip)}
                >
                  <Sparkles size={15} />
                  Generate AI Itinerary
                </Link>
                <Link
                  to="/ai-planner"
                  className="btn-ghost w-full justify-center text-xs"
                  onClick={() => saveTrip(trip)}
                >
                  Review brief in AI planner
                  <ArrowRight size={13} />
                </Link>
              </div>
              {saved ? (
                <p className="text-center text-[11px] font-medium text-pine">
                  Trip brief saved and synced.
                </p>
              ) : null}
            </div>
          </div>

          <p className="px-1 text-[11px] leading-relaxed text-ink/40">
            Powered by the FastAPI + LangChain backend with actual dataset lookups for
            flights, stays, attractions, and weather norms.
          </p>
        </aside>
      </div>
    </div>
  );
}
