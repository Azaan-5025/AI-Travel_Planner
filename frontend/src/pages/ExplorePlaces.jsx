import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  CalendarRange,
  Compass,
  MapPin,
  Sparkles,
  Star,
  Wallet,
} from "lucide-react";
import DestinationImage from "../components/ui/DestinationImage.jsx";
import PageHeader from "../components/ui/PageHeader.jsx";
import {
  destinations,
  preferenceLabel,
  travelPreferences,
} from "../data/destinations.js";
import { formatINR } from "../lib/format.js";

export default function ExplorePlaces() {
  const [interest, setInterest] = useState("all");
  const [sort, setSort] = useState("rating");

  const visible = useMemo(() => {
    const filtered =
      interest === "all"
        ? destinations
        : destinations.filter((destination) =>
            destination.interests.includes(interest)
          );
    return [...filtered].sort((a, b) =>
      sort === "budget" ? a.dailyBudget - b.dailyBudget : b.rating - a.rating
    );
  }, [interest, sort]);

  const featured = visible[0] ?? destinations[0];

  return (
    <div>
      <PageHeader
        eyebrow="Module · Places"
        title="Explore places"
        description="Editorial notes on each seed destination: what it feels like, when to go, and what a day there costs. The places tool will enrich these records with real points of interest."
        actions={
          <Link to="/planner" className="btn-ghost">
            <Compass size={15} className="text-pine" />
            Match to my trip
          </Link>
        }
      />

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setInterest("all")}
            className={`chip ${interest === "all" ? "chip-active" : ""}`}
          >
            All interests
          </button>
          {travelPreferences.slice(0, 6).map((preference) => (
            <button
              key={preference.id}
              type="button"
              onClick={() => setInterest(preference.id)}
              className={`chip ${interest === preference.id ? "chip-active" : ""}`}
            >
              {preference.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="text-ink/40">Sort</span>
          <select
            className="rounded-lg border border-ink/10 bg-white px-2.5 py-1.5 text-xs font-medium text-ink"
            value={sort}
            onChange={(event) => setSort(event.target.value)}
          >
            <option value="rating">Highest rated</option>
            <option value="budget">Lowest daily cost</option>
          </select>
        </div>
      </div>

      {visible.length > 0 && featured ? (
        <section className="mb-6 overflow-hidden rounded-3xl bg-ink">
          <div className="grid lg:grid-cols-[1.05fr_0.95fr]">
            <DestinationImage
              src={featured.image}
              alt={`${featured.city}, ${featured.country}`}
              className="h-56 w-full lg:h-full lg:min-h-[300px]"
            >
              <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/20 to-transparent lg:bg-gradient-to-r" />
            </DestinationImage>
            <div className="relative p-6 text-sand sm:p-8">
              <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-amber-soft">
                <Sparkles size={11} /> Featured destination
              </p>
              <h2 className="mt-2 text-3xl text-white">
                {featured.city}
                <span className="ml-2 align-middle text-sm font-sans font-normal text-white/40">
                  {featured.country}
                </span>
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-white/55">
                {featured.tagline}
              </p>

              <ul className="mt-5 space-y-2">
                {featured.highlights.map((highlight) => (
                  <li
                    key={highlight}
                    className="flex items-start gap-2 text-xs text-white/65"
                  >
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-amber" />
                    {highlight}
                  </li>
                ))}
              </ul>

              <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 border-t border-white/10 pt-4 text-[11px] text-white/50">
                <span className="flex items-center gap-1.5">
                  <CalendarRange size={12} className="text-amber" />
                  Best {featured.bestSeason}
                </span>
                <span className="flex items-center gap-1.5">
                  <Wallet size={12} className="text-amber" />
                  ≈ {formatINR(featured.dailyBudget)} / person / day
                </span>
                <span className="flex items-center gap-1.5">
                  <Star size={11} className="fill-amber text-amber" />
                  {featured.rating} sample score
                </span>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {visible.map((destination) => (
          <article
            key={destination.id}
            className="group overflow-hidden rounded-3xl border border-ink/5 bg-white shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift"
          >
            <DestinationImage
              src={destination.image}
              alt={`${destination.city}, ${destination.country}`}
              className="h-44 w-full"
              imgClassName="transition duration-700 group-hover:scale-105"
            >
              <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/10 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-4 text-white">
                <div>
                  <p className="flex items-center gap-1 text-[10px] uppercase tracking-[0.16em] text-white/60">
                    <MapPin size={10} /> {destination.country}
                  </p>
                  <h3 className="mt-0.5 text-lg leading-snug">{destination.city}</h3>
                </div>
                <span className="flex items-center gap-1 rounded-full bg-white/15 px-2 py-1 text-[10px] font-medium backdrop-blur">
                  <Star size={10} className="fill-amber text-amber" />
                  {destination.rating}
                </span>
              </div>
            </DestinationImage>

            <div className="p-4">
              <p className="text-xs leading-relaxed text-ink/55">{destination.tagline}</p>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {destination.interests.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-pine/[0.07] px-2 py-1 text-[10px] font-medium text-pine"
                  >
                    {preferenceLabel(tag)}
                  </span>
                ))}
              </div>

              <div className="mt-3 space-y-1.5 border-t border-ink/5 pt-3">
                {destination.highlights.slice(0, 2).map((highlight) => (
                  <p
                    key={highlight}
                    className="flex items-start gap-2 text-[11px] text-ink/50"
                  >
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-amber" />
                    {highlight}
                  </p>
                ))}
              </div>

              <div className="mt-3 flex items-center justify-between text-[11px]">
                <span className="text-ink/40">{destination.bestSeason}</span>
                <span className="font-semibold text-ink">
                  {formatINR(destination.dailyBudget)}/day
                </span>
              </div>
            </div>
          </article>
        ))}
      </div>

      {visible.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-ink/15 bg-white/60 p-10 text-center text-sm text-ink/45">
          No seed destination matches that interest yet.
        </p>
      ) : null}

      <section className="mt-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Local flavour</p>
            <h2 className="mt-1.5 text-xl">Experiences the agent can anchor a day around</h2>
          </div>
          <Link
            to="/ai-planner"
            className="hidden items-center gap-1.5 text-xs font-semibold text-pine sm:inline-flex"
          >
            See the planner
            <ArrowUpRight size={13} />
          </Link>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { title: "Sunrise temple walk", city: "Kyoto", time: "90 min", note: "Beat the crowds before 8am." },
            { title: "Market-to-table lunch", city: "Lisbon", time: "2 hrs", note: "Buy at the market, cook with a local." },
            { title: "Golden-hour lagoon soak", city: "Reykjavík", time: "3 hrs", note: "Geothermal water and sea air." },
            { title: "Riad rooftop dinner", city: "Marrakech", time: "Evening", note: "Slow menu, city sounds below." },
          ].map((experience) => (
            <div
              key={experience.title}
              className="rounded-2xl border border-ink/5 bg-white p-4 shadow-soft"
            >
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-pine">
                {experience.city}
              </p>
              <h3 className="mt-1.5 text-sm font-semibold text-ink">{experience.title}</h3>
              <p className="mt-1 text-[11px] leading-relaxed text-ink/50">
                {experience.note}
              </p>
              <p className="mt-3 text-[10px] text-ink/35">{experience.time}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
