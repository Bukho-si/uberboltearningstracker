import { useState, useMemo, useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight, Car, Target, Fuel, Utensils, Banknote, Plus, History, ChevronDown, Droplets, Wrench, MoreHorizontal, Wifi } from "lucide-react";
import EarningsChart from "./EarningsChart";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;
const SHORT_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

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

const emptyDay = (): DayData => ({ target: 0, gross: 0, fuel: 0, food: 0, data: 0, carWash: 0, maintenance: 0, other: 0 });
const emptyWeek = (): DayData[] => Array.from({ length: 7 }, emptyDay);

function getWeekStart(date: Date): Date {
  const d = new Date(date);
  d.setDate(d.getDate() - d.getDay());
  d.setHours(0, 0, 0, 0);
  return d;
}

function formatDate(date: Date): string {
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function getWeekKey(weekStart: Date): string {
  return weekStart.toISOString().split("T")[0];
}

function netEarning(d: DayData): number {
  return d.gross - totalExpenses(d);
}

const STORAGE_KEY = "driver-earnings-data";

function loadData(): Record<string, DayData[]> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export default function WeeklyTracker() {
  const [currentWeekStart, setCurrentWeekStart] = useState(() => getWeekStart(new Date()));
  const [dataMap, setDataMap] = useState<Record<string, DayData[]>>(loadData);
  const [expandedDay, setExpandedDay] = useState<number | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const historyRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (historyRef.current && !historyRef.current.contains(e.target as Node)) {
        setHistoryOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  // Persist to localStorage on every change
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(dataMap));
  }, [dataMap]);

  const weekKey = getWeekKey(currentWeekStart);
  const weekData = dataMap[weekKey] || emptyWeek();

  const weekDates = useMemo(() => {
    return DAYS.map((_, i) => {
      const d = new Date(currentWeekStart);
      d.setDate(d.getDate() + i);
      return d;
    });
  }, [currentWeekStart]);

  const weekEndDate = weekDates[6];

  const totalGross = weekData.reduce((a, d) => a + d.gross, 0);
  const totalFuel = weekData.reduce((a, d) => a + d.fuel, 0);
  const totalFood = weekData.reduce((a, d) => a + d.food, 0);
  const totalData = weekData.reduce((a, d) => a + d.data, 0);
  const totalCarWash = weekData.reduce((a, d) => a + d.carWash, 0);
  const totalMaintenance = weekData.reduce((a, d) => a + d.maintenance, 0);
  const totalOther = weekData.reduce((a, d) => a + d.other, 0);
  const totalExp = totalFuel + totalFood + totalData + totalCarWash + totalMaintenance + totalOther;
  const totalNet = totalGross - totalExp;
  const totalTarget = weekData.reduce((a, d) => a + d.target, 0);
  const activeDays = weekData.filter((d) => d.gross > 0).length;

  function updateField(dayIndex: number, field: keyof DayData, value: number) {
    setDataMap((prev) => {
      const current = prev[weekKey] || emptyWeek();
      const updated = current.map((d, i) =>
        i === dayIndex ? { ...d, [field]: value } : d
      );
      return { ...prev, [weekKey]: updated };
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

  const isCurrentWeek = getWeekKey(getWeekStart(new Date())) === weekKey;

  // Get all saved weeks sorted descending
  const savedWeeks = useMemo(() => {
    return Object.keys(dataMap)
      .filter((k) => dataMap[k].some((d) => d.gross > 0 || d.fuel > 0 || d.food > 0 || d.target > 0))
      .sort((a, b) => b.localeCompare(a));
  }, [dataMap]);

  function startNewWeek() {
    const nextWeekStart = getWeekStart(new Date());
    // Move to next Sunday if we're already viewing current week
    if (getWeekKey(nextWeekStart) === weekKey) {
      const d = new Date(nextWeekStart);
      d.setDate(d.getDate() + 7);
      setCurrentWeekStart(d);
    } else {
      setCurrentWeekStart(nextWeekStart);
    }
    setExpandedDay(null);
  }

  function selectWeek(key: string) {
    const d = new Date(key + "T00:00:00");
    setCurrentWeekStart(d);
    setExpandedDay(null);
    setHistoryOpen(false);
  }

  function getWeekLabel(key: string): string {
    const start = new Date(key + "T00:00:00");
    const end = new Date(start);
    end.setDate(end.getDate() + 6);
    return `${formatDate(start)} – ${formatDate(end)}, ${end.getFullYear()}`;
  }

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="mx-auto max-w-2xl space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
              <Car className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">Driver Earnings</h1>
              <p className="text-sm text-muted-foreground">Weekly tracker</p>
            </div>
          </div>
          <button
            onClick={startNewWeek}
            className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">New Week</span>
          </button>
        </div>

        {/* Week History Dropdown */}
        {savedWeeks.length > 0 && (
          <div className="relative" ref={historyRef}>
            <button
              onClick={() => setHistoryOpen(!historyOpen)}
              className="flex w-full items-center justify-between rounded-xl border border-border bg-card px-4 py-3 text-sm font-medium text-foreground transition-colors hover:bg-secondary/50"
            >
              <div className="flex items-center gap-2">
                <History className="h-4 w-4 text-muted-foreground" />
                <span>Week History ({savedWeeks.length} saved)</span>
              </div>
              <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${historyOpen ? "rotate-180" : ""}`} />
            </button>
            {historyOpen && (
              <div className="absolute left-0 right-0 top-full z-50 mt-2 max-h-64 overflow-y-auto rounded-xl border border-border bg-card shadow-lg">
                {savedWeeks.map((key) => {
                  const wd = dataMap[key] || emptyWeek();
                  const gross = wd.reduce((a, d) => a + d.gross, 0);
                  const net = gross - wd.reduce((a, d) => a + totalExpenses(d), 0);
                  const active = key === weekKey;
                  return (
                    <button
                      key={key}
                      onClick={() => selectWeek(key)}
                      className={`flex w-full items-center justify-between px-4 py-3 text-left transition-colors hover:bg-secondary/50 ${
                        active ? "bg-primary/5 border-l-2 border-l-primary" : ""
                      }`}
                    >
                      <div>
                        <p className={`text-sm font-medium ${active ? "text-primary" : "text-foreground"}`}>
                          {getWeekLabel(key)}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Gross: R {gross.toFixed(2)}
                        </p>
                      </div>
                      <span className={`font-mono text-sm font-semibold ${net >= 0 ? "text-primary" : "text-destructive"}`}>
                        R {net.toFixed(2)}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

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

        {/* Weekly Summary Card */}
        <div className="rounded-2xl bg-card p-5 space-y-4">
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Weekly Summary</h2>
          <div className="grid grid-cols-2 gap-x-6 gap-y-3">
            <SummaryItem label="Gross Target" value={totalTarget} />
            <SummaryItem label="Actual Gross" value={totalGross} />
            <SummaryItem label="Total Expenses" value={totalExp} negative />
            <SummaryItem label="Net Profit" value={totalNet} highlight positive={totalNet >= 0} />
          </div>

          {/* Progress Bars */}
          <div className="space-y-3 pt-2 border-t border-border">
            <ProgressRow
              label="Gross Progress"
              current={totalGross}
              target={totalTarget}
            />
            <ProgressRow
              label="Profit Progress"
              current={totalNet}
              target={totalTarget > 0 ? totalTarget - totalExp : 0}
            />
          </div>
        </div>

        {/* Earnings Chart */}
        <EarningsChart weekData={weekData} />

        {/* Weekly Table */}
        <div className="rounded-2xl bg-card overflow-hidden">
          <div className="p-4 pb-2">
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Daily Breakdown</h2>
          </div>
          <div className="divide-y divide-border">
            {DAYS.map((day, i) => {
              const isToday = weekDates[i].toDateString() === new Date().toDateString();
              const isExpanded = expandedDay === i;
              const d = weekData[i];
              const net = netEarning(d);
              const hasData = d.gross > 0 || totalExpenses(d) > 0 || d.target > 0;

              return (
                <div key={day}>
                  {/* Day Header Row */}
                  <button
                    onClick={() => setExpandedDay(isExpanded ? null : i)}
                    className={`flex w-full items-center justify-between px-4 py-3 transition-colors text-left ${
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
                    <div className="text-right">
                      {hasData ? (
                        <>
                          <p className={`font-mono text-sm font-semibold ${net >= 0 ? "text-primary" : "text-destructive"}`}>
                            R {net.toFixed(2)}
                          </p>
                          <p className="text-xs text-muted-foreground">net</p>
                        </>
                      ) : (
                        <p className="text-xs text-muted-foreground">Tap to add</p>
                      )}
                    </div>
                  </button>

                  {/* Expanded Fields */}
                  {isExpanded && (
                    <div className="bg-secondary/30 px-4 py-4 space-y-3">
                      <InputRow
                        icon={<Target className="h-3.5 w-3.5" />}
                        label="Daily Target"
                        value={d.target}
                        onChange={(v) => updateField(i, "target", v)}
                      />
                      <InputRow
                        icon={<Banknote className="h-3.5 w-3.5" />}
                        label="Actual Gross Earnings"
                        value={d.gross}
                        onChange={(v) => updateField(i, "gross", v)}
                      />
                      {/* Collapsible Expenses */}
                      <ExpenseSection d={d} dayIndex={i} updateField={updateField} />
                      {/* Calculated Fields */}
                      <div className="space-y-2 pt-2 border-t border-border">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-muted-foreground">Total Expenses</span>
                          <span className="font-mono text-sm font-semibold text-destructive">
                            R {totalExpenses(d).toFixed(2)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-muted-foreground">Net Profit</span>
                          <span className={`font-mono text-sm font-bold ${net >= 0 ? "text-primary" : "text-destructive"}`}>
                            R {net.toFixed(2)}
                          </span>
                        </div>
                      </div>
                      {d.target > 0 && (
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-muted-foreground">vs Target</span>
                          <span className={`font-mono text-xs font-medium ${d.gross >= d.target ? "text-primary" : "text-destructive"}`}>
                            {d.gross >= d.target ? "+" : ""}R {(d.gross - d.target).toFixed(2)}
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          {/* Weekly Totals */}
          <div className="border-t border-primary/20 bg-primary/5 px-4 py-4 space-y-2">
            <h3 className="text-xs font-semibold text-primary uppercase tracking-wider mb-3">Weekly Totals</h3>
            <TotalRow label="Total Target" value={totalTarget} />
            <TotalRow label="Total Gross" value={totalGross} />
            <TotalRow label="Total Fuel" value={totalFuel} negative />
            <TotalRow label="Total Food" value={totalFood} negative />
            <TotalRow label="Total Data" value={totalData} negative />
            <TotalRow label="Total Car Wash" value={totalCarWash} negative />
            <TotalRow label="Total Maintenance" value={totalMaintenance} negative />
            <TotalRow label="Total Other" value={totalOther} negative />
            <TotalRow label="Total Expenses" value={totalExp} negative />
            <div className="border-t border-primary/20 pt-2 mt-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-primary">Total Net Profit</span>
                <span className={`font-mono text-lg font-bold ${totalNet >= 0 ? "text-primary" : "text-destructive"}`}>
                  R {totalNet.toFixed(2)}
                </span>
              </div>
            </div>
          </div>
        </div>

        <p className="text-center text-xs text-muted-foreground">
          {activeDays} of 7 days logged
        </p>
      </div>
    </div>
  );
}

function InputRow({
  icon,
  label,
  value,
  onChange,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-2 text-muted-foreground">
        {icon}
        <span className="text-sm font-medium">{label}</span>
      </div>
      <div className="relative">
        <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm text-muted-foreground font-mono">R</span>
        <input
          type="number"
          inputMode="decimal"
          min="0"
          step="0.01"
          value={value || ""}
          onChange={(e) => onChange(parseFloat(e.target.value) || 0)}
          placeholder="0.00"
          className="w-full sm:w-36 rounded-xl border border-border bg-background py-3 pl-9 pr-4 text-right font-mono text-base text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 transition-colors"
        />
      </div>
    </div>
  );
}


function TotalRow({ label, value, negative }: { label: string; value: number; negative?: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className={`font-mono text-sm font-medium ${negative ? "text-destructive" : "text-foreground"}`}>
        R {value.toFixed(2)}
      </span>
    </div>
  );
}

function SummaryItem({
  label,
  value,
  negative,
  highlight,
  positive,
}: {
  label: string;
  value: number;
  negative?: boolean;
  highlight?: boolean;
  positive?: boolean;
}) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p
        className={`font-mono text-sm font-bold ${
          highlight
            ? positive
              ? "text-primary"
              : "text-destructive"
            : negative
            ? "text-destructive"
            : "text-foreground"
        }`}
      >
        R {value.toFixed(2)}
      </p>
    </div>
  );
}

function ProgressRow({
  label,
  current,
  target,
}: {
  label: string;
  current: number;
  target: number;
}) {
  const pct = target > 0 ? Math.min((current / target) * 100, 150) : 0;
  const displayPct = target > 0 ? (current / target) * 100 : 0;
  const met = current >= target && target > 0;

  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs font-medium text-muted-foreground">{label}</span>
        <span className={`font-mono text-xs font-semibold ${met ? "text-primary" : "text-foreground"}`}>
          {target > 0 ? `${displayPct.toFixed(0)}%` : "—"}
        </span>
      </div>
      <div className="h-2 rounded-full bg-secondary overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${
            met ? "bg-primary" : "bg-accent"
          }`}
          style={{ width: `${Math.min(pct, 100)}%` }}
        />
      </div>
    </div>
  );
}

function ExpenseSection({
  d,
  dayIndex,
  updateField,
}: {
  d: DayData;
  dayIndex: number;
  updateField: (dayIndex: number, field: keyof DayData, value: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const exp = totalExpenses(d);

  return (
    <div className="rounded-xl border border-border overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between px-3 py-2.5 text-left transition-colors hover:bg-secondary/50"
      >
        <div className="flex items-center gap-2 text-muted-foreground">
          <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`} />
          <span className="text-sm font-medium">Expenses</span>
        </div>
        <span className={`font-mono text-sm font-semibold ${exp > 0 ? "text-destructive" : "text-muted-foreground"}`}>
          R {exp.toFixed(2)}
        </span>
      </button>
      {open && (
        <div className="border-t border-border bg-secondary/20 px-3 py-3 space-y-3">
          <InputRow
            icon={<Fuel className="h-3.5 w-3.5" />}
            label="Fuel"
            value={d.fuel}
            onChange={(v) => updateField(dayIndex, "fuel", v)}
          />
          <InputRow
            icon={<Utensils className="h-3.5 w-3.5" />}
            label="Food"
            value={d.food}
            onChange={(v) => updateField(dayIndex, "food", v)}
          />
          <InputRow
            icon={<Wifi className="h-3.5 w-3.5" />}
            label="Data"
            value={d.data}
            onChange={(v) => updateField(dayIndex, "data", v)}
          />
          <InputRow
            icon={<Droplets className="h-3.5 w-3.5" />}
            label="Car Wash"
            value={d.carWash}
            onChange={(v) => updateField(dayIndex, "carWash", v)}
          />
          <InputRow
            icon={<Wrench className="h-3.5 w-3.5" />}
            label="Maintenance"
            value={d.maintenance}
            onChange={(v) => updateField(dayIndex, "maintenance", v)}
          />
          <InputRow
            icon={<MoreHorizontal className="h-3.5 w-3.5" />}
            label="Other"
            value={d.other}
            onChange={(v) => updateField(dayIndex, "other", v)}
          />
        </div>
      )}
    </div>
  );
}
