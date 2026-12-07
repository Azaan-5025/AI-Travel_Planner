import { useState } from "react";
import {
  ArrowRight,
  CalendarDays,
  Check,
  Minus,
  Plus,
  Sparkles,
  Users,
} from "lucide-react";
import {
  destinations,
  sourceCities,
  travelPreferences,
  travelStyles,
} from "../../data/destinations.js";
import {
  getAlternativeDestination,
  getAlternativeSource,
  isSameCity,
} from "../../data/flightsData.js";
import { todayISO } from "../../lib/format.js";

/** Default brief used until the user edits it. */
export const defaultTrip = {
  source: "Mumbai",
  destination: "kyoto",
  startDate: todayISO(30),
  endDate: todayISO(36),
  travellers: 2,
  budget: 180000,
  preferences: ["culture", "food"],
  style: "comfort",
  pace: "balanced",
};

const paces = [
  { id: "relaxed", label: "Relaxed", hint: "2–3 activities a day" },
  { id: "balanced", label: "Balanced", hint: "A highlight plus free time" },
  { id: "packed", label: "Packed", hint: "See as much as possible" },
];

export default function TripPlannerForm({
  trip,
  onChange,
  onSubmit,
  submitLabel = "Create trip brief",
}) {
  const [error, setError] = useState("");

  const update = (patch) => {
    onChange({ ...trip, ...patch });
    setError("");
  };

  const togglePreference = (id) => {
    const active = trip.preferences.includes(id);
    update({
      preferences: active
        ? trip.preferences.filter((item) => item !== id)
        : [...trip.preferences, id],
    });
  };

  const changeTravellers = (delta) => {
    update({ travellers: Math.min(16, Math.max(1, trip.travellers + delta)) });
  };

  const handleSourceChange = (event) => {
    const nextSource = event.target.value;
    const destObj = destinations.find((d) => d.id === trip.destination);
    if (destObj && isSameCity(nextSource, destObj.city)) {
      const altDest = getAlternativeDestination(nextSource, destinations);
      update({ source: nextSource, destination: altDest });
    } else {
      update({ source: nextSource });
    }
  };

  const handleDestinationChange = (event) => {
    const nextDestId = event.target.value;
    const destObj = destinations.find((d) => d.id === nextDestId);
    if (destObj && isSameCity(trip.source, destObj.city)) {
      const altSource = getAlternativeSource(destObj.city, sourceCities);
      update({ destination: nextDestId, source: altSource });
    } else {
      update({ destination: nextDestId });
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!trip.source || !trip.destination) {
      setError("Pick both a source city and a destination.");
      return;
    }
    const destObj = destinations.find((d) => d.id === trip.destination);
    if (destObj && isSameCity(trip.source, destObj.city)) {
      setError("Origin and destination cannot be the same city. Please select different cities.");
      return;
    }
    if (!trip.startDate || !trip.endDate) {
      setError("Add your travel dates so the agent can plan the days.");
      return;
    }
    if (trip.endDate <= trip.startDate) {
      setError("The return date has to be after the departure date.");
      return;
    }
    if (!trip.budget || trip.budget < 5000) {
      setError("Set a trip budget of at least ₹5,000.");
      return;
    }
    setError("");
    onSubmit(trip);
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      <div>
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-lg text-ink">Trip details</h2>
          <span className="text-[11px] font-medium uppercase tracking-wider text-ink/40">
            Step 1 of 2
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="field-label" htmlFor="source">Source city</label>
            <select
              id="source"
              className="field"
              value={trip.source}
              onChange={handleSourceChange}
            >
              {sourceCities.map((city) => (
                <option key={city} value={city}>{city}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="field-label" htmlFor="destination">Destination</label>
            <select
              id="destination"
              className="field"
              value={trip.destination}
              onChange={handleDestinationChange}
            >
              {destinations.map((destination) => (
                <option key={destination.id} value={destination.id}>
                  {destination.city}, {destination.country}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="field-label" htmlFor="startDate">Departure</label>
            <div className="relative">
              <CalendarDays
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink/35"
              />
              <input
                id="startDate"
                type="date"
                min={todayISO(1)}
                className="field pl-9"
                value={trip.startDate}
                onChange={(event) => update({ startDate: event.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="field-label" htmlFor="endDate">Return</label>
            <div className="relative">
              <CalendarDays
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink/35"
              />
              <input
                id="endDate"
                type="date"
                min={trip.startDate || todayISO(1)}
                className="field pl-9"
                value={trip.endDate}
                onChange={(event) => update({ endDate: event.target.value })}
              />
            </div>
          </div>

          <div>
            <span className="field-label">Travellers</span>
            <div className="flex items-center justify-between rounded-xl border border-ink/10 bg-white px-2 py-1.5">
              <button
                type="button"
                onClick={() => changeTravellers(-1)}
                className="grid h-8 w-8 place-items-center rounded-lg bg-cloud text-ink/70 transition hover:bg-pine/10 hover:text-pine"
                aria-label="Remove a traveller"
              >
                <Minus size={14} />
              </button>
              <span className="flex items-center gap-2 text-sm font-semibold text-ink">
                <Users size={15} className="text-pine" />
                {trip.travellers} {trip.travellers === 1 ? "traveller" : "travellers"}
              </span>
              <button
                type="button"
                onClick={() => changeTravellers(1)}
                className="grid h-8 w-8 place-items-center rounded-lg bg-cloud text-ink/70 transition hover:bg-pine/10 hover:text-pine"
                aria-label="Add a traveller"
              >
                <Plus size={14} />
              </button>
            </div>
          </div>

          <div>
            <label className="field-label" htmlFor="budget">Total budget (INR)</label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-ink/40">
                ₹
              </span>
              <input
                id="budget"
                type="number"
                min={5000}
                step={1000}
                className="field pl-7"
                value={trip.budget}
                onChange={(event) => update({ budget: Number(event.target.value) })}
              />
            </div>
          </div>
        </div>
      </div>

      <div>
        <span className="field-label">Travel preferences</span>
        <div className="flex flex-wrap gap-2">
          {travelPreferences.map((preference) => {
            const active = trip.preferences.includes(preference.id);
            return (
              <button
                key={preference.id}
                type="button"
                onClick={() => togglePreference(preference.id)}
                aria-pressed={active}
                className={`chip ${active ? "chip-active" : ""}`}
              >
                {active ? <Check size={12} strokeWidth={3} /> : null}
                {preference.label}
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-xs text-ink/40">
          Pick as many as you like — these become constraints for the planner agent.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <span className="field-label">Travel style</span>
          <div className="grid gap-2">
            {travelStyles.map((style) => {
              const active = trip.style === style.id;
              return (
                <button
                  key={style.id}
                  type="button"
                  onClick={() => update({ style: style.id })}
                  className={`flex items-start justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition ${
                    active
                      ? "border-pine/30 bg-pine/[0.06]"
                      : "border-ink/10 bg-white hover:border-ink/20"
                  }`}
                >
                  <span>
                    <span className="block text-sm font-semibold text-ink">{style.label}</span>
                    <span className="block text-xs text-ink/45">{style.description}</span>
                  </span>
                  <span
                    className={`mt-1 grid h-4 w-4 shrink-0 place-items-center rounded-full border ${
                      active ? "border-pine bg-pine text-white" : "border-ink/20"
                    }`}
                  >
                    {active ? <Check size={10} strokeWidth={3} /> : null}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <span className="field-label">Daily pace</span>
          <div className="grid gap-2">
            {paces.map((pace) => {
              const active = trip.pace === pace.id;
              return (
                <button
                  key={pace.id}
                  type="button"
                  onClick={() => update({ pace: pace.id })}
                  className={`flex items-start justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition ${
                    active
                      ? "border-pine/30 bg-pine/[0.06]"
                      : "border-ink/10 bg-white hover:border-ink/20"
                  }`}
                >
                  <span>
                    <span className="block text-sm font-semibold text-ink">{pace.label}</span>
                    <span className="block text-xs text-ink/45">{pace.hint}</span>
                  </span>
                  <span
                    className={`mt-1 grid h-4 w-4 shrink-0 place-items-center rounded-full border ${
                      active ? "border-pine bg-pine text-white" : "border-ink/20"
                    }`}
                  >
                    {active ? <Check size={10} strokeWidth={3} /> : null}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
          {error}
        </p>
      ) : null}

      <div className="flex flex-col gap-2 border-t border-ink/5 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-center gap-1.5 text-xs text-ink/45">
          <Sparkles size={13} className="text-amber" />
          The LangChain agent will use this brief as its input.
        </p>
        <button type="submit" className="btn-primary">
          {submitLabel}
          <ArrowRight size={15} />
        </button>
      </div>
    </form>
  );
}
