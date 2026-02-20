import { Shield, TrendingUp, Wrench, X } from "lucide-react";

interface SignupPromptModalProps {
  open: boolean;
  onClose: () => void;
  onSignup: () => void;
}

export default function SignupPromptModal({ open, onClose, onSignup }: SignupPromptModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-background/80 backdrop-blur-sm" onClick={onClose} />

      {/* Modal */}
      <div className="relative w-full max-w-sm rounded-2xl bg-card border border-border p-6 space-y-5 shadow-xl animate-in fade-in zoom-in-95 duration-200">
        <button
          onClick={onClose}
          className="absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="space-y-2 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10">
            <Shield className="h-6 w-6 text-primary" />
          </div>
          <h2 className="text-lg font-bold tracking-tight">Save Your Progress</h2>
          <p className="text-sm text-muted-foreground">
            Create a free driver profile to:
          </p>
        </div>

        <ul className="space-y-3">
          <BenefitItem icon={<Shield className="h-4 w-4" />} text="Secure your data" />
          <BenefitItem icon={<TrendingUp className="h-4 w-4" />} text="Unlock future insights" />
          <BenefitItem icon={<Wrench className="h-4 w-4" />} text="Access upcoming driver tools" />
        </ul>

        <div className="space-y-2 pt-1">
          <button
            onClick={onSignup}
            className="w-full rounded-xl bg-primary py-3 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            Create Free Profile
          </button>
          <button
            onClick={onClose}
            className="w-full rounded-xl py-2.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            Continue Without Saving
          </button>
        </div>
      </div>
    </div>
  );
}

function BenefitItem({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <li className="flex items-center gap-3">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
        {icon}
      </div>
      <span className="text-sm font-medium">{text}</span>
    </li>
  );
}
