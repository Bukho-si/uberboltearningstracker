import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Target, Database, Upload, Save, User, Briefcase, Car, ChevronDown, Phone, Mail, MapPin, Bell, UserPlus, Handshake, MessageSquare, ShieldCheck } from "lucide-react";
import PartnershipForm from "./PartnershipForm";
import type { AppSettings, Driver, VehicleType } from "@/lib/models";
import { GIG_TYPES, VEHICLE_TYPES } from "@/lib/models";
import { loadSettings, saveSettings, loadDriver, saveDriver, loadWeeks, createBackup, isSignedUp } from "@/lib/store";
import { toast } from "sonner";

export default function SettingsTab() {
  const [settings, setSettings] = useState<AppSettings>(loadSettings);
  const [driver, setDriver] = useState<Driver>(loadDriver);
  const [showPartnerForm, setShowPartnerForm] = useState(false);
  const navigate = useNavigate();

  useEffect(() => { saveSettings(settings); }, [settings]);
  useEffect(() => { saveDriver(driver); }, [driver]);

  function updateDriver<K extends keyof Driver>(key: K, value: Driver[K]) {
    setDriver((prev) => ({ ...prev, [key]: value }));
  }

  if (showPartnerForm) {
    return <PartnershipForm onBack={() => setShowPartnerForm(false)} />;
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
      {/* Driver Profile (Cloud) */}
      <DriverProfileSection />
      {/* Driver Profile */}
      <Section title="Driver Profile">
        <div className="flex items-center justify-between py-3">
          <div className="flex items-center gap-3">
            <span className="text-muted-foreground"><User className="h-4 w-4" /></span>
            <span className="text-sm font-medium">Name</span>
          </div>
          <input type="text" value={driver.name} onChange={(e) => updateDriver("name", e.target.value)} placeholder="Your name"
            className="w-40 rounded-xl border border-border bg-background py-3 px-4 text-right text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 transition-colors" />
        </div>
        <div className="flex items-center justify-between py-3">
          <div className="flex items-center gap-3">
            <span className="text-muted-foreground"><Briefcase className="h-4 w-4" /></span>
            <span className="text-sm font-medium">Gig Type</span>
          </div>
          <div className="flex flex-wrap gap-1.5 justify-end max-w-[220px]">
            {GIG_TYPES.map((g) => (
              <button key={g} onClick={() => updateDriver("gig_type", g)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${driver.gig_type === g ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground hover:opacity-80"}`}>
                {g}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center justify-between py-3">
          <div className="flex items-center gap-3">
            <span className="text-muted-foreground"><Target className="h-4 w-4" /></span>
            <span className="text-sm font-medium">Weekly Target</span>
          </div>
          <div className="relative">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground font-mono">{settings.currency}</span>
            <input type="number" inputMode="decimal" min="0" step="0.01"
              value={driver.default_weekly_target || ""}
              onChange={(e) => updateDriver("default_weekly_target", parseFloat(e.target.value) || 0)}
              placeholder="0.00"
              className="w-32 rounded-xl border border-border bg-background py-3 pl-8 pr-3 text-right font-mono text-base text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 transition-colors" />
          </div>
        </div>
        <div className="flex items-center justify-between py-3">
          <div className="flex items-center gap-3">
            <span className="text-muted-foreground"><Target className="h-4 w-4" /></span>
            <span className="text-sm font-medium">Daily Target</span>
          </div>
          <div className="relative">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground font-mono">{settings.currency}</span>
            <input type="number" inputMode="decimal" min="0" step="0.01"
              value={driver.default_daily_target || ""}
              onChange={(e) => updateDriver("default_daily_target", parseFloat(e.target.value) || 0)}
              placeholder="0.00"
              className="w-32 rounded-xl border border-border bg-background py-3 pl-8 pr-3 text-right font-mono text-base text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 transition-colors" />
          </div>
        </div>
      </Section>

      {/* Vehicle & Finance Setup */}
      <Section title="Vehicle & Finance Setup">
        <div className="flex items-center justify-between py-3">
          <div className="flex items-center gap-3">
            <span className="text-muted-foreground"><Car className="h-4 w-4" /></span>
            <span className="text-sm font-medium">Vehicle Type</span>
          </div>
          <div className="relative">
            <select
              value={driver.vehicle_type}
              onChange={(e) => updateDriver("vehicle_type", e.target.value as VehicleType)}
              className="appearance-none rounded-xl border border-border bg-card text-foreground py-3 pl-4 pr-9 text-sm font-medium focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 transition-colors cursor-pointer"
            >
              {VEHICLE_TYPES.map((v) => (
                <option key={v} value={v} className="bg-card text-foreground">{v}</option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          </div>
        </div>

        {driver.vehicle_type === "Rented" && (
          <CurrencyRow label="Weekly Cash-up" currency={settings.currency} value={driver.weekly_cashup} onChange={(v) => updateDriver("weekly_cashup", v)} description="Paid to vehicle owner weekly" />
        )}

        {driver.vehicle_type === "Finance" && (
          <>
            <CurrencyRow label="Monthly Installment" currency={settings.currency} value={driver.monthly_installment} onChange={(v) => updateDriver("monthly_installment", v)} description="Vehicle finance (÷4.33 for weekly)" />
            <CurrencyRow label="Monthly Insurance" currency={settings.currency} value={driver.insurance_monthly} onChange={(v) => updateDriver("insurance_monthly", v)} description="Insurance (÷4.33 for weekly)" />
          </>
        )}

        {driver.vehicle_type === "Own" && (
          <CurrencyRow label="Monthly Insurance" currency={settings.currency} value={driver.insurance_monthly} onChange={(v) => updateDriver("insurance_monthly", v)} description="Insurance (÷4.33 for weekly)" />
        )}
      </Section>

      {/* Currency */}
      <Section title="Currency">
        <div className="flex items-center justify-between py-3">
          <div>
            <p className="text-sm font-medium">Currency Symbol</p>
            <p className="text-xs text-muted-foreground">Displayed before all amounts</p>
          </div>
          <input type="text" value={settings.currency}
            onChange={(e) => setSettings((s) => ({ ...s, currency: e.target.value || "R" }))}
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

      {/* Community & Partnerships */}
      <Section title="Community & Partnerships">
        <div className="py-3 space-y-3">
          <div>
            <p className="text-sm font-semibold text-foreground">Build With Us</p>
            <p className="text-xs text-muted-foreground leading-relaxed mt-1">
              Are you building tools for drivers?{"\n"}Have a business idea?{"\n"}Want to advertise to drivers?
            </p>
            <p className="text-xs text-muted-foreground mt-1.5 italic">Let's collaborate.</p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setShowPartnerForm(true)}
              className="flex-1 flex items-center justify-center gap-1.5 rounded-xl border border-border bg-background py-2.5 text-xs font-medium text-foreground hover:bg-secondary transition-colors"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              Contact Us
            </button>
            <button
              onClick={() => setShowPartnerForm(true)}
              className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-primary py-2.5 text-xs font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
            >
              <Handshake className="h-3.5 w-3.5" />
              Advertise With Us
            </button>
          </div>
        </div>
      </Section>

      {/* Admin Panel Link */}
      <Section title="System">
        <ActionButton 
          icon={<ShieldCheck className="h-4 w-4" />} 
          label="Admin Panel" 
          description="Manage partnership enquiries" 
          onClick={() => navigate("/admin")} 
        />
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

function CurrencyRow({ label, currency, value, onChange, description }: { label: string; currency: string; value: number; onChange: (v: number) => void; description?: string }) {
  return (
    <div className="flex items-center justify-between py-3">
      <div>
        <p className="text-sm font-medium">{label}</p>
        {description && <p className="text-xs text-muted-foreground">{description}</p>}
      </div>
      <div className="relative">
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground font-mono">{currency}</span>
        <input type="number" inputMode="decimal" min="0" step="0.01"
          value={value || ""}
          onChange={(e) => onChange(parseFloat(e.target.value) || 0)}
          placeholder="0.00"
          className="w-32 rounded-xl border border-border bg-background py-3 pl-8 pr-3 text-right font-mono text-base text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 transition-colors" />
      </div>
    </div>
  );
}

// ─── Driver Profile Section ───

interface UserProfile {
  full_name: string;
  phone_number: string;
  email: string;
  platform: string;
  vehicle_type: string;
  city: string;
  marketing_consent: boolean;
}

function getLocalProfile(): UserProfile | null {
  try {
    const raw = localStorage.getItem("driver-app-user-profile");
    if (raw) return JSON.parse(raw);
  } catch {}
  return null;
}

function DriverProfileSection() {
  const navigate = useNavigate();
  const signedUp = isSignedUp();
  const profile = getLocalProfile();

  if (!signedUp || !profile) {
    return (
      <Section title="Driver Profile">
        <div className="py-4 space-y-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
              <UserPlus className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-sm font-medium">No profile yet</p>
              <p className="text-xs text-muted-foreground">Create a free profile to secure your data</p>
            </div>
          </div>
          <button
            onClick={() => navigate("/signup")}
            className="w-full rounded-xl bg-primary py-3 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            Create Free Profile
          </button>
        </div>
      </Section>
    );
  }

  return (
    <Section title="Driver Profile">
      <ProfileRow icon={<User className="h-4 w-4" />} label="Full Name" value={profile.full_name} />
      <ProfileRow icon={<Phone className="h-4 w-4" />} label="Phone" value={profile.phone_number} />
      <ProfileRow icon={<Briefcase className="h-4 w-4" />} label="Platform" value={profile.platform} />
      <ProfileRow icon={<Car className="h-4 w-4" />} label="Vehicle Type" value={profile.vehicle_type} />
      <ProfileRow icon={<MapPin className="h-4 w-4" />} label="City" value={profile.city || "Not set"} muted={!profile.city} />
      <ProfileRow icon={<Bell className="h-4 w-4" />} label="Marketing" value={profile.marketing_consent ? "Opted in" : "Opted out"} muted={!profile.marketing_consent} />
    </Section>
  );
}

function ProfileRow({ icon, label, value, muted }: { icon: React.ReactNode; label: string; value: string; muted?: boolean }) {
  return (
    <div className="flex items-center justify-between py-3">
      <div className="flex items-center gap-3">
        <span className="text-muted-foreground">{icon}</span>
        <span className="text-sm font-medium">{label}</span>
      </div>
      <span className={`text-sm ${muted ? "text-muted-foreground" : "text-foreground"}`}>{value}</span>
    </div>
  );
}
