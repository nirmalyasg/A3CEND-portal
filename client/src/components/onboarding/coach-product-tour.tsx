import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  User,
  Users,
  Briefcase,
  StickyNote,
  BarChart2,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  X,
  CheckCircle,
  Award,
  CalendarClock,
  Check,
} from "lucide-react";

interface TourStep {
  icon: React.ElementType;
  gradient: string;
  iconBg: string;
  title: string;
  subtitle: string;
  description: string;
  highlights: string[];
}

const STEPS: TourStep[] = [
  {
    icon: Sparkles,
    gradient: "from-[#fa6793] via-[#d44e7a] to-[#c0396a]",
    iconBg: "bg-white/20",
    title: "Welcome to A3cend",
    subtitle: "Your coaching practice, powered up",
    description:
      "You're all set up. This quick tour walks you through every part of your dashboard so you can hit the ground running.",
    highlights: [
      "Manage coachees and sessions",
      "Track engagements and invoices",
      "Run assessments and reviews",
      "Monitor your performance analytics",
    ],
  },
  {
    icon: LayoutDashboard,
    gradient: "from-violet-500 via-purple-600 to-indigo-600",
    iconBg: "bg-white/20",
    title: "Dashboard",
    subtitle: "Everything at a glance",
    description:
      "Your home base. See key metrics, upcoming sessions, and quick-access shortcuts — all in one place the moment you log in.",
    highlights: [
      "Upcoming session reminders",
      "Active coachee count",
      "Session completion stats",
      "Quick-access shortcuts to any section",
    ],
  },
  {
    icon: User,
    gradient: "from-sky-500 via-blue-500 to-blue-700",
    iconBg: "bg-white/20",
    title: "Your Profile",
    subtitle: "Your professional coaching identity",
    description:
      "Build a compelling profile that showcases your expertise. Coaches with complete profiles attract more coachees.",
    highlights: [
      "Add your bio and specialisations",
      "List certifications and qualifications",
      "Set your time zone and languages",
      "Share your public profile link",
    ],
  },
  {
    icon: Users,
    gradient: "from-emerald-500 via-green-500 to-teal-600",
    iconBg: "bg-white/20",
    title: "Coaching",
    subtitle: "Coachees, sessions and availability",
    description:
      "Everything you need to run your practice. Manage coachees, schedule sessions, and open availability slots for bookings.",
    highlights: [
      "View and manage all assigned coachees",
      "Schedule and track coaching sessions",
      "Set recurring availability windows",
      "Access session recordings and notes",
    ],
  },
  {
    icon: Briefcase,
    gradient: "from-amber-500 via-orange-500 to-orange-600",
    iconBg: "bg-white/20",
    title: "Business Center",
    subtitle: "Engagements, clients and payments",
    description:
      "Run the business side of your coaching practice. Track engagements, maintain a client directory, and manage finances.",
    highlights: [
      "Create and manage coaching engagements",
      "Maintain a client directory",
      "Generate and track invoices",
      "Connect payment gateways",
    ],
  },
  {
    icon: Award,
    gradient: "from-pink-500 via-rose-500 to-red-500",
    iconBg: "bg-white/20",
    title: "Assessments",
    subtitle: "360°, External and Micro assessments",
    description:
      "Access powerful assessment tools to measure and track coachee growth across multiple dimensions.",
    highlights: [
      "360-degree feedback assessments",
      "External assessment integrations",
      "Micro-assessments for quick insights",
      "Assign assessments to individual coachees",
    ],
  },
  {
    icon: StickyNote,
    gradient: "from-teal-500 via-cyan-500 to-cyan-700",
    iconBg: "bg-white/20",
    title: "Notes & Actions",
    subtitle: "Capture insights, drive accountability",
    description:
      "Keep structured records of every session. Assign action items and follow up on coachee progress over time.",
    highlights: [
      "Session-linked notes",
      "Action item creation and tracking",
      "Coachee progress follow-ups",
      "Searchable note history",
    ],
  },
  {
    icon: BarChart2,
    gradient: "from-indigo-500 via-indigo-600 to-blue-800",
    iconBg: "bg-white/20",
    title: "Analytics & Reports",
    subtitle: "Measure what matters",
    description:
      "Understand your coaching impact with clear data. Generate reports to share with clients or review your own performance.",
    highlights: [
      "Session performance metrics",
      "Coachee engagement trends",
      "Custom report generation",
      "Exportable data views",
    ],
  },
  {
    icon: CheckCircle,
    gradient: "from-[#fa6793] via-[#d44e7a] to-[#04aac4]",
    iconBg: "bg-white/20",
    title: "You're all set!",
    subtitle: "Let's get started",
    description:
      "Your dashboard is ready to go. Complete your profile first so coachees can learn about you and book sessions.",
    highlights: [
      "Complete your profile to get discovered",
      "Set your availability to accept sessions",
      "Explore the dashboard at your own pace",
      "Press ? anytime to replay this tour",
    ],
  },
];

interface CoachProductTourProps {
  open: boolean;
  onClose: () => void;
  onNavigate?: (tab: string) => void;
}

export default function CoachProductTour({ open, onClose }: CoachProductTourProps) {
  const [step, setStep] = useState(0);
  const [animating, setAnimating] = useState(false);
  const [direction, setDirection] = useState<"next" | "prev">("next");

  const current = STEPS[step];
  const isFirst = step === 0;
  const isLast = step === STEPS.length - 1;

  useEffect(() => {
    if (!open) setStep(0);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === "Enter") navigate("next");
      if (e.key === "ArrowLeft") navigate("prev");
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, step]);

  const navigate = (dir: "next" | "prev") => {
    if (animating) return;
    if (dir === "next" && isLast) { onClose(); return; }
    if (dir === "prev" && isFirst) return;
    setDirection(dir);
    setAnimating(true);
    setTimeout(() => {
      setStep((s) => dir === "next" ? s + 1 : s - 1);
      setAnimating(false);
    }, 180);
  };

  if (!open) return null;

  const Icon = current.icon;
  const progress = ((step + 1) / STEPS.length) * 100;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.65)", backdropFilter: "blur(4px)" }}
      onClick={onClose}
    >
      {/* Modal card */}
      <div
        className="relative w-full max-w-lg rounded-2xl overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        style={{
          opacity: animating ? 0 : 1,
          transform: animating
            ? `translateX(${direction === "next" ? "24px" : "-24px"})`
            : "translateX(0)",
          transition: "opacity 0.18s ease, transform 0.18s ease",
        }}
      >
        {/* Progress bar at very top */}
        <div className="h-1 bg-black/20 w-full absolute top-0 left-0 z-10">
          <div
            className="h-full bg-white/60 transition-all duration-400 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* Gradient header */}
        <div className={`bg-gradient-to-br ${current.gradient} px-8 pt-8 pb-10 relative`}>
          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-white/60 hover:text-white transition-colors rounded-full h-7 w-7 flex items-center justify-center hover:bg-white/10"
            aria-label="Close tour"
          >
            <X className="h-4 w-4" />
          </button>

          {/* Step label */}
          <div className="flex items-center justify-between mb-6">
            <span className="text-white/50 text-[10px] font-bold uppercase tracking-[0.15em]">
              Product Tour
            </span>
            <span className="bg-white/15 text-white/80 text-[10px] font-semibold px-2.5 py-1 rounded-full">
              {step + 1} / {STEPS.length}
            </span>
          </div>

          {/* Icon + heading */}
          <div className="flex items-start gap-4">
            <div className={`${current.iconBg} rounded-2xl p-3.5 flex-shrink-0 border border-white/20`}>
              <Icon className="h-6 w-6 text-white" />
            </div>
            <div className="min-w-0">
              <p className="text-white/60 text-xs font-semibold uppercase tracking-wider mb-1">
                {current.subtitle}
              </p>
              <h2 className="text-white text-xl font-bold leading-tight">
                {current.title}
              </h2>
            </div>
          </div>

          {/* Description */}
          <p className="text-white/80 text-sm leading-relaxed mt-4">
            {current.description}
          </p>
        </div>

        {/* White body */}
        <div className="bg-white px-8 py-6">
          {/* Feature highlights */}
          <ul className="space-y-2.5 mb-6">
            {current.highlights.map((h, i) => (
              <li key={i} className="flex items-center gap-3 text-sm text-slate-700">
                <span className="flex-shrink-0 h-5 w-5 rounded-full bg-[#fa6793]/10 flex items-center justify-center">
                  <Check className="h-3 w-3 text-[#fa6793]" />
                </span>
                {h}
              </li>
            ))}
          </ul>

          {/* Step dots */}
          <div className="flex items-center justify-center gap-1.5 mb-6">
            {STEPS.map((_, i) => (
              <button
                key={i}
                onClick={() => {
                  if (i === step) return;
                  setDirection(i > step ? "next" : "prev");
                  setStep(i);
                }}
                aria-label={`Go to step ${i + 1}`}
                className={cn(
                  "rounded-full transition-all duration-250",
                  i === step
                    ? "w-6 h-2 bg-[#fa6793]"
                    : "w-2 h-2 bg-slate-200 hover:bg-slate-300"
                )}
              />
            ))}
          </div>

          {/* Navigation */}
          <div className="flex items-center justify-between">
            {!isLast ? (
              <button
                onClick={onClose}
                className="text-xs text-slate-400 hover:text-slate-600 transition-colors"
              >
                Skip tour
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              {!isFirst && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate("prev")}
                  className="h-9 px-4 text-xs border-slate-200 text-slate-600"
                >
                  <ChevronLeft className="h-3.5 w-3.5 mr-1" />
                  Back
                </Button>
              )}
              <Button
                size="sm"
                onClick={() => navigate("next")}
                className={cn(
                  "h-9 px-5 text-xs text-white border-0 hover:opacity-90 bg-gradient-to-r",
                  current.gradient
                )}
              >
                {isLast ? "Get Started" : "Next"}
                {!isLast && <ChevronRight className="h-3.5 w-3.5 ml-1" />}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
