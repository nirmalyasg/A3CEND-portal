import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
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

interface Step {
  icon: React.ElementType;
  color: string;
  title: string;
  subtitle: string;
  description: string;
  highlights: string[];
}

const STEPS: Step[] = [
  {
    icon: Sparkles,
    color: "from-[#fa6793] to-[#e55a87]",
    title: "Welcome to A3cend",
    subtitle: "Your coaching practice, powered up",
    description:
      "This quick tour will walk you through everything your dashboard has to offer. You'll be up and running in under 2 minutes.",
    highlights: [
      "Manage your coachees and sessions",
      "Track engagements and invoices",
      "Run assessments and reviews",
      "Monitor your performance analytics",
    ],
  },
  {
    icon: LayoutDashboard,
    color: "from-violet-500 to-purple-600",
    title: "Your Dashboard",
    subtitle: "Everything at a glance",
    description:
      "Your home base. See your key metrics, upcoming sessions, and quick actions all in one place.",
    highlights: [
      "Upcoming session reminders",
      "Active coachee count",
      "Session completion stats",
      "Quick-access shortcuts",
    ],
  },
  {
    icon: User,
    color: "from-sky-500 to-blue-600",
    title: "Your Profile",
    subtitle: "Your professional coaching identity",
    description:
      "Build a compelling profile that represents your expertise. Coaches with complete profiles attract more coachees.",
    highlights: [
      "Add your bio and specialisations",
      "List certifications and education",
      "Set languages and availability",
      "Share your profile link",
    ],
  },
  {
    icon: Users,
    color: "from-emerald-500 to-green-600",
    title: "Coaching",
    subtitle: "Coachees, sessions and availability",
    description:
      "Everything you need to run your coaching practice. Manage your coachees, schedule sessions, and set your availability.",
    highlights: [
      "View all your assigned coachees",
      "Schedule and manage sessions",
      "Set recurring availability slots",
      "Access session recordings and notes",
    ],
  },
  {
    icon: Briefcase,
    color: "from-amber-500 to-orange-500",
    title: "Business Center",
    subtitle: "Engagements, clients and payments",
    description:
      "Run the business side of your coaching practice. Track engagements, manage clients, and handle your finances.",
    highlights: [
      "Create and manage engagements",
      "Maintain a client directory",
      "Generate and track invoices",
      "Connect payment gateways",
    ],
  },
  {
    icon: Award,
    color: "from-pink-500 to-rose-600",
    title: "Assessments",
    subtitle: "360°, External and Micro assessments",
    description:
      "Access powerful assessment tools to measure and track your coachees' growth across different dimensions.",
    highlights: [
      "360-degree feedback assessments",
      "External assessment integrations",
      "Micro-assessments for quick insights",
      "Assign assessments to coachees",
    ],
  },
  {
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
    icon: CheckCircle,
    color: "from-[#fa6793] to-[#e55a87]",
    title: "You're all set!",
    subtitle: "Let's start with your profile",
    description:
      "Your dashboard is ready to go. The best first step is to complete your coaching profile so coachees can learn about you.",
    highlights: [
      "Complete your profile to get discovered",
      "Set your availability to accept sessions",
      "Explore your dashboard at your own pace",
      "Use the ? button anytime to replay this tour",
    ],
  },
];

interface CoachProductTourProps {
  open: boolean;
  onClose: () => void;
}

export default function CoachProductTour({ open, onClose }: CoachProductTourProps) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (open) setStep(0);
  }, [open]);

  const current = STEPS[step];
  const isFirst = step === 0;
  const isLast = step === STEPS.length - 1;

  const handleNext = () => {
    if (isLast) {
      onClose();
    } else {
      setStep((s) => s + 1);
    }
  };

  const handlePrev = () => {
    if (!isFirst) setStep((s) => s - 1);
  };

  const handleSkip = () => {
    onClose();
  };

  const Icon = current.icon;

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
      <DialogContent
        className="max-w-lg w-full p-0 overflow-hidden rounded-2xl border-0 shadow-2xl"
        onInteractOutside={(e) => e.preventDefault()}
      >
        <VisuallyHidden><DialogTitle>Product Tour</DialogTitle></VisuallyHidden>
        <div className="flex flex-col">
          {/* Header gradient */}
          <div className={`bg-gradient-to-br ${current.color} px-8 pt-8 pb-10 relative`}>
            <button
              onClick={handleSkip}
              className="absolute top-4 right-4 text-white/70 hover:text-white transition-colors"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="bg-white/20 rounded-xl p-2.5">
                <Icon className="h-6 w-6 text-white" />
              </div>
              <div>
                <p className="text-white/70 text-xs font-medium uppercase tracking-wider">
                  {current.subtitle}
                </p>
                <h2 className="text-white text-xl font-bold leading-tight">
                  {current.title}
                </h2>
              </div>
            </div>

            <p className="text-white/85 text-sm leading-relaxed">
              {current.description}
            </p>
          </div>

          {/* Body */}
          <div className="px-8 py-6 bg-white">
            <ul className="space-y-2.5 mb-6">
              {current.highlights.map((h, i) => (
                <li key={i} className="flex items-center gap-2.5 text-sm text-slate-700">
                  <div className={`h-1.5 w-1.5 rounded-full bg-gradient-to-br ${current.color} flex-shrink-0`} />
                  {h}
                </li>
              ))}
            </ul>

            {/* Step dots */}
            <div className="flex items-center justify-center gap-1.5 mb-6">
              {STEPS.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setStep(i)}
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
                onClick={handleSkip}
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
      </DialogContent>
    </Dialog>
  );
}
