import { useState, useRef, useEffect } from "react";
import { Car, CalendarDays, BarChart3, Download, Upload, FileText, FileSpreadsheet, Database, ChevronDown } from "lucide-react";
import WeeklyTracker from "@/components/WeeklyTracker";
import MonthlySummary from "@/components/MonthlySummary";
import { exportWeekCSV, exportWeekPDF, backupJSON, restoreJSON } from "@/lib/exportUtils";
import { loadData, getWeekStart, getWeekKey, emptyWeek } from "@/lib/earnings";
import { toast } from "sonner";

const Index = () => {
  const [tab, setTab] = useState<"weekly" | "monthly">("weekly");
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  function getCurrentWeekData() {
    const data = loadData();
    const weekKey = getWeekKey(getWeekStart(new Date()));
    return { weekKey, weekData: data[weekKey] || emptyWeek() };
  }

  function handleCSV() {
    const { weekKey, weekData } = getCurrentWeekData();
    exportWeekCSV(weekKey, weekData);
    setMenuOpen(false);
    toast.success("CSV exported");
  }

  function handlePDF() {
    const { weekKey, weekData } = getCurrentWeekData();
    exportWeekPDF(weekKey, weekData);
    setMenuOpen(false);
    toast.success("PDF exported");
  }

  function handleBackup() {
    backupJSON();
    setMenuOpen(false);
    toast.success("Backup downloaded");
  }

  async function handleRestore() {
    setMenuOpen(false);
    const ok = await restoreJSON();
    if (ok) {
      toast.success("Data restored! Reloading...");
      setRefreshKey((k) => k + 1);
      // force reload to pick up restored data
      setTimeout(() => window.location.reload(), 500);
    } else {
      toast.error("Invalid backup file");
    }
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
              <p className="text-sm text-muted-foreground">Track your income</p>
            </div>
          </div>

          {/* Export / Backup Menu */}
          <div className="relative" ref={menuRef}>
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="flex items-center gap-1.5 rounded-xl bg-secondary px-3 py-2.5 text-sm font-medium text-secondary-foreground transition-colors hover:bg-muted"
            >
              <Download className="h-4 w-4" />
              <ChevronDown className={`h-3.5 w-3.5 transition-transform ${menuOpen ? "rotate-180" : ""}`} />
            </button>
            {menuOpen && (
              <div className="absolute right-0 top-full z-50 mt-2 w-52 rounded-xl border border-border bg-card shadow-lg overflow-hidden">
                <p className="px-4 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider border-b border-border">
                  Export
                </p>
                <MenuItem icon={<FileSpreadsheet className="h-4 w-4" />} label="Export as CSV" onClick={handleCSV} />
                <MenuItem icon={<FileText className="h-4 w-4" />} label="Export as PDF" onClick={handlePDF} />
                <p className="px-4 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider border-b border-border border-t">
                  Backup
                </p>
                <MenuItem icon={<Database className="h-4 w-4" />} label="Backup as JSON" onClick={handleBackup} />
                <MenuItem icon={<Upload className="h-4 w-4" />} label="Restore from JSON" onClick={handleRestore} />
              </div>
            )}
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex rounded-xl bg-card p-1 gap-1">
          <button
            onClick={() => setTab("weekly")}
            className={`flex flex-1 items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold transition-colors ${
              tab === "weekly"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <CalendarDays className="h-4 w-4" />
            Weekly
          </button>
          <button
            onClick={() => setTab("monthly")}
            className={`flex flex-1 items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold transition-colors ${
              tab === "monthly"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <BarChart3 className="h-4 w-4" />
            Monthly
          </button>
        </div>

        {/* Content */}
        {tab === "weekly" ? <WeeklyTracker key={refreshKey} /> : <MonthlySummary />}
      </div>
    </div>
  );
};

function MenuItem({ icon, label, onClick }: { icon: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="flex w-full items-center gap-3 px-4 py-3 text-sm text-foreground transition-colors hover:bg-secondary/50"
    >
      <span className="text-muted-foreground">{icon}</span>
      {label}
    </button>
  );
}

export default Index;
