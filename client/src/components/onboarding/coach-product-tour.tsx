import React, { useState, useEffect, useCallback, useRef } from "react";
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
} from "lucide-react";

interface TourStep {
  target?: string;
  navigateTo?: string;
  cardPosition?: "top" | "bottom" | "left" | "right" | "center";
  icon: React.ElementType;
  color: string;
  title: string;
  subtitle: string;
  description: string;
  highlights: string[];
}

const STEPS: TourStep[] = [
  {
    icon: Sparkles,
    color: "from-[#fa6793] to-[#e55a87]",
    cardPosition: "center",
    title: "Welcome to A3cend",
    subtitle: "Your coaching practice, powered up",
    description:
      "This quick tour walks you through every feature area. Each step highlights exactly where to find it. Let's start!",
    highlights: [
      "Manage coachees and sessions",
      "Track engagements and invoices",
      "Run assessments and reviews",
      "Monitor your performance analytics",
    ],
  },
  {
    target: '[data-nav-section="dashboard"]',
    navigateTo: "dashboard",
    cardPosition: "right",
    icon: LayoutDashboard,
    color: "from-violet-500 to-purple-600",
    title: "Dashboard",
    subtitle: "Everything at a glance",
    description:
      "Your home base. See key metrics, upcoming sessions, and quick actions — all in one place.",
    highlights: [
      "Upcoming session reminders",
      "Active coachee count",
      "Session completion stats",
      "Quick-access shortcuts",
    ],
  },
  {
    target: '[data-nav-section="profile"]',
    navigateTo: "profile",
    cardPosition: "right",
    icon: User,
    color: "from-sky-500 to-blue-600",
    title: "Your Profile",
    subtitle: "Your professional coaching identity",
    description:
      "Build a compelling profile that represents your expertise. Coaches with complete profiles attract more coachees.",
    highlights: [
      "Add your bio and specialisations",
      "List certifications and education",
      "Set languages and time zone",
      "Share your public profile link",
    ],
  },
  {
    target: '[data-nav-section="coaching"]',
    navigateTo: "coachees",
    cardPosition: "right",
    icon: Users,
    color: "from-emerald-500 to-green-600",
    title: "Coaching",
    subtitle: "Coachees, sessions and availability",
    description:
      "Everything you need to run your practice. Manage coachees, schedule sessions, and set your availability.",
    highlights: [
      "View all assigned coachees",
      "Schedule and manage sessions",
      "Set recurring availability slots",
      "Access session recordings and notes",
    ],
  },
  {
    target: '[data-nav-section="engagements"]',
    navigateTo: "engagements",
    cardPosition: "right",
    icon: Briefcase,
    color: "from-amber-500 to-orange-500",
    title: "Business Center",
    subtitle: "Engagements, clients and payments",
    description:
      "Run the business side of your coaching practice. Track engagements, manage clients, and handle finances.",
    highlights: [
      "Create and manage engagements",
      "Maintain a client directory",
      "Generate and track invoices",
      "Connect payment gateways",
    ],
  },
  {
    target: '[data-nav-section="learning"]',
    navigateTo: "assessments",
    cardPosition: "right",
    icon: Award,
    color: "from-pink-500 to-rose-600",
    title: "Assessments",
    subtitle: "360°, External and Micro assessments",
    description:
      "Access powerful assessment tools to measure and track coachee growth across different dimensions.",
    highlights: [
      "360-degree feedback assessments",
      "External assessment integrations",
      "Micro-assessments for quick insights",
      "Assign assessments to coachees",
    ],
  },
  {
    target: '[data-nav-section="notes"]',
    navigateTo: "notes",
    cardPosition: "right",
    icon: StickyNote,
    color: "from-teal-500 to-cyan-600",
    title: "Notes & Actions",
    subtitle: "Capture insights, drive accountability",
    description:
      "Keep structured records of every session. Assign action items to coachees and follow up on progress.",
    highlights: [
      "Session-linked notes",
      "Action item tracking",
      "Coachee progress follow-ups",
      "Searchable note history",
    ],
  },
  {
    target: '[data-nav-section="analytics"]',
    navigateTo: "analytics",
    cardPosition: "right",
    icon: BarChart2,
    color: "from-indigo-500 to-blue-700",
    title: "Analytics & Reports",
    subtitle: "Measure what matters",
    description:
      "Understand your coaching impact with clear data. Generate reports to share with clients or for your own review.",
    highlights: [
      "Session performance metrics",
      "Coachee engagement trends",
      "Custom report generation",
      "Exportable data views",
    ],
  },
  {
    cardPosition: "center",
    icon: CheckCircle,
    color: "from-[#fa6793] to-[#e55a87]",
    title: "You're all set!",
    subtitle: "Let's start with your profile",
    description:
      "Your dashboard is ready. The best first step is completing your coaching profile so coachees can learn about you.",
    highlights: [
      "Complete your profile to get discovered",
      "Set your availability to accept sessions",
      "Explore the dashboard at your own pace",
      "Press ? anytime to replay this tour",
    ],
  },
];

const PADDING = 10;
const CARD_WIDTH = 380;
const CARD_HEIGHT_ESTIMATE = 300;

interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

function getCardStyle(
  rect: SpotlightRect | null,
  preferredPos: string | undefined
): React.CSSProperties {
  if (!rect || preferredPos === "center") {
    return {
      position: "fixed",
      top: "50%",
      left: "50%",
      transform: "translate(-50%, -50%)",
      width: CARD_WIDTH,
      zIndex: 60,
    };
  }

  const vw = window.innerWidth;
  const vh = window.innerHeight;

  const place =
    preferredPos ||
    (vw - (rect.left + rect.width + PADDING) >= CARD_WIDTH
      ? "right"
      : rect.top - PADDING >= CARD_HEIGHT_ESTIMATE
      ? "top"
      : vh - (rect.top + rect.height + PADDING) >= CARD_HEIGHT_ESTIMATE
      ? "bottom"
      : "center");

  if (place === "right") {
    const top = Math.max(
      12,
      Math.min(vh - CARD_HEIGHT_ESTIMATE - 12, rect.top + rect.height / 2 - CARD_HEIGHT_ESTIMATE / 2)
    );
    return { position: "fixed", top, left: rect.left + rect.width + PADDING + 8, width: CARD_WIDTH, zIndex: 60 };
  }
  if (place === "left") {
    const top = Math.max(
      12,
      Math.min(vh - CARD_HEIGHT_ESTIMATE - 12, rect.top + rect.height / 2 - CARD_HEIGHT_ESTIMATE / 2)
    );
    return { position: "fixed", top, right: vw - rect.left + PADDING + 8, width: CARD_WIDTH, zIndex: 60 };
  }
  if (place === "bottom") {
    const left = Math.max(12, Math.min(vw - CARD_WIDTH - 12, rect.left + rect.width / 2 - CARD_WIDTH / 2));
    return { position: "fixed", top: rect.top + rect.height + PADDING + 8, left, width: CARD_WIDTH, zIndex: 60 };
  }
  if (place === "top") {
    const left = Math.max(12, Math.min(vw - CARD_WIDTH - 12, rect.left + rect.width / 2 - CARD_WIDTH / 2));
    return { position: "fixed", bottom: vh - rect.top + PADDING + 8, left, width: CARD_WIDTH, zIndex: 60 };
  }

  return { position: "fixed", top: "50%", left: "50%", transform: "translate(-50%, -50%)", width: CARD_WIDTH, zIndex: 60 };
}

interface CoachProductTourProps {
  open: boolean;
  onClose: () => void;
  onNavigate?: (tab: string) => void;
}

export default function CoachProductTour({ open, onClose, onNavigate }: CoachProductTourProps) {
  const [step, setStep] = useState(0);
  const [spotlightRect, setSpotlightRect] = useState<SpotlightRect | null>(null);
  const navigateCalledRef = useRef<number>(-1);

  const current = STEPS[step];
  const isFirst = step === 0;
  const isLast = step === STEPS.length - 1;

  const measureTarget = useCallback((target?: string) => {
    if (!target) {
      setSpotlightRect(null);
      return;
    }
    const el = document.querySelector(target);
    if (!el) {
      setSpotlightRect(null);
      return;
    }
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    setTimeout(() => {
      const r = el.getBoundingClientRect();
      setSpotlightRect({ top: r.top, left: r.left, width: r.width, height: r.height });
    }, 350);
  }, []);

  useEffect(() => {
    if (!open) {
      setStep(0);
      setSpotlightRect(null);
      navigateCalledRef.current = -1;
      return;
    }

    if (current.navigateTo && onNavigate && navigateCalledRef.current !== step) {
      navigateCalledRef.current = step;
      onNavigate(current.navigateTo);
      setTimeout(() => measureTarget(current.target), 200);
    } else {
      measureTarget(current.target);
    }
  }, [open, step, current, onNavigate, measureTarget]);

  useEffect(() => {
    const handleResize = () => measureTarget(current?.target);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [current?.target, measureTarget]);

  const goTo = (nextStep: number) => {
    navigateCalledRef.current = -1;
    setStep(nextStep);
  };

  const handleNext = () => {
    if (isLast) {
      onClose();
    } else {
      goTo(step + 1);
    }
  };

  const handlePrev = () => {
    if (!isFirst) goTo(step - 1);
  };

  const handleClose = () => {
    setStep(0);
    setSpotlightRect(null);
    navigateCalledRef.current = -1;
    onClose();
  };

  if (!open) return null;

  const Icon = current.icon;
  const cardStyle = getCardStyle(spotlightRect, current.cardPosition);

  return (
    <>
      {/* Dark overlay */}
      <div
        className="fixed inset-0"
        style={{ background: "rgba(0,0,0,0.7)", zIndex: 50, pointerEvents: "none" }}
      />

      {/* Spotlight cutout */}
      {spotlightRect && (
        <div
          style={{
            position: "fixed",
            top: spotlightRect.top - PADDING,
            left: spotlightRect.left - PADDING,
            width: spotlightRect.width + PADDING * 2,
            height: spotlightRect.height + PADDING * 2,
            borderRadius: 12,
            boxShadow: "0 0 0 9999px rgba(0,0,0,0.70)",
            border: "2.5px solid rgba(250, 103, 147, 0.85)",
            zIndex: 51,
            transition: "all 0.35s cubic-bezier(0.4,0,0.2,1)",
            pointerEvents: "none",
          }}
        />
      )}

      {/* Click-blocker (clicking outside card closes tour) */}
      <div
        className="fixed inset-0"
        style={{ zIndex: 55 }}
        onClick={handleClose}
      />

      {/* Tour Card */}
      <div
        style={{ ...cardStyle, zIndex: 60 }}
        onClick={(e) => e.stopPropagation()}
        className="rounded-2xl overflow-hidden shadow-2xl border-0"
      >
        {/* Gradient header */}
        <div className={`bg-gradient-to-br ${current.color} px-6 pt-6 pb-7 relative`}>
          <button
            onClick={handleClose}
            className="absolute top-4 right-4 text-white/70 hover:text-white transition-colors"
            aria-label="Close tour"
          >
            <X className="h-4 w-4" />
          </button>

          {/* Step counter badge */}
          <div className="flex items-center justify-between mb-4">
            <span className="text-white/60 text-[10px] font-semibold uppercase tracking-widest">
              Product Tour
            </span>
            <span className="bg-white/20 text-white text-[10px] font-semibold px-2 py-0.5 rounded-full">
              {step + 1} / {STEPS.length}
            </span>
          </div>

          <div className="flex items-center gap-3 mb-3">
            <div className="bg-white/20 rounded-xl p-2.5 flex-shrink-0">
              <Icon className="h-5 w-5 text-white" />
            </div>
            <div>
              <p className="text-white/65 text-[10px] font-semibold uppercase tracking-wider">
                {current.subtitle}
              </p>
              <h2 className="text-white text-lg font-bold leading-tight">
                {current.title}
              </h2>
            </div>
          </div>

          <p className="text-white/85 text-sm leading-relaxed">
            {current.description}
          </p>
        </div>

        {/* Body */}
        <div className="px-6 py-5 bg-white">
          <ul className="space-y-2 mb-5">
            {current.highlights.map((h, i) => (
              <li key={i} className="flex items-center gap-2.5 text-sm text-slate-700">
                <div
                  className={`h-1.5 w-1.5 rounded-full flex-shrink-0`}
                  style={{ background: "linear-gradient(135deg, #fa6793, #e55a87)" }}
                />
                {h}
              </li>
            ))}
          </ul>

          {/* Step dots */}
          <div className="flex items-center justify-center gap-1.5 mb-5">
            {STEPS.map((_, i) => (
              <button
                key={i}
                onClick={() => goTo(i)}
                className={cn(
                  "rounded-full transition-all duration-200",
                  i === step
                    ? "w-5 h-1.5 bg-[#fa6793]"
                    : "w-1.5 h-1.5 bg-slate-200 hover:bg-slate-300"
                )}
              />
            ))}
          </div>

          {/* Navigation */}
          <div className="flex items-center justify-between">
            <button
              onClick={handleClose}
              className="text-xs text-slate-400 hover:text-slate-600 transition-colors"
            >
              {isLast ? "" : "Skip tour"}
            </button>

            <div className="flex items-center gap-2">
              {!isFirst && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handlePrev}
                  className="h-8 px-3 text-xs border-slate-200"
                >
                  <ChevronLeft className="h-3.5 w-3.5 mr-1" />
                  Back
                </Button>
              )}
              <Button
                size="sm"
                onClick={handleNext}
                className={`h-8 px-4 text-xs text-white bg-gradient-to-r ${current.color} border-0 hover:opacity-90`}
              >
                {isLast ? "Get Started" : "Next"}
                {!isLast && <ChevronRight className="h-3.5 w-3.5 ml-1" />}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
