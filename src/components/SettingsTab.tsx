import { useState, useEffect } from "react";
import { Target, DollarSign, Database, Upload, Save, User, Car, Smartphone } from "lucide-react";
import type { AppSettings, Driver } from "@/lib/models";
import { PLATFORMS } from "@/lib/models";
import { loadSettings, saveSettings, loadDriver, saveDriver, loadWeeks, createBackup } from "@/lib/store";
import { toast } from "sonner";

export default function SettingsTab() {
  const [settings, setSettings] = useState<AppSettings>(loadSettings);
  const [driver, setDriver] = useState<Driver>(loadDriver);

  useEffect(() => { saveSettings(settings); }, [settings]);
  useEffect(() => { saveDriver(driver); }, [driver]);

  function updateSetting<K extends keyof AppSettings>(key: K, value: AppSettings[K]) {
    setSettings((prev) => ({ ...prev, [key]: value }));
  }

  function updateDriver<K extends keyof Driver>(key: K, value: Driver[K]) {
    setDriver((prev) => ({ ...prev, [key]: value }));
  }

  async function handleBackup() {
    const backup = createBackup();
    const json = JSON.stringify(backup, null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `earnings-backup-${new Date().toISOString().split("T")[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Backup downloaded");
  }

  async function handleRestore() {
    const { restoreBackup } = await import("@/lib/store");
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".json";
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const parsed = JSON.parse(ev.target?.result as string);
          if (restoreBackup(parsed)) {
            toast.success("Data restored! Reloading...");
            setTimeout(() => window.location.reload(), 500);
          } else {
            toast.error("Invalid backup file");
          }
        } catch {
          toast.error("Invalid backup file");
        }
      };
      reader.readAsText(file);
    };
    input.click();
  }

  async function handleExportCSV() {
    const { exportWeekCSV } = await import("@/lib/exportUtils");
    const weeks = loadWeeks();
    const keys = Object.keys(weeks).sort();
    const key = keys[keys.length - 1];
    if (key) { exportWeekCSV(key, weeks[key]); toast.success("CSV exported"); }
    else toast.error("No data to export");
  }

  async function handleExportPDF() {
    const { exportWeekPDF } = await import("@/lib/exportUtils");
    const weeks = loadWeeks();
    const keys = Object.keys(weeks).sort();
    const key = keys[keys.length - 1];
    if (key) { exportWeekPDF(key, weeks[key]); toast.success("PDF exported"); }
    else toast.error("No data to export");
  }

  return (
    <div className="space-y-5">
      {/* Driver Profile */}
      <Section title="Driver Profile">
        <div className="flex items-center justify-between py-3">
          <div className="flex items-center gap-3">
            <span className="text-muted-foreground"><User className="h-4 w-4" /></span>
            <span className="text-sm font-medium">Driver Name</span>
          </div>
          <input type="text" value={driver.name} onChange={(e) => updateDriver("name", e.target.value)} placeholder="Your name"
            className="w-40 rounded-xl border border-border bg-background py-3 px-4 text-right text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 transition-colors" />
        </div>
        <div className="flex items-center justify-between py-3">
          <div className="flex items-center gap-3">
            <span className="text-muted-foreground"><Car className="h-4 w-4" /></span>
            <span className="text-sm font-medium">Vehicle Type</span>
          </div>
          <input type="text" value={driver.vehicleType} onChange={(e) => updateDriver("vehicleType", e.target.value)} placeholder="e.g. Sedan"
            className="w-40 rounded-xl border border-border bg-background py-3 px-4 text-right text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 transition-colors" />
        </div>
        <div className="flex items-center justify-between py-3">
          <div className="flex items-center gap-3">
            <span className="text-muted-foreground"><Smartphone className="h-4 w-4" /></span>
            <span className="text-sm font-medium">Platform</span>
          </div>
          <div className="flex flex-wrap gap-1.5 justify-end max-w-[200px]">
            {PLATFORMS.map((p) => (
              <button key={p} onClick={() => updateDriver("platform", p)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${driver.platform === p ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground hover:opacity-80"}`}>
                {p}
              </button>
            ))}
          </div>
        </div>
      </Section>

      {/* Targets */}
      <Section title="Profit Targets">
        <SettingInput icon={<Target className="h-4 w-4" />} label="Weekly Profit Target" value={settings.weeklyTarget} onChange={(v) => updateSetting("weeklyTarget", v)} c={settings.currency} />
        <SettingInput icon={<DollarSign className="h-4 w-4" />} label="Default Daily Target" value={settings.dailyTarget} onChange={(v) => updateSetting("dailyTarget", v)} c={settings.currency} />
      </Section>

      {/* Currency */}
      <Section title="Currency">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium">Currency Symbol</p>
            <p className="text-xs text-muted-foreground">Displayed before all amounts</p>
          </div>
          <input type="text" value={settings.currency} onChange={(e) => updateSetting("currency", e.target.value || "R")}
            className="w-20 rounded-xl border border-border bg-background py-3 px-4 text-center font-mono text-base text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 transition-colors" />
        </div>
      </Section>

      {/* Data Management */}
      <Section title="Data Management">
        <ActionButton icon={<Database className="h-4 w-4" />} label="Backup Data" description="Download all data as JSON" onClick={handleBackup} />
        <ActionButton icon={<Upload className="h-4 w-4" />} label="Restore Data" description="Upload a JSON backup file" onClick={handleRestore} />
      </Section>

      {/* Export */}
      <Section title="Export Current Week">
        <ActionButton icon={<Save className="h-4 w-4" />} label="Export as CSV" description="Spreadsheet format" onClick={handleExportCSV} />
        <ActionButton icon={<Save className="h-4 w-4" />} label="Export as PDF" description="Printable report" onClick={handleExportPDF} />
      </Section>

      <p className="text-center text-xs text-muted-foreground pt-2">All data stored locally on this device</p>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl bg-card overflow-hidden">
      <div className="px-4 pt-4 pb-2">
        <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{title}</h2>
      </div>
      <div className="divide-y divide-border px-4 pb-4 space-y-0">{children}</div>
    </div>
  );
}

function SettingInput({ icon, label, value, onChange, c }: { icon: React.ReactNode; label: string; value: number; onChange: (v: number) => void; c: string }) {
  return (
    <div className="flex items-center justify-between py-3">
      <div className="flex items-center gap-3">
        <span className="text-muted-foreground">{icon}</span>
        <span className="text-sm font-medium">{label}</span>
      </div>
      <div className="relative">
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground font-mono">{c}</span>
        <input type="number" inputMode="decimal" min="0" step="0.01" value={value || ""} onChange={(e) => onChange(parseFloat(e.target.value) || 0)} placeholder="0.00"
          className="w-32 rounded-xl border border-border bg-background py-3 pl-8 pr-3 text-right font-mono text-base text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 transition-colors" />
      </div>
    </div>
  );
}

function ActionButton({ icon, label, description, onClick }: { icon: React.ReactNode; label: string; description: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="flex w-full items-center gap-3 py-3 text-left transition-colors hover:opacity-80">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-secondary text-secondary-foreground">{icon}</span>
      <div>
        <p className="text-sm font-medium">{label}</p>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
    </button>
  );
}
