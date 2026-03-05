import React, { useState } from "react";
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
  Award,
  ChevronLeft,
  ChevronRight,
  X,
  Calendar,
  FileText,
  DollarSign,
  Target,
  TrendingUp,
  MessageSquare,
  Clock,
  Star,
  Zap,
} from "lucide-react";

interface TourStep {
  icon: React.ElementType;
  title: string;
  description: string;
  tip?: string;
}

interface PageTourDefinition {
  sectionTitle: string;
  color: string;
  icon: React.ElementType;
  steps: TourStep[];
}

const PAGE_TOURS: Record<string, PageTourDefinition> = {
  dashboard: {
    sectionTitle: "Dashboard",
    color: "from-violet-500 to-purple-600",
    icon: LayoutDashboard,
    steps: [
      {
        icon: TrendingUp,
        title: "Your coaching at a glance",
        description:
          "The dashboard gives you a real-time summary of your coaching activity — sessions completed, active coachees, and upcoming appointments.",
        tip: "Check here daily for a quick overview before starting your sessions.",
      },
      {
        icon: Clock,
        title: "Upcoming sessions",
        description:
          "See your next scheduled sessions front and centre. Click any session card to access the meeting link, view notes, or reschedule.",
        tip: "Session reminders are shown in order — nearest first.",
      },
      {
        icon: Star,
        title: "Quick actions",
        description:
          "Jump straight to common tasks without navigating through menus — schedule a session, add a note, or update your availability in one click.",
        tip: "Use quick actions to stay efficient between coaching calls.",
      },
    ],
  },
  profile: {
    sectionTitle: "My Profile",
    color: "from-sky-500 to-blue-600",
    icon: User,
    steps: [
      {
        icon: User,
        title: "Your public coaching identity",
        description:
          "Your profile is what potential coachees and companies see when they look you up. A complete, professional profile builds trust and credibility.",
        tip: "Coaches with complete profiles get discovered more often.",
      },
      {
        icon: Star,
        title: "Expertise and specialisations",
        description:
          "List the coaching areas you specialise in — leadership, career transitions, performance, wellbeing, and more. These help match you with the right coachees.",
        tip: "Add at least 3 expertise areas for the best discoverability.",
      },
      {
        icon: FileText,
        title: "Credentials and certifications",
        description:
          "Add your coaching certifications, education, and professional experience. Verified credentials increase coachee confidence in your services.",
        tip: "Upload your certificates directly to your profile.",
      },
      {
        icon: MessageSquare,
        title: "Share your profile",
        description:
          "Once complete, share your profile link via LinkedIn, email, or WhatsApp. You can also embed it on your own website.",
        tip: "A shareable profile link makes it easy for prospects to book with you.",
      },
    ],
  },
  coaching: {
    sectionTitle: "Coaching",
    color: "from-emerald-500 to-green-600",
    icon: Users,
    steps: [
      {
        icon: Users,
        title: "My Coachees",
        description:
          "See everyone assigned to you in one place. Click a coachee to view their profile, progress, assigned content, assessment results, and session history.",
        tip: "Use the coachee view to prepare personalised session plans.",
      },
      {
        icon: Calendar,
        title: "Sessions",
        description:
          "View all your scheduled, completed, and cancelled sessions. Access meeting links, add notes, and track session outcomes in a single timeline.",
        tip: "Log session notes immediately after each call while details are fresh.",
      },
      {
        icon: Clock,
        title: "Availability",
        description:
          "Set your recurring weekly availability and specific time slots so coachees and coordinators know when you're free for sessions.",
        tip: "Set your timezone first to avoid scheduling conflicts across regions.",
      },
    ],
  },
  engagements: {
    sectionTitle: "Business Center",
    color: "from-amber-500 to-orange-500",
    icon: Briefcase,
    steps: [
      {
        icon: Briefcase,
        title: "Engagements",
        description:
          "An engagement is a coaching contract — it links you to a client organisation or individual and defines the scope of coaching delivered.",
        tip: "Create an engagement for each new coaching arrangement you take on.",
      },
      {
        icon: Users,
        title: "Clients",
        description:
          "Maintain a directory of all your client companies and individuals. Client records track contact information, engagement history, and billing details.",
        tip: "Keep client records updated to ensure smooth invoicing.",
      },
      {
        icon: DollarSign,
        title: "Invoices",
        description:
          "Generate professional invoices tied to your engagements. Track payment status, due dates, and outstanding amounts all in one place.",
        tip: "Set up a payment gateway first to enable online payments on invoices.",
      },
      {
        icon: Zap,
        title: "Payment Gateways",
        description:
          "Connect Stripe or Razorpay to accept payments directly from clients. Once connected, invoices can include a pay-now link.",
        tip: "Payment gateway setup takes under 5 minutes.",
      },
    ],
  },
  learning: {
    sectionTitle: "Assessments",
    color: "from-pink-500 to-rose-600",
    icon: Award,
    steps: [
      {
        icon: Award,
        title: "360-Degree Assessments",
        description:
          "Get a comprehensive view of a coachee's strengths and development areas through structured multi-rater feedback from peers, managers, and direct reports.",
        tip: "360 assessments work best at the start and end of an engagement to show progress.",
      },
      {
        icon: Target,
        title: "External Assessments",
        description:
          "Integrate third-party assessment results from providers your organisation already uses. View and compare results alongside other assessment data.",
        tip: "Import external assessment reports as PDF attachments to a coachee's profile.",
      },
      {
        icon: Zap,
        title: "Micro-Assessments",
        description:
          "Short, focused check-ins that measure progress on specific skills or behaviours. Ideal for tracking incremental growth between sessions.",
        tip: "Schedule micro-assessments every 2–4 weeks to maintain momentum.",
      },
    ],
  },
  notes: {
    sectionTitle: "Notes & Actions",
    color: "from-teal-500 to-cyan-600",
    icon: StickyNote,
    steps: [
      {
        icon: StickyNote,
        title: "Session Notes",
        description:
          "Capture structured notes during or after each session. Notes are linked to a specific coachee and session, making them easy to find later.",
        tip: "Use notes to track themes, breakthroughs, and coachee commitments.",
      },
      {
        icon: Target,
        title: "Action Items",
        description:
          "Create actionable follow-up tasks for your coachees from each session. Set due dates and track completion to drive accountability.",
        tip: "Review open action items at the start of each session to maintain momentum.",
      },
    ],
  },
  analytics: {
    sectionTitle: "Analytics & Reports",
    color: "from-indigo-500 to-blue-700",
    icon: BarChart2,
    steps: [
      {
        icon: TrendingUp,
        title: "Performance Analytics",
        description:
          "Visualise your coaching impact with charts covering session frequency, coachee engagement, completion rates, and outcome trends over time.",
        tip: "Use analytics when preparing for reviews with client organisations.",
      },
      {
        icon: FileText,
        title: "Custom Reports",
        description:
          "Generate detailed reports on your coaching activity. Filter by date range, coachee, or engagement type and export to PDF or CSV.",
        tip: "Schedule monthly reports to share with stakeholders automatically.",
      },
    ],
  },
};

const FALLBACK_TOUR: PageTourDefinition = {
  sectionTitle: "This Section",
  color: "from-[#fa6793] to-[#e55a87]",
  icon: LayoutDashboard,
  steps: [
    {
      icon: Star,
      title: "Explore this section",
      description:
        "Use the navigation on the left to explore everything available in this section of your dashboard.",
      tip: "Each section of the dashboard is designed to support a different part of your coaching workflow.",
    },
  ],
};

interface CoachPageTourProps {
  open: boolean;
  onClose: () => void;
  activeSection: string;
}

export default function CoachPageTour({ open, onClose, activeSection }: CoachPageTourProps) {
  const [step, setStep] = useState(0);

  const tour = PAGE_TOURS[activeSection] ?? FALLBACK_TOUR;
  const current = tour.steps[step] ?? tour.steps[0];
  const isFirst = step === 0;
  const isLast = step === tour.steps.length - 1;
  const SectionIcon = tour.icon;
  const StepIcon = current.icon;

  const handleOpen = (isOpen: boolean) => {
    if (!isOpen) {
      setStep(0);
      onClose();
    }
  };

  const handleNext = () => {
    if (isLast) {
      setStep(0);
      onClose();
    } else {
      setStep((s) => s + 1);
    }
  };

  const handlePrev = () => {
    if (!isFirst) setStep((s) => s - 1);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpen}>
      <DialogContent
        className="max-w-md w-full p-0 overflow-hidden rounded-2xl border-0 shadow-2xl"
        onInteractOutside={(e) => e.preventDefault()}
      >
        <VisuallyHidden><DialogTitle>Page Tour</DialogTitle></VisuallyHidden>
        <div className="flex flex-col">
          {/* Gradient header */}
          <div className={`bg-gradient-to-br ${tour.color} px-6 pt-6 pb-8 relative`}>
            <button
              onClick={() => { setStep(0); onClose(); }}
              className="absolute top-4 right-4 text-white/70 hover:text-white transition-colors"
            >
              <X className="h-4 w-4" />
            </button>

            {/* Section label */}
            <div className="flex items-center gap-2 mb-4">
              <div className="bg-white/20 rounded-lg p-1.5">
                <SectionIcon className="h-3.5 w-3.5 text-white" />
              </div>
              <span className="text-white/80 text-xs font-semibold uppercase tracking-wider">
                {tour.sectionTitle} — Page Tour
              </span>
            </div>

            {/* Step icon + title */}
            <div className="flex items-start gap-3">
              <div className="bg-white/20 rounded-xl p-2.5 mt-0.5 flex-shrink-0">
                <StepIcon className="h-5 w-5 text-white" />
              </div>
              <h2 className="text-white text-lg font-bold leading-snug">{current.title}</h2>
            </div>
          </div>

          {/* Body */}
          <div className="px-6 py-5 bg-white">
            <p className="text-slate-600 text-sm leading-relaxed mb-4">
              {current.description}
            </p>

            {current.tip && (
              <div className={`rounded-lg p-3 mb-5 bg-gradient-to-r ${tour.color} bg-opacity-5`}
                style={{ background: "linear-gradient(135deg, #f8fafc, #f1f5f9)" }}>
                <p className="text-xs text-slate-500 font-medium">
                  <span className="text-[#fa6793] font-semibold">Tip: </span>
                  {current.tip}
                </p>
              </div>
            )}

            {/* Step dots */}
            <div className="flex items-center justify-center gap-1.5 mb-5">
              {tour.steps.map((_, i) => (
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
              <span className="text-xs text-slate-400">
                {step + 1} of {tour.steps.length}
              </span>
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
                  className={`h-8 px-4 text-xs text-white bg-gradient-to-r ${tour.color} border-0 hover:opacity-90`}
                >
                  {isLast ? "Done" : "Next"}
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
