import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, IndianRupee, Info, Minus, Plus, Sparkles } from "lucide-react";
import { BudgetBars, BudgetDonut } from "../components/charts/BudgetCharts.jsx";
import PageHeader from "../components/ui/PageHeader.jsx";
import StatCard from "../components/ui/StatCard.jsx";
import { getDestination, travelStyles } from "../data/destinations.js";
import { computeBudget } from "../lib/budget.js";
import { formatINR, nightsBetween } from "../lib/format.js";
import { loadTrip } from "../lib/tripStore.js";

export default function BudgetPlanner() {
  const saved = loadTrip();
  const [total, setTotal] = useState(saved?.budget ?? 180000);
  const [travellers, setTravellers] = useState(saved?.travellers ?? 2);
  const [startDate, setStartDate] = useState(saved?.startDate ?? "");
  const [endDate, setEndDate] = useState(saved?.endDate ?? "");
  const [style, setStyle] = useState(saved?.style ?? "comfort");

  const destination = getDestination(saved?.destination ?? "kyoto");
  const nights = nightsBetween(startDate, endDate) || 6;
  const breakdown = useMemo(
    () => computeBudget({ total: Number(total) || 0, travellers, nights, style }),
    [total, travellers, nights, style]
  );

  const nightlyStay = Math.round(
    (breakdown.categories.find((item) => item.id === "stay")?.amount ?? 0) / nights
  );

  return (
    <div>
      <PageHeader
        eyebrow="Module · Budget"
        title="Budget planner"
        description="Split a trip budget across stays, transport, food, activities and a buffer. All maths runs in the browser for now; the LangChain budget tool will own this logic server-side."
        actions={
          <Link to="/hotels" className="btn-ghost">
            Compare stays
            <ArrowRight size={14} />
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          icon={IndianRupee}
          label="Total budget"
          value={formatINR(breakdown.total)}
          hint={`${travellers} travellers · ${nights} nights`}
        />
        <StatCard
          icon={Sparkles}
          label="Per person"
          value={formatINR(breakdown.perPerson)}
          hint={`${formatINR(breakdown.perPersonPerDay)} per day`}
        />
        <StatCard
          icon={Info}
          label="Average stay budget"
          value={`${formatINR(nightlyStay)}/night`}
          hint={`Accommodation share for ${destination.city}`}
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[0.85fr_1.15fr] lg:items-start">
        <section className="surface p-5 sm:p-6">
          <h2 className="text-lg">Tune the plan</h2>
          <p className="mt-1 text-xs text-ink/45">
            Changes recalculate the splits instantly.
          </p>

          <div className="mt-5 space-y-4">
            <div>
              <label className="field-label" htmlFor="budget-total">
                Total budget (INR)
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-ink/40">
                  ₹
                </span>
                <input
                  id="budget-total"
                  type="number"
                  min={10000}
                  step={5000}
                  className="field pl-7 font-medium"
                  value={total}
                  onChange={(event) => setTotal(event.target.value)}
                />
              </div>
              <input
                type="range"
                min={25000}
                max={600000}
                step={5000}
                value={Number(total) || 0}
                onChange={(event) => setTotal(event.target.value)}
                className="mt-3 w-full accent-pine"
                aria-label="Budget slider"
              />
              <div className="flex justify-between text-[10px] text-ink/35">
                <span>₹25k</span>
                <span>₹6L</span>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <span className="field-label">Travellers</span>
                <div className="flex items-center justify-between rounded-xl border border-ink/10 bg-white px-2 py-1.5">
                  <button
                    type="button"
                    onClick={() => setTravellers((value) => Math.max(1, value - 1))}
                    className="grid h-8 w-8 place-items-center rounded-lg bg-cloud text-ink/60 hover:text-pine"
                    aria-label="Fewer travellers"
                  >
                    <Minus size={13} />
                  </button>
                  <span className="text-sm font-semibold">{travellers}</span>
                  <button
                    type="button"
                    onClick={() => setTravellers((value) => Math.min(16, value + 1))}
                    className="grid h-8 w-8 place-items-center rounded-lg bg-cloud text-ink/60 hover:text-pine"
                    aria-label="More travellers"
                  >
                    <Plus size={13} />
                  </button>
                </div>
              </div>
              <div>
                <label className="field-label" htmlFor="nights">Nights</label>
                <input
                  id="nights"
                  type="number"
                  min={1}
                  max={45}
                  className="field"
                  value={nights}
                  onChange={(event) => {
                    const next = Number(event.target.value);
                    if (!startDate) return;
                    const date = new Date(startDate);
                    date.setDate(date.getDate() + Math.max(1, next));
                    setEndDate(date.toISOString().slice(0, 10));
                  }}
                />
                <p className="mt-1 text-[10px] text-ink/35">
                  {startDate
                    ? "Adjusts the return date from your trip brief"
                    : "Set dates in the trip planner for exact nights"}
                </p>
              </div>
            </div>

            <div>
              <span className="field-label">Travel style</span>
              <div className="grid grid-cols-3 gap-2">
                {travelStyles.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setStyle(option.id)}
                    className={`rounded-xl border px-2 py-2.5 text-center transition ${
                      style === option.id
                        ? "border-pine/30 bg-pine/[0.07] text-pine"
                        : "border-ink/10 bg-white text-ink/60 hover:border-ink/20"
                    }`}
                  >
                    <span className="block text-xs font-semibold">{option.label}</span>
                  </button>
                ))}
              </div>
              <p className="mt-2 text-[11px] text-ink/40">
                {travelStyles.find((option) => option.id === style)?.description}
              </p>
            </div>

            <div className="rounded-xl border border-ink/5 bg-cloud/70 p-3.5 text-[11px] leading-relaxed text-ink/50">
              <p className="flex items-center gap-1.5 font-semibold text-ink/70">
                <Info size={12} className="text-pine" /> How the split works
              </p>
              <p className="mt-1">
                The percentages are fixed planning defaults, not market rates. Once
                the agent is live it will rebuild these shares from live quotes and
                flag when a category can't fit.
              </p>
            </div>
          </div>
        </section>

        <div className="space-y-6">
          <section className="surface p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg">Where the money goes</h2>
              <span className="rounded-full bg-cloud px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-ink/45">
                {formatINR(breakdown.dailyAllIn)} / night all-in
              </span>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <BudgetDonut data={breakdown.categories} total={breakdown.total} />
              <BudgetBars data={breakdown.categories} />
            </div>

            <div className="mt-3 overflow-hidden rounded-2xl border border-ink/5">
              <table className="w-full text-left text-xs">
                <thead className="bg-cloud text-[10px] uppercase tracking-wider text-ink/40">
                  <tr>
                    <th className="px-3 py-2 font-medium">Category</th>
                    <th className="px-3 py-2 text-right font-medium">Share</th>
                    <th className="px-3 py-2 text-right font-medium">Amount</th>
                    <th className="hidden px-3 py-2 text-right font-medium sm:table-cell">
                      Per day
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {breakdown.categories.map((category) => (
                    <tr key={category.id} className="border-t border-ink/5">
                      <td className="px-3 py-2.5">
                        <span className="flex items-center gap-2">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: category.color }}
                          />
                          <span>
                            <span className="block font-medium text-ink">{category.label}</span>
                            <span className="block text-[10px] text-ink/35">
                              {category.note}
                            </span>
                          </span>
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-ink/50">
                        {Math.round(category.share * 100)}%
                      </td>
                      <td className="px-3 py-2.5 text-right font-semibold tabular-nums text-ink">
                        {formatINR(category.amount)}
                      </td>
                      <td className="hidden px-3 py-2.5 text-right tabular-nums text-ink/45 sm:table-cell">
                        {formatINR(category.perDay)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-ink/10 bg-pine/[0.04]">
                    <td className="px-3 py-2.5 font-semibold text-ink">Total</td>
                    <td className="px-3 py-2.5 text-right text-ink/40">100%</td>
                    <td className="px-3 py-2.5 text-right font-display text-sm text-ink">
                      {formatINR(breakdown.total)}
                    </td>
                    <td className="hidden px-3 py-2.5 text-right text-ink/40 sm:table-cell">
                      {formatINR(breakdown.dailyAllIn)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </section>

          <section className="rounded-3xl bg-ink p-5 text-sand sm:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base text-sand">Ready to hand this to the agent?</h2>
                <p className="mt-1 max-w-md text-xs leading-relaxed text-white/45">
                  Save the brief and the AI planner screen will pick up the same
                  budget, dates and traveller count.
                </p>
              </div>
              <Link
                to="/ai-planner"
                className="inline-flex shrink-0 items-center gap-2 rounded-full bg-amber px-4 py-2.5 text-xs font-semibold text-ink transition hover:bg-amber-soft"
              >
                Open AI planner
                <ArrowRight size={14} />
              </Link>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
