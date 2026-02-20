import { useMemo } from "react";
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";

interface DayData {
  target: number;
  gross: number;
  fuel: number;
  food: number;
  data: number;
  carWash: number;
  maintenance: number;
  other: number;
}

function totalExpenses(d: DayData): number {
  return d.fuel + d.food + d.data + d.carWash + d.maintenance + d.other;
}

const SHORT_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

interface Props {
  weekData: DayData[];
}

export default function EarningsChart({ weekData }: Props) {
  const chartData = useMemo(
    () =>
      weekData.map((d, i) => ({
        day: SHORT_DAYS[i],
        gross: d.gross,
        net: d.gross - totalExpenses(d),
      })),
    [weekData]
  );

  const hasData = chartData.some((d) => d.gross > 0 || d.net !== 0);

  if (!hasData) {
    return (
      <div className="rounded-2xl bg-card p-5">
        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4">
          Weekly Earnings Graph
        </h2>
        <div className="flex h-48 items-center justify-center">
          <p className="text-sm text-muted-foreground">Enter earnings to see the graph</p>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-card p-5">
      <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-1">
        Weekly Earnings Graph
      </h2>
      <div className="flex items-center gap-4 mb-4">
        <div className="flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded-sm bg-primary/70" />
          <span className="text-xs text-muted-foreground">Gross</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="inline-block h-0.5 w-4 rounded-full bg-accent-foreground" />
          <span className="text-xs text-muted-foreground">Net Profit</span>
        </div>
      </div>
      <div className="h-56 sm:h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={chartData} margin={{ top: 4, right: 4, left: -16, bottom: 0 }}>
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke="hsl(var(--border))"
            />
            <XAxis
              dataKey="day"
              tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v: number) => `R${v}`}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "hsl(var(--card))",
                border: "1px solid hsl(var(--border))",
                borderRadius: "0.75rem",
                fontSize: 13,
                color: "hsl(var(--foreground))",
              }}
              formatter={(value: number, name: string) => [
                `R ${value.toFixed(2)}`,
                name === "gross" ? "Gross" : "Net Profit",
              ]}
              labelStyle={{ color: "hsl(var(--muted-foreground))", fontWeight: 600 }}
            />
            <Bar
              dataKey="gross"
              fill="hsl(var(--primary) / 0.35)"
              radius={[6, 6, 0, 0]}
              maxBarSize={40}
            />
            <Line
              dataKey="net"
              type="monotone"
              stroke="hsl(var(--accent-foreground))"
              strokeWidth={2.5}
              dot={{
                r: 4,
                fill: "hsl(var(--accent-foreground))",
                stroke: "hsl(var(--card))",
                strokeWidth: 2,
              }}
              activeDot={{ r: 6 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
