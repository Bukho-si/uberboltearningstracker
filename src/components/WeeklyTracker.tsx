import { useState, useMemo } from "react";
import { DollarSign, TrendingUp, Calendar, ChevronLeft, ChevronRight, Car } from "lucide-react";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;
const SHORT_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

function getWeekStart(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  d.setDate(d.getDate() - day);
  d.setHours(0, 0, 0, 0);
  return d;
}

function formatDate(date: Date): string {
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function getWeekKey(weekStart: Date): string {
  return weekStart.toISOString().split("T")[0];
}

export default function WeeklyTracker() {
  const [currentWeekStart, setCurrentWeekStart] = useState(() => getWeekStart(new Date()));
  const [earningsMap, setEarningsMap] = useState<Record<string, number[]>>({});

  const weekKey = getWeekKey(currentWeekStart);
  const earnings = earningsMap[weekKey] || [0, 0, 0, 0, 0, 0, 0];

  const weekDates = useMemo(() => {
    return DAYS.map((_, i) => {
      const d = new Date(currentWeekStart);
      d.setDate(d.getDate() + i);
      return d;
    });
  }, [currentWeekStart]);

  const weekEndDate = weekDates[6];

  const total = earnings.reduce((a, b) => a + b, 0);
  const activeDays = earnings.filter((e) => e > 0).length;
  const average = activeDays > 0 ? total / activeDays : 0;
  const bestDay = Math.max(...earnings);
  const bestDayIndex = earnings.indexOf(bestDay);

  function setDayEarning(dayIndex: number, value: number) {
    setEarningsMap((prev) => {
      const current = prev[weekKey] || [0, 0, 0, 0, 0, 0, 0];
      const updated = [...current];
      updated[dayIndex] = value;
      return { ...prev, [weekKey]: updated };
    });
  }

  function navigateWeek(direction: -1 | 1) {
    setCurrentWeekStart((prev) => {
      const d = new Date(prev);
      d.setDate(d.getDate() + direction * 7);
      return d;
    });
  }

  const isCurrentWeek = getWeekKey(getWeekStart(new Date())) === weekKey;

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="mx-auto max-w-2xl space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
            <Car className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">Driver Earnings</h1>
            <p className="text-sm text-muted-foreground">Weekly tracker</p>
          </div>
        </div>

        {/* Week Navigator */}
        <div className="flex items-center justify-between rounded-2xl bg-card p-4">
          <button
            onClick={() => navigateWeek(-1)}
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-secondary text-secondary-foreground transition-colors hover:bg-muted"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <div className="text-center">
            <p className="text-sm font-medium text-muted-foreground">
              {formatDate(currentWeekStart)} – {formatDate(weekEndDate)}
            </p>
            {isCurrentWeek && (
              <span className="text-xs font-medium text-primary">Current Week</span>
            )}
          </div>
          <button
            onClick={() => navigateWeek(1)}
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-secondary text-secondary-foreground transition-colors hover:bg-muted"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3">
          <StatCard icon={<DollarSign className="h-4 w-4" />} label="Total" value={`$${total.toFixed(2)}`} highlight />
          <StatCard icon={<TrendingUp className="h-4 w-4" />} label="Avg/Day" value={`$${average.toFixed(2)}`} />
          <StatCard
            icon={<Calendar className="h-4 w-4" />}
            label="Best Day"
            value={bestDay > 0 ? SHORT_DAYS[bestDayIndex] : "—"}
            sub={bestDay > 0 ? `$${bestDay.toFixed(2)}` : undefined}
          />
        </div>

        {/* Weekly Table */}
        <div className="rounded-2xl bg-card overflow-hidden">
          <div className="p-4 pb-2">
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Daily Earnings</h2>
          </div>
          <div className="divide-y divide-border">
            {DAYS.map((day, i) => {
              const isToday =
                weekDates[i].toDateString() === new Date().toDateString();
              return (
                <div
                  key={day}
                  className={`flex items-center justify-between px-4 py-3 transition-colors ${
                    isToday ? "bg-primary/5" : "hover:bg-secondary/50"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex h-8 w-8 items-center justify-center rounded-lg text-xs font-semibold font-mono ${
                        isToday
                          ? "bg-primary text-primary-foreground"
                          : "bg-secondary text-secondary-foreground"
                      }`}
                    >
                      {SHORT_DAYS[i]}
                    </span>
                    <div>
                      <p className="text-sm font-medium">{day}</p>
                      <p className="text-xs text-muted-foreground">{formatDate(weekDates[i])}</p>
                    </div>
                  </div>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                      $
                    </span>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={earnings[i] || ""}
                      onChange={(e) => setDayEarning(i, parseFloat(e.target.value) || 0)}
                      placeholder="0.00"
                      className="w-28 rounded-lg border border-border bg-background py-2 pl-7 pr-3 text-right font-mono text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary transition-colors"
                    />
                  </div>
                </div>
              );
            })}
          </div>
          {/* Total Row */}
          <div className="flex items-center justify-between border-t border-primary/20 bg-primary/5 px-4 py-4">
            <span className="text-sm font-bold text-primary">Week Total</span>
            <span className="font-mono text-lg font-bold text-primary">${total.toFixed(2)}</span>
          </div>
        </div>

        {/* Footer */}
        <p className="text-center text-xs text-muted-foreground">
          {activeDays} of 7 days logged
        </p>
      </div>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  sub,
  highlight,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub?: string;
  highlight?: boolean;
}) {
  return (
    <div className={`rounded-2xl p-4 ${highlight ? "bg-primary/10 border border-primary/20" : "bg-card"}`}>
      <div className={`mb-2 ${highlight ? "text-primary" : "text-muted-foreground"}`}>{icon}</div>
      <p className={`font-mono text-lg font-bold ${highlight ? "text-primary" : "text-foreground"}`}>{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
      {sub && <p className="mt-0.5 font-mono text-xs text-muted-foreground">{sub}</p>}
    </div>
  );
}
