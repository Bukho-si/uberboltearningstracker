import { useState, useMemo, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronLeft, ChevronRight, Plus, ChevronDown, Trash2, Banknote, Receipt, X } from "lucide-react";
import EarningsChart from "./EarningsChart";
import SignupPromptModal from "./SignupPromptModal";
import { DAY_NAMES, SHORT_DAYS, PLATFORM_SUGGESTIONS, EXPENSE_CATEGORIES } from "@/lib/models";
import type { Day, IncomeEntry, ExpenseEntry } from "@/lib/models";
import { createIncomeEntry, createExpenseEntry } from "@/lib/models";
import { dayTotalIncome, dayTotalExpenses, dayNetProfit, dayHasData, weekSummary, getWeekStart, getWeekKey, formatDate } from "@/lib/calculations";
import { loadWeeks, getWeek, saveWeek, loadSettings, loadDriver, invalidateCache, shouldShowSignupPrompt, dismissSignupPrompt } from "@/lib/store";

export default function DashboardTab() {
  const navigate = useNavigate();
  const [currentWeekStart, setCurrentWeekStart] = useState(() => getWeekStart(new Date()));
  const [weekVersion, setWeekVersion] = useState(0); // triggers re-read
  const [expandedDay, setExpandedDay] = useState<number | null>(null);
  const [showSignupModal, setShowSignupModal] = useState(false);
  const settings = loadSettings();
  const driver = loadDriver();

  const weekKey = getWeekKey(currentWeekStart);
  const week = useMemo(() => getWeek(weekKey), [weekKey, weekVersion]);
  const summary = weekSummary(week);
  const weekTarget = driver.default_weekly_target;
  const dailyTarget = driver.default_daily_target;

  // Check if signup prompt should show after data changes
  useEffect(() => {
    if (shouldShowSignupPrompt()) {
      setShowSignupModal(true);
    }
  }, [weekVersion]);

  const weekDates = useMemo(() => {
    return DAY_NAMES.map((_, i) => {
      const d = new Date(currentWeekStart);
      d.setDate(d.getDate() + i);
      return d;
    });
  }, [currentWeekStart]);

  const weekEndDate = weekDates[6];

  function persist(updatedWeek: typeof week) {
    saveWeek(updatedWeek);
    setWeekVersion((v) => v + 1);
  }

  // ─── Income entry mutations ───
  function addIncome(dayIndex: number, platform: string) {
    const day = week.days[dayIndex];
    const entry = createIncomeEntry(day.id, { platform_name: platform });
    const updatedDays = week.days.map((d, i) =>
      i === dayIndex ? { ...d, income_entries: [...d.income_entries, entry] } : d
    );
    persist({ ...week, days: updatedDays });
  }

  function updateIncome(dayIndex: number, entryId: string, updates: Partial<IncomeEntry>) {
    const updatedDays = week.days.map((d, i) =>
      i === dayIndex ? { ...d, income_entries: d.income_entries.map((e) => e.id === entryId ? { ...e, ...updates } : e) } : d
    );
    persist({ ...week, days: updatedDays });
  }

  function removeIncome(dayIndex: number, entryId: string) {
    const updatedDays = week.days.map((d, i) =>
      i === dayIndex ? { ...d, income_entries: d.income_entries.filter((e) => e.id !== entryId) } : d
    );
    persist({ ...week, days: updatedDays });
  }

  // ─── Expense entry mutations ───
  function addExpense(dayIndex: number, category: string) {
    const day = week.days[dayIndex];
    const entry = createExpenseEntry(day.id, { category });
    const updatedDays = week.days.map((d, i) =>
      i === dayIndex ? { ...d, expense_entries: [...d.expense_entries, entry] } : d
    );
    persist({ ...week, days: updatedDays });
  }

  function updateExpense(dayIndex: number, entryId: string, updates: Partial<ExpenseEntry>) {
    const updatedDays = week.days.map((d, i) =>
      i === dayIndex ? { ...d, expense_entries: d.expense_entries.map((e) => e.id === entryId ? { ...e, ...updates } : e) } : d
    );
    persist({ ...week, days: updatedDays });
  }

  function removeExpense(dayIndex: number, entryId: string) {
    const updatedDays = week.days.map((d, i) =>
      i === dayIndex ? { ...d, expense_entries: d.expense_entries.filter((e) => e.id !== entryId) } : d
    );
    persist({ ...week, days: updatedDays });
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
      {/* Week Nav */}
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
          {weekTarget > 0 && <SummaryItem label="Weekly Target" value={weekTarget} c={c} />}
          <SummaryItem label="Total Income" value={summary.totalIncome} c={c} />
          <SummaryItem label="Total Expenses" value={summary.totalExpenses} c={c} negative />
          <SummaryItem label="Net Profit" value={summary.totalNet} c={c} highlight positive={summary.totalNet >= 0} />
        </div>
        {weekTarget > 0 && (
          <div className="space-y-3 pt-3 border-t border-border">
            <ProgressRow label="Income vs Target" current={summary.totalIncome} target={weekTarget} />
            <ProgressRow label="Profit vs Target" current={summary.totalNet} target={weekTarget} />
          </div>
        )}
      </div>

      {/* Chart */}
      <EarningsChart week={week} />

      {/* Daily Breakdown */}
      <div className="rounded-2xl bg-card overflow-hidden">
        <div className="p-4 pb-2">
          <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Daily Breakdown</h2>
        </div>
        <div className="divide-y divide-border">
          {DAY_NAMES.map((day, i) => {
            const isToday = weekDates[i].toDateString() === new Date().toDateString();
            const isExpanded = expandedDay === i;
            const d = week.days[i];
            const net = dayNetProfit(d);
            const hasData = dayHasData(d);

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
                      <div>
                        <p className={`font-mono text-sm font-semibold ${net >= 0 ? "text-primary" : "text-destructive"}`}>{c} {net.toFixed(2)}</p>
                        {dailyTarget > 0 ? (
                          <p className={`text-xs font-medium ${dayTotalIncome(d) >= dailyTarget ? "text-primary" : "text-muted-foreground"}`}>
                            {((dayTotalIncome(d) / dailyTarget) * 100).toFixed(0)}% of target
                          </p>
                        ) : (
                          <p className="text-xs text-muted-foreground">net</p>
                        )}
                      </div>
                    ) : (
                      <p className="text-xs text-muted-foreground">Tap to add</p>
                    )}
                  </div>
                </button>
                {isExpanded && (
                  <DayExpanded
                    day={d}
                    dayIndex={i}
                    c={c}
                    addIncome={addIncome}
                    updateIncome={updateIncome}
                    removeIncome={removeIncome}
                    addExpense={addExpense}
                    updateExpense={updateExpense}
                    removeExpense={removeExpense}
                  />
                )}
              </div>
            );
          })}
        </div>
        {/* Weekly Totals */}
        <div className="border-t border-primary/20 bg-primary/5 px-4 py-4 space-y-2">
          <h3 className="text-xs font-semibold text-primary uppercase tracking-wider mb-2">Weekly Totals</h3>
          <TotalRow label="Income" value={summary.totalIncome} c={c} />
          <TotalRow label="Expenses" value={summary.totalExpenses} c={c} negative />
          <div className="border-t border-primary/20 pt-2 mt-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-primary">Net Profit</span>
              <span className={`font-mono text-lg font-bold ${summary.totalNet >= 0 ? "text-primary" : "text-destructive"}`}>{c} {summary.totalNet.toFixed(2)}</span>
            </div>
          </div>
        </div>
      </div>
      <p className="text-center text-xs text-muted-foreground">{summary.activeDays} of 7 days logged</p>

      <SignupPromptModal
        open={showSignupModal}
        onClose={() => {
          dismissSignupPrompt();
          setShowSignupModal(false);
        }}
        onSignup={() => {
          setShowSignupModal(false);
          navigate("/signup");
        }}
      />
    </div>
  );
}

// ─── Day Expanded Panel ───

function DayExpanded({
  day, dayIndex, c,
  addIncome, updateIncome, removeIncome,
  addExpense, updateExpense, removeExpense,
}: {
  day: Day; dayIndex: number; c: string;
  addIncome: (i: number, platform: string) => void;
  updateIncome: (i: number, id: string, u: Partial<IncomeEntry>) => void;
  removeIncome: (i: number, id: string) => void;
  addExpense: (i: number, category: string) => void;
  updateExpense: (i: number, id: string, u: Partial<ExpenseEntry>) => void;
  removeExpense: (i: number, id: string) => void;
}) {
  const income = dayTotalIncome(day);
  const expenses = dayTotalExpenses(day);
  const net = income - expenses;

  return (
    <div className="bg-secondary/30 px-4 py-4 space-y-4">
      {/* Income Entries */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Banknote className="h-3.5 w-3.5" />
            <span className="text-sm font-semibold">Income</span>
          </div>
          <span className="font-mono text-sm font-semibold text-foreground">{c} {income.toFixed(2)}</span>
        </div>
        {day.income_entries.map((entry) => (
          <EntryRow
            key={entry.id}
            label={entry.platform_name}
            amount={entry.amount}
            notes={entry.notes}
            c={c}
            suggestions={PLATFORM_SUGGESTIONS as unknown as string[]}
            onLabelChange={(v) => updateIncome(dayIndex, entry.id, { platform_name: v })}
            onAmountChange={(v) => updateIncome(dayIndex, entry.id, { amount: v })}
            onNotesChange={(v) => updateIncome(dayIndex, entry.id, { notes: v })}
            onRemove={() => removeIncome(dayIndex, entry.id)}
          />
        ))}
        <div className="flex flex-wrap gap-1.5">
          {PLATFORM_SUGGESTIONS.map((p) => (
            <button key={p} onClick={() => addIncome(dayIndex, p)}
              className="rounded-lg bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground hover:opacity-80 transition-colors">
              + {p}
            </button>
          ))}
        </div>
      </div>

      {/* Expense Entries */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Receipt className="h-3.5 w-3.5" />
            <span className="text-sm font-semibold">Expenses</span>
          </div>
          <span className={`font-mono text-sm font-semibold ${expenses > 0 ? "text-destructive" : "text-muted-foreground"}`}>{c} {expenses.toFixed(2)}</span>
        </div>
        {day.expense_entries.map((entry) => (
          <EntryRow
            key={entry.id}
            label={entry.category}
            amount={entry.amount}
            notes={entry.notes}
            c={c}
            suggestions={EXPENSE_CATEGORIES as unknown as string[]}
            onLabelChange={(v) => updateExpense(dayIndex, entry.id, { category: v })}
            onAmountChange={(v) => updateExpense(dayIndex, entry.id, { amount: v })}
            onNotesChange={(v) => updateExpense(dayIndex, entry.id, { notes: v })}
            onRemove={() => removeExpense(dayIndex, entry.id)}
          />
        ))}
        <div className="flex flex-wrap gap-1.5">
          {EXPENSE_CATEGORIES.map((cat) => (
            <button key={cat} onClick={() => addExpense(dayIndex, cat)}
              className="rounded-lg bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground hover:opacity-80 transition-colors">
              + {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Daily Totals */}
      <div className="space-y-2 pt-2 border-t border-border">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-muted-foreground">Total Income</span>
          <span className="font-mono text-sm font-semibold text-foreground">{c} {income.toFixed(2)}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-muted-foreground">Total Expenses</span>
          <span className="font-mono text-sm font-semibold text-destructive">{c} {expenses.toFixed(2)}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-muted-foreground">Net Profit</span>
          <span className={`font-mono text-sm font-bold ${net >= 0 ? "text-primary" : "text-destructive"}`}>{c} {net.toFixed(2)}</span>
        </div>
      </div>
    </div>
  );
}

// ─── Reusable Entry Row ───

function EntryRow({
  label, amount, notes, c, suggestions,
  onLabelChange, onAmountChange, onNotesChange, onRemove,
}: {
  label: string; amount: number; notes: string; c: string;
  suggestions: string[];
  onLabelChange: (v: string) => void;
  onAmountChange: (v: number) => void;
  onNotesChange: (v: string) => void;
  onRemove: () => void;
}) {
  return (
    <div className="rounded-xl border border-border bg-background p-3 space-y-2">
      <div className="flex items-center gap-2">
        <input
          type="text"
          value={label}
          onChange={(e) => onLabelChange(e.target.value)}
          placeholder="Label"
          list="suggestions"
          className="flex-1 rounded-lg border border-border bg-background px-2.5 py-1.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/30 transition-colors"
        />
        <div className="relative flex-1">
          <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-muted-foreground font-mono">{c}</span>
          <input
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            value={amount || ""}
            onChange={(e) => onAmountChange(parseFloat(e.target.value) || 0)}
            placeholder="0.00"
            className="w-full rounded-lg border border-border bg-background py-1.5 pl-7 pr-2 text-right font-mono text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/30 transition-colors"
          />
        </div>
        <button onClick={onRemove} className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors">
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      <input
        type="text"
        value={notes}
        onChange={(e) => onNotesChange(e.target.value)}
        placeholder="Notes (optional)"
        className="w-full rounded-lg border border-border bg-background px-2.5 py-1 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/30 transition-colors"
      />
    </div>
  );
}

// ─── Small sub-components ───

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
