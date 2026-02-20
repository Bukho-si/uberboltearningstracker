import { useState, useMemo, useEffect } from "react";
import { ChevronLeft, ChevronRight, Target, Fuel, Utensils, Banknote, Plus, ChevronDown, Droplets, Wrench, MoreHorizontal, Wifi, UserCheck } from "lucide-react";
import EarningsChart from "./EarningsChart";
import { DAYS, SHORT_DAYS } from "@/lib/models";
import type { Day, Expenses, Week } from "@/lib/models";
import { totalExpenses, netEarning, weekSummary, getWeekStart, getWeekKey, formatDate } from "@/lib/calculations";
import { loadWeeks, saveWeeks, getWeek, loadSettings } from "@/lib/store";

export default function DashboardTab() {
  const [currentWeekStart, setCurrentWeekStart] = useState(() => getWeekStart(new Date()));
  const [weeks, setWeeks] = useState(loadWeeks);
  const [expandedDay, setExpandedDay] = useState<number | null>(null);
  const settings = loadSettings();

  useEffect(() => {
    saveWeeks(weeks);
  }, [weeks]);

  const weekKey = getWeekKey(currentWeekStart);
  const week = getWeek(weeks, weekKey);
  const weekData = week.days;

  const weekDates = useMemo(() => {
    return DAYS.map((_, i) => {
      const d = new Date(currentWeekStart);
      d.setDate(d.getDate() + i);
      return d;
    });
  }, [currentWeekStart]);

  const weekEndDate = weekDates[6];
  const summary = weekSummary(week);
  const effectiveTarget = summary.totalTarget || settings.weeklyTarget;

  function updateField(dayIndex: number, field: "target" | "gross" | "privateTrips", value: number) {
    setWeeks((prev) => {
      const w = getWeek(prev, weekKey);
      const updatedDays = w.days.map((d, i) =>
        i === dayIndex ? { ...d, [field]: value } : d
      );
      return { ...prev, [weekKey]: { ...w, days: updatedDays } };
    });
  }

  function updateExpense(dayIndex: number, field: keyof Expenses, value: number) {
    setWeeks((prev) => {
      const w = getWeek(prev, weekKey);
      const updatedDays = w.days.map((d, i) =>
        i === dayIndex ? { ...d, expenses: { ...d.expenses, [field]: value } } : d
      );
      return { ...prev, [weekKey]: { ...w, days: updatedDays } };
    });
  }

  function navigateWeek(direction: -1 | 1) {
    setCurrentWeekStart((prev) => {
      const d = new Date(prev);
      d.setDate(d.getDate() + direction * 7);
      return d;
    });
    setExpandedDay(null);
  }

  function startNewWeek() {
    const nextWeekStart = getWeekStart(new Date());
    if (getWeekKey(nextWeekStart) === weekKey) {
      const d = new Date(nextWeekStart);
      d.setDate(d.getDate() + 7);
      setCurrentWeekStart(d);
    } else {
      setCurrentWeekStart(nextWeekStart);
    }
    setExpandedDay(null);
  }

  const isCurrentWeek = getWeekKey(getWeekStart(new Date())) === weekKey;
  const c = settings.currency;

  return (
    <div className="space-y-5">
      {/* Week Nav + New Week */}
      <div className="flex items-center gap-3">
        <button onClick={() => navigateWeek(-1)} className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary text-secondary-foreground hover:bg-muted transition-colors">
          <ChevronLeft className="h-4 w-4" />
        </button>
        <div className="flex-1 text-center">
          <p className="text-sm font-medium">{formatDate(currentWeekStart)} – {formatDate(weekEndDate)}</p>
          {isCurrentWeek && <span className="text-xs font-medium text-primary">Current Week</span>}
        </div>
        <button onClick={() => navigateWeek(1)} className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary text-secondary-foreground hover:bg-muted transition-colors">
          <ChevronRight className="h-4 w-4" />
        </button>
        <button onClick={startNewWeek} className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 transition-colors">
          <Plus className="h-4 w-4" />
        </button>
      </div>

      {/* Summary Card */}
      <div className="rounded-2xl bg-card p-4 space-y-4">
        <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Weekly Summary</h2>
        <div className="grid grid-cols-2 gap-x-6 gap-y-3">
          <SummaryItem label="Gross Target" value={effectiveTarget} c={c} />
          <SummaryItem label="Actual Gross" value={summary.totalGross} c={c} />
          <SummaryItem label="Total Expenses" value={summary.totalExp} c={c} negative />
          <SummaryItem label="Net Profit" value={summary.totalNet} c={c} highlight positive={summary.totalNet >= 0} />
        </div>
        <div className="space-y-3 pt-3 border-t border-border">
          <ProgressRow label="Gross Progress" current={summary.totalGross} target={effectiveTarget} />
          <ProgressRow label="Profit Progress" current={summary.totalNet} target={effectiveTarget > 0 ? effectiveTarget - summary.totalExp : 0} />
        </div>
      </div>

      {/* Chart */}
      <EarningsChart weekData={weekData} />

      {/* Daily Breakdown */}
      <div className="rounded-2xl bg-card overflow-hidden">
        <div className="p-4 pb-2">
          <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Daily Breakdown</h2>
        </div>
        <div className="divide-y divide-border">
          {DAYS.map((day, i) => {
            const isToday = weekDates[i].toDateString() === new Date().toDateString();
            const isExpanded = expandedDay === i;
            const d = weekData[i];
            const net = netEarning(d);
            const exp = totalExpenses(d.expenses);
            const hasData = d.gross > 0 || exp > 0 || d.target > 0;

            return (
              <div key={day}>
                <button
                  onClick={() => setExpandedDay(isExpanded ? null : i)}
                  className={`flex w-full items-center justify-between px-4 py-3 transition-colors text-left ${isToday ? "bg-primary/5" : "hover:bg-secondary/50"}`}
                >
                  <div className="flex items-center gap-3">
                    <span className={`flex h-8 w-8 items-center justify-center rounded-lg text-xs font-semibold font-mono ${isToday ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"}`}>
                      {SHORT_DAYS[i]}
                    </span>
                    <div>
                      <p className="text-sm font-medium">{day}</p>
                      <p className="text-xs text-muted-foreground">{formatDate(weekDates[i])}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    {hasData ? (
                      <>
                        <p className={`font-mono text-sm font-semibold ${net >= 0 ? "text-primary" : "text-destructive"}`}>{c} {net.toFixed(2)}</p>
                        <p className="text-xs text-muted-foreground">net</p>
                      </>
                    ) : (
                      <p className="text-xs text-muted-foreground">Tap to add</p>
                    )}
                  </div>
                </button>
                {isExpanded && (
                  <div className="bg-secondary/30 px-4 py-4 space-y-3">
                    <InputRow icon={<Target className="h-3.5 w-3.5" />} label="Daily Target" value={d.target || settings.dailyTarget} onChange={(v) => updateField(i, "target", v)} c={c} />
                    <InputRow icon={<Banknote className="h-3.5 w-3.5" />} label="Actual Gross" value={d.gross} onChange={(v) => updateField(i, "gross", v)} c={c} />
                    <InputRow icon={<UserCheck className="h-3.5 w-3.5" />} label="Private Trips" value={d.privateTrips} onChange={(v) => updateField(i, "privateTrips", v)} c={c} />
                    <ExpenseSection day={d} dayIndex={i} updateExpense={updateExpense} c={c} />
                    <div className="space-y-2 pt-2 border-t border-border">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-muted-foreground">Total Expenses</span>
                        <span className="font-mono text-sm font-semibold text-destructive">{c} {exp.toFixed(2)}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-muted-foreground">Net Profit</span>
                        <span className={`font-mono text-sm font-bold ${net >= 0 ? "text-primary" : "text-destructive"}`}>{c} {net.toFixed(2)}</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
        {/* Weekly Totals */}
        <div className="border-t border-primary/20 bg-primary/5 px-4 py-4 space-y-2">
          <h3 className="text-xs font-semibold text-primary uppercase tracking-wider mb-2">Weekly Totals</h3>
          <TotalRow label="Gross" value={summary.totalGross} c={c} />
          <TotalRow label="Private Trips" value={summary.totalPrivateTrips} c={c} />
          <TotalRow label="Expenses" value={summary.totalExp} c={c} negative />
          <div className="border-t border-primary/20 pt-2 mt-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-primary">Net Profit</span>
              <span className={`font-mono text-lg font-bold ${summary.totalNet >= 0 ? "text-primary" : "text-destructive"}`}>{c} {summary.totalNet.toFixed(2)}</span>
            </div>
          </div>
        </div>
      </div>
      <p className="text-center text-xs text-muted-foreground">{summary.activeDays} of 7 days logged</p>
    </div>
  );
}

// ─── Sub-components ───

function InputRow({ icon, label, value, onChange, c }: { icon: React.ReactNode; label: string; value: number; onChange: (v: number) => void; c: string }) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-2 text-muted-foreground">
        {icon}
        <span className="text-sm font-medium">{label}</span>
      </div>
      <div className="relative">
        <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm text-muted-foreground font-mono">{c}</span>
        <input type="number" inputMode="decimal" min="0" step="0.01" value={value || ""} onChange={(e) => onChange(parseFloat(e.target.value) || 0)} placeholder="0.00" className="w-full sm:w-36 rounded-xl border border-border bg-background py-3 pl-9 pr-4 text-right font-mono text-base text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 transition-colors" />
      </div>
    </div>
  );
}

function SummaryItem({ label, value, c, negative, highlight, positive }: { label: string; value: number; c: string; negative?: boolean; highlight?: boolean; positive?: boolean }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={`font-mono text-sm font-bold ${highlight ? (positive ? "text-primary" : "text-destructive") : negative ? "text-destructive" : "text-foreground"}`}>{c} {value.toFixed(2)}</p>
    </div>
  );
}

function ProgressRow({ label, current, target }: { label: string; current: number; target: number }) {
  const pct = target > 0 ? Math.min((current / target) * 100, 150) : 0;
  const displayPct = target > 0 ? (current / target) * 100 : 0;
  const met = current >= target && target > 0;
  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs font-medium text-muted-foreground">{label}</span>
        <span className={`font-mono text-xs font-semibold ${met ? "text-primary" : "text-foreground"}`}>{target > 0 ? `${displayPct.toFixed(0)}%` : "—"}</span>
      </div>
      <div className="h-2 rounded-full bg-secondary overflow-hidden">
        <div className={`h-full rounded-full transition-all duration-500 ${met ? "bg-primary" : "bg-accent"}`} style={{ width: `${Math.min(pct, 100)}%` }} />
      </div>
    </div>
  );
}

function TotalRow({ label, value, c, negative }: { label: string; value: number; c: string; negative?: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className={`font-mono text-sm font-medium ${negative ? "text-destructive" : "text-foreground"}`}>{c} {value.toFixed(2)}</span>
    </div>
  );
}

function ExpenseSection({ day, dayIndex, updateExpense, c }: { day: Day; dayIndex: number; updateExpense: (i: number, f: keyof Expenses, v: number) => void; c: string }) {
  const [open, setOpen] = useState(false);
  const exp = totalExpenses(day.expenses);
  return (
    <div className="rounded-xl border border-border overflow-hidden">
      <button type="button" onClick={() => setOpen(!open)} className="flex w-full items-center justify-between px-3 py-2.5 text-left transition-colors hover:bg-secondary/50">
        <div className="flex items-center gap-2 text-muted-foreground">
          <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`} />
          <span className="text-sm font-medium">Expenses</span>
        </div>
        <span className={`font-mono text-sm font-semibold ${exp > 0 ? "text-destructive" : "text-muted-foreground"}`}>{c} {exp.toFixed(2)}</span>
      </button>
      {open && (
        <div className="border-t border-border bg-secondary/20 px-3 py-3 space-y-3">
          <InputRow icon={<Fuel className="h-3.5 w-3.5" />} label="Fuel" value={day.expenses.fuel} onChange={(v) => updateExpense(dayIndex, "fuel", v)} c={c} />
          <InputRow icon={<Utensils className="h-3.5 w-3.5" />} label="Food" value={day.expenses.food} onChange={(v) => updateExpense(dayIndex, "food", v)} c={c} />
          <InputRow icon={<Wifi className="h-3.5 w-3.5" />} label="Data" value={day.expenses.data} onChange={(v) => updateExpense(dayIndex, "data", v)} c={c} />
          <InputRow icon={<Droplets className="h-3.5 w-3.5" />} label="Car Wash" value={day.expenses.carWash} onChange={(v) => updateExpense(dayIndex, "carWash", v)} c={c} />
          <InputRow icon={<Wrench className="h-3.5 w-3.5" />} label="Maintenance" value={day.expenses.maintenance} onChange={(v) => updateExpense(dayIndex, "maintenance", v)} c={c} />
          <InputRow icon={<MoreHorizontal className="h-3.5 w-3.5" />} label="Other" value={day.expenses.other} onChange={(v) => updateExpense(dayIndex, "other", v)} c={c} />
        </div>
      )}
    </div>
  );
}
