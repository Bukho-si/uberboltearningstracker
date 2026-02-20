import { useState } from "react";
import { LayoutDashboard, Clock, TrendingUp, Settings, Car } from "lucide-react";
import DashboardTab from "@/components/DashboardTab";
import HistoryTab from "@/components/HistoryTab";
import InsightsTab from "@/components/InsightsTab";
import SettingsTab from "@/components/SettingsTab";

type Tab = "dashboard" | "history" | "insights" | "settings";

const TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
  { id: "dashboard", label: "Dashboard", icon: <LayoutDashboard className="h-5 w-5" /> },
  { id: "history", label: "History", icon: <Clock className="h-5 w-5" /> },
  { id: "insights", label: "Insights", icon: <TrendingUp className="h-5 w-5" /> },
  { id: "settings", label: "Settings", icon: <Settings className="h-5 w-5" /> },
];

const Index = () => {
  const [tab, setTab] = useState<Tab>("dashboard");

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Header */}
      <div className="sticky top-0 z-40 bg-background/80 backdrop-blur-lg border-b border-border">
        <div className="mx-auto max-w-2xl flex items-center gap-3 px-4 py-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
            <Car className="h-4.5 w-4.5 text-primary" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight leading-tight">Driver Earnings</h1>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="mx-auto max-w-2xl px-4 pt-5">
        {tab === "dashboard" && <DashboardTab />}
        {tab === "history" && <HistoryTab onSelectWeek={() => setTab("dashboard")} />}
        {tab === "insights" && <InsightsTab />}
        {tab === "settings" && <SettingsTab />}
      </div>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-card/95 backdrop-blur-lg safe-area-bottom">
        <div className="mx-auto max-w-2xl flex">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex flex-1 flex-col items-center gap-0.5 py-2.5 transition-colors ${
                tab === t.id ? "text-primary" : "text-muted-foreground"
              }`}
            >
              {t.icon}
              <span className="text-[10px] font-semibold">{t.label}</span>
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
};

export default Index;
