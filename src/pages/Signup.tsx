import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Info } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { markSignedUp } from "@/lib/store";
import { VEHICLE_TYPES } from "@/lib/models";
import { toast } from "sonner";

const PLATFORMS = ["Uber", "Bolt", "InDriver", "MrD", "Takealot", "Other"] as const;

export default function Signup() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    full_name: "",
    phone_number: "",
    email: "",
    platform: "",
    vehicle_type: "",
    city: "",
    marketing_consent: false,
  });

  function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  const canSubmit = form.full_name.trim() && form.phone_number.trim() && form.platform && form.vehicle_type && form.marketing_consent;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    setLoading(true);

    try {
      const { data, error } = await supabase.from("users").insert({
        full_name: form.full_name.trim(),
        phone_number: form.phone_number.trim(),
        email: form.email.trim() || null,
        platform: form.platform,
        vehicle_type: form.vehicle_type,
        city: form.city.trim() || null,
        marketing_consent: form.marketing_consent,
      }).select("id").single();

      if (error) throw error;

      // Store profile locally
      localStorage.setItem("driver-app-user-profile", JSON.stringify(form));
      markSignedUp(data.id);
      toast.success("Profile created!");
      navigate("/");
    } catch (err: any) {
      toast.error(err?.message || "Failed to create profile");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="sticky top-0 z-40 bg-background/80 backdrop-blur-lg border-b border-border">
        <div className="mx-auto max-w-2xl flex items-center gap-3 px-4 py-3">
          <button onClick={() => navigate("/")} className="flex h-9 w-9 items-center justify-center rounded-xl bg-secondary text-secondary-foreground hover:bg-muted transition-colors">
            <ArrowLeft className="h-4 w-4" />
          </button>
          <h1 className="text-lg font-bold tracking-tight">Create Free Profile</h1>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mx-auto max-w-2xl px-4 py-5 space-y-4">
        {/* Privacy Disclaimer */}
        <div className="rounded-xl bg-secondary/50 px-4 py-3.5 space-y-2">
          <div className="flex items-center gap-2">
            <Info className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
            <span className="text-xs font-semibold text-muted-foreground">Privacy & Safety Notice</span>
          </div>
          <div className="space-y-1.5 text-xs text-muted-foreground leading-relaxed">
            <p>This app is independent and not connected to Uber, Bolt or any platform.</p>
            <p>We do not request passwords or access to any driver platform.</p>
            <p>For added peace of mind, you may use a secondary phone number or email address that is not linked to your driver account.</p>
            <p>Your earnings data remains stored locally on your device.</p>
          </div>
        </div>

        {/* Full Name */}
        <FieldGroup label="Full Name" required>
          <input type="text" value={form.full_name} onChange={(e) => update("full_name", e.target.value)} placeholder="Your full name"
            className="field-input" />
        </FieldGroup>

        {/* Phone */}
        <FieldGroup label="Phone Number" required>
          <input type="tel" value={form.phone_number} onChange={(e) => update("phone_number", e.target.value)} placeholder="+27 000 000 0000"
            className="field-input" />
        </FieldGroup>

        {/* Email */}
        <FieldGroup label="Email" hint="Optional">
          <input type="email" value={form.email} onChange={(e) => update("email", e.target.value)} placeholder="you@example.com"
            className="field-input" />
        </FieldGroup>

        {/* Platform */}
        <FieldGroup label="Platform" required>
          <div className="flex flex-wrap gap-2">
            {PLATFORMS.map((p) => (
              <button key={p} type="button" onClick={() => update("platform", p)}
                className={`rounded-xl px-4 py-2.5 text-sm font-medium transition-colors ${form.platform === p ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground hover:opacity-80"}`}>
                {p}
              </button>
            ))}
          </div>
        </FieldGroup>

        {/* Vehicle Type */}
        <FieldGroup label="Vehicle Type" required>
          <div className="flex flex-wrap gap-2">
            {VEHICLE_TYPES.map((v) => (
              <button key={v} type="button" onClick={() => update("vehicle_type", v)}
                className={`rounded-xl px-4 py-2.5 text-sm font-medium transition-colors ${form.vehicle_type === v ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground hover:opacity-80"}`}>
                {v}
              </button>
            ))}
          </div>
        </FieldGroup>

        {/* City */}
        <FieldGroup label="City" hint="Optional">
          <input type="text" value={form.city} onChange={(e) => update("city", e.target.value)} placeholder="e.g. Johannesburg"
            className="field-input" />
        </FieldGroup>

        {/* Marketing Consent */}
        <label className="flex items-start gap-3 rounded-2xl bg-card p-4 cursor-pointer">
          <input type="checkbox" checked={form.marketing_consent} onChange={(e) => update("marketing_consent", e.target.checked)}
            className="mt-0.5 h-5 w-5 rounded border-border text-primary accent-primary" />
          <span className="text-sm leading-snug">
            I agree to receive updates about driver tools and income opportunities.
          </span>
        </label>


        {/* Submit */}
        <button type="submit" disabled={!canSubmit || loading}
          className="w-full rounded-xl bg-primary py-3.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
          {loading ? "Creating…" : "Create Free Profile"}
        </button>

        <button type="button" onClick={() => navigate("/")}
          className="w-full py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
          Skip for now
        </button>
      </form>
    </div>
  );
}

function FieldGroup({ label, required, hint, children }: { label: string; required?: boolean; hint?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="flex items-baseline gap-1.5">
        <span className="text-sm font-medium">{label}</span>
        {required && <span className="text-xs text-destructive">*</span>}
        {hint && <span className="text-xs text-muted-foreground">({hint})</span>}
      </label>
      {children}
    </div>
  );
}
