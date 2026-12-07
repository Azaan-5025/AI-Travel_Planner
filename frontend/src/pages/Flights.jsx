import { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertCircle,
  ArrowRight,
  Luggage,
  Plane,
  PlaneTakeoff,
  Users,
} from "lucide-react";
import PageHeader from "../components/ui/PageHeader.jsx";
import SampleDataNote from "../components/ui/SampleDataNote.jsx";
import { destinations, getDestination, sourceCities } from "../data/destinations.js";
import {
  buildFareTrendForRoute,
  getAlternativeDestination,
  getAlternativeSource,
  getFlightsForRoute,
  isSameCity,
} from "../data/flightsData.js";
import { chartTooltipStyle } from "../lib/budget.js";
import { formatDate, formatINR } from "../lib/format.js";
import { loadTrip } from "../lib/tripStore.js";

const stopFilters = [
  { id: "all", label: "Any stops" },
  { id: "0", label: "Non-stop" },
  { id: "1", label: "1 stop" },
];

export default function Flights() {
  const saved = loadTrip();

  // Sensible different default cities: FROM = Mumbai, TO = Delhi
  const initialSource = saved?.source ?? "Mumbai";
  const initialDestinationId = (() => {
    if (saved?.destination) {
      const dest = getDestination(saved.destination);
      if (!isSameCity(initialSource, dest.city)) {
        return saved.destination;
      }
    }
    return isSameCity(initialSource, "Mumbai") ? "delhi" : "mumbai";
  })();

  const [source, setSource] = useState(initialSource);
  const [destinationId, setDestinationId] = useState(initialDestinationId);
  const [date, setDate] = useState(saved?.startDate ?? "");
  const [travellers, setTravellers] = useState(saved?.travellers ?? 2);
  const [stops, setStops] = useState("all");
  const [sort, setSort] = useState("price");

  const destination = getDestination(destinationId);
  const sameCity = isSameCity(source, destination.city);

  // Prevent same city when FROM changes
  const handleSourceChange = (event) => {
    const nextSource = event.target.value;
    setSource(nextSource);
    const currentDest = getDestination(destinationId);
    if (isSameCity(nextSource, currentDest.city)) {
      const altDestId = getAlternativeDestination(nextSource, destinations);
      setDestinationId(altDestId);
    }
  };

  // Prevent same city when TO changes
  const handleDestinationChange = (event) => {
    const nextDestId = event.target.value;
    setDestinationId(nextDestId);
    const nextDest = getDestination(nextDestId);
    if (isSameCity(source, nextDest.city)) {
      const altSource = getAlternativeSource(nextDest.city, sourceCities);
      setSource(altSource);
    }
  };

  // Filter flight results using selected origin and destination
  const options = useMemo(
    () => (sameCity ? [] : getFlightsForRoute(source, destination)),
    [sameCity, source, destination]
  );

  // Fare trend for selected route
  const trend = useMemo(
    () => buildFareTrendForRoute(destination, options, sameCity),
    [destination, options, sameCity]
  );

  const visible = useMemo(() => {
    const filtered =
      stops === "all" ? options : options.filter((item) => String(item.stops) === stops);
    return [...filtered].sort((a, b) =>
      sort === "duration"
        ? (a.durationHours ?? parseFloat(a.duration)) - (b.durationHours ?? parseFloat(b.duration))
        : a.price - b.price
    );
  }, [options, stops, sort]);

  const cheapest =
    !sameCity && options.length > 0 ? Math.min(...options.map((item) => item.price)) : null;

  return (
    <div>
      <PageHeader
        eyebrow="Module · Flights"
        title="Flight search"
        description="Route options generated from the sample dataset so the comparison layout can be reviewed. Fares are indicative and nothing here is bookable."
      />

      <SampleDataNote className="mb-6">
        <span className="font-semibold text-ink">Illustrative fares only.</span>{" "}
        No airline or GDS provider is connected. Route results are mapped from the sample
        dataset (flights.json); live booking data is not supported.
      </SampleDataNote>

      {/* Search bar */}
      <section className="surface p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className="field-label" htmlFor="from">From</label>
            <select
              id="from"
              className="field"
              value={source}
              onChange={handleSourceChange}
            >
              {sourceCities.map((city) => (
                <option key={city} value={city}>{city}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="field-label" htmlFor="to">To</label>
            <select
              id="to"
              className="field"
              value={destinationId}
              onChange={handleDestinationChange}
            >
              {destinations.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.city}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="field-label" htmlFor="depart">Departure</label>
            <input
              id="depart"
              type="date"
              className="field"
              value={date}
              onChange={(event) => setDate(event.target.value)}
            />
          </div>
          <div>
            <label className="field-label" htmlFor="pax">Travellers</label>
            <select
              id="pax"
              className="field"
              value={travellers}
              onChange={(event) => setTravellers(Number(event.target.value))}
            >
              {[1, 2, 3, 4, 5, 6].map((count) => (
                <option key={count} value={count}>
                  {count} {count === 1 ? "traveller" : "travellers"}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-end">
            <div className="flex w-full items-center justify-between rounded-xl bg-ink px-4 py-2.5 text-sand">
              <div className="text-[10px] uppercase tracking-[0.14em] text-sand/50">
                Best fare
                <p className="mt-0.5 font-display text-base normal-case tracking-normal text-sand">
                  {cheapest ? formatINR(cheapest) : "N/A"}
                </p>
              </div>
              <PlaneTakeoff size={18} className="text-amber" />
            </div>
          </div>
        </div>

        {/* Same-city error validation message */}
        {sameCity && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-700"
          >
            <AlertCircle size={18} className="mt-0.5 shrink-0 text-red-600" />
            <div>
              <p className="font-semibold text-red-800">
                Origin and destination cannot be the same city.
              </p>
              <p className="mt-0.5 text-red-600">
                Please select different departure and arrival cities. Commercial flights cannot be operated within the same city.
              </p>
            </div>
          </div>
        )}
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px] lg:items-start">
        <div>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap gap-1.5">
              {stopFilters.map((filter) => (
                <button
                  key={filter.id}
                  type="button"
                  onClick={() => setStops(filter.id)}
                  className={`chip ${stops === filter.id ? "chip-active" : ""}`}
                >
                  {filter.label}
                </button>
              ))}
            </div>
            <div className="ml-auto flex items-center gap-2 text-xs">
              <span className="text-ink/40">Sort</span>
              <select
                className="rounded-lg border border-ink/10 bg-white px-2.5 py-1.5 text-xs font-medium text-ink"
                value={sort}
                onChange={(event) => setSort(event.target.value)}
              >
                <option value="price">Lowest fare</option>
                <option value="duration">Shortest duration</option>
              </select>
            </div>
          </div>

          <div className="space-y-3">
            {visible.map((flight) => (
              <article
                key={flight.id}
                className="group rounded-2xl border border-ink/5 bg-white p-4 shadow-soft transition hover:border-pine/20 sm:p-5"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <div className="flex min-w-0 items-center gap-3 sm:w-[190px]">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-cloud text-pine">
                      <Plane size={17} />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">
                        {flight.airline}
                      </p>
                      <p className="text-[11px] text-ink/40">{flight.code}</p>
                    </div>
                  </div>

                  <div className="flex flex-1 items-center gap-3">
                    <div className="text-left">
                      <p className="font-display text-lg leading-none text-ink">
                        {flight.departTime}
                      </p>
                      <p className="mt-1 text-[10px] uppercase tracking-wider text-ink/35">
                        {source}
                      </p>
                    </div>
                    <div className="flex flex-1 flex-col items-center">
                      <p className="text-[10px] text-ink/40">{flight.duration}</p>
                      <div className="my-1 flex w-full items-center gap-1">
                        <span className="h-1.5 w-1.5 rounded-full border border-pine/40" />
                        <span className="h-px flex-1 bg-ink/15" />
                        <span className="rounded-full bg-cloud px-1.5 text-[9px] text-ink/45">
                          {flight.stopsLabel}
                        </span>
                        <span className="h-px flex-1 bg-ink/15" />
                        <ArrowRight size={11} className="text-pine/50" />
                      </div>
                      <p className="text-[10px] text-ink/35">{flight.cabin}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-display text-lg leading-none text-ink">
                        {flight.arriveTime}
                      </p>
                      <p className="mt-1 text-[10px] uppercase tracking-wider text-ink/35">
                        {destination.city}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-4 border-t border-dashed border-ink/10 pt-3 sm:w-[150px] sm:flex-col sm:items-end sm:border-0 sm:pt-0">
                    <div className="text-right">
                      <p className="font-display text-xl leading-none text-ink">
                        {formatINR(flight.price)}
                      </p>
                      <p className="mt-1 text-[10px] text-ink/40">
                        per traveller · one way
                      </p>
                    </div>
                    <span className="rounded-full border border-ink/10 px-2.5 py-1 text-[10px] font-medium text-ink/50">
                      {flight.tag}
                    </span>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-ink/5 pt-3 text-[11px] text-ink/45">
                  <span className="flex items-center gap-1.5">
                    <Luggage size={12} /> {flight.baggage}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Users size={12} /> {travellers} travelling
                  </span>
                  <span className="ml-auto text-[10px] uppercase tracking-wider text-ink/30">
                    {flight.isDatasetFlight ? "Dataset record · flights.json" : "Sample fare · not bookable"}
                  </span>
                </div>
              </article>
            ))}

            {/* Empty states */}
            {!sameCity && options.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-ink/15 bg-white/70 p-8 text-center text-sm">
                <p className="font-semibold text-ink">No sample flights available for this route.</p>
                <p className="mt-1 text-xs text-ink/50">
                  The static sample dataset (flights.json) does not contain scheduled flights between {source} and {destination.city}.
                </p>
                <p className="mt-2 text-xs font-medium text-pine">
                  Available dataset routes include: Mumbai → Goa, Mumbai → Hyderabad, Bangalore → Delhi, Chennai → Mumbai, or Jaipur → Delhi.
                </p>
              </div>
            ) : null}

            {!sameCity && options.length > 0 && visible.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-ink/15 bg-white/60 p-8 text-center text-sm text-ink/45">
                No sample routes match this stop filter. Try “Any stops”.
              </div>
            ) : null}
          </div>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24">
          <section className="surface p-5">
            <h2 className="text-base">Fare trend</h2>
            <p className="mt-1 text-[11px] leading-relaxed text-ink/45">
              {trend.length > 0
                ? `Sample seven-day pattern for ${source} → ${destination.city}. Indicative rates based on sample flights.`
                : `Fare trend is unavailable for ${source} → ${destination.city}.`}
            </p>
            {trend.length > 0 ? (
              <div className="mt-4 h-[170px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trend} margin={{ top: 6, right: 4, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="fareFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#0E5A54" stopOpacity={0.28} />
                        <stop offset="100%" stopColor="#0E5A54" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="rgba(11,29,38,0.08)"
                    />
                    <XAxis
                      dataKey="day"
                      tick={{ fontSize: 10, fill: "rgba(11,29,38,0.5)" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tickFormatter={(value) => `${Math.round(value / 1000)}k`}
                      tick={{ fontSize: 10, fill: "rgba(11,29,38,0.4)" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={chartTooltipStyle}
                      formatter={(value) => [formatINR(value), "Sample fare"]}
                    />
                    <Area
                      type="monotone"
                      dataKey="fare"
                      stroke="#0E5A54"
                      strokeWidth={2.4}
                      fill="url(#fareFill)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="mt-4 rounded-xl border border-dashed border-ink/10 bg-cloud/50 p-6 text-center text-xs text-ink/40">
                {sameCity
                  ? "Fare trend unavailable for identical origin and destination."
                  : "No fare trend available for this route in flights.json."}
              </div>
            )}
          </section>

          <section className="rounded-2xl bg-ink p-5 text-sand">
            <h2 className="text-base text-sand">Route snapshot</h2>
            <dl className="mt-3 space-y-2 text-[11px]">
              {[
                ["Route", `${source} → ${destination.city}${sameCity ? " (Invalid)" : ""}`],
                [
                  "Flight time",
                  sameCity
                    ? "N/A (same city)"
                    : options.length > 0
                    ? options[0].duration || `${Math.floor(destination.flight.hours)}h ${Math.round((destination.flight.hours % 1) * 60)}m`
                    : "Route unavailable in dataset",
                ],
                ["Departure", date ? formatDate(date) : "Not set"],
                ["Cabin", "Economy (sample)"],
                [
                  "Data status",
                  sameCity
                    ? "Invalid selection"
                    : options.length > 0
                    ? options[0].isDatasetFlight
                      ? "Ground-truth flight (flights.json)"
                      : "International sample"
                    : "Not in flights.json",
                ],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="flex items-center justify-between gap-3 border-b border-white/10 pb-2 last:border-0"
                >
                  <dt className="text-white/40">{label}</dt>
                  <dd className="text-right font-medium text-sand">{value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 text-[10px] leading-relaxed text-white/35">
              Sample route figures for layout inspection. Not live booking data.
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
