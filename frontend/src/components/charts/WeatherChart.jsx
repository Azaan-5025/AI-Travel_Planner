import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { chartTooltipStyle } from "../../lib/budget.js";

export default function WeatherChart({ data }) {
  return (
    <div className="h-[280px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 10, right: 6, left: -18, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(11,29,38,0.08)" />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: "rgba(11,29,38,0.55)" }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            yAxisId="temp"
            tick={{ fontSize: 11, fill: "rgba(11,29,38,0.45)" }}
            axisLine={false}
            tickLine={false}
            unit="°"
            width={48}
          />
          <YAxis
            yAxisId="rain"
            orientation="right"
            tick={{ fontSize: 11, fill: "rgba(11,29,38,0.35)" }}
            axisLine={false}
            tickLine={false}
            unit="%"
            width={40}
          />
          <Tooltip
            contentStyle={chartTooltipStyle}
            formatter={(value, name) => [
              name === "Rain chance" ? `${value}%` : `${value}°C`,
              name,
            ]}
          />
          <Legend
            wrapperStyle={{ fontSize: 11, paddingTop: 8 }}
            iconType="circle"
            iconSize={7}
          />
          <Bar
            yAxisId="rain"
            dataKey="rain"
            name="Rain chance"
            fill="rgba(23,130,122,0.22)"
            radius={[6, 6, 0, 0]}
            maxBarSize={38}
          />
          <Line
            yAxisId="temp"
            type="monotone"
            dataKey="high"
            name="High"
            stroke="#E9A23B"
            strokeWidth={2.5}
            dot={{ r: 3, fill: "#E9A23B", strokeWidth: 0 }}
          />
          <Line
            yAxisId="temp"
            type="monotone"
            dataKey="low"
            name="Low"
            stroke="#0E5A54"
            strokeWidth={2.5}
            strokeDasharray="5 4"
            dot={{ r: 3, fill: "#0E5A54", strokeWidth: 0 }}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
