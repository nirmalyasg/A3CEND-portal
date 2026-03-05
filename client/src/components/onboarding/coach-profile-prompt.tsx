import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import { Button } from "@/components/ui/button";
import { User, CheckCircle2, Sparkles, ChevronRight, Clock, Star } from "lucide-react";

interface CoachProfilePromptProps {
  open: boolean;
  missingFields: string[];
  onComplete: () => void;
  onLater: () => void;
}

const FIELD_LABELS: Record<string, { icon: React.ElementType; label: string; detail: string }> = {
  bio: {
    icon: User,
    label: "Professional bio",
    detail: "Tell coachees about your background and coaching style",
  },
  expertise: {
    icon: Star,
    label: "Expertise areas",
    detail: "Help coachees find you by the areas you specialise in",
  },
  availability: {
    icon: Clock,
    label: "Availability",
    detail: "Set when you're free so sessions can be scheduled",
  },
};

export default function CoachProfilePrompt({
  open,
  missingFields,
  onComplete,
  onLater,
}: CoachProfilePromptProps) {
  const completedCount = 3 - missingFields.length;
  const pct = Math.round((completedCount / 3) * 100);

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onLater(); }}>
      <DialogContent
        className="max-w-md w-full p-0 overflow-hidden rounded-2xl border-0 shadow-2xl"
        onInteractOutside={(e) => e.preventDefault()}
      >
        <VisuallyHidden><DialogTitle>Complete your profile</DialogTitle></VisuallyHidden>

        {/* Header */}
        <div className="bg-gradient-to-br from-[#fa6793] to-[#e55a87] px-7 pt-7 pb-8 relative">
          <div className="flex items-center gap-3 mb-4">
            <div className="bg-white/20 rounded-xl p-2.5">
              <Sparkles className="h-5 w-5 text-white" />
            </div>
            <div>
              <p className="text-white/65 text-[10px] font-semibold uppercase tracking-widest">
                Get started
              </p>
              <h2 className="text-white text-xl font-bold leading-tight">
                Complete your profile
              </h2>
            </div>
          </div>

          <p className="text-white/85 text-sm leading-relaxed mb-5">
            Your profile is how coachees and companies find and trust you. A complete profile
            significantly increases your chances of being matched with the right people.
          </p>

          {/* Progress bar */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-white/70 text-xs font-medium">Profile completion</span>
              <span className="text-white font-bold text-sm">{pct}%</span>
            </div>
            <div className="h-2 bg-white/20 rounded-full overflow-hidden">
              <div
                className="h-full bg-white rounded-full transition-all duration-500"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="px-7 py-6 bg-white">
          <p className="text-slate-500 text-xs font-semibold uppercase tracking-wider mb-3">
            {missingFields.length === 0 ? "All done!" : "Still to complete"}
          </p>

          <ul className="space-y-3 mb-6">
            {(["bio", "expertise", "availability"] as const).map((key) => {
              const missing = missingFields.includes(key);
              const item = FIELD_LABELS[key];
              const Icon = item.icon;
              return (
                <li key={key} className="flex items-start gap-3">
                  <div className={`mt-0.5 flex-shrink-0 rounded-full p-0.5 ${missing ? "text-slate-300" : "text-emerald-500"}`}>
                    <CheckCircle2 className="h-4.5 w-4.5" style={{ width: 18, height: 18 }} />
                  </div>
                  <div>
                    <p className={`text-sm font-medium ${missing ? "text-slate-800" : "text-slate-400 line-through"}`}>
                      {item.label}
                    </p>
                    {missing && (
                      <p className="text-xs text-slate-400 mt-0.5">{item.detail}</p>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>

          <Button
            onClick={onComplete}
            className="w-full h-10 text-sm font-semibold text-white bg-gradient-to-r from-[#fa6793] to-[#e55a87] border-0 hover:opacity-90 rounded-xl mb-2"
          >
            Complete my profile
            <ChevronRight className="h-4 w-4 ml-1" />
          </Button>

          <button
            onClick={onLater}
            className="w-full text-xs text-slate-400 hover:text-slate-600 transition-colors py-1"
          >
            I'll do it later
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
