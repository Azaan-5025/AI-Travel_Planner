import { useEffect, useMemo, useState } from "react";
import { CloudRain, Droplets, Loader2, Sparkles, Sun, ThermometerSun, Wind, AlertCircle } from "lucide-react";
import WeatherChart from "../components/charts/WeatherChart.jsx";
import PageHeader from "../components/ui/PageHeader.jsx";
import SampleDataNote from "../components/ui/SampleDataNote.jsx";
import StatCard from "../components/ui/StatCard.jsx";
import { destinations, getDestination } from "../data/destinations.js";
import { buildForecast } from "../data/demoData.js";
import { loadTrip } from "../lib/tripStore.js";
import { getWeather } from "../lib/api.js";

const packingFallback = {
  warm: ["Light layers", "Breathable shirts", "Sun hat", "Reef-safe sunscreen"],
  cool: ["Warm mid-layer", "Waterproof shell", "Walking boots", "Beanie"],
};

export default function Weather() {
  const saved = loadTrip();
  const [destinationId, setDestinationId] = useState(saved?.destination ?? "bali");
  const destination = getDestination(destinationId);
  const fallbackForecast = useMemo(() => buildForecast(destination), [destination]);

  const [weatherData, setWeatherData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Fetch real Open-Meteo weather or fallback climate normals
  useEffect(() => {
    let isMounted = true;
    const controller = new AbortController();

    async function fetchWeather() {
      setLoading(true);
      setError(null);
      try {
        const city = destination?.city || "Bali";
        const res = await getWeather(
          city,
          saved?.startDate,
          saved?.endDate,
          controller.signal
        );
        if (isMounted) {
          setWeatherData(res);
        }
      } catch (err) {
        if (err.name !== "AbortError" && isMounted) {
          setError(err.message || "Failed to load live weather.");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    fetchWeather();

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, [destinationId, destination?.city, saved?.startDate, saved?.endDate]);

  // Transform data for WeatherChart and Day cards
  const chartData = useMemo(() => {
    if (weatherData?.days && weatherData.days.length > 0) {
      return weatherData.days.map((d) => ({
        label: d.day_label || d.date,
        high: Math.round(d.high_c),
        low: Math.round(d.low_c),
        rain: d.precipitation_probability ?? 0,
        condition: d.condition || "Fair",
        isRainy: d.is_rainy,
      }));
    }
    return fallbackForecast;
  }, [weatherData, fallbackForecast]);

  const avgHigh = weatherData?.summary_metrics?.avg_high_c
    ? Math.round(weatherData.summary_metrics.avg_high_c)
    : Math.round(chartData.reduce((sum, day) => sum + day.high, 0) / chartData.length);

  const avgLow = weatherData?.summary_metrics?.avg_low_c
    ? Math.round(weatherData.summary_metrics.avg_low_c)
    : Math.round(chartData.reduce((sum, day) => sum + day.low, 0) / chartData.length);

  const rainyDays = weatherData?.summary_metrics?.rainy_days_count !== undefined
    ? weatherData.summary_metrics.rainy_days_count
    : chartData.filter((day) => day.rain >= 40).length;

  const totalDays = weatherData?.summary_metrics?.total_days || chartData.length || 5;

  const tips = weatherData?.packing_suggestions && weatherData.packing_suggestions.length > 0
    ? weatherData.packing_suggestions
    : (destination.climate.high >= 22 ? packingFallback.warm : packingFallback.cool);

  const itineraryTips = weatherData?.itinerary_tips && weatherData.itinerary_tips.length > 0
    ? weatherData.itinerary_tips
    : [
        `Outdoor highlights get moved to the clearer days (${chartData
          .filter((day) => day.rain < 40)
          .map((day) => day.label)
          .join(", ") || "none"}).`,
        "Indoor experiences are kept as a wet-weather fallback each day.",
        "Packing notes are attached to the itinerary, not stored as a separate step.",
      ];

  const isLive = weatherData?.is_live;

  return (
    <div>
      <PageHeader
        eyebrow="Module · Weather"
        title="Weather outlook"
        description="Daily high/low temperature forecasts, precipitation probability, and weather condition codes powered by Open-Meteo."
        actions={
          <div className="flex items-center gap-3">
            {loading && (
              <span className="flex items-center gap-1.5 text-xs text-ink/50">
                <Loader2 size={13} className="animate-spin text-pine" /> Updating...
              </span>
            )}
            <select
              className="rounded-xl border border-ink/10 bg-white px-3 py-2 text-sm font-medium text-ink shadow-sm focus:border-pine focus:outline-none"
              value={destinationId}
              onChange={(event) => setDestinationId(event.target.value)}
              aria-label="Choose destination"
            >
              {destinations.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.city}
                </option>
              ))}
            </select>
          </div>
        }
      />

      {/* Live vs Historical Banner */}
      {isLive ? (
        <div className="mb-6 flex flex-col gap-2 rounded-2xl border border-pine/30 bg-pine/[0.06] p-4 text-xs text-ink sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start sm:items-center gap-2.5">
            <span className="relative mt-0.5 sm:mt-0 flex h-2.5 w-2.5 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-pine opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-pine" />
            </span>
            <div>
              <span className="font-semibold text-pine">Live Open-Meteo Forecast Active</span>
              <span className="text-ink/75">
                {" "}— Showing live {totalDays}-day forecasts for {destination.city} with daily temperatures, precipitation probability, and condition codes.
              </span>
            </div>
          </div>
          <span className="inline-flex self-start sm:self-auto items-center gap-1 rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-pine shadow-sm border border-pine/20">
            <Sparkles size={11} /> Open-Meteo API
          </span>
        </div>
      ) : (
        <SampleDataNote className="mb-6">
          <span className="font-semibold text-ink">Historical Seasonal Climate Norms.</span>{" "}
          {weatherData?.note ||
            "Trip dates exceed the 16-day live forecast window or weather service fallback is active. Showing historical climate averages."}
        </SampleDataNote>
      )}

      {error && (
        <div className="mb-6 flex items-center gap-2 rounded-2xl border border-ember/20 bg-ember/5 px-4 py-3 text-xs text-ember">
          <AlertCircle size={14} className="shrink-0" />
          <span>Notice: {error} Using cached or historical climate normals.</span>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={ThermometerSun}
          label="Average high"
          value={`${avgHigh}°C`}
          hint={`${destination.city} · ${isLive ? "Live forecast" : "Climate estimate"}`}
        />
        <StatCard
          icon={Sun}
          label="Average low"
          value={`${avgLow}°C`}
          hint={`Humidity ≈ ${weatherData?.typical_humidity_percent ?? destination.climate.humidity}%`}
        />
        <StatCard
          icon={CloudRain}
          label="Rainy days"
          value={`${rainyDays} of ${totalDays}`}
          hint={isLive ? "Days with ≥40% rain probability" : "≥ 40% chance in sample"}
        />
        <StatCard
          icon={Wind}
          label="Best season"
          value={destination.bestSeasonShort || destination.bestSeason}
          hint={destination.bestSeason}
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.35fr_0.65fr] lg:items-start">
        <section className="surface p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg">
                {isLive ? `${totalDays}-Day live forecast` : "Five-day climate sample"}
              </h2>
              <p className="mt-1 text-xs text-ink/45">
                Temperature range with rain probability
              </p>
            </div>
            <span className="hidden items-center gap-1.5 rounded-full bg-cloud px-3 py-1.5 text-[10px] font-medium uppercase tracking-wider text-ink/45 sm:inline-flex">
              {destination.city}
            </span>
          </div>

          <div className="mt-4">
            <WeatherChart data={chartData} />
          </div>

          <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
            {chartData.map((day, idx) => (
              <div
                key={`${day.label}-${idx}`}
                className="rounded-2xl border border-ink/5 bg-cloud/70 p-3 text-center transition hover:border-ink/15 hover:bg-cloud"
              >
                <p className="text-[10px] font-semibold uppercase tracking-wider text-ink/40">
                  {day.label}
                </p>
                <p className="mt-1.5 font-display text-lg leading-none text-ink">
                  {day.high}°
                  <span className="ml-1 text-xs text-ink/40">{day.low}°</span>
                </p>
                {day.condition && (
                  <p className="mt-1 text-[11px] font-medium text-ink/70 truncate" title={day.condition}>
                    {day.condition}
                  </p>
                )}
                <p className="mt-1.5 flex items-center justify-center gap-1 text-[10px] text-pine font-medium">
                  <Droplets size={10} /> {day.rain}%
                </p>
              </div>
            ))}
          </div>
        </section>

        <div className="space-y-4">
          <section className="surface p-5">
            <h2 className="text-base">Plan around the weather</h2>
            <p className="mt-1 text-xs leading-relaxed text-ink/45">
              How the LangChain travel agent plans with this weather profile.
            </p>
            <ul className="mt-3 space-y-2.5 text-xs text-ink/60">
              {itineraryTips.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-pine" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-3xl bg-ink p-5 text-sand">
            <div className="flex items-center justify-between">
              <h2 className="text-base text-sand">Packing cues</h2>
              <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] text-sand/70">
                {isLive ? "Live weather based" : "Seasonal range"}
              </span>
            </div>
            <p className="mt-1 text-[11px] text-white/40">
              {isLive ? "Recommended gear for upcoming conditions." : "Suggested from typical climate range."}
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {tips.map((tip, idx) => (
                <span
                  key={idx}
                  className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] text-white/75"
                >
                  {tip}
                </span>
              ))}
            </div>
            <p className="mt-4 text-[10px] leading-relaxed text-white/30">
              Generated dynamically from temperature thresholds and precipitation odds.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
