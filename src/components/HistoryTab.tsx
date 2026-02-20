import { useMemo } from "react";
import { ChevronRight } from "lucide-react";
import type { Week } from "@/lib/models";
import { totalExpenses, weekSummary, getWeekLabel } from "@/lib/calculations";
import { loadWeeks, loadSettings } from "@/lib/store";

interface Props {
  onSelectWeek?: (weekKey: string) => void;
}

export default function HistoryTab({ onSelectWeek }: Props) {
  const weeks = loadWeeks();
  const settings = loadSettings();
  const c = settings.currency;

  const savedWeeks = useMemo(() => {
    return Object.entries(weeks)
      .filter(([, w]) => w.days.some((d) => d.gross > 0 || totalExpenses(d.expenses) > 0 || d.target > 0))
      .sort(([a], [b]) => b.localeCompare(a));
  }, [weeks]);

  if (savedWeeks.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <p className="text-muted-foreground text-sm">No weeks recorded yet.</p>
        <p className="text-xs text-muted-foreground mt-1">Start tracking on the Dashboard tab.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Saved Weeks ({savedWeeks.length})</h2>
      <div className="space-y-2">
        {savedWeeks.map(([key, week]) => {
          const s = weekSummary(week);
          return (
            <button
              key={key}
              onClick={() => onSelectWeek?.(key)}
              className="flex w-full items-center justify-between rounded-2xl bg-card p-4 text-left transition-colors hover:bg-secondary/50"
            >
              <div className="flex-1">
                <p className="text-sm font-semibold">{getWeekLabel(key)}</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {s.activeDays} day{s.activeDays !== 1 ? "s" : ""} • Gross: {c} {s.totalGross.toFixed(2)} • Exp: {c} {s.totalExp.toFixed(2)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className={`font-mono text-sm font-bold ${s.totalNet >= 0 ? "text-primary" : "text-destructive"}`}>
                  {c} {s.totalNet.toFixed(2)}
                </span>
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
