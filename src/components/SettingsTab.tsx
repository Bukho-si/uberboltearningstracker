import { useState, useEffect } from "react";
import { Target, DollarSign, Database, Upload, Save, User, Car, Smartphone } from "lucide-react";
import { AppSettings, loadSettings, saveSettings, loadData } from "@/lib/earnings";
import { backupJSON, restoreJSON, exportWeekCSV, exportWeekPDF } from "@/lib/exportUtils";
import { toast } from "sonner";

export default function SettingsTab() {
  const [settings, setSettings] = useState<AppSettings>(loadSettings);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  function update<K extends keyof AppSettings>(key: K, value: AppSettings[K]) {
    setSettings((prev) => ({ ...prev, [key]: value }));
  }

  async function handleRestore() {
    const ok = await restoreJSON();
    if (ok) {
      toast.success("Data restored! Reloading...");
      setTimeout(() => window.location.reload(), 500);
    } else {
      toast.error("Invalid backup file");
    }
  }

  const platforms = ["Uber", "Bolt", "InDrive", "Other"];

  return (
    <div className="space-y-5">
      {/* Driver Profile */}
      <Section title="Driver Profile">
        <div className="flex items-center justify-between py-3">
          <div className="flex items-center gap-3">
            <span className="text-muted-foreground"><User className="h-4 w-4" /></span>
            <span className="text-sm font-medium">Driver Name</span>
          </div>
          <input
            type="text"
            value={settings.driverName}
            onChange={(e) => update("driverName", e.target.value)}
            placeholder="Your name"
            className="w-40 rounded-xl border border-border bg-background py-3 px-4 text-right text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 transition-colors"
          />
        </div>
        <div className="flex items-center justify-between py-3">
          <div className="flex items-center gap-3">
            <span className="text-muted-foreground"><Car className="h-4 w-4" /></span>
            <span className="text-sm font-medium">Vehicle Type</span>
          </div>
          <input
            type="text"
            value={settings.vehicleType}
            onChange={(e) => update("vehicleType", e.target.value)}
            placeholder="e.g. Sedan"
            className="w-40 rounded-xl border border-border bg-background py-3 px-4 text-right text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 transition-colors"
          />
        </div>
        <div className="flex items-center justify-between py-3">
          <div className="flex items-center gap-3">
            <span className="text-muted-foreground"><Smartphone className="h-4 w-4" /></span>
            <span className="text-sm font-medium">Platform</span>
          </div>
          <div className="flex flex-wrap gap-1.5 justify-end max-w-[200px]">
            {platforms.map((p) => (
              <button
                key={p}
                onClick={() => update("platform", p)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  settings.platform === p
                    ? "bg-primary text-primary-foreground"
                    : "bg-secondary text-secondary-foreground hover:opacity-80"
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>
      </Section>

      {/* Targets */}
      <Section title="Profit Targets">
        <SettingInput icon={<Target className="h-4 w-4" />} label="Weekly Profit Target" value={settings.weeklyTarget} onChange={(v) => update("weeklyTarget", v)} c={settings.currency} />
        <SettingInput icon={<DollarSign className="h-4 w-4" />} label="Default Daily Target" value={settings.dailyTarget} onChange={(v) => update("dailyTarget", v)} c={settings.currency} />
      </Section>

      {/* Currency */}
      <Section title="Currency">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium">Currency Symbol</p>
            <p className="text-xs text-muted-foreground">Displayed before all amounts</p>
          </div>
          <input
            type="text"
            value={settings.currency}
            onChange={(e) => update("currency", e.target.value || "R")}
            className="w-20 rounded-xl border border-border bg-background py-3 px-4 text-center font-mono text-base text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 transition-colors"
          />
        </div>
      </Section>

      {/* Data Management */}
      <Section title="Data Management">
        <ActionButton icon={<Database className="h-4 w-4" />} label="Backup Data" description="Download all data as JSON" onClick={() => { backupJSON(); toast.success("Backup downloaded"); }} />
        <ActionButton icon={<Upload className="h-4 w-4" />} label="Restore Data" description="Upload a JSON backup file" onClick={handleRestore} />
      </Section>

      {/* Export */}
      <Section title="Export Current Week">
        <ActionButton icon={<Save className="h-4 w-4" />} label="Export as CSV" description="Spreadsheet format" onClick={() => {
          const data = loadData();
          const keys = Object.keys(data).sort();
          const key = keys[keys.length - 1];
          if (key) { exportWeekCSV(key, data[key]); toast.success("CSV exported"); }
          else toast.error("No data to export");
        }} />
        <ActionButton icon={<Save className="h-4 w-4" />} label="Export as PDF" description="Printable report" onClick={() => {
          const data = loadData();
          const keys = Object.keys(data).sort();
          const key = keys[keys.length - 1];
          if (key) { exportWeekPDF(key, data[key]); toast.success("PDF exported"); }
          else toast.error("No data to export");
        }} />
      </Section>

      <p className="text-center text-xs text-muted-foreground pt-2">
        All data stored locally on this device
      </p>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl bg-card overflow-hidden">
      <div className="px-4 pt-4 pb-2">
        <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{title}</h2>
      </div>
      <div className="divide-y divide-border px-4 pb-4 space-y-0">
        {children}
      </div>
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
        <input type="number" inputMode="decimal" min="0" step="0.01" value={value || ""} onChange={(e) => onChange(parseFloat(e.target.value) || 0)} placeholder="0.00" className="w-32 rounded-xl border border-border bg-background py-3 pl-8 pr-3 text-right font-mono text-base text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 transition-colors" />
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
