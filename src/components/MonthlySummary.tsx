import { useState, useMemo } from "react";
import { ChevronLeft, ChevronRight, TrendingUp, TrendingDown, Calendar, DollarSign, BarChart3 } from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from "recharts";
import {
  DayData, totalExpenses, netEarning, loadData, emptyWeek,
  DAYS, SHORT_DAYS, formatDate
} from "@/lib/earnings";

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function getAllDaysInMonth(year: number, month: number, dataMap: Record<string, DayData[]>) {
  const days: { date: Date; data: DayData; weekKey: string; dayIndex: number }[] = [];
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);

  for (let d = new Date(firstDay); d <= lastDay; d.setDate(d.getDate() + 1)) {
    const current = new Date(d);
    const dayOfWeek = current.getDay();
    const weekStart = new Date(current);
    weekStart.setDate(weekStart.getDate() - dayOfWeek);
    weekStart.setHours(0, 0, 0, 0);
    const weekKey = weekStart.toISOString().split("T")[0];
    const weekData = dataMap[weekKey] || emptyWeek();
    days.push({ date: current, data: weekData[dayOfWeek], weekKey, dayIndex: dayOfWeek });
  }
  return days;
}

export default function MonthlySummary() {
  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });

  // Re-read from localStorage each time component mounts or month changes
  const dataMap = loadData();

  const allDays = useMemo(
    () => getAllDaysInMonth(currentMonth.year, currentMonth.month, dataMap),
    [currentMonth, dataMap]
  );

  const activeDays = allDays.filter((d) => d.data.gross > 0);

  const monthGross = allDays.reduce((a, d) => a + d.data.gross, 0);
  const monthExpenses = allDays.reduce((a, d) => a + totalExpenses(d.data), 0);
  const monthProfit = monthGross - monthExpenses;
  const avgDailyProfit = activeDays.length > 0 ? monthProfit / activeDays.length : 0;

  const bestDay = useMemo(() => {
    if (activeDays.length === 0) return null;
    return activeDays.reduce((best, d) =>
      netEarning(d.data) > netEarning(best.data) ? d : best
    );
  }, [activeDays]);

  const worstDay = useMemo(() => {
    if (activeDays.length === 0) return null;
    return activeDays.reduce((worst, d) =>
      netEarning(d.data) < netEarning(worst.data) ? d : worst
    );
  }, [activeDays]);

  // Chart data: daily profit for the month
  const chartData = useMemo(() => {
    return allDays.map((d) => ({
      day: d.date.getDate(),
      profit: netEarning(d.data),
      gross: d.data.gross,
    }));
  }, [allDays]);

  const hasData = activeDays.length > 0;

  function navigate(dir: -1 | 1) {
    setCurrentMonth((prev) => {
      let m = prev.month + dir;
      let y = prev.year;
      if (m < 0) { m = 11; y--; }
      if (m > 11) { m = 0; y++; }
      return { year: y, month: m };
    });
  }

  function formatDayLabel(d: { date: Date; data: DayData }) {
    return `${DAYS[d.date.getDay()].slice(0, 3)}, ${formatDate(d.date)}`;
  }

  return (
    <div className="space-y-6">
      {/* Month Navigator */}
      <div className="flex items-center justify-between rounded-2xl bg-card p-4">
        <button
          onClick={() => navigate(-1)}
          className="flex h-9 w-9 items-center justify-center rounded-lg bg-secondary text-secondary-foreground transition-colors hover:bg-muted"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <div className="text-center">
          <p className="text-sm font-semibold">
            {MONTH_NAMES[currentMonth.month]} {currentMonth.year}
          </p>
          <p className="text-xs text-muted-foreground">{activeDays.length} active days</p>
        </div>
        <button
          onClick={() => navigate(1)}
          className="flex h-9 w-9 items-center justify-center rounded-lg bg-secondary text-secondary-foreground transition-colors hover:bg-muted"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 gap-3">
        <MonthStatCard
          icon={<DollarSign className="h-4 w-4" />}
          label="Monthly Gross"
          value={`R ${monthGross.toFixed(2)}`}
        />
        <MonthStatCard
          icon={<BarChart3 className="h-4 w-4" />}
          label="Total Expenses"
          value={`R ${monthExpenses.toFixed(2)}`}
          negative
        />
        <MonthStatCard
          icon={<TrendingUp className="h-4 w-4" />}
          label="Monthly Profit"
          value={`R ${monthProfit.toFixed(2)}`}
          highlight
          positive={monthProfit >= 0}
        />
        <MonthStatCard
          icon={<Calendar className="h-4 w-4" />}
          label="Avg Daily Profit"
          value={`R ${avgDailyProfit.toFixed(2)}`}
        />
      </div>

      {/* Best & Worst Day */}
      {hasData && (
        <div className="grid grid-cols-2 gap-3">
          {bestDay && (
            <div className="rounded-2xl bg-primary/10 border border-primary/20 p-4">
              <div className="flex items-center gap-1.5 text-primary mb-1">
                <TrendingUp className="h-3.5 w-3.5" />
                <span className="text-xs font-semibold uppercase tracking-wider">Best Day</span>
              </div>
              <p className="text-sm font-medium">{formatDayLabel(bestDay)}</p>
              <p className="font-mono text-base font-bold text-primary">
                R {netEarning(bestDay.data).toFixed(2)}
              </p>
            </div>
          )}
          {worstDay && (
            <div className="rounded-2xl bg-destructive/10 border border-destructive/20 p-4">
              <div className="flex items-center gap-1.5 text-destructive mb-1">
                <TrendingDown className="h-3.5 w-3.5" />
                <span className="text-xs font-semibold uppercase tracking-wider">Worst Day</span>
              </div>
              <p className="text-sm font-medium">{formatDayLabel(worstDay)}</p>
              <p className="font-mono text-base font-bold text-destructive">
                R {netEarning(worstDay.data).toFixed(2)}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Monthly Profit Chart */}
      <div className="rounded-2xl bg-card p-5">
        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4">
          Daily Profit — {MONTH_NAMES[currentMonth.month]}
        </h2>
        {hasData ? (
          <div className="h-56 sm:h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 4, right: 4, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                <XAxis
                  dataKey="day"
                  tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                  axisLine={false}
                  tickLine={false}
                  interval={Math.floor(allDays.length / 10)}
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
                    name === "profit" ? "Net Profit" : "Gross",
                  ]}
                  labelFormatter={(label) => `Day ${label}`}
                  labelStyle={{ color: "hsl(var(--muted-foreground))", fontWeight: 600 }}
                />
                <ReferenceLine y={0} stroke="hsl(var(--border))" />
                <Bar
                  dataKey="profit"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={16}
                  fill="hsl(var(--primary) / 0.6)"
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="flex h-48 items-center justify-center">
            <p className="text-sm text-muted-foreground">No data for this month</p>
          </div>
        )}
      </div>
    </div>
  );
}

function MonthStatCard({
  icon,
  label,
  value,
  highlight,
  positive,
  negative,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  highlight?: boolean;
  positive?: boolean;
  negative?: boolean;
}) {
  return (
    <div className={`rounded-2xl p-4 ${highlight ? "bg-primary/10 border border-primary/20" : "bg-card"}`}>
      <div className={`mb-1.5 ${highlight ? "text-primary" : negative ? "text-destructive" : "text-muted-foreground"}`}>
        {icon}
      </div>
      <p
        className={`font-mono text-base font-bold ${
          highlight ? (positive ? "text-primary" : "text-destructive") : negative ? "text-destructive" : "text-foreground"
        }`}
      >
        {value}
      </p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}
