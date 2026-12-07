import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, MapPin, Star, Wifi } from "lucide-react";
import DestinationImage from "../components/ui/DestinationImage.jsx";
import PageHeader from "../components/ui/PageHeader.jsx";
import SampleDataNote from "../components/ui/SampleDataNote.jsx";
import { destinations, travelStyles } from "../data/destinations.js";
import { hotels } from "../data/demoData.js";
import { formatINR } from "../lib/format.js";
import { loadTrip } from "../lib/tripStore.js";

const styleFilters = [{ id: "all", label: "All stays" }, ...travelStyles.map((style) => ({
  id: style.id,
  label: style.label,
}))];

export default function Hotels() {
  const saved = loadTrip();
  const [destinationId, setDestinationId] = useState(saved?.destination ?? "all");
  const [style, setStyle] = useState("all");

  const visible = useMemo(
    () =>
      hotels.filter(
        (hotel) =>
          (destinationId === "all" || hotel.destinationId === destinationId) &&
          (style === "all" || hotel.style === style)
      ),
    [destinationId, style]
  );

  const cityFor = (id) =>
    destinations.find((destination) => destination.id === id)?.city ?? "";

  return (
    <div>
      <PageHeader
        eyebrow="Module · Stays"
        title="Hotel recommendations"
        description="A shortlist of stays by area, style and nightly price. Every card is sample content prepared for the UI; the hotel tool will return live availability later."
        actions={
          <Link to="/budget" className="btn-ghost">
            Fit this into a budget
            <ArrowRight size={14} />
          </Link>
        }
      />

      <SampleDataNote className="mb-6">
        <span className="font-semibold text-ink">Curated sample listings.</span>{" "}
        Ratings, nightly prices and amenities are illustrative and cannot be booked.
      </SampleDataNote>

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {styleFilters.map((filter) => (
            <button
              key={filter.id}
              type="button"
              onClick={() => setStyle(filter.id)}
              className={`chip ${style === filter.id ? "chip-active" : ""}`}
            >
              {filter.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="text-ink/40">City</span>
          <select
            className="rounded-lg border border-ink/10 bg-white px-2.5 py-1.5 text-xs font-medium text-ink"
            value={destinationId}
            onChange={(event) => setDestinationId(event.target.value)}
          >
            <option value="all">All destinations</option>
            {destinations.map((destination) => (
              <option key={destination.id} value={destination.id}>
                {destination.city}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {visible.map((hotel) => (
          <article
            key={hotel.id}
            className="group flex flex-col overflow-hidden rounded-3xl border border-ink/5 bg-white shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift"
          >
            <DestinationImage
              src={hotel.image}
              alt={hotel.name}
              className="h-44 w-full"
              imgClassName="transition duration-700 group-hover:scale-105"
            >
              <div className="absolute inset-0 bg-gradient-to-t from-ink/70 via-transparent to-transparent" />
              <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-ink/70 backdrop-blur">
                {travelStyles.find((item) => item.id === hotel.style)?.label ?? "Stay"}
              </span>
              <span className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-ink/70 px-2 py-1 text-[10px] font-semibold text-white backdrop-blur">
                <Star size={10} className="fill-amber text-amber" />
                {hotel.rating}
              </span>
              <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                <p className="flex items-center gap-1 text-[10px] uppercase tracking-[0.14em] text-white/65">
                  <MapPin size={10} /> {cityFor(hotel.destinationId)}
                </p>
                <h2 className="mt-0.5 text-lg leading-snug">{hotel.name}</h2>
              </div>
            </DestinationImage>

            <div className="flex flex-1 flex-col p-4">
              <p className="text-[11px] text-ink/45">{hotel.area}</p>
              <p className="mt-2 flex-1 text-xs leading-relaxed text-ink/60">{hotel.note}</p>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {hotel.amenities.map((amenity) => (
                  <span
                    key={amenity}
                    className="rounded-full bg-cloud px-2 py-1 text-[10px] font-medium text-ink/55"
                  >
                    {amenity}
                  </span>
                ))}
              </div>

              <div className="mt-4 flex items-end justify-between border-t border-ink/5 pt-3">
                <div>
                  <p className="font-display text-lg leading-none text-ink">
                    {formatINR(hotel.pricePerNight)}
                  </p>
                  <p className="mt-1 text-[10px] text-ink/40">per night · sample rate</p>
                </div>
                <span className="flex items-center gap-1 text-[10px] text-ink/35">
                  <Wifi size={11} /> {hotel.reviews} reviews
                </span>
              </div>
            </div>
          </article>
        ))}
      </div>

      {visible.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-ink/15 bg-white/60 p-10 text-center">
          <p className="text-sm font-medium text-ink/60">No sample stays here yet.</p>
          <button
            type="button"
            onClick={() => {
              setStyle("all");
              setDestinationId("all");
            }}
            className="btn-primary mt-4"
          >
            Reset filters
          </button>
        </div>
      ) : null}

      <section className="mt-8 rounded-3xl border border-pine/15 bg-pine/[0.045] p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base text-ink">How stays get picked</h2>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-ink/55">
              The recommendation logic will weight nightly price against your total
              budget, walking distance from the day plan, and the preference tags in
              your trip brief — then explain the trade-off for each shortlisted stay.
            </p>
          </div>
          <Link to="/planner" className="btn-ghost shrink-0">
            Adjust preferences
            <ArrowRight size={14} />
          </Link>
        </div>
      </section>
    </div>
  );
}
