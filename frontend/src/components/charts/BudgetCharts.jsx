import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { chartTooltipStyle } from "../../lib/budget.js";
import { formatINR } from "../../lib/format.js";

const compact = (value) => `₹${Math.round(value / 1000)}k`;

export function BudgetDonut({ data, total }) {
  return (
    <div className="relative h-[240px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="amount"
            nameKey="label"
            innerRadius={68}
            outerRadius={96}
            paddingAngle={3}
            stroke="none"
          >
            {data.map((entry) => (
              <Cell key={entry.id} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={chartTooltipStyle}
            formatter={(value) => formatINR(value)}
          />
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 grid place-items-center">
        <div className="text-center">
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-ink/40">
            Total
          </p>
          <p className="font-display text-xl text-ink">{formatINR(total)}</p>
        </div>
      </div>
    </div>
  );
}

export function BudgetBars({ data }) {
  return (
    <div className="h-[240px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(11,29,38,0.08)" />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: "rgba(11,29,38,0.55)" }}
            axisLine={false}
            tickLine={false}
            interval={0}
          />
          <YAxis
            tickFormatter={compact}
            tick={{ fontSize: 11, fill: "rgba(11,29,38,0.45)" }}
            axisLine={false}
            tickLine={false}
            width={52}
          />
          <Tooltip
            contentStyle={chartTooltipStyle}
            formatter={(value) => [formatINR(value), "Allocated"]}
            cursor={{ fill: "rgba(14,90,84,0.05)" }}
          />
          <Bar dataKey="amount" radius={[8, 8, 4, 4]} maxBarSize={54}>
            {data.map((entry) => (
              <Cell key={entry.id} fill={entry.color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
