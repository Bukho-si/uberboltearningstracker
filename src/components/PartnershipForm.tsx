import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Send, ArrowLeft } from "lucide-react";

const ENQUIRY_TYPES = [
  "I have a business idea",
  "I want to advertise",
  "I want to partner",
  "Other",
] as const;

interface PartnershipFormProps {
  onBack: () => void;
}

export default function PartnershipForm({ onBack }: PartnershipFormProps) {
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    full_name: "",
    phone: "",
    email: "",
    type: "",
    message: "",
    consent: false,
  });

  function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  const isValid =
    form.full_name.trim() &&
    form.phone.trim() &&
    form.type &&
    form.message.trim() &&
    form.consent;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isValid) return;

    setLoading(true);
    const { error } = await supabase.from("partnership_enquiries").insert({
      full_name: form.full_name.trim(),
      phone: form.phone.trim(),
      email: form.email.trim() || null,
      type: form.type,
      message: form.message.trim(),
    });
    setLoading(false);

    if (error) {
      toast.error("Something went wrong. Please try again.");
      return;
    }

    toast.success("Thank you. We'll contact you soon.");
    setForm({ full_name: "", phone: "", email: "", type: "", message: "", consent: false });
    onBack();
  }

  return (
    <div className="space-y-4">
      <button
        onClick={onBack}
        className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Settings
      </button>

      <div className="rounded-2xl bg-card overflow-hidden">
        <div className="px-4 pt-4 pb-2">
          <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            Contact Us
          </h2>
        </div>

        <form onSubmit={handleSubmit} className="px-4 pb-4 space-y-3">
          <input
            type="text"
            value={form.full_name}
            onChange={(e) => update("full_name", e.target.value)}
            placeholder="Full Name *"
            maxLength={100}
            className="w-full rounded-xl border border-border bg-background py-3 px-4 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 transition-colors"
          />

          <input
            type="tel"
            value={form.phone}
            onChange={(e) => update("phone", e.target.value)}
            placeholder="Phone Number *"
            maxLength={20}
            className="w-full rounded-xl border border-border bg-background py-3 px-4 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 transition-colors"
          />

          <input
            type="email"
            value={form.email}
            onChange={(e) => update("email", e.target.value)}
            placeholder="Email (optional)"
            maxLength={255}
            className="w-full rounded-xl border border-border bg-background py-3 px-4 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 transition-colors"
          />

          <div className="relative">
            <select
              value={form.type}
              onChange={(e) => update("type", e.target.value)}
              className={`w-full appearance-none rounded-xl border border-border bg-background py-3 px-4 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 transition-colors cursor-pointer ${
                form.type ? "text-foreground" : "text-muted-foreground"
              }`}
            >
              <option value="" disabled>
                Select enquiry type *
              </option>
              {ENQUIRY_TYPES.map((t) => (
                <option key={t} value={t} className="text-foreground bg-card">
                  {t}
                </option>
              ))}
            </select>
          </div>

          <textarea
            value={form.message}
            onChange={(e) => update("message", e.target.value)}
            placeholder="Your message *"
            maxLength={1000}
            rows={4}
            className="w-full rounded-xl border border-border bg-background py-3 px-4 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 transition-colors resize-none"
          />

          <label className="flex items-start gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={form.consent}
              onChange={(e) => update("consent", e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-border accent-primary"
            />
            <span className="text-xs text-muted-foreground leading-relaxed">
              I agree to be contacted regarding my enquiry.
            </span>
          </label>

          <button
            type="submit"
            disabled={!isValid || loading}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-primary py-3 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <Send className="h-4 w-4" />
            {loading ? "Sending..." : "Submit"}
          </button>
        </form>
      </div>
    </div>
  );
}
