import { useState, useMemo } from "react";
import { ChevronLeft, ChevronRight, TrendingUp, TrendingDown, Calendar, DollarSign, BarChart3 } from "lucide-react";
import {
  ResponsiveContainer, ComposedChart, Bar, Line, BarChart,
  XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine,
} from "recharts";
import {
  DayData, totalExpenses, netEarning, loadData, emptyWeek,
  DAYS, formatDate, loadSettings
} from "@/lib/earnings";

const MONTH_NAMES = ["January","February","March","April","May","June","July","August","September","October","November","December"];

function getAllDaysInMonth(year: number, month: number, dataMap: Record<string, DayData[]>) {
  const days: { date: Date; data: DayData }[] = [];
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
    days.push({ date: current, data: weekData[dayOfWeek] });
  }
  return days;
}

// Get weekly net profits for the trend chart
function getWeeklyTrends(dataMap: Record<string, DayData[]>) {
  const keys = Object.keys(dataMap).sort().slice(-8); // last 8 weeks
  return keys.map((key) => {
    const wd = dataMap[key] || emptyWeek();
    const gross = wd.reduce((a, d) => a + d.gross, 0);
    const pvt = wd.reduce((a, d) => a + (d.privateTrips || 0), 0);
    const exp = wd.reduce((a, d) => a + totalExpenses(d), 0);
    const start = new Date(key + "T00:00:00");
    return {
      week: `${start.getDate()}/${start.getMonth() + 1}`,
      gross,
      net: gross + pvt - exp,
    };
  });
}

export default function InsightsTab() {
  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });

  const dataMap = loadData();
  const settings = loadSettings();
  const c = settings.currency;

  const allDays = useMemo(() => getAllDaysInMonth(currentMonth.year, currentMonth.month, dataMap), [currentMonth]);
  const activeDays = allDays.filter((d) => d.data.gross > 0);
  const monthGross = allDays.reduce((a, d) => a + d.data.gross, 0);
  const monthPvt = allDays.reduce((a, d) => a + (d.data.privateTrips || 0), 0);
  const monthExpenses = allDays.reduce((a, d) => a + totalExpenses(d.data), 0);
  const monthProfit = monthGross + monthPvt - monthExpenses;
  const avgDailyProfit = activeDays.length > 0 ? monthProfit / activeDays.length : 0;

  const bestDay = useMemo(() => {
    if (activeDays.length === 0) return null;
    return activeDays.reduce((best, d) => netEarning(d.data) > netEarning(best.data) ? d : best);
  }, [activeDays]);

  const worstDay = useMemo(() => {
    if (activeDays.length === 0) return null;
    return activeDays.reduce((worst, d) => netEarning(d.data) < netEarning(worst.data) ? d : worst);
  }, [activeDays]);

  const weeklyTrends = useMemo(() => getWeeklyTrends(dataMap), []);
  const monthChartData = useMemo(() => allDays.map((d) => ({ day: d.date.getDate(), profit: netEarning(d.data) })), [allDays]);

  function navigate(dir: -1 | 1) {
    setCurrentMonth((prev) => {
      let m = prev.month + dir;
      let y = prev.year;
      if (m < 0) { m = 11; y--; }
      if (m > 11) { m = 0; y++; }
      return { year: y, month: m };
    });
  }

  function fmtDay(d: { date: Date }) {
    return `${DAYS[d.date.getDay()].slice(0, 3)}, ${formatDate(d.date)}`;
  }

  return (
    <div className="space-y-5">
      {/* Weekly Trend */}
      {weeklyTrends.length > 1 && (
        <div className="rounded-2xl bg-card p-4">
          <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Weekly Trend</h2>
          <div className="flex items-center gap-4 mb-3">
            <Legend color="bg-primary/50" label="Gross" />
            <Legend color="bg-accent-foreground" label="Net" line />
          </div>
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={weeklyTrends} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                <XAxis dataKey="week" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} tickFormatter={(v: number) => `${c}${v}`} />
                <Tooltip contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "0.75rem", fontSize: 12, color: "hsl(var(--foreground))" }} formatter={(v: number, n: string) => [`${c} ${v.toFixed(2)}`, n === "gross" ? "Gross" : "Net"]} />
                <Bar dataKey="gross" fill="hsl(var(--primary) / 0.35)" radius={[4, 4, 0, 0]} maxBarSize={28} />
                <Line dataKey="net" type="monotone" stroke="hsl(var(--accent-foreground))" strokeWidth={2} dot={{ r: 3, fill: "hsl(var(--accent-foreground))", stroke: "hsl(var(--card))", strokeWidth: 2 }} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Monthly Header */}
      <div className="flex items-center justify-between rounded-2xl bg-card p-4">
        <button onClick={() => navigate(-1)} className="flex h-9 w-9 items-center justify-center rounded-lg bg-secondary text-secondary-foreground hover:bg-muted transition-colors">
          <ChevronLeft className="h-4 w-4" />
        </button>
        <div className="text-center">
          <p className="text-sm font-semibold">{MONTH_NAMES[currentMonth.month]} {currentMonth.year}</p>
          <p className="text-xs text-muted-foreground">{activeDays.length} active days</p>
        </div>
        <button onClick={() => navigate(1)} className="flex h-9 w-9 items-center justify-center rounded-lg bg-secondary text-secondary-foreground hover:bg-muted transition-colors">
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Monthly Stats */}
      <div className="grid grid-cols-2 gap-3">
        <StatCard icon={<DollarSign className="h-4 w-4" />} label="Monthly Gross" value={`${c} ${monthGross.toFixed(2)}`} />
        <StatCard icon={<BarChart3 className="h-4 w-4" />} label="Total Expenses" value={`${c} ${monthExpenses.toFixed(2)}`} negative />
        <StatCard icon={<TrendingUp className="h-4 w-4" />} label="Monthly Profit" value={`${c} ${monthProfit.toFixed(2)}`} highlight positive={monthProfit >= 0} />
        <StatCard icon={<Calendar className="h-4 w-4" />} label="Avg Daily Profit" value={`${c} ${avgDailyProfit.toFixed(2)}`} />
      </div>

      {/* Best & Worst */}
      {activeDays.length > 0 && (
        <div className="grid grid-cols-2 gap-3">
          {bestDay && (
            <div className="rounded-2xl bg-primary/10 border border-primary/20 p-4">
              <div className="flex items-center gap-1.5 text-primary mb-1">
                <TrendingUp className="h-3.5 w-3.5" />
                <span className="text-xs font-semibold uppercase tracking-wider">Best Day</span>
              </div>
              <p className="text-sm font-medium">{fmtDay(bestDay)}</p>
              <p className="font-mono text-base font-bold text-primary">{c} {netEarning(bestDay.data).toFixed(2)}</p>
            </div>
          )}
          {worstDay && (
            <div className="rounded-2xl bg-destructive/10 border border-destructive/20 p-4">
              <div className="flex items-center gap-1.5 text-destructive mb-1">
                <TrendingDown className="h-3.5 w-3.5" />
                <span className="text-xs font-semibold uppercase tracking-wider">Worst Day</span>
              </div>
              <p className="text-sm font-medium">{fmtDay(worstDay)}</p>
              <p className="font-mono text-base font-bold text-destructive">{c} {netEarning(worstDay.data).toFixed(2)}</p>
            </div>
          )}
        </div>
      )}

      {/* Monthly Profit Chart */}
      <div className="rounded-2xl bg-card p-4">
        <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Daily Profit — {MONTH_NAMES[currentMonth.month]}</h2>
        {activeDays.length > 0 ? (
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthChartData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                <XAxis dataKey="day" tick={{ fontSize: 9, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} interval={Math.floor(allDays.length / 8)} />
                <YAxis tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} tickFormatter={(v: number) => `${c}${v}`} />
                <Tooltip contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "0.75rem", fontSize: 12, color: "hsl(var(--foreground))" }} formatter={(v: number) => [`${c} ${v.toFixed(2)}`, "Net Profit"]} labelFormatter={(l) => `Day ${l}`} />
                <ReferenceLine y={0} stroke="hsl(var(--border))" />
                <Bar dataKey="profit" radius={[3, 3, 0, 0]} maxBarSize={12} fill="hsl(var(--primary) / 0.6)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="flex h-40 items-center justify-center">
            <p className="text-sm text-muted-foreground">No data for this month</p>
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, highlight, positive, negative }: { icon: React.ReactNode; label: string; value: string; highlight?: boolean; positive?: boolean; negative?: boolean }) {
  return (
    <div className={`rounded-2xl p-4 ${highlight ? "bg-primary/10 border border-primary/20" : "bg-card"}`}>
      <div className={`mb-1 ${highlight ? "text-primary" : negative ? "text-destructive" : "text-muted-foreground"}`}>{icon}</div>
      <p className={`font-mono text-sm font-bold ${highlight ? (positive ? "text-primary" : "text-destructive") : negative ? "text-destructive" : "text-foreground"}`}>{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}

function Legend({ color, label, line }: { color: string; label: string; line?: boolean }) {
  return (
    <div className="flex items-center gap-1.5">
      {line ? <span className={`inline-block h-0.5 w-4 rounded-full ${color}`} /> : <span className={`inline-block h-3 w-3 rounded-sm ${color}`} />}
      <span className="text-xs text-muted-foreground">{label}</span>
    </div>
  );
}
