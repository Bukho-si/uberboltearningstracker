import { useState } from "react";
import { Car, CalendarDays, BarChart3 } from "lucide-react";
import WeeklyTracker from "@/components/WeeklyTracker";
import MonthlySummary from "@/components/MonthlySummary";

const Index = () => {
  const [tab, setTab] = useState<"weekly" | "monthly">("weekly");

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
            <p className="text-sm text-muted-foreground">Track your income</p>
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
        {tab === "weekly" ? <WeeklyTracker /> : <MonthlySummary />}
      </div>
    </div>
  );
};

export default Index;
