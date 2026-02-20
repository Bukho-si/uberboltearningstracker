import { useMemo } from "react";
import { ChevronRight } from "lucide-react";
import {
  DayData, totalExpenses, netEarning, loadData, emptyWeek,
  getWeekLabel, loadSettings
} from "@/lib/earnings";

interface Props {
  onSelectWeek?: (weekKey: string) => void;
}

export default function HistoryTab({ onSelectWeek }: Props) {
  const dataMap = loadData();
  const settings = loadSettings();
  const c = settings.currency;

  const savedWeeks = useMemo(() => {
    return Object.keys(dataMap)
      .filter((k) => dataMap[k].some((d) => d.gross > 0 || totalExpenses(d) > 0 || d.target > 0))
      .sort((a, b) => b.localeCompare(a));
  }, [dataMap]);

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
        {savedWeeks.map((key) => {
          const wd = dataMap[key] || emptyWeek();
          const gross = wd.reduce((a, d) => a + d.gross, 0);
          const pvt = wd.reduce((a, d) => a + (d.privateTrips || 0), 0);
          const exp = wd.reduce((a, d) => a + totalExpenses(d), 0);
          const net = gross + pvt - exp;
          const days = wd.filter((d) => d.gross > 0).length;

          return (
            <button
              key={key}
              onClick={() => onSelectWeek?.(key)}
              className="flex w-full items-center justify-between rounded-2xl bg-card p-4 text-left transition-colors hover:bg-secondary/50"
            >
              <div className="flex-1">
                <p className="text-sm font-semibold">{getWeekLabel(key)}</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {days} day{days !== 1 ? "s" : ""} • Gross: {c} {gross.toFixed(2)} • Exp: {c} {exp.toFixed(2)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className={`font-mono text-sm font-bold ${net >= 0 ? "text-primary" : "text-destructive"}`}>
                  {c} {net.toFixed(2)}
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
