import React, { useEffect, useState, useRef, useMemo, useCallback, useTransition } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { useAuth } from "@/hooks/use-auth";
import { useCompanyCoach } from "@/hooks/use-company-coach";
import { useToast } from "@/hooks/use-toast";
import {
  Navigate,
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { isFeatureLive } from "@/lib/utils";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { ModeToggle } from "@/components/mode-toggle";
import { CalendarIntegration } from "@/components/calendar/calendar-integration";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import CoachingSessionCard from "@/components/coaching/CoachingSessionCard";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";
import EngagementsOnly from "@/components/engagement/engagements-only";
import ClientsOnly from "@/components/engagement/clients-only";
import InvoicesOnly from "@/components/engagement/invoices-only";
import CompanyCoachEngagements from "@/components/engagement/company-coach-engagements";
import CompanyCoachClients from "@/components/engagement/company-coach-clients";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { format } from "date-fns";
import { Switch } from "@/components/ui/switch";
import { WhatsappIcon } from "@/components/ui/icons";
import {
  encode,
  fancyDateFormat,
  getRelativeTime,
} from "../../../shared/utils";
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { AddActionNoteButton } from "@/pages/coaching/notes-and-actions";
import { Separator } from "@/components/ui/separator";
import NotesPage from "@/pages/coaching/notes";
import ActionsPage from "@/pages/coaching/actions";
import ProfessionalPaymentGateway from "@/components/payment/professional-payment-gateway";
import CoachAnalytics from "@/components/coach/coach-analytics";
import CoachReports from "@/components/coach/coach-reports";

// Define coach-learner assignment interface for type checking
interface CoachLearnerAssignment {
  id: number;
  coachId: number;
  learnerId: number;
  assignedById: number;
  status: string;
  notes?: string;
  assignedAt: string;
  updatedAt: string;
  learner?: {
    id: number;
    username?: string;
    displayName?: string;
    email?: string;
    profileImage?: string;
  };
}
import {
  UserIcon,
  CalendarIcon,
  ClipboardListIcon,
  UsersIcon,
  Clock,
  CalendarDays,
  CalendarClock,
  PencilIcon,
  Plus,
  CheckCircle,
  ArrowRight,
  CheckSquare,
  AlertCircle,
  Home,
  BookOpen,
  GraduationCap,
  HourglassIcon,
  XCircle,
  LifeBuoy,
  Settings,
  Menu,
  LogOut,
  Trash2,
  Eye,
  EyeOff,
  Video,
  Search,
  SearchX,
  History,
  X,
  FileText,
  Save,
  Repeat,
  Calendar,
  MapPin,
  Mail,
  Globe,
  Compass,
  Award,
  ExternalLink,
  Star,
  Linkedin,
  Briefcase,
  UserPlus,
  User,
  Users,
  Loader2,
  BarChart2,
  Zap,
  List,
  BrainCircuit,
  BookCheck,
  Share,
  Link2,
  ThumbsUp,
  Send,
  MessageSquare,
  Camera,
  ChevronDown,
  Building,
  Headphones,
  CreditCard,
  TrendingUp,
  BarChart3,
} from "lucide-react";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import CoachProductTour from "@/components/onboarding/coach-product-tour";
import CoachPageTour from "@/components/onboarding/coach-page-tour";
import CoachProfilePrompt from "@/components/onboarding/coach-profile-prompt";
import { AssessmentsList } from "@/pages/assessments-page";
import { CourseCards } from "@/pages/courses-page";
import CoacheesTab from "@/components/coaching/coachees-tab";
import { cn } from "@/lib/utils";
import { CoachingSession } from "@shared/schema";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { SessionResults } from "./avatar-simulator/results/page";
import { SessionAnalysisResults } from "./avatar-simulator/session-results/page";

// Define types for the API responses
interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export interface CoachProfile {
  id: number;
  name: string;
  email: string;
  bio: string;
  briefProfile: string | null;
  linkedinProfile: string | null;
  expertiseAreas: string[] | null;
  languages: string[] | null;
  location: string;
  profileImage: string | null;
  coverImage: string | null;
  availability: {
    generalAvailability?: string;
    timezone?: string;
    availabilitySlots?: AvailabilitySlot[];
    recurringAvailability?: RecurringAvailability[];
  };
  isActive: boolean;
  userId: number;
  education?: string[] | EducationItem[];
  certifications?: string[] | CertificationItem[];
}

// These interfaces define the structured format for education/certification
// but backend expects simple string arrays
interface EducationItem {
  degree: string;
  institution: string;
  year: string;
}

interface CertificationItem {
  name: string;
  issuer: string;
  year: string;
}

interface AvailabilitySlot {
  date: string;
  startTime: string;
  endTime: string;
  status: "available" | "booked" | "tentative";
  sessionId?: number;
}

interface RecurringAvailability {
  day: string;
  slots: { startTime: string; endTime: string }[];
  repeatWeekly: boolean;
}

// interface CoachSession {
//   id: number;
//   coachId: number;
//   userId: number;
//   topic: string;
//   description: string;
//   scheduledAt: string;
//   duration: number;
//   status: string;
//   notes: string | null;
//   createdAt: string;
//   updatedAt: string;
//   // Add meeting fields needed for the CoachingSessionCard component
//   meetingUrl?: string;
//   meetingType?: string;
//   learner?: {
//     id: number;
//     name: string;
//     email?: string;
//     profileImage?: string;
//   };
//   learnerName?: string;
// }

interface SessionNote {
  id: number;
  sessionId: number;
  authorId: number;
  content: string;
  noteType?: "note" | "key_point" | "action_item";
  timestamp: string;
  isPrivate: boolean;
  isAction?: boolean;
  actionDueDate?: string;
  actionCompleted?: boolean;
  resourceLink?: string; // Add resource link for action items
  actionAssignee?: string; // Add assignee for action items
  author?: {
    id: number;
    displayName: string;
    profileImage?: string;
  };
  session?: {
    id: number;
    topic?: string;
    scheduledAt: string;
  };
  learner?: {
    id: number;
    name: string;
    email?: string;
    profileImage?: string;
  };
}
export const getCurrentRoute = () => {
  return window.location.href.split(window.location.origin)[1];
};
// Define the navigation section structure
// We create a function that returns the sections rather than a constant
// This ensures that every time activeTab changes, the sections are updated properly
export const createCoachNavSections = (
  activeTab: string,
  setTabFn: (tab: string) => void,
  isCompanyCoach?: boolean,
) => {
  // Return the navigation sections with updated active states
  return [
    {
      id: "dashboard",
      label: "Dashboard",
      icon: Home,
      items: [
        {
          to: "/coach-dashboard?tab=dashboard",
          onClick: () => setTabFn("dashboard"),
          label: "Coach Dashboard",
          icon: Home,
          active: activeTab === "dashboard",
        },
      ],
    },
    {
      id: "profile",
      label: "Profile",
      icon: User,
      items: [
        {
          to: "/coach-dashboard?tab=profile",
          onClick: () => setTabFn("profile"),
          label: "My Profile",
          icon: User,
          active: activeTab === "profile",
        },
      ],
    },
    {
      id: "engagements",
      label: "Business Center",
      icon: Building,
      items: [
        {
          to: "/coach-dashboard?tab=engagements",
          onClick: () => setTabFn("engagements"),
          label: "Business Center",
          icon: Building,
          active: activeTab === "engagements",
        },
        {
          to: "/coach-dashboard?tab=clients",
          onClick: () => setTabFn("clients"),
          label: "Clients",
          icon: Users,
          active: activeTab === "clients",
        },
        ...(isCompanyCoach ? [] : [
          {
            to: "/coach-dashboard?tab=invoices",
            onClick: () => setTabFn("invoices"),
            label: "Invoices",
            icon: FileText,
            active: activeTab === "invoices",
          },
          {
            to: "/coach-dashboard?tab=payment-gateways",
            onClick: () => setTabFn("payment-gateways"),
            label: "Payment Gateways",
            icon: CreditCard,
            active: activeTab === "payment-gateways",
          },
        ]),
      ],
    },
    {
      id: "learning",
      label: "Assessments",
      icon: Award,
      to: "/coach-dashboard?tab=assessments",
      onClick: () => setTabFn("assessments"),
      items: [],
    },
    {
      id: "coaching",
      label: "Coaching",
      icon: Headphones,
      items: [
        {
          to: "/coach-dashboard?tab=coachees",
          onClick: () => setTabFn("coachees"),
          label: "My Coachees",
          icon: UsersIcon,
          active: activeTab === "coachees",
        },
        {
          to: "/coach-dashboard?tab=sessions",
          onClick: (e) => {
            if (e) e.preventDefault();
            setTabFn("sessions");
          },
          label: "Sessions",
          icon: CalendarIcon,
          active: activeTab === "sessions",
        },
        {
          to: "/coach-dashboard?tab=availability",
          onClick: () => setTabFn("availability"),
          label: "Availability",
          icon: Clock,
          active: activeTab === "availability",
        },
      ],
    },

    {
      id: "notes",
      label: "Notes & Actions",
      icon: ClipboardListIcon,
      items: [
        {
          to: "/coach-dashboard?tab=notes",
          onClick: (e) => {
            if (e) e.preventDefault();
            setTabFn("notes");
          },
          label: "Session Notes",
          icon: ClipboardListIcon,
          active: activeTab === "notes",
        },
        {
          to: "/coach-dashboard?tab=actions",
          onClick: (e) => {
            if (e) e.preventDefault();
            setTabFn("actions");
          },
          label: "Action Items",
          icon: CheckCircle,
          active: activeTab === "actions",
        },
      ],
    },
    {
      id: "analytics",
      label: "Reports & Analytics",
      icon: TrendingUp,
      items: [
        {
          to: "/coach-dashboard?tab=analytics",
          onClick: (e) => {
            if (e) e.preventDefault();
            setTabFn("analytics");
          },
          label: "Performance Analytics",
          icon: TrendingUp,
          active: activeTab === "analytics",
        },
        {
          to: "/coach-dashboard?tab=reports",
          onClick: (e) => {
            if (e) e.preventDefault();
            setTabFn("reports");
          },
          label: "Custom Reports",
          icon: BarChart3,
          active: activeTab === "reports",
        },
      ],
    },
    // {
    //   id: "avatar",
    //   label: "Practice",
    //   icon: BrainCircuit,
    //   items: [
    //     {
    //       to: "/coach-dashboard?tab=avatar",
    //       onClick: (e) => {
    //         if (e) e.preventDefault();
    //         setTabFn("avatar");
    //       },
    //       label: "Results",
    //       icon: BookCheck,
    //       active: activeTab === "avatar",
    //     },
    //   ],
    // },
  ];
};

const ContentTab = ({
  coachProfile,
}: {
  coachProfile: CoachProfile | null;
}) => {
  const { user } = useAuth();
  
  // For coaches, fetch all courses so they can assign to coachees
  const { data: coursesData, isLoading: loadingCourses } = useQuery<{
    success: boolean;
    data: any[];
  }>({
    queryKey: ["/api/courses"],
    enabled: !!user && user.userType === "coach",
  });

  const courses = coursesData?.data || [];

  if (loadingCourses) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold">Content & Courses</h2>
          <p className="text-muted-foreground">
            Manage and view available courses for your learners
          </p>
        </div>
        <div className="flex justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Content & Courses</h2>
        <p className="text-muted-foreground">
          Manage and view available courses for your learners
        </p>
      </div>
      
      {courses.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>No Courses Available</CardTitle>
            <CardDescription>
              There are no courses available at the moment.
            </CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {courses.map((course) => (
            <Card key={course.id} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <CardTitle className="text-lg">{course.title}</CardTitle>
                <CardDescription className="line-clamp-2">
                  {course.description}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between text-sm text-muted-foreground mb-4">
                  <span>{course.durationMinutes} minutes</span>
                  <Badge variant="secondary">{course.difficulty}</Badge>
                </div>
                <div className="space-y-2">
                  <Button asChild className="w-full">
                    <Link to={`/courses/${course.id}`}>
                      View Details
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

const AssessmentsTab = ({
  coachProfile,
}: {
  coachProfile: CoachProfile | null;
}) => {
  return (
    <div>
      <AssessmentsList coachId={coachProfile?.id} />
    </div>
  );
};

export function ShareProfile({
  coachProfile,
}: {
  coachProfile: CoachProfile | null;
}) {
  const profileUrl = `${window.location.origin}/view/coach/${encode(coachProfile.id)}?ref=share`;

  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(profileUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 5000);
  };
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="link" size={"sm"}>
          <Share size={36} className="" />
          Share
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <div className="flex flex-col items-center gap-4 text-center">
          <Avatar className="h-20 w-20 mb-2">
            <AvatarImage
              src={coachProfile?.profileImage || ""}
              alt={coachProfile?.name}
            />
            <AvatarFallback className="text-3xl bg-primary/10 text-primary">
              {coachProfile?.name?.charAt(0) || user?.username?.charAt(0)}
            </AvatarFallback>
          </Avatar>
          <div>
            <h2 className="text-2xl font-bold">
              Share {coachProfile?.name}’s profile
            </h2>
            <p className="text-muted-foreground">
              {/* Full Stack Developer (React, React Native, Electron, Nodejs, Python) */}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4 mt-6">
          <Button
            variant="outline"
            onClick={handleCopy}
            className="flex flex-col h-20 items-center w-full"
          >
            <Link2 className="mb-1" />
            {copied ? "Copied" : "Copy link"}
          </Button>

          <a
            href={`mailto:?body=${encodeURIComponent(profileUrl)}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Button
              variant="outline"
              className="flex flex-col h-20 items-center w-full"
            >
              <Mail className="mb-1" />
              Email
            </Button>
          </a>

          <a
            href={`https://web.whatsapp.com/send?text=${encodeURIComponent(profileUrl)}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Button
              variant="outline"
              className="flex flex-col h-20 items-center w-full"
            >
              <WhatsappIcon className="mb-1" />
              WhatsApp
            </Button>
          </a>
        </div>
      </DialogContent>
    </Dialog>
  );
}
// Profile Tab Component type
interface ProfileTabProps {
  coachProfile: CoachProfile | null;
  user: any;
  showEditProfile: boolean;
  setShowEditProfile: (value: boolean) => void;
  handleUpdateCoachProfile: () => void;
  setShowNewSlotDialog?: (value: boolean) => void;
  showAction?: boolean;
}

// Tab Components
export const ProfileTab: React.FC<ProfileTabProps> = ({
  coachProfile,
  user,
  showEditProfile,
  setShowEditProfile,
  handleUpdateCoachProfile,
  setShowNewSlotDialog,
  showAction = true,
}) => {
  const contactRef = useRef<HTMLDivElement>(null);
  const recommendationRef = useRef<HTMLDivElement>(null);

  // Reference for file input
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [profileTab, setProfileTab] = useState("professional");
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const coverImageInputRef = React.useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const [publicView, setPublicView] = useState(!showAction);
  const [searchParams] = useSearchParams();
  const showRecommendSection = searchParams.get("recommend") === "true";
  // States for leads form
  const [leadForm, setLeadForm] = useState({
    name: "",
    email: "",
    message: "",
  });

  // States for recommendations
  const [recommendationForm, setRecommendationForm] = useState({
    name: "",
    title: "",
    company: "",
    relationship: "",
    recommendation: "",
  });

  const scrollToSection = (ref: React.RefObject<HTMLDivElement>) => {
    ref.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    if (showRecommendSection) {
      scrollToSection(recommendationRef);
    }
  }, [showRecommendSection]);
  const { data, error, refetch } = useQuery<
    ApiResponse<{ success: boolean; data: Record<string, any>[] | null }>
  >({
    queryKey: ["/api/coach-leads"],
    enabled: !!user?.id,
  });
  const { data: recommendations, refetch: refetchRecommendations } = useQuery<
    ApiResponse<{ success: boolean; data: Record<string, any>[] | null }>
  >({
    queryKey: ["/api/coach-recommendations/:coachId", coachProfile?.id],
    queryFn: () =>
      fetch(`/api/coach-recommendations/${coachProfile?.id}`).then((res) =>
        res.json(),
      ),
    enabled: !!coachProfile?.id,
  });

  // Handle profile image upload
  const handleProfileImageUpload = async (file: File) => {
    if (publicView) return;
    if (!coachProfile?.id) {
      toast({
        title: "Error",
        description: "Coach profile ID not found",
        variant: "destructive",
      });
      return;
    }

    // Create a FormData object to send the file
    const formData = new FormData();
    formData.append("file", file);

    try {
      toast({
        title: "Uploading",
        description: "Uploading profile image...",
      });

      // Send the image file to the server
      const response = await fetch(
        `/api/coaches/${coachProfile.id}/profile-image`,
        {
          method: "POST",
          body: formData,
        },
      );

      if (!response.ok) {
        throw new Error("Failed to upload profile image");
      }

      const result = await response.json();

      // Show success message
      toast({
        title: "Success",
        description: "Profile image uploaded successfully",
      });

      // Refresh the coach profile to show the new image
      queryClient.invalidateQueries({ queryKey: ["/api/coach/profile"] });
    } catch (error) {
      console.error("Error uploading profile image:", error);
      toast({
        title: "Error",
        description: `Failed to upload profile image: ${error instanceof Error ? error.message : "Unknown error"}`,
        variant: "destructive",
      });
    }
  };

  // Handle cover image upload
  const handleCoverImageUpload = async (file: File) => {
    if (publicView) return;

    if (!coachProfile?.id) {
      toast({
        title: "Error",
        description: "Coach profile ID not found",
        variant: "destructive",
      });
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    try {
      toast({
        title: "Uploading",
        description: "Uploading cover image...",
      });

      const response = await fetch(
        `/api/coaches/${coachProfile.id}/cover-image`,
        {
          method: "POST",
          body: formData,
        },
      );

      if (!response.ok) {
        throw new Error("Failed to upload cover image");
      }

      toast({
        title: "Success",
        description: "Cover image uploaded successfully",
      });

      queryClient.invalidateQueries({ queryKey: ["/api/coach/profile"] });
    } catch (error) {
      console.error("Error uploading cover image:", error);
      toast({
        title: "Error",
        description: `Failed to upload cover image: ${error instanceof Error ? error.message : "Unknown error"}`,
        variant: "destructive",
      });
    }
  };

  // Handle lead submission
  const handleLeadSubmission = async () => {
    if (!leadForm.name || !leadForm.email || !leadForm.message) {
      toast({
        title: "Error",
        description: "Please fill in all fields",
        variant: "destructive",
      });
      return;
    }

    try {
      setLoading(true);
      const response = await fetch(`/api/coach-leads`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ ...leadForm, coachId: coachProfile?.id }),
      });

      if (!response.ok) {
        throw new Error("Failed to submit lead");
      }

      toast({
        title: "Success",
        description: "Your message has been sent successfully!",
      });

      setLeadForm({ name: "", email: "", message: "" });
      refetch();
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to send message. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Handle recommendation submission
  const handleRecommendationSubmission = async () => {
    if (!recommendationForm.name || !recommendationForm.recommendation) {
      toast({
        title: "Error",
        description: "Please fill in required fields",
        variant: "destructive",
      });
      return;
    }

    try {
      setRecommending(true);
      const response = await fetch(`/api/coach-recommendations`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...recommendationForm,
          coachId: coachProfile?.id,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to submit recommendation");
      }

      toast({
        title: "Success",
        description: "Your recommendation has been submitted!",
      });

      setRecommendationForm({
        name: "",
        title: "",
        company: "",
        relationship: "",
        recommendation: "",
      });
      refetchRecommendations();
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to submit recommendation. Please try again.",
        variant: "destructive",
      });
    } finally {
      setRecommending(false);
    }
  };

  // Dialog state - removed showAddSlotDialog as it's now managed in parent component
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(
    new Date(),
  );
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("10:00");

  // Handle adding a new availability slot
  const handleAddAvailabilitySlot = () => {
    if (publicView) return;
    navigate("/coach-dashboard?tab=availability");
    return;
    if (!selectedDate) {
      toast({
        title: "Error",
        description: "Please select a date",
        variant: "destructive",
      });
      return;
    }

    // Validate time inputs
    if (!startTime || !endTime) {
      toast({
        title: "Error",
        description: "Please select both start and end times",
        variant: "destructive",
      });
      return;
    }

    // In a real implementation, we would make an API call to save the slot
    // For now, show a success message
    toast({
      title: "Availability slot added",
      description: "Your availability slot has been added successfully",
      variant: "default",
    });

    // This would be handled in parent component now
  };

  return (
    <div className="space-y-6">
      {/* The dialog for adding new availability slots has been moved to the parent component */}
      {/* <ModeToggle /> */}
      <div className="">
        <Card className="overflow-hidden">
          {/* Cover Image Section */}
          <div className="relative h-56 bg-gradient-to-r from-blue-500 to-purple-600">
            {coachProfile?.coverImage && (
              <img
                src={coachProfile.coverImage || "/placeholder.svg"}
                alt="Cover"
                className="w-full h-full object-cover"
              />
            )}
            {showEditProfile && (
              <div className="absolute top-4 right-4">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => coverImageInputRef.current?.click()}
                  className=""
                >
                  <Camera className="h-4 w-4 mr-2" />
                  Edit Cover
                </Button>
                <input
                  type="file"
                  ref={coverImageInputRef}
                  className="hidden"
                  accept="image/*"
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      handleCoverImageUpload(e.target.files[0]);
                    }
                  }}
                />
              </div>
            )}
          </div>

          {/* Profile Info Section */}
          <CardContent className="pt-0">
            <div className="flex flex-col gap-6 -mt-16 relative z-10">
              {/* Profile Image */}
              <div className="relative w-fit">
                <Avatar className="h-32 w-32 border-4 border-white shadow-lg">
                  <AvatarImage
                    src={coachProfile?.profileImage || ""}
                    alt={coachProfile?.name}
                  />
                  <AvatarFallback className="text-4xl bg-primary/10 text-primary">
                    {coachProfile?.name?.charAt(0) || user?.username?.charAt(0)}
                  </AvatarFallback>
                </Avatar>
                {showEditProfile && (
                  <div
                    className="absolute bottom-2 right-2 bg-primary text-white p-2 rounded-full cursor-pointer shadow-lg"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <input
                      type="file"
                      ref={fileInputRef}
                      className="hidden"
                      accept="image/*"
                      onChange={(e) => {
                        if (e.target.files && e.target.files[0]) {
                          handleProfileImageUpload(e.target.files[0]);
                        }
                      }}
                    />
                    <PencilIcon className="h-4 w-4" />
                  </div>
                )}
              </div>

              {/* Profile Details */}
              <div className="flex-1 ">
                <div className="flex flex-col md:flex-row md:justify-between">
                  <div className="flex flex-col md:flex-row md:justify-between">
                    <div className="mb-2 md:text-left">
                      <h3 className="text-xl font-bold">
                        {coachProfile?.name}
                      </h3>
                      <div className="flex items-center mt-1 md:justify-start">
                        <Badge
                          variant="outline"
                          className={`${coachProfile?.isActive ? "bg-green-50 text-green-700 border-green-200" : "bg-red-50 text-red-700 border-red-200"} rounded-full`}
                        >
                          {coachProfile?.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </div>
                    </div>

                    <div className="md:w-2/4 space-y-3">
                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-primary/80 shrink-0" />
                        <span className="text-sm">
                          {coachProfile?.location || "Location not specified"}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <Mail className="h-4 w-4 text-primary/80 shrink-0" />
                        <span className="text-sm">{coachProfile?.email}</span>
                      </div>

                      {coachProfile?.expertiseAreas &&
                        coachProfile.expertiseAreas.length > 0 && (
                          <div className="flex items-start gap-2">
                            <Compass className="h-4 w-4 text-primary/80 shrink-0 mt-1" />
                            <div>
                              <span className="text-sm font-medium">
                                Areas of Expertise:
                              </span>
                              <div className="flex flex-wrap gap-1 mt-1">
                                {coachProfile.expertiseAreas.map(
                                  (area: string, index: number) => (
                                    <Badge
                                      key={index}
                                      variant="outline"
                                      className="bg-primary/5 hover:bg-primary/5 text-primary border-primary/20"
                                    >
                                      {area}
                                    </Badge>
                                  ),
                                )}
                              </div>
                            </div>
                          </div>
                        )}

                      {coachProfile?.languages &&
                        coachProfile.languages.length > 0 && (
                          <div className="flex items-start gap-2">
                            <Globe className="h-4 w-4 text-primary/80 shrink-0 mt-1" />
                            <div>
                              <span className="text-sm font-medium">
                                Languages:
                              </span>
                              <div className="flex flex-wrap gap-1 mt-1">
                                {coachProfile.languages.map(
                                  (language: string, index: number) => (
                                    <Badge
                                      key={index}
                                      variant="outline"
                                      className="bg-blue-50 hover:bg-blue-50 text-blue-700 border-blue-200"
                                    >
                                      {language}
                                    </Badge>
                                  ),
                                )}
                              </div>
                            </div>
                          </div>
                        )}
                    </div>
                  </div>
                  {showAction ? (
                    <div
                      className={`md:w-1/4 flex gap-2 md:justify-end mt-4 md:-mt-16`}
                    >
                      <Button
                        variant="outline"
                        onClick={() => {
                          setPublicView(!publicView);
                          setShowEditProfile(false);
                        }}
                        className="w-fit"
                        size={"sm"}
                      >
                        {publicView ? (
                          <Eye className="h-3.5 w-3.5" />
                        ) : (
                          <EyeOff className="h-3.5 w-3.5" />
                        )}
                      </Button>
                      {publicView && (
                        <div>
                          <Button
                            variant="outline"
                            onClick={() => {
                              scrollToSection(contactRef);
                            }}
                            className="flex items-center gap-1"
                            size={"sm"}
                          >
                            <MessageSquare className="h-3.5 w-3.5" />
                            Contact
                          </Button>
                        </div>
                      )}
                      {!publicView && (
                        <>
                          <Button
                            variant="outline"
                            onClick={() => setShowEditProfile(!showEditProfile)}
                            className="flex items-center gap-1"
                            size={"sm"}
                          >
                            <PencilIcon className="h-3.5 w-3.5" />
                            {showEditProfile ? "Cancel Edit" : "Edit Profile"}
                          </Button>

                          <ShareProfile coachProfile={coachProfile} />
                        </>
                      )}
                    </div>
                  ) : (
                    <div
                      className={`md:w-1/4 flex gap-2 md:justify-end mt-4 md:-mt-16`}
                    >
                      {publicView && (
                        <div>
                          <Button
                            variant="outline"
                            onClick={() => {
                              scrollToSection(contactRef);
                            }}
                            className="flex items-center gap-1"
                            size={"sm"}
                          >
                            <MessageSquare className="h-3.5 w-3.5" />
                            Contact
                          </Button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tabs for different profile sections - similar to admin view */}
        {/* <div className="border-t">
          <div className="flex border-b overflow-x-auto">
            <button
              className={`px-4 py-2 font-medium text-sm transition-colors relative whitespace-nowrap ${profileTab === "professional" ? "text-primary border-b-2 border-primary" : "text-muted-foreground hover:text-foreground"}`}
              onClick={() => setProfileTab("professional")}
            >
              <FileText className="h-4 w-4 inline mr-1" />
              Professional Profile
            </button>
            <button
              className={`px-4 py-2 font-medium text-sm transition-colors relative whitespace-nowrap ${profileTab === "expertise" ? "text-primary border-b-2 border-primary" : "text-muted-foreground hover:text-foreground"}`}
              onClick={() => setProfileTab("expertise")}
            >
              <Star className="h-4 w-4 inline mr-1" />
              Areas of Expertise
            </button>
            <button
              className={`px-4 py-2 font-medium text-sm transition-colors relative whitespace-nowrap ${profileTab === "languages" ? "text-primary border-b-2 border-primary" : "text-muted-foreground hover:text-foreground"}`}
              onClick={() => setProfileTab("languages")}
            >
              <Globe className="h-4 w-4 inline mr-1" />
              Languages
            </button>
            <button
              className={`px-4 py-2 font-medium text-sm transition-colors relative whitespace-nowrap ${profileTab === "certifications" ? "text-primary border-b-2 border-primary" : "text-muted-foreground hover:text-foreground"}`}
              onClick={() => setProfileTab("certifications")}
            >
              <Award className="h-4 w-4 inline mr-1" />
              Certifications
            </button>
            <button
              className={`px-4 py-2 font-medium text-sm transition-colors relative whitespace-nowrap ${profileTab === "education" ? "text-primary border-b-2 border-primary" : "text-muted-foreground hover:text-foreground"}`}
              onClick={() => setProfileTab("education")}
            >
              <GraduationCap className="h-4 w-4 inline mr-1" />
              Education
            </button>
          </div>
        </div>
 */}

        {/* Tab content */}
        <div className="mt-6 flex flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-primary" />
                Professional Profile
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {/* Professional Profile */}
                <div className="rounded-md bg-slate-50 p-5">
                  <div className="flex items-center gap-2 mb-3">
                    <FileText className="h-5 w-5 text-primary" />
                    <h3 className="font-medium">Professional Bio</h3>
                  </div>

                  {showEditProfile ? (
                    <div className="space-y-4">
                      <Textarea
                        className="min-h-[150px]"
                        placeholder="Enter your professional bio"
                        defaultValue={coachProfile?.bio || ""}
                        id="coach-bio"
                      />
                      <div className="flex justify-end">
                        <Button
                          onClick={handleUpdateCoachProfile}
                          className="flex items-center gap-1"
                        >
                          <Save className="h-4 w-4" />
                          Save Changes
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="prose prose-sm max-w-none">
                      <p>
                        {coachProfile?.bio || "No professional bio available."}
                      </p>
                    </div>
                  )}
                </div>

                {/* Brief Profile */}
                <div className="rounded-md bg-slate-50 p-5">
                  <div className="flex items-center gap-2 mb-3">
                    <FileText className="h-5 w-5 text-primary" />
                    <h3 className="font-medium">Brief Profile</h3>
                  </div>

                  {showEditProfile ? (
                    <div className="space-y-4">
                      <Textarea
                        className="min-h-[100px]"
                        placeholder="Enter a brief profile description"
                        defaultValue={coachProfile?.briefProfile || ""}
                        id="coach-brief-profile"
                      />
                      <div className="flex justify-end">
                        <Button
                          onClick={handleUpdateCoachProfile}
                          className="flex items-center gap-1"
                        >
                          <Save className="h-4 w-4" />
                          Save Changes
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="prose prose-sm max-w-none">
                      <p>
                        {coachProfile?.briefProfile ||
                          "No brief profile available."}
                      </p>
                    </div>
                  )}
                </div>

                {/* LinkedIn Profile */}
                <div className="rounded-md bg-slate-50 p-5">
                  <div className="flex items-center gap-2 mb-3">
                    <Linkedin className="h-5 w-5 text-primary" />
                    <h3 className="font-medium">LinkedIn Profile</h3>
                  </div>

                  {showEditProfile ? (
                    <div className="space-y-4">
                      <Input
                        placeholder="Enter your LinkedIn profile URL"
                        defaultValue={coachProfile?.linkedinProfile || ""}
                        id="coach-linkedin"
                      />
                      <div className="flex justify-end">
                        <Button
                          onClick={handleUpdateCoachProfile}
                          className="flex items-center gap-1"
                        >
                          <Save className="h-4 w-4" />
                          Save Changes
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center">
                      {coachProfile?.linkedinProfile ? (
                        <a
                          href={coachProfile.linkedinProfile}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary hover:underline flex items-center"
                        >
                          View LinkedIn Profile{" "}
                          <ExternalLink className="h-3.5 w-3.5 ml-1" />
                        </a>
                      ) : (
                        <p className="text-muted-foreground">
                          No LinkedIn profile provided.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Compass className="h-5 w-5 text-primary" />
                Areas of Expertise
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                <div className="rounded-md bg-slate-50 p-5">
                  <div className="flex items-center gap-2 mb-3">
                    <Compass className="h-5 w-5 text-primary" />
                    <h3 className="font-medium">Areas of Expertise</h3>
                  </div>

                  {showEditProfile ? (
                    <div className="space-y-4">
                      <Textarea
                        className="min-h-[100px]"
                        placeholder="Enter your areas of expertise (comma-separated)"
                        defaultValue={
                          coachProfile?.expertiseAreas?.join(", ") || ""
                        }
                        id="coach-expertise"
                      />
                      <div className="flex justify-end">
                        <Button
                          onClick={handleUpdateCoachProfile}
                          className="flex items-center gap-1"
                        >
                          <Save className="h-4 w-4" />
                          Save Changes
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {coachProfile?.expertiseAreas &&
                      coachProfile.expertiseAreas.length > 0 ? (
                        coachProfile.expertiseAreas.map((area, index) => (
                          <Badge
                            key={index}
                            className="bg-primary/10 text-primary hover:bg-primary/10 border-0"
                          >
                            {area}
                          </Badge>
                        ))
                      ) : (
                        <p className="text-sm text-muted-foreground">
                          No areas of expertise specified.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Globe className="h-5 w-5 text-primary" />
                Languages
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                <div className="rounded-md bg-slate-50 p-5">
                  <div className="flex items-center gap-2 mb-3">
                    <Globe className="h-5 w-5 text-primary" />
                    <h3 className="font-medium">Languages</h3>
                  </div>

                  {showEditProfile ? (
                    <div className="space-y-4">
                      <Textarea
                        className="min-h-[100px]"
                        placeholder="Enter the languages you speak (comma-separated)"
                        defaultValue={coachProfile?.languages?.join(", ") || ""}
                        id="coach-languages"
                      />
                      <div className="flex justify-end">
                        <Button
                          onClick={handleUpdateCoachProfile}
                          className="flex items-center gap-1"
                        >
                          <Save className="h-4 w-4" />
                          Save Changes
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {coachProfile?.languages &&
                      coachProfile.languages.length > 0 ? (
                        coachProfile.languages.map((language, index) => (
                          <Badge
                            key={index}
                            variant="outline"
                            className="bg-blue-50 hover:bg-blue-50 text-blue-700 border-blue-200"
                          >
                            {language}
                          </Badge>
                        ))
                      ) : (
                        <p className="text-sm text-muted-foreground">
                          No languages specified.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Certifications Section */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Award className="h-5 w-5 text-primary" />
                Certifications
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                <div className="rounded-md bg-slate-50 p-5">
                  <div className="flex items-center gap-2 mb-3">
                    <Award className="h-5 w-5 text-primary" />
                    <h3 className="font-medium">Certifications</h3>
                  </div>

                  {showEditProfile ? (
                    <div className="space-y-4">
                      {/* Simplified certification editing - this could be expanded with dynamic fields */}
                      <Textarea
                        className="min-h-[100px]"
                        placeholder="Enter your certifications (one per line)"
                        defaultValue={
                          Array.isArray(coachProfile?.certifications)
                            ? coachProfile.certifications.join("\n")
                            : typeof coachProfile?.certifications === "string"
                              ? JSON.parse(
                                  coachProfile.certifications as string,
                                ).join("\n")
                              : ""
                        }
                        id="coach-certifications"
                      />
                      <div className="flex justify-end">
                        <Button
                          onClick={handleUpdateCoachProfile}
                          className="flex items-center gap-1"
                        >
                          <Save className="h-4 w-4" />
                          Save Changes
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {coachProfile?.certifications &&
                      (Array.isArray(coachProfile.certifications)
                        ? coachProfile.certifications.length > 0
                        : typeof coachProfile.certifications === "string" &&
                          JSON.parse(coachProfile.certifications as string)
                            .length > 0) ? (
                        // Handle both array and JSON string formats
                        (Array.isArray(coachProfile.certifications)
                          ? coachProfile.certifications
                          : JSON.parse(coachProfile.certifications as string)
                        ).map((cert: any, index: number) => {
                          // Safely extract the certification name
                          let certName = "";
                          if (typeof cert === "string") {
                            certName = cert;
                          } else if (cert && typeof cert === "object") {
                            // Handle object with name property
                            certName = cert.name || "Unknown Certification";
                          } else {
                            certName = "Unknown Certification";
                          }

                          return (
                            <div key={index} className="p-3 border rounded-md">
                              <div className="flex items-center gap-2">
                                <Award className="h-4 w-4 text-primary" />
                                <h4 className="font-medium">{certName}</h4>
                              </div>
                              {/* If cert is an object, display additional details */}
                              {cert &&
                                typeof cert === "object" &&
                                cert.issuer && (
                                  <div className="ml-6 mt-1 text-sm text-muted-foreground">
                                    Issued by: {cert.issuer}
                                    {cert.year && ` (${cert.year})`}
                                  </div>
                                )}
                            </div>
                          );
                        })
                      ) : (
                        <p className="text-sm text-muted-foreground">
                          No certifications specified.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Education Section */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <GraduationCap className="h-5 w-5 text-primary" />
                Education
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                <div className="rounded-md bg-slate-50 p-5">
                  <div className="flex items-center gap-2 mb-3">
                    <GraduationCap className="h-5 w-5 text-primary" />
                    <h3 className="font-medium">Education</h3>
                  </div>

                  {showEditProfile ? (
                    <div className="space-y-4">
                      {/* Simplified education editing - this could be expanded with dynamic fields */}
                      <Textarea
                        className="min-h-[100px]"
                        placeholder="Enter your education (one per line)"
                        defaultValue={
                          Array.isArray(coachProfile?.education)
                            ? coachProfile.education.join("\n")
                            : typeof coachProfile?.education === "string"
                              ? JSON.parse(
                                  coachProfile.education as string,
                                ).join("\n")
                              : ""
                        }
                        id="coach-education"
                      />
                      <div className="flex justify-end">
                        <Button
                          onClick={handleUpdateCoachProfile}
                          className="flex items-center gap-1"
                        >
                          <Save className="h-4 w-4" />
                          Save Changes
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {coachProfile?.education &&
                      (Array.isArray(coachProfile.education)
                        ? coachProfile.education.length > 0
                        : typeof coachProfile.education === "string" &&
                          JSON.parse(coachProfile.education as string).length >
                            0) ? (
                        // Handle both array and JSON string formats
                        (Array.isArray(coachProfile.education)
                          ? coachProfile.education
                          : JSON.parse(coachProfile.education as string)
                        ).map((edu: any, index: number) => {
                          // Safely extract the education info
                          let eduText = "";
                          if (typeof edu === "string") {
                            eduText = edu;
                          } else if (edu && typeof edu === "object") {
                            // Handle object with degree property
                            eduText = edu.degree || "Unknown Degree";
                          } else {
                            eduText = "Unknown Education";
                          }

                          return (
                            <div key={index} className="p-3 border rounded-md">
                              <div className="flex items-center gap-2">
                                <GraduationCap className="h-4 w-4 text-primary" />
                                <h4 className="font-medium">{eduText}</h4>
                              </div>
                              {/* If education is an object, display additional details */}
                              {edu &&
                                typeof edu === "object" &&
                                edu.institution && (
                                  <div className="ml-6 mt-1 text-sm text-muted-foreground">
                                    {edu.institution}
                                    {edu.year && ` (${edu.year})`}
                                  </div>
                                )}
                            </div>
                          );
                        })
                      ) : (
                        <p className="text-sm text-muted-foreground">
                          No education details specified.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Availablity Section */}
          {/* <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CalendarDays className="h-5 w-5 text-primary" />
                Availability
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                <div className="rounded-md bg-slate-50 p-5">
                  <div className="flex items-center gap-2 mb-3">
                    <CalendarDays className="h-5 w-5 text-primary" />
                    <h3 className="font-medium">Manage Availability</h3>
                  </div>

                  <div className="space-y-6">
                     <div className="border rounded-md p-4">
                      <h4 className="font-medium mb-3">Your Timezone</h4>
                      <div className="space-y-3">
                        {showEditProfile ? (
                          <div className="space-y-4">
                            <Select
                              defaultValue={
                                coachProfile?.availability?.timezone || "UTC"
                              }
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Select your timezone" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="UTC">
                                  UTC (Coordinated Universal Time)
                                </SelectItem>
                                <SelectItem value="America/New_York">
                                  Eastern Time (ET)
                                </SelectItem>
                                <SelectItem value="America/Chicago">
                                  Central Time (CT)
                                </SelectItem>
                                <SelectItem value="America/Denver">
                                  Mountain Time (MT)
                                </SelectItem>
                                <SelectItem value="America/Los_Angeles">
                                  Pacific Time (PT)
                                </SelectItem>
                                <SelectItem value="Europe/London">
                                  London (GMT)
                                </SelectItem>
                                <SelectItem value="Europe/Paris">
                                  Central European Time (CET)
                                </SelectItem>
                                <SelectItem value="Asia/Tokyo">
                                  Japan Standard Time (JST)
                                </SelectItem>
                                <SelectItem value="Asia/Kolkata">
                                  India Standard Time (IST)
                                </SelectItem>
                                <SelectItem value="Australia/Sydney">
                                  Australian Eastern Time (AET)
                                </SelectItem>
                              </SelectContent>
                            </Select>
                            <div className="flex justify-end">
                              <Button
                                onClick={handleUpdateCoachProfile}
                                className="flex items-center gap-1"
                              >
                                <Save className="h-4 w-4" />
                                Save Timezone
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center">
                            <Clock className="h-4 w-4 mr-2 text-muted-foreground" />
                            <span>
                              {coachProfile?.availability?.timezone ||
                                "UTC (Coordinated Universal Time)"}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                     <div className="border rounded-md p-4">
                      <div className="flex justify-between items-center mb-3">
                        <h4 className="font-medium">
                          Your Available Time Slots
                        </h4>
                        {showAction && (
                          <div>
                            <Button
                              variant="outline"
                              size="sm"
                              className="mr-2"
                              onClick={() =>
                                setShowNewSlotDialog &&
                                setShowNewSlotDialog(true)
                              }
                            >
                              <Plus className="h-4 w-4 mr-1" />
                              Add New Slot
                            </Button>
                          </div>
                        )}
                      </div>

                      <div className="space-y-3">
                        {coachProfile?.availability?.availabilitySlots &&
                        coachProfile.availability.availabilitySlots.length >
                          0 ? (
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {coachProfile.availability.availabilitySlots.map(
                              (slot, index) => (
                                <div
                                  key={index}
                                  className="border rounded-md p-3 relative"
                                >
                                  <div
                                    className={`absolute top-2 right-2 px-2 py-1 text-xs rounded-full ${
                                      slot.status === "available"
                                        ? "bg-green-100 text-green-700"
                                        : slot.status === "booked"
                                          ? "bg-red-100 text-red-700"
                                          : "bg-amber-100 text-amber-700"
                                    }`}
                                  >
                                    {slot.status.charAt(0).toUpperCase() +
                                      slot.status.slice(1)}
                                  </div>
                                  <div className="mt-4">
                                    <p className="font-medium">
                                      {fancyDateFormat(slot.date)}
                                    </p>
                                    <p className="text-sm text-muted-foreground">
                                      {slot.startTime} - {slot.endTime}
                                    </p>
                                  </div>
                                  {showEditProfile &&
                                    slot.status === "available" && (
                                      <div className="mt-3 flex justify-end">
                                        <Button
                                          variant="outline"
                                          size="sm"
                                          className="text-red-600 hover:text-red-700 text-xs"
                                        >
                                          <Trash2 className="h-3 w-3 mr-1" />
                                          Remove
                                        </Button>
                                      </div>
                                    )}
                                </div>
                              ),
                            )}
                          </div>
                        ) : (
                          <div className="text-center py-8 border border-dashed rounded-md bg-slate-50">
                            <Calendar className="h-12 w-12 mx-auto text-slate-300" />
                            <p className="mt-2 text-sm text-muted-foreground">
                              No availability slots configured
                            </p>
                            <p className="text-xs text-muted-foreground">
                              Add time slots when you're available for coaching
                              sessions
                            </p>
                          </div>
                        )}
                      </div>
                    </div>

                     <div className="border rounded-md p-4">
                        <div className="flex justify-between items-center mb-3">
                          <h4 className="font-medium">Recurring Availability</h4>
                          <div>
                            <Button
                              variant="outline"
                              size="sm"
                              className="mr-2"
                              onClick={() => {
                                toast({
                                  title: "Adding Recurring Availability",
                                  description:
                                    "This feature will be enhanced in an upcoming update.",
                                  variant: "default",
                                });
                              }}
                            >
                              <Plus className="h-4 w-4 mr-1" />
                              Add Recurring Slot
                            </Button>
                          </div>
                        </div>

                        <div className="space-y-3">
                          {coachProfile?.availability?.recurringAvailability &&
                          coachProfile.availability.recurringAvailability.length >
                            0 ? (
                            <div className="space-y-4">
                              {coachProfile.availability.recurringAvailability.map(
                                (recur, index) => (
                                  <div
                                    key={index}
                                    className="border rounded-md p-3"
                                  >
                                    <div className="flex justify-between items-center">
                                      <p className="font-medium">{recur.day}</p>
                                      <Badge
                                        variant="outline"
                                        className={
                                          recur.repeatWeekly
                                            ? "bg-blue-50 text-blue-700 border-blue-200"
                                            : ""
                                        }
                                      >
                                        {recur.repeatWeekly ? "Weekly" : "Once"}
                                      </Badge>
                                    </div>
                                    <div className="mt-2 space-y-2">
                                      {recur.slots.map((timeSlot, idx) => (
                                        <div
                                          key={idx}
                                          className="flex items-center text-sm"
                                        >
                                          <Clock className="h-3.5 w-3.5 mr-2 text-muted-foreground" />
                                          <span>
                                            {timeSlot.startTime} -{" "}
                                            {timeSlot.endTime}
                                          </span>
                                          {showEditProfile && (
                                            <Button
                                              variant="ghost"
                                              size="sm"
                                              className="ml-auto h-6 w-6 p-0 text-red-600"
                                            >
                                              <X className="h-4 w-4" />
                                            </Button>
                                          )}
                                        </div>
                                      ))}
                                    </div>
                                    {showEditProfile && (
                                      <div className="mt-3 flex justify-end gap-2">
                                        <Button
                                          variant="outline"
                                          size="sm"
                                          className="text-xs"
                                        >
                                          <PencilIcon className="h-3 w-3 mr-1" />
                                          Edit
                                        </Button>
                                        <Button
                                          variant="outline"
                                          size="sm"
                                          className="text-red-600 hover:text-red-700 text-xs"
                                        >
                                          <Trash2 className="h-3 w-3 mr-1" />
                                          Remove
                                        </Button>
                                      </div>
                                    )}
                                  </div>
                                ),
                              )}
                            </div>
                          ) : (
                            <div className="text-center py-8 border border-dashed rounded-md bg-slate-50">
                              <Repeat className="h-12 w-12 mx-auto text-slate-300" />
                              <p className="mt-2 text-sm text-muted-foreground">
                                No recurring availability configured
                              </p>
                              <p className="text-xs text-muted-foreground">
                                Set up recurring weekly time slots when you're
                                available
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
 */}

          {/* Recommendations Section */}
          <Card ref={recommendationRef}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ThumbsUp className="h-5 w-5 text-primary" />
                Recommendations
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Add Recommendation Form */}
              {publicView && (
                <RecommendationForm
                  refetchRecommendations={refetchRecommendations}
                  coachId={coachProfile?.id}
                />
              )}

              {/* Existing Recommendations */}
              <div>
                {recommendations && recommendations?.data?.length > 0 ? (
                  <Accordion type="single" collapsible className="w-full">
                    <AccordionItem value="recommendations">
                      <AccordionTrigger className="text-lg font-semibold">
                        Recommendations ({recommendations?.data?.length || ""})
                      </AccordionTrigger>
                      <AccordionContent>
                        <div className="space-y-4 mt-4">
                          {recommendations.data.map(
                            (rec: any, index: number) => (
                              <div
                                key={index}
                                className="border rounded-lg p-4"
                              >
                                <div className="flex items-start gap-3">
                                  <Avatar className="h-10 w-10">
                                    <AvatarFallback className="bg-primary/10 text-primary">
                                      {rec.name?.charAt(0) || "U"}
                                    </AvatarFallback>
                                  </Avatar>
                                  <div className="flex-1">
                                    <div className="flex justify-between gap-2">
                                      <div className="flex items-center gap-2 mb-1">
                                        <h4 className="font-medium">
                                          {rec.name}
                                        </h4>
                                        {rec.title && (
                                          <span className="text-sm text-muted-foreground">
                                            • {rec.title}
                                          </span>
                                        )}
                                      </div>
                                      <Badge
                                        variant="outline"
                                        className="text-xs"
                                      >
                                        {getRelativeTime(rec.updatedAt)}
                                      </Badge>
                                    </div>
                                    {rec.company && (
                                      <p className="text-sm text-muted-foreground mb-2">
                                        {rec.company}
                                      </p>
                                    )}
                                    <p className="text-sm mb-2">
                                      {rec.recommendation}
                                    </p>
                                    {rec.relationship && (
                                      <Badge
                                        variant="outline"
                                        className="text-xs"
                                      >
                                        {rec.relationship}
                                      </Badge>
                                    )}
                                  </div>
                                </div>
                              </div>
                            ),
                          )}
                        </div>
                      </AccordionContent>
                    </AccordionItem>
                  </Accordion>
                ) : (
                  <div className="text-center py-8 border border-dashed rounded-lg mt-4">
                    <ThumbsUp className="h-12 w-12 mx-auto text-slate-300 mb-2" />
                    <p className="text-muted-foreground">
                      No recommendations yet
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Be the first to recommend this coach
                    </p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
          {/* Contact/Leads Section */}
          <Card ref={contactRef}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="h-5 w-5 text-primary" />
                Contact Coach
              </CardTitle>
            </CardHeader>
            <CardContent>
              {publicView ? (
                <div className="space-y-4">
                  <p className="text-sm text-muted-foreground mb-4">
                    Interested in working with this coach? Send them a message!
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input
                      placeholder="Your name"
                      value={leadForm.name}
                      onChange={(e) =>
                        setLeadForm({ ...leadForm, name: e.target.value })
                      }
                    />
                    <Input
                      placeholder="Your email"
                      type="email"
                      value={leadForm.email}
                      onChange={(e) =>
                        setLeadForm({ ...leadForm, email: e.target.value })
                      }
                    />
                  </div>
                  <Textarea
                    placeholder="Your message..."
                    className="min-h-[120px]"
                    value={leadForm.message}
                    onChange={(e) =>
                      setLeadForm({ ...leadForm, message: e.target.value })
                    }
                  />
                  <div className="flex justify-end">
                    <Button onClick={handleLeadSubmission} disabled={loading}>
                      <Send className="h-4 w-4 mr-2" />
                      Send Message
                      {loading && <LoadingSpinner className="ml-2" />}
                    </Button>
                  </div>
                </div>
              ) : (
                <div>
                  {data && data?.data?.length > 0 ? (
                    <Accordion type="single" collapsible className="w-full">
                      <AccordionItem value="leads">
                        <AccordionTrigger className="text-lg font-semibold">
                          Recent Leads ({data.data.length || ""})
                        </AccordionTrigger>
                        <AccordionContent>
                          <div className="space-y-3 mt-4">
                            {data.data.map((lead: any, index: number) => (
                              <div
                                key={index}
                                className="border rounded-lg p-4"
                              >
                                <div className="flex justify-between items-start mb-2">
                                  <div>
                                    <h5 className="font-medium">{lead.name}</h5>
                                    <p className="text-sm text-muted-foreground">
                                      {lead.email}
                                    </p>
                                  </div>
                                  <Badge variant="outline" className="text-xs">
                                    {getRelativeTime(lead.updatedAt)}
                                  </Badge>
                                </div>
                                <p className="text-sm">{lead.message}</p>
                              </div>
                            ))}
                          </div>
                        </AccordionContent>
                      </AccordionItem>
                    </Accordion>
                  ) : (
                    <div className="text-center py-8 border border-dashed rounded-lg mt-4">
                      <Users className="h-12 w-12 mx-auto text-slate-300 mb-2" />
                      <p className="text-muted-foreground">No leads yet</p>
                      <p className="text-sm text-muted-foreground">
                        Leads will appear here when people contact you
                      </p>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};
export const RecommendationForm = ({
  refetchRecommendations,
  coachId,
}: {
  refetchRecommendations?: () => void;
  coachId?: number;
}) => {
  const { toast } = useToast();
  const [recommending, setRecommending] = useState(false);

  // States for recommendations
  const [recommendationForm, setRecommendationForm] = useState({
    name: "",
    title: "",
    company: "",
    relationship: "",
    recommendation: "",
  });
  // Handle recommendation submission
  const handleRecommendationSubmission = async () => {
    if (!recommendationForm.name || !recommendationForm.recommendation) {
      toast({
        title: "Error",
        description: "Please fill in required fields",
        variant: "destructive",
      });
      return;
    }

    try {
      setRecommending(true);
      const response = await fetch(`/api/coach-recommendations`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...recommendationForm,
          coachId: coachId,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to submit recommendation");
      }

      toast({
        title: "Success",
        description: "Your recommendation has been submitted!",
      });

      setRecommendationForm({
        name: "",
        title: "",
        company: "",
        relationship: "",
        recommendation: "",
      });
      refetchRecommendations && refetchRecommendations();
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to submit recommendation. Please try again.",
        variant: "destructive",
      });
    } finally {
      setRecommending(false);
    }
  };
  return (
    <div className="border rounded-lg p-4 bg-slate-50">
      <h4 className="font-medium mb-4">Write a Recommendation</h4>
      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            placeholder="Your name"
            value={recommendationForm.name}
            onChange={(e) =>
              setRecommendationForm({
                ...recommendationForm,
                name: e.target.value,
              })
            }
          />
          <Input
            placeholder="Your title"
            value={recommendationForm.title}
            onChange={(e) =>
              setRecommendationForm({
                ...recommendationForm,
                title: e.target.value,
              })
            }
          />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            placeholder="Company"
            value={recommendationForm.company}
            onChange={(e) =>
              setRecommendationForm({
                ...recommendationForm,
                company: e.target.value,
              })
            }
          />
          <Input
            placeholder="Relationship (e.g., Colleague, Client)"
            value={recommendationForm.relationship}
            onChange={(e) =>
              setRecommendationForm({
                ...recommendationForm,
                relationship: e.target.value,
              })
            }
          />
        </div>
        <Textarea
          placeholder="Write your recommendation..."
          className="min-h-[120px]"
          value={recommendationForm.recommendation}
          onChange={(e) =>
            setRecommendationForm({
              ...recommendationForm,
              recommendation: e.target.value,
            })
          }
        />
        <div className="flex justify-end">
          <Button
            onClick={handleRecommendationSubmission}
            disabled={recommending}
          >
            <Send className="h-4 w-4 mr-2" />
            Submit Recommendation
            {recommending && <LoadingSpinner className="ml-2" />}
          </Button>
        </div>
      </div>
    </div>
  );
};
const StarRating = ({ rating }: { rating: number }) => {
  return (
    <div className="flex items-center gap-1">
      {[...Array(5)].map((_, i) => {
        const fillLevel = Math.min(1, Math.max(0, rating - i)); // 1 for full, 0.x for partial, 0 for empty

        return (
          <div key={i} className="relative h-4 w-4">
            {/* Background star (empty) */}
            <Star className="h-4 w-4 text-gray-300" />
            {/* Foreground filled star */}
            {fillLevel > 0 && (
              <div
                className="absolute top-0 left-0 h-4 overflow-hidden"
                style={{ width: `${fillLevel * 100}%` }}
              >
                <Star className="h-4 w-4 fill-[#fa6793] text-[#fa6793]" />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export function InviteLearner({
  coachProfile,
}: {
  coachProfile: CoachProfile | null;
}) {
  const coachId = coachProfile?.id;

  const InviteSchema = z.object({
    email: z.string().email(),
    name: z.string().optional(),
    message: z.string().optional(),
  });

  type InviteFormValues = z.infer<typeof InviteSchema>;
  const [open, setOpen] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const { toast } = useToast();
  const form = useForm<InviteFormValues>({
    resolver: zodResolver(InviteSchema),
    defaultValues: {
      email: "",
      name: "",
      message: "",
    },
  });

  const onSubmit = async (data: InviteFormValues) => {
    try {
      if (data.email === coachProfile?.email) {
        form.setError("email", {
          message: "You can't invite yourself",
        });
        return;
      }
      setIsSending(true);
      const res = await fetch("/api/coach-learner-invites", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...data,
          coachId,
          coachName: coachProfile?.name || "",
        }),
      });

      const inviteData = await res.json();
      if (res.ok) {
        setOpen(false);
        form.reset();
        if (inviteData.success) {
          toast({
            title: "Invite Sent",
            description: inviteData?.message || "",
            variant: "default",
          });
        } else {
          toast({
            title: "Failed to send invite",
            description: inviteData?.error || "",
            variant: "destructive",
          });
        }
      } else {
        toast({
          title: "Failed to send invite",
          description: inviteData?.error || inviteData?.error || "",
          variant: "destructive",
        });
        console.error("Failed to send invite");
      }
    } catch (error) {
      console.log(error);
      toast({
        title: "Error",
        description: "Failed to send invite",
        variant: "destructive",
      });
    } finally {
      setIsSending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {/* <Button className="bg-white border-[#04aac4]/30 text-[#04aac4] hover:bg-[#04aac4]/5">
          <Mail className="h-4 w-4" />
Invite Learner
        </Button> */}
        <Card className="border-[#fa6793]/10 hover:border-[#fa6793]/30 transition-colors cursor-pointer bg-gradient-to-br from-white to-[#fa6793]/5">
          <CardContent className="p-4 flex items-center">
            <div className="h-12 w-12 rounded-full bg-[#fa6793]/10 flex items-center justify-center mr-4">
              <Mail className="h-6 w-6 text-[#fa6793]" />
            </div>
            <div>
              <h3 className="font-medium mb-1">Invite Learner</h3>
              <p className="text-sm text-muted-foreground">
                Invite to your coaching sessions
              </p>
            </div>
          </CardContent>
        </Card>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Invite a Learner</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input placeholder="name@example.com" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name (optional)</FormLabel>
                  <FormControl>
                    <Input placeholder="Learner's name" {...field} />
                  </FormControl>
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="message"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Message (optional)</FormLabel>
                  <FormControl>
                    <Textarea placeholder="Write a short message…" {...field} />
                  </FormControl>
                </FormItem>
              )}
            />
            <Button type="submit" className="w-full" disabled={isSending}>
              Send Invite
              {isSending && <LoadingSpinner className="ml-2" />}
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
export function RecommendationInvite({
  coachProfile,
}: {
  coachProfile: CoachProfile | null;
}) {
  const coachId = coachProfile?.id;

  const InviteSchema = z.object({
    email: z.string().email(),
    name: z.string(),
    message: z.string().optional(),
  });

  type InviteFormValues = z.infer<typeof InviteSchema>;
  const [open, setOpen] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const { toast } = useToast();
  const form = useForm<InviteFormValues>({
    resolver: zodResolver(InviteSchema),
    defaultValues: {
      email: "",
      name: "",
      message: "",
    },
  });

  const onSubmit = async (data: InviteFormValues) => {
    try {
      if (data.email === coachProfile?.email) {
        form.setError("email", {
          message: "You can't invite yourself",
        });
        return;
      }
      setIsSending(true);
      const profileUrl = `${window.location.origin}/view/coach/${encode(coachProfile.id || "")}?recommend=true`;
      const res = await fetch("/api/coach-recommendations/invite", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...data,
          coachId,
          coachProfileUrl: profileUrl,
          coachName: coachProfile?.name || "",
        }),
      });

      const inviteData = await res.json();
      if (res.ok) {
        setOpen(false);
        form.reset();
        if (inviteData.success) {
          toast({
            title: "Invite Sent",
            description: inviteData?.message || "",
            variant: "default",
          });
        } else {
          toast({
            title: "Failed to send invite",
            description: inviteData?.error || "",
            variant: "destructive",
          });
        }
      } else {
        toast({
          title: "Failed to send invite",
          description: inviteData?.error || inviteData?.error || "",
          variant: "destructive",
        });
        console.error("Failed to send invite");
      }
    } catch (error) {
      console.log(error);
      toast({
        title: "Error",
        description: "Failed to send invite",
        variant: "destructive",
      });
    } finally {
      setIsSending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {/* <Button className="bg-white border-[#04aac4]/30 text-[#04aac4] hover:bg-[#04aac4]/5">
          <Mail className="h-4 w-4" />
Invite Learner
        </Button> */}
        <Card className="border-[#fa6793]/10 hover:border-[#fa6793]/30 transition-colors cursor-pointer bg-gradient-to-br from-white to-[#fa6793]/5">
          <CardContent className="p-4 flex items-center">
            <div className="h-12 w-12 rounded-full bg-[#fa6793]/10 flex items-center justify-center mr-4">
              <ThumbsUp className="h-6 w-6 text-[#fa6793]" />
            </div>
            <div>
              <h3 className="font-medium mb-1">Ask For Recommendation</h3>
              <p className="text-sm text-muted-foreground">
                Invite someone to recommend you
              </p>
            </div>
          </CardContent>
        </Card>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Invite for Recommendation</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input placeholder="name@example.com" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input placeholder="Name" {...field} />
                  </FormControl>
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="message"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Message (optional)</FormLabel>
                  <FormControl>
                    <Textarea placeholder="Write a short message…" {...field} />
                  </FormControl>
                </FormItem>
              )}
            />
            <Button type="submit" className="w-full" disabled={isSending}>
              Send Invite
              {isSending && <LoadingSpinner className="ml-2" />}
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

const ActiveLearners = ({
  users,
  isLoading,
}: {
  users?: {
    id: number;
    displayName: string | null;
    email: string | null;
    profileImage: string | null;
    username: string | null;
    totalDuration: number;
    totalSessions: number;
  }[];
  isLoading: boolean;
}) => {
  function formatMinutes(minutes) {
    if (minutes < 60) {
      return `${minutes}m`;
    }

    const hours = Math.floor(minutes / 60);

    const mins = minutes % 60;
    if (mins === 0) {
      return `${hours}h`;
    }
    return `${hours}h ${mins}m`;
  }
  return (
    <>
      <Card className="h-full">
        <CardHeader className="pb-3">
          <CardTitle className="text-xl">Active Coachees</CardTitle>
          <CardDescription>
            You have {users?.length || 0} active coachees
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-4 space-y-4">
              {Array(3)
                .fill(0)
                .map((_, i) => (
                  <div key={i} className="flex items-center space-x-4">
                    <Skeleton className="h-12 w-12 rounded-full" />
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-[150px]" />
                      <Skeleton className="h-4 w-[100px]" />
                    </div>
                  </div>
                ))}
            </div>
          ) : users && users.length > 0 ? (
            <div className="divide-y divide-border">
              {users.map((user) => (
                <div
                  key={user.id}
                  className={`flex flex-row items-center justify-between px-4 py-3 hover:bg-muted/50 transition-colors `}
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <Avatar className="h-10 w-10 flex-shrink-0">
                      <AvatarImage
                        src={user.profileImage || ""}
                        alt={user.displayName || "Coachee"}
                      />
                      <AvatarFallback className="text-sm">
                        {(user.displayName || "C").charAt(0)}
                      </AvatarFallback>
                    </Avatar>

                    <div className="min-w-0 flex-1">
                      <div className="font-medium text-sm sm:text-base truncate">
                        {user.displayName || "Unknown Coachee"}
                      </div>

                      {user.email && (
                        <TooltipProvider>
                          <Tooltip delayDuration={300}>
                            <TooltipTrigger asChild>
                              <div className="text-xs sm:text-sm text-muted-foreground truncate max-w-full">
                                {user.email}
                              </div>
                            </TooltipTrigger>
                            <TooltipContent
                              side="bottom"
                              className="max-w-[300px]"
                            >
                              <p className="text-sm">{user.email}</p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      )}
                    </div>
                  </div>

                  {/* Display total coaching duration */}
                  <div className="ml-4 whitespace-nowrap flex flex-col items-end">
                    <p className="font-medium text-sm sm:text-sm">
                      Session Duration
                    </p>
                    <p className="text-sm sm:text-sm font-medium  text-muted-foreground">
                      {formatMinutes(user.totalDuration)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <p>You don't have any assigned coachees yet.</p>
            </div>
          )}
        </CardContent>
      </Card>
    </>
  );
};
// Dashboard Tab Component
const DashboardTab: React.FC<{
  coachProfile: CoachProfile | null;
  coachSessions: CoachingSession[] | null;
  activeTab: string;
  setActiveTab: (tab: string) => void;
}> = ({ coachProfile, coachSessions, activeTab, setActiveTab }) => {
  const { user } = useAuth();
  const { data, isLoading, error, refetch } = useQuery<
    ApiResponse<{ success: boolean; rating: number | null }>
  >({
    queryKey: ["/api/feedback/rating"],
  });
  // Fetch the coach's sessions stats with type
  const {
    data: coachSessionsStatsResponse,
    isLoading: statsLoading,
    error: statsError,
  } = useQuery<
    ApiResponse<{
      totalSessions: number;
      upcomingSessions: number;
      users: {
        id: number;
        displayName: string | null;
        email: string | null;
        profileImage: string | null;
        username: string | null;
        totalDuration: number;
        totalSessions: number;
      }[];
    }>
  >({
    queryKey: ["/api/coach/session/stats"],
    enabled: !!user && (user?.userType === "coach" || user?.isAdmin),
  });

  const coachSessionsStats = coachSessionsStatsResponse?.data || null;
  console.log("coachSessionsStats", coachSessionsStats);
  return (
    <div className="space-y-6">
      {/* Enhanced Welcome card with the specified color theme */}
      <Card className="border shadow-sm bg-gradient-to-r from-[#fa6793]/15 to-[#04aac4]/5">
        <CardContent className="pt-6 pb-6">
          <div className="flex flex-col md:flex-row md:items-center gap-4">
            <Avatar className="h-16 w-16 border-2 border-[#fa6793]/30">
              <AvatarImage
                src={coachProfile?.profileImage || ""}
                alt={coachProfile?.name}
              />
              <AvatarFallback className="bg-[#fa6793]/20 text-[#fa6793] text-xl">
                {coachProfile?.name?.charAt(0)}
              </AvatarFallback>
            </Avatar>
            <div>
              <h2 className="text-2xl font-bold text-[#fa6793]">
                Welcome, {coachProfile?.name}
              </h2>
              <p className="text-muted-foreground">
                Here's an overview of your coaching activities
              </p>
              <div className="flex items-center mt-2 gap-2">
                <Badge
                  variant="outline"
                  className="bg-[#04aac4]/10 text-[#04aac4] border-[#04aac4]/30"
                >
                  <Clock className="h-3 w-3 mr-1" /> Coach
                </Badge>
                {coachProfile?.expertiseAreas &&
                  coachProfile.expertiseAreas.length > 0 && (
                    <Badge
                      variant="outline"
                      className="bg-[#fa6793]/10 text-[#fa6793] border-[#fa6793]/30"
                    >
                      {coachProfile.expertiseAreas[0]}
                    </Badge>
                  )}
              </div>
            </div>
            <div className="ml-auto mt-4 md:mt-0 hidden md:block">
              {/* <Button
                variant="outline"
                className="bg-white border-[#04aac4]/30 text-[#04aac4] hover:bg-[#04aac4]/5"
                onClick={() => setActiveTab("availability")}
              >
                <Clock className="h-4 w-4 mr-2" />
                Manage Availability
              </Button> */}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border shadow-sm">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg flex items-center">
            <Zap className="h-5 w-5 mr-2 text-[#04aac4]" />
            Quick Actions
          </CardTitle>
        </CardHeader>

        <CardContent>
          <div className="grid grid-cols-1 gap-4">
            <InviteLearner coachProfile={coachProfile} />
            <RecommendationInvite coachProfile={coachProfile} />

            <Card
              className="border-[#04aac4]/10 hover:border-[#04aac4]/30 transition-colors cursor-pointer bg-gradient-to-br from-white to-[#04aac4]/5"
              onClick={() => setActiveTab("availability")}
            >
              <CardContent className="p-4 flex items-center">
                <div className="h-12 w-12 rounded-full bg-[#04aac4]/10 flex items-center justify-center mr-4">
                  <CalendarClock className="h-6 w-6 text-[#04aac4]" />
                </div>
                <div>
                  <h3 className="font-medium mb-1">Manage Availability</h3>
                  <p className="text-sm text-muted-foreground">
                    Update your coaching slots
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card
              className="border-[#fa6793]/10 hover:border-[#fa6793]/30 transition-colors cursor-pointer bg-gradient-to-br from-white to-[#fa6793]/5"
              onClick={() => setActiveTab("sessions")}
            >
              <CardContent className="p-4 flex items-center">
                <div className="h-12 w-12 rounded-full bg-[#fa6793]/10 flex items-center justify-center mr-4">
                  <CalendarIcon className="h-6 w-6 text-[#fa6793]" />
                </div>
                <div>
                  <h3 className="font-medium mb-1">View Sessions</h3>
                  <p className="text-sm text-muted-foreground">
                    Manage upcoming sessions
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card
              className="border-[#fa6793]/10 hover:border-[#fa6793]/30 transition-colors cursor-pointer bg-gradient-to-br from-white to-[#fa6793]/5"
              onClick={() => setActiveTab("notes")}
            >
              <CardContent className="p-4 flex items-center">
                <div className="h-12 w-12 rounded-full bg-[#fa6793]/10 flex items-center justify-center mr-4">
                  <FileText className="h-6 w-6 text-[#fa6793]" />
                </div>
                <div>
                  <h3 className="font-medium mb-1">Notes & Actions</h3>
                  <p className="text-sm text-muted-foreground">
                    Review session notes
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </CardContent>
      </Card>
      {/* Enhanced Coach Stats Card with theme colors */}
      {coachSessionsStats && (
        <>
          <Card className="border shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg flex items-center">
                <BarChart2 className="h-5 w-5 mr-2 text-[#04aac4]" />
                Coaching Stats
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-2">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-[#04aac4]/10 p-4 rounded-lg border border-[#04aac4]/20 hover:shadow-sm transition-shadow">
                  <h3 className="text-sm font-medium text-[#04aac4] flex items-center">
                    <CalendarDays className="h-4 w-4 mr-2" />
                    Total Sessions
                  </h3>
                  <p className="text-3xl font-bold text-[#04aac4] mt-2">
                    {/* {coachSessionsStats?.totalSessions || 0} */}
                    {coachSessions?.length || 0}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    All time sessions
                  </p>
                </div>
                <div className="bg-[#fa6793]/10 p-4 rounded-lg border border-[#fa6793]/20 hover:shadow-sm transition-shadow">
                  <h3 className="text-sm font-medium text-[#fa6793] flex items-center">
                    <CalendarClock className="h-4 w-4 mr-2" />
                    Upcoming Sessions
                  </h3>
                  <p className="text-3xl font-bold text-[#fa6793] mt-2">
                    {/* {coachSessionsStats?.upcomingSessions || 0} */}
                    {coachSessions?.filter(
                      (s) =>
                        new Date(s.scheduledAt) > new Date() &&
                        s.status !== "cancelled",
                    ).length || 0}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Scheduled upcoming sessions
                  </p>
                </div>
                <div className="bg-[#ff97a6]/15 p-4 rounded-lg border border-[#ff97a6]/30 hover:shadow-sm transition-shadow">
                  <h3 className="text-sm font-medium text-[#04aac4] flex items-center">
                    <Star className="h-4 w-4 mr-2" />
                    Average Rating
                  </h3>
                  <div className="flex items-center mt-2">
                    {isLoading ? (
                      <div>
                        <LoadingSpinner size="sm" />
                      </div>
                    ) : data?.data?.rating === null ? (
                      <>
                        <p className="text-xs text-center text-muted-foreground">
                          No rating yet
                        </p>
                      </>
                    ) : (
                      <>
                        <span className="text-3xl font-bold text-[#04aac4] mr-1">
                          {data?.data?.rating}
                        </span>
                        <div className="flex">
                          {/* {[1, 2, 3, 4, 5].map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-[#04aac4] text-[#04aac4]" />
                  ))} */}
                          <StarRating rating={data?.data?.rating || 4.6} />
                        </div>
                      </>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Based on learner feedback
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </>
      )}
      {isFeatureLive() && (
        <ActiveLearners
          isLoading={statsLoading}
          users={coachSessionsStats?.users}
        />
      )}
      {/* Grid layout for side-by-side cards */}
      {/* <div className="grid grid-cols-1 md:grid-cols-2 gap-6"> */}
      <div className="">
        {/* Enhanced Upcoming sessions preview with theme colors */}
        <Card className="border shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center">
              <Calendar className="h-5 w-5 mr-2 text-[#04aac4]" />
              Upcoming Sessions
            </CardTitle>
            <CardDescription>Your next coaching sessions</CardDescription>
          </CardHeader>
          <CardContent>
            {coachSessions
              ?.filter(
                (session) =>
                  new Date(session.scheduledAt) > new Date() &&
                  session.status !== "cancelled",
              )
              .slice(0, 2)
              .map((session) => {
                // Calculate if meeting is available to join (15 min before to 30 min after session end)
                const sessionDate = new Date(session.scheduledAt);
                const now = new Date();
                const meetingStartWindow = new Date(sessionDate);
                meetingStartWindow.setMinutes(
                  meetingStartWindow.getMinutes() - 15,
                );

                const meetingEndWindow = new Date(sessionDate);
                meetingEndWindow.setMinutes(
                  meetingEndWindow.getMinutes() + session.duration + 30,
                );

                const canJoinMeeting =
                  now >= meetingStartWindow &&
                  now <= meetingEndWindow &&
                  session.status === "scheduled";

                // Create a fallback meeting URL for Jitsi meetings if no URL is provided
                const effectiveMeetingUrl =
                  session.meetingUrl ||
                  (session.meetingType === "jitsi"
                    ? `https://meet.jit.si/a3cend-coaching-${session.id}`
                    : undefined);

                return (
                  <div
                    key={session.id}
                    className="flex flex-col gap-3 py-3 border-b last:border-0"
                  >
                    <div className="flex items-start gap-3">
                      <div className="bg-[#04aac4]/10 p-2 rounded-full">
                        <CalendarIcon className="h-5 w-5 text-[#04aac4]" />
                      </div>
                      <div className="flex-1">
                        <h4 className="font-medium">{session.topic}</h4>
                        <p className="text-sm text-muted-foreground">
                          {new Date(session.scheduledAt).toLocaleDateString()} •{" "}
                          {new Date(session.scheduledAt).toLocaleTimeString(
                            [],
                            { hour: "2-digit", minute: "2-digit" },
                          )}
                        </p>
                        <p className="text-sm mt-1">
                          With: {session.user?.displayName || "Unknown Learner"}
                        </p>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        className="border-[#04aac4]/30 text-[#04aac4] hover:bg-[#04aac4]/5"
                        asChild
                      >
                        <Link to={`/coaching/sessions/${session.id}`}>
                          View
                        </Link>
                      </Button>
                    </div>

                    {/* Join meeting button - simplified for side layout */}
                    {effectiveMeetingUrl && canJoinMeeting && (
                      <div className="mt-1 ml-10">
                        <Button
                          className="bg-[#fa6793] hover:bg-[#fa6793]"
                          size="sm"
                          asChild
                        >
                          <a
                            href={effectiveMeetingUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <Video className="h-4 w-4 mr-2" />
                            Join Meeting Now
                          </a>
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })}

            {(!coachSessions ||
              coachSessions.filter(
                (session) =>
                  new Date(session.scheduledAt) > new Date() &&
                  session.status !== "cancelled",
              ).length === 0) && (
              <div className="text-center py-6">
                <CalendarIcon className="h-10 w-10 text-muted-foreground/60 mx-auto mb-3" />
                <p className="text-muted-foreground">No upcoming sessions</p>
              </div>
            )}

            {coachSessions &&
              coachSessions.filter(
                (session) =>
                  new Date(session.scheduledAt) > new Date() &&
                  session.status !== "cancelled",
              ).length > 2 && (
                <div className="flex justify-center mt-4">
                  <Button
                    variant="link"
                    className="text-[#04aac4] hover:text-[#04aac4]/80"
                    onClick={() => setActiveTab("sessions")}
                  >
                    View All
                  </Button>
                </div>
              )}
          </CardContent>
        </Card>
        {/* Your Development Journey */}
        {/* Enhanced quick actions with theme colors */}
      </div>
    </div>
  );
};

// Sessions Tab Component
const SessionsTab: React.FC<{
  coachSessions: CoachingSession[] | null;
  formatDate: (dateString: string) => string;
  coachProfile: CoachProfile | null;
}> = ({ coachSessions, formatDate, coachProfile }) => {
  const [timeFilter, setTimeFilter] = useState<"upcoming" | "past" | "all">(
    "upcoming",
  );
  const [statusFilter, setStatusFilter] = useState<
    "all" | "confirmed" | "cancelled"
  >("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [viewMode, setViewMode] = useState<"calendar" | "list">("calendar");
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(
    new Date(),
  );
  const [selectedMonth, setSelectedMonth] = useState<Date>(new Date());

  // Transform sessions and availability slots into event objects for the calendar
  const createCalendarEvents = () => {
    const events: {
      date: Date;
      title: string;
      type: "session" | "availability";
      status: string;
      sessionId?: number;
      startTime: string;
      endTime: string;
      learnerName?: string;
      learnerImage?: string;
    }[] = [];

    // Add coaching sessions to events
    if (coachSessions) {
      coachSessions.forEach((session) => {
        const sessionDate = new Date(session.scheduledAt);
        // Only include sessions in the filter criteria
        const isPast = sessionDate < new Date();

        if (
          (timeFilter === "upcoming" && !isPast) ||
          (timeFilter === "past" && isPast) ||
          timeFilter === "all"
        ) {
          // Apply the same cancelled session filtering as in the list view
          let includeBasedOnStatus = false;

          if (statusFilter === "cancelled") {
            // Only show cancelled sessions when specifically selected
            includeBasedOnStatus = session.status === "cancelled";
          } else if (statusFilter === "confirmed") {
            // When 'confirmed' is selected, don't show cancelled sessions
            includeBasedOnStatus = session.status !== "cancelled";
          } else {
            // When 'all' is selected in the dropdown, we still don't show cancelled sessions by default
            includeBasedOnStatus = session.status !== "cancelled";
          }

          if (includeBasedOnStatus) {
            // Build the title, including search term filtering
            const title = session.topic;
            const learnerName = session.user?.displayName || "Unknown Learner";

            if (
              searchTerm &&
              !title.toLowerCase().includes(searchTerm.toLowerCase()) &&
              !learnerName.toLowerCase().includes(searchTerm.toLowerCase())
            ) {
              return; // Skip this session if search term doesn't match
            }

            // Extract hours and minutes from the scheduled time
            const hours = sessionDate.getHours();
            const minutes = sessionDate.getMinutes();
            const startTime = `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}`;

            // Calculate end time based on duration
            const endDate = new Date(sessionDate);
            endDate.setMinutes(endDate.getMinutes() + session.duration);
            const endHours = endDate.getHours();
            const endMinutes = endDate.getMinutes();
            const endTime = `${endHours.toString().padStart(2, "0")}:${endMinutes.toString().padStart(2, "0")}`;

            events.push({
              date: sessionDate,
              title: session.topic,
              type: "session",
              status: session.status,
              sessionId: session.id,
              startTime,
              endTime,
              learnerName,
              learnerImage: session.user?.profileImage,
            });
          }
        }
      });
    }

    // Add availability slots to events if they exist
    if (
      coachProfile?.availability?.availabilitySlots &&
      timeFilter !== "past"
    ) {
      coachProfile.availability.availabilitySlots.forEach((slot) => {
        if (slot.status === "available") {
          const [year, month, day] = slot.date.split("-").map(Number);
          const slotDate = new Date(year, month - 1, day);

          // Make sure the slot is in the future since we don't want past availability slots
          const today = new Date();
          today.setHours(0, 0, 0, 0);

          if (slotDate >= today) {
            events.push({
              date: slotDate,
              title: "Available",
              type: "availability",
              status: "available",
              startTime: slot.startTime,
              endTime: slot.endTime,
            });
          }
        }
      });
    }

    return events;
  };

  const calendarEvents = createCalendarEvents();

  // Helper function to get a consistent date string format
  const getDateStr = (date: Date): string => {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  };

  // Group events by date for the calendar view
  const eventsByDate = calendarEvents.reduce(
    (acc, event) => {
      const dateStr = getDateStr(event.date);
      if (!acc[dateStr]) {
        acc[dateStr] = [];
      }
      acc[dateStr].push(event);
      return acc;
    },
    {} as Record<string, typeof calendarEvents>,
  );

  // Get sessions for the selected date
  const getSessionsForDate = (date: Date | undefined) => {
    if (!date) return [];

    const dateStr = getDateStr(date);
    return eventsByDate[dateStr] || [];
  };

  const selectedDateEvents = getSessionsForDate(selectedDate);

  // Filter sessions as before for the list view
  const filteredSessions = coachSessions
    ?.filter((session) => {
      // Filter by time
      const sessionDate = new Date(session.scheduledAt);
      const now = new Date();

      if (timeFilter === "upcoming" && sessionDate < now) return false;
      if (timeFilter === "past" && sessionDate >= now) return false;

      // Filter by status - By default don't show cancelled sessions unless explicitly selected
      if (statusFilter === "cancelled") {
        // Only show cancelled sessions when specifically selected
        if (session.status !== "cancelled") return false;
      } else if (statusFilter === "confirmed") {
        // When 'confirmed' is selected, don't show cancelled sessions
        if (session.status === "cancelled") return false;
      } else {
        // When 'all' is selected in the dropdown, we still don't show cancelled sessions by default
        // Only show non-cancelled sessions unless user specifically selects to see cancelled ones
        if (session.status === "cancelled") return false;
      }

      // Filter by search term (topic or learner name)
      if (searchTerm) {
        const searchLower = searchTerm.toLowerCase();
        const learnerName = session.learner?.name || session.learnerName || "";
        const matchesTopic = session.topic.toLowerCase().includes(searchLower);
        const matchesLearner = learnerName.toLowerCase().includes(searchLower);

        if (!matchesTopic && !matchesLearner) {
          return false;
        }
      }

      return true;
    })
    .sort((a, b) => {
      if (timeFilter === "upcoming" || timeFilter === "all") {
        return (
          new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime()
        );
      } else {
        return (
          new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime()
        );
      }
    });

  // Function to render calendar day cells with event indicators
  const renderDayContents = (day: Date) => {
    // Use UTC methods to avoid timezone issues when getting date string
    const dateStr = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
    const dayEvents = eventsByDate[dateStr] || [];

    // Check if there are any events on this day
    const hasEvents = dayEvents.length > 0;

    // Count session and availability events
    const sessionCount = dayEvents.filter((e) => e.type === "session").length;
    const availabilityCount = dayEvents.filter(
      (e) => e.type === "availability",
    ).length;

    return (
      <div className="h-full w-full">
        <div>{day.getDate()}</div>
        {hasEvents && (
          <div className="flex gap-1 mt-1">
            {sessionCount > 0 && (
              <div
                className="h-1.5 w-1.5 rounded-full bg-primary"
                title={`${sessionCount} session(s)`}
              />
            )}
            {availabilityCount > 0 && (
              <div
                className="h-1.5 w-1.5 rounded-full bg-green-500"
                title={`${availabilityCount} available slot(s)`}
              />
            )}
          </div>
        )}
      </div>
    );
  };

  // Render a session card for both calendar and list views
  const renderSessionCard = (session: CoachingSession) => {
    const sessionDate = new Date(session.scheduledAt);
    const isPast = sessionDate < new Date();
    const isCancelled = session.status === "cancelled";

    // For sessions that will appear in the top section
    const now = new Date();
    const meetingStartWindow = new Date(sessionDate);
    meetingStartWindow.setMinutes(meetingStartWindow.getMinutes() - 15);

    const meetingEndWindow = new Date(sessionDate);
    meetingEndWindow.setMinutes(
      meetingEndWindow.getMinutes() + session.duration + 30,
    );

    const canJoinMeeting =
      now >= meetingStartWindow &&
      now <= meetingEndWindow &&
      session.status === "scheduled";

    // Always use the internal meeting URL for consistency
    const internalMeetingUrl = `/coaching/sessions/${session.id}/meeting`;

    // Always use the internal embedded JaaS meeting page
    const effectiveMeetingUrl = internalMeetingUrl;

    return (
      <div
        key={session.id}
        className={cn(
          "border rounded-lg p-4 transition-all hover:border-primary/50",
          isCancelled
            ? "border-red-200 bg-red-50/50"
            : isPast
              ? "border-gray-200"
              : "border-primary/20 bg-primary/5",
        )}
      >
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2">
              <h4 className="font-medium">{session.topic}</h4>
              {isCancelled && <Badge variant="destructive">Cancelled</Badge>}
              {!isCancelled && isPast && (
                <Badge variant="outline">Completed</Badge>
              )}
              {!isCancelled && !isPast && (
                <Badge
                  variant="outline"
                  className="bg-green-50 text-green-700 border-green-200"
                >
                  Upcoming
                </Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              {formatDate(session.scheduledAt)} • {session.duration} min
            </p>
          </div>

          <Link to={`/coaching/sessions/${session.id}`}>
            <Button variant="ghost" size="sm">
              <Eye className="h-4 w-4 mr-1" />
              Details
            </Button>
          </Link>
        </div>

        <div className="mt-3 pt-3 border-t flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Avatar className="h-6 w-6">
              <AvatarImage
                src={session.learner?.profileImage || ""}
                alt={session.learner?.name || session.learnerName || "Learner"}
              />
              <AvatarFallback>
                {session.learner?.name
                  ? session.learner.name.charAt(0)
                  : session.learnerName
                    ? session.learnerName.charAt(0)
                    : "L"}
              </AvatarFallback>
            </Avatar>
            <span className="text-sm">
              {session.learner?.displayName ||
                session.user?.displayName ||
                session.learnerName ||
                "Unknown Learner"}
            </span>
          </div>

          {!isPast && !isCancelled && canJoinMeeting && (
            <Button size="sm" variant="default" asChild>
              <Link to={effectiveMeetingUrl}>
                <span className="flex items-center gap-1">
                  <Video className="h-4 w-4 mr-1" />
                  Join Session
                </span>
              </Link>
            </Button>
          )}
        </div>
      </div>
    );
  };

  // Render event card for calendar day view (includes both sessions and availability slots)
  const renderEventCard = (event: (typeof calendarEvents)[0]) => {
    if (event.type === "session") {
      // Find the matching session
      const session = coachSessions?.find((s) => s.id === event.sessionId);
      if (session) {
        return (
          <div key={`session-${event.sessionId}`} className="mb-2">
            {renderSessionCard(session)}
          </div>
        );
      }
      return null;
    } else {
      // Render availability slot
      return (
        <div
          key={`avail-${event.date.toISOString()}-${event.startTime}`}
          className="border rounded-lg p-4 mb-2 bg-green-50 border-green-200"
        >
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-2">
                <h4 className="font-medium">Available Slot</h4>
                <Badge
                  variant="outline"
                  className="bg-green-100 text-green-700 border-green-300"
                >
                  Available
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground mt-1">
                {format(event.date, "E, MMM d")} • {event.startTime} -{" "}
                {event.endTime}
              </p>
            </div>
          </div>
        </div>
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-md shadow-sm border">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <h2 className="text-xl font-bold">Coaching Sessions</h2>

          <div className="flex flex-col sm:flex-row items-center gap-3">
            <div className="flex items-center gap-2">
              {/* Add a view toggle for calendar/list */}
              <div className="flex rounded-md overflow-hidden border">
                <Button
                  variant={viewMode === "calendar" ? "default" : "outline"}
                  size="sm"
                  className="rounded-none rounded-l-md"
                  onClick={() => setViewMode("calendar")}
                >
                  <CalendarDays className="h-4 w-4 mr-1.5" />
                  Calendar
                </Button>
                <Button
                  variant={viewMode === "list" ? "default" : "outline"}
                  size="sm"
                  className="rounded-none rounded-r-md"
                  onClick={() => setViewMode("list")}
                >
                  <List className="h-4 w-4 mr-1.5" />
                  List
                </Button>
              </div>

              <Select
                value={timeFilter}
                onValueChange={(value) => setTimeFilter(value as any)}
              >
                <SelectTrigger className="w-[130px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="upcoming">Upcoming</SelectItem>
                  <SelectItem value="past">Past</SelectItem>
                  <SelectItem value="all">All Sessions</SelectItem>
                </SelectContent>
              </Select>

              <Select
                value={statusFilter}
                onValueChange={(value) => setStatusFilter(value as any)}
              >
                <SelectTrigger className="w-[130px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="confirmed">Confirmed</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="relative w-full sm:w-auto">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search sessions..."
                className="pl-8 w-full sm:w-[200px]"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              {searchTerm && (
                <X
                  className="absolute right-2 top-2.5 h-4 w-4 text-muted-foreground cursor-pointer hover:text-foreground"
                  onClick={() => setSearchTerm("")}
                />
              )}
            </div>
          </div>
        </div>

        {viewMode === "calendar" ? (
          <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
            <div className="md:col-span-3">
              <CalendarComponent
                mode="single"
                selected={selectedDate}
                onSelect={setSelectedDate}
                className="rounded-md border"
                month={selectedMonth}
                onMonthChange={setSelectedMonth}
                modifiers={{
                  hasEvents: (date) => {
                    const dateStr = getDateStr(date);
                    return !!eventsByDate[dateStr];
                  },
                }}
                modifiersClassNames={{
                  hasEvents: "font-medium text-primary",
                }}
                components={{
                  Day: (props) => {
                    const { date, displayMonth } = props;
                    const isSelected =
                      selectedDate &&
                      date.getDate() === selectedDate.getDate() &&
                      date.getMonth() === selectedDate.getMonth() &&
                      date.getFullYear() === selectedDate.getFullYear();

                    return (
                      <div
                        onClick={() => setSelectedDate(date)}
                        className={cn(
                          "h-9 w-9 p-0 font-normal text-center cursor-pointer rounded-md relative",
                          isSelected
                            ? "bg-primary text-primary-foreground"
                            : "hover:bg-accent",
                          date.getMonth() !== displayMonth.getMonth() &&
                            "text-muted-foreground opacity-50",
                        )}
                      >
                        {renderDayContents(date)}
                      </div>
                    );
                  },
                }}
              />

              <div className="mt-4 flex gap-4 text-sm">
                <div className="flex items-center">
                  <div className="h-3 w-3 rounded-full bg-primary mr-2" />
                  <span>Coaching Sessions</span>
                </div>
                <div className="flex items-center">
                  <div className="h-3 w-3 rounded-full bg-green-500 mr-2" />
                  <span>Available Slots</span>
                </div>
              </div>
            </div>

            <div className="border rounded-md p-4 md:col-span-2">
              {selectedDate ? (
                <>
                  <h3 className="font-bold text-md mb-4">
                    {format(selectedDate, "EEEE, MMMM d, yyyy")}
                  </h3>

                  {selectedDateEvents.length > 0 ? (
                    <div className="space-y-3">
                      {selectedDateEvents.map((event) =>
                        renderEventCard(event),
                      )}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <CalendarClock className="h-12 w-12 text-muted-foreground/60 mx-auto mb-3" />
                      <h4 className="font-medium mb-1">
                        No sessions on this day
                      </h4>
                      <p className="text-sm text-muted-foreground">
                        Select another day or add availability slots
                      </p>
                    </div>
                  )}
                </>
              ) : (
                <div className="text-center py-8">
                  <Calendar className="h-12 w-12 text-muted-foreground/60 mx-auto mb-3" />
                  <h4 className="font-medium mb-1">Select a date</h4>
                  <p className="text-sm text-muted-foreground">
                    Choose a date to view sessions and availability
                  </p>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredSessions && filteredSessions.length > 0 ? (
              filteredSessions.map((session) => (
                <CoachingSessionCard
                  key={session.id}
                  session={{
                    id:
                      typeof session.id === "number"
                        ? session.id
                        : Number(session.id), // Make sure ID is number
                    topic: session.topic,
                    scheduledAt: session.scheduledAt,
                    duration: session.duration,
                    status: session.status,
                    notes: session.notes === null ? undefined : session.notes,
                    // Always use internal meeting URL format for consistency across the application
                    meetingUrl: `/coaching/sessions/${session.id}/meeting`,
                    meetingNeedsUpdate: session.meetingNeedsUpdate,
                    meetingType: session.meetingType || "jitsi",
                    userId: session.userId,
                    coachId: session.coachId,
                    user: session.user
                      ? {
                          id: session.user.id,
                          displayName:
                            session.user.displayName || "Unknown Learner",
                          // Only add these properties if they exist in the data model
                          ...(session.user.email && {
                            email: session.user.email,
                          }),
                          profileImage: session.user.profileImage,
                        }
                      : {
                          id: session.userId,
                          displayName: session.learnerName || "Unknown Learner",
                          // Remove references to non-existent properties
                        },
                    coach: {
                      id: coachProfile?.id || 0,
                      name: coachProfile?.name || "",
                      userId: coachProfile?.userId || 0,
                      profileImage: coachProfile?.profileImage || undefined,
                    },
                  }}
                  isCoach={true}
                  showJoin={true}
                />
              ))
            ) : (
              <div className="text-center py-12">
                <SearchX className="h-12 w-12 text-muted-foreground/60 mx-auto mb-3" />
                <h3 className="text-lg font-medium mb-1">No sessions found</h3>
                <p className="text-muted-foreground">
                  {searchTerm
                    ? "Try adjusting your search or filters"
                    : timeFilter === "upcoming"
                      ? "You have no upcoming coaching sessions"
                      : "No past sessions found"}
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

// Notes Tab Component
const NotesTab: React.FC<{
  sessionNotes: SessionNote[] | null;
  toggleActionCompleteMutation: any;
  assignedLearners?: any[];
}> = ({
  sessionNotes,
  toggleActionCompleteMutation,
  assignedLearners = [],
}) => {
  const [filter, setFilter] = useState<"all" | "actions" | "notes">("all");
  const [search, setSearch] = useState("");
  const [selectedLearner, setSelectedLearner] = useState<string>("all");
  const [selectedTab, setSelectedTab] = useState("pending");
  const navigate = useNavigate();

  // Helper function to determine if a date is within 7 days
  const isDateSoon = (date: Date): boolean => {
    const today = new Date();
    const nextWeek = new Date(today);
    nextWeek.setDate(today.getDate() + 7);
    return date > today && date < nextWeek;
  };

  // Helper function to get initials from a name
  const getInitials = (name: string): string => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase();
  };

  // Group notes by learner and status
  const getNotesByLearnerAndSession = () => {
    console.log(
      "Creating notes mapping - session notes count:",
      sessionNotes?.length || 0,
    );
    console.log(
      "Creating notes mapping - assigned learners count:",
      assignedLearners?.length || 0,
    );

    if (!sessionNotes) {
      console.log("No session notes available");
      return { notesByLearner: {}, sessionToLearner: {} };
    }

    // Create a map of session IDs to learner IDs
    const sessionToLearner: Record<
      string,
      {
        id: number;
        name: string;
        displayName?: string;
        email?: string;
        profileImage?: string;
      }
    > = {};

    // Populate the session-to-learner map from notes and assigned learners
    for (const note of sessionNotes) {
      if (
        note.session &&
        note.session.id &&
        !sessionToLearner[note.session.id]
      ) {
        // Try to find the session in the coach's sessions to get learner info
        const session = sessionNotes.find(
          (n) => n.session?.id === note.session?.id,
        );
        if (session && session.learner) {
          // Create a learner object with the required properties
          sessionToLearner[note.session.id] = {
            id: session.learner.id,
            name: session.learner.displayName || "Unknown Learner",
            displayName: session.learner.displayName || "Unknown Learner",
            email: session.learner.email,
            profileImage: session.learner.profileImage,
          };
          console.log(
            `Mapped session ${note.session.id} to learner ID ${session.learner.id}`,
          );
        } else {
          console.log(`No learner found for session ${note.session.id}`);
        }
      }
    }

    // Also use assigned learners to enhance our data
    if (assignedLearners && assignedLearners.length > 0) {
      // Add any missing learner info
      for (const assignedLearner of assignedLearners) {
        if (assignedLearner.learner) {
          // Find sessions associated with this learner
          const sessions = sessionNotes?.filter(
            (note) =>
              note.session &&
              note.learner &&
              note.learner.id === assignedLearner.learner.id,
          );

          for (const session of sessions || []) {
            if (session.session && session.session.id) {
              sessionToLearner[session.session.id] = {
                id: assignedLearner.learner.id,
                name:
                  assignedLearner.learner.displayName ||
                  `Learner ${assignedLearner.learner.id}`,
                email: assignedLearner.learner.email,
                profileImage: assignedLearner.learner.profileImage,
              };
            }
          }
        }
      }
    }

    // Group notes by learner
    const notesByLearner: Record<string, SessionNote[]> = {};

    for (const note of sessionNotes) {
      if (!note.session) continue;

      let learnerId = "unknown";
      if (note.learner && note.learner.id) {
        learnerId = note.learner.id.toString();
      } else if (note.session.id && sessionToLearner[note.session.id]) {
        learnerId = sessionToLearner[note.session.id].id.toString();
      }

      if (!notesByLearner[learnerId]) {
        notesByLearner[learnerId] = [];
      }

      notesByLearner[learnerId].push(note);
    }

    return { notesByLearner, sessionToLearner };
  };

  // Define explicit type interfaces to avoid errors
  type LearnerInfo = {
    id: number;
    name: string; // Keep for backward compatibility with existing code
    displayName: string; // Primary name field that should be used
    email?: string;
    profileImage?: string;
  };

  // Initialize with empty objects to ensure they are never undefined
  const result = getNotesByLearnerAndSession();
  const notesByLearner: Record<string, SessionNote[]> =
    result.notesByLearner || {};
  const sessionToLearner: Record<string, LearnerInfo> =
    result.sessionToLearner || {};

  // Create a list of assigned learner IDs - make sure to properly extract them
  const assignedLearnerIds =
    assignedLearners
      ?.filter((assignment) => assignment.learner && assignment.learner.id)
      .map((assignment) => assignment.learner!.id) || [];

  // Log the learner IDs for debugging
  console.log("Assigned learner IDs:", assignedLearnerIds);
  console.log("Session to learner mapping:", sessionToLearner);
  console.log("Session notes count:", sessionNotes?.length || 0);

  // Initialize filteredNotes before using it
  const filteredNotes: SessionNote[] = (sessionNotes || []).filter((note) => {
    // If there's a direct learner association
    if (note.learner && note.learner.id) {
      return assignedLearnerIds.includes(note.learner.id);
    }

    // If there's an indirect learner association through the session
    if (note.session && note.session.id && sessionToLearner[note.session.id]) {
      return assignedLearnerIds.includes(sessionToLearner[note.session.id].id);
    }

    return false;
  });

  // Get a list of learners with notes
  const learnersWithNotes = Object.keys(notesByLearner).map((learnerId) => {
    const learnerNotes = notesByLearner[learnerId] || [];
    const learnerSession = learnerNotes[0]?.session;
    const sessionId = learnerSession?.id;

    const learnerInfo =
      sessionId && sessionToLearner[sessionId]
        ? sessionToLearner[sessionId]
        : null;

    const pendingActions = learnerNotes.filter(
      (note) => note.isAction && !note.actionCompleted,
    );

    const completedActions = learnerNotes.filter(
      (note) => note.isAction && note.actionCompleted,
    );

    return {
      id: learnerId,
      name: learnerInfo?.name || `Learner ${learnerId}`,
      email: learnerInfo?.email || undefined,
      profileImage: learnerInfo?.profileImage,
      pendingActionCount: pendingActions.length,
      completedActionCount: completedActions.length,
      totalNotes: learnerNotes.length,
    };
  });

  // Filter for all action items from filtered notes
  const allActionItems = filteredNotes.filter(
    (note) => note.isAction || note.noteType === "action_item",
  );

  // Filter action items by completion status
  const pendingActions = allActionItems.filter(
    (action) => !action.actionCompleted,
  );
  const completedActions = allActionItems.filter(
    (action) => action.actionCompleted,
  );

  // Log additional debugging info
  if (selectedLearner !== "all") {
    console.log("Debugging selected learner:", selectedLearner);
    console.log("Total action items before filtering:", allActionItems.length);
    console.log(
      "Session to learner mapping:",
      Object.keys(sessionToLearner).map((sessionId) => ({
        sessionId,
        learnerId: sessionToLearner[sessionId]?.id,
      })),
    );
  }

  // Filter by learner if one is selected
  const filteredActionItems = allActionItems.filter((action) => {
    if (selectedLearner === "all") return true;

    // Check if the action has a direct learner association
    if (action.learner && action.learner.id) {
      return action.learner.id.toString() === selectedLearner;
    }

    // Check if the action has a session with a learner
    const sessionId = action.session?.id;
    if (sessionId && sessionToLearner[sessionId]) {
      return sessionToLearner[sessionId].id.toString() === selectedLearner;
    }

    return false;
  });

  console.log("allActionItems", allActionItems, { selectedLearner });

  // Apply additional filters for pending/completed status
  const displayedActionItems = filteredActionItems
    .filter((action) => {
      if (selectedTab === "pending") return !action.actionCompleted;
      if (selectedTab === "completed") return action.actionCompleted;
      return true;
    })
    .sort((a, b) => {
      // Sort by due date for pending actions (closest first)
      if (selectedTab === "pending" && a.actionDueDate && b.actionDueDate) {
        return (
          new Date(a.actionDueDate).getTime() -
          new Date(b.actionDueDate).getTime()
        );
      }
      // Sort by timestamp for completed actions (most recent first)
      return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
    });

  // Handle toggling action completion status
  const handleToggleComplete = (id: number, completed: boolean) => {
    toggleActionCompleteMutation.mutate({ id, completed });
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg border shadow-sm">
        <div className="p-6 pb-3">
          <h2 className="text-xl font-bold mb-2">Notes & Action Items</h2>
          <p className="text-muted-foreground">
            View and manage notes and action items for your coaching sessions
          </p>
        </div>

        <Tabs
          defaultValue="pending"
          value={selectedTab}
          onValueChange={setSelectedTab}
          className="w-full"
        >
          <div className="px-6">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="pending">Pending Items</TabsTrigger>
              <TabsTrigger value="completed">Completed Items</TabsTrigger>
            </TabsList>
          </div>

          <div className="p-6 border-t mt-3">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
              <div className="flex items-center gap-2">
                <Select
                  value={selectedLearner}
                  onValueChange={setSelectedLearner}
                >
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Select Learner" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Learners</SelectItem>
                    {assignedLearners && assignedLearners.length > 0 ? (
                      assignedLearners.map(
                        (assignment) =>
                          assignment.learner && (
                            <SelectItem
                              key={assignment.learner.id}
                              value={assignment.learner.id.toString()}
                            >
                              {assignment.learner.displayName ||
                                assignment.learner.username ||
                                assignment.learner.email ||
                                `Learner ${assignment.learner.id}`}
                            </SelectItem>
                          ),
                      )
                    ) : (
                      <SelectItem value="none" disabled>
                        No learners assigned
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
              </div>

              <div className="relative w-full md:w-auto">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search notes..."
                  className="pl-8 w-full md:w-[250px]"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                {search && (
                  <X
                    className="absolute right-2 top-2.5 h-4 w-4 text-muted-foreground cursor-pointer hover:text-foreground"
                    onClick={() => setSearch("")}
                  />
                )}
              </div>
            </div>

            <TabsContent value="pending" className="mt-0">
              {displayedActionItems.length === 0 ? (
                <div className="text-center py-12">
                  <ClipboardListIcon className="h-12 w-12 text-muted-foreground/60 mx-auto mb-3" />
                  <h3 className="text-lg font-medium mb-1">
                    No pending action items
                  </h3>
                  <p className="text-muted-foreground mb-4">
                    {selectedLearner === "all"
                      ? "There are no pending action items for any of your learners"
                      : "This learner has no pending action items"}
                  </p>
                </div>
              ) : selectedLearner === "all" ? (
                // Group by learner when "All Learners" is selected
                <div className="space-y-8">
                  {/* Create accordion sections by learner */}
                  <Accordion type="multiple" className="w-full space-y-4">
                    {assignedLearners
                      .filter((assignment) => assignment.learner)
                      .map((assignment) => {
                        // Get actions for this learner
                        const learnerActions = displayedActionItems.filter(
                          (action) => {
                            if (
                              action.learner &&
                              action.learner.id === assignment.learner?.id
                            ) {
                              return true;
                            }
                            if (
                              action.session?.id &&
                              sessionToLearner[action.session.id]?.id ===
                                assignment.learner?.id
                            ) {
                              return true;
                            }
                            return false;
                          },
                        );

                        if (learnerActions.length === 0) return null;

                        return (
                          <AccordionItem
                            key={assignment.learner?.id}
                            value={assignment.learner?.id.toString()}
                            className="border rounded-lg p-2"
                          >
                            <AccordionTrigger className="px-4 py-2 hover:no-underline">
                              <div className="flex items-center gap-2">
                                <Avatar className="h-8 w-8">
                                  <AvatarImage
                                    src={
                                      assignment.learner?.profileImage ||
                                      undefined
                                    }
                                  />
                                  <AvatarFallback>
                                    {getInitials(
                                      assignment.learner?.displayName || "U",
                                    )}
                                  </AvatarFallback>
                                </Avatar>
                                <div>
                                  <div>
                                    {assignment.learner?.displayName ||
                                      assignment.learner?.username ||
                                      assignment.learner?.email ||
                                      `Learner ${assignment.learner?.id}`}
                                  </div>
                                  <div className="text-xs text-muted-foreground">
                                    {learnerActions.length} action items
                                  </div>
                                </div>
                              </div>
                            </AccordionTrigger>
                            <AccordionContent className="px-4 pt-2">
                              <div className="space-y-4">
                                <div className="flex justify-end">
                                  <AddActionNoteButton
                                    learnerId={assignment?.learner?.id}
                                  />
                                </div>

                                {learnerActions.map((action) => (
                                  <Card
                                    key={action.id}
                                    className="border-l-4 border-l-blue-500 cursor-pointer hover:bg-gray-50 transition-colors"
                                    onClick={() =>
                                      navigate(
                                        `/coaching/actions/${action.id}?tab=notes`,
                                      )
                                    }
                                  >
                                    <CardHeader className="pb-2">
                                      <div className="flex justify-between items-start">
                                        <div className="flex items-center">
                                          <Avatar className="h-8 w-8 mr-2">
                                            <AvatarImage
                                              src={
                                                action.author?.profileImage ||
                                                undefined
                                              }
                                            />
                                            <AvatarFallback>
                                              {getInitials(
                                                action.author?.displayName ||
                                                  "User",
                                              )}
                                            </AvatarFallback>
                                          </Avatar>
                                          <div>
                                            <div className="font-medium">
                                              {action.author?.displayName ||
                                                "User"}
                                            </div>
                                            <div className="text-xs text-muted-foreground">
                                              {format(
                                                new Date(action.timestamp),
                                                "MMM d, yyyy • h:mm a",
                                              )}
                                            </div>
                                          </div>
                                        </div>
                                        <div className="flex gap-2">
                                          <Badge
                                            variant="outline"
                                            className="bg-blue-50 text-blue-700 border-blue-200"
                                          >
                                            Pending
                                          </Badge>
                                        </div>
                                      </div>
                                    </CardHeader>
                                    <CardContent>
                                      <p className="whitespace-pre-wrap">
                                        {action.content}
                                      </p>

                                      {/* Date information */}
                                      <div className="mt-3 space-y-1">
                                        {action.actionDueDate && (
                                          <div className="text-sm flex items-center bg-blue-50 text-blue-700 rounded-md px-2 py-1 w-fit">
                                            <Calendar className="h-4 w-4 mr-1.5" />
                                            Due:{" "}
                                            {format(
                                              new Date(action.actionDueDate),
                                              "MMM d, yyyy",
                                            )}
                                          </div>
                                        )}
                                      </div>
                                    </CardContent>
                                    <CardFooter className="pt-0 pb-3 flex justify-between">
                                      <div className="text-xs text-muted-foreground flex items-center">
                                        <Link
                                          to={`/coaching/sessions/${action.sessionId}`}
                                          className="flex items-center hover:underline"
                                        >
                                          <Video className="h-3.5 w-3.5 mr-1" />
                                          {action.session?.topic ||
                                            `Session ${action.sessionId}`}
                                        </Link>
                                      </div>
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        className="bg-green-50 hover:bg-green-100 border-green-200 text-green-700 hover:text-green-700"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleToggleComplete(
                                            action.id,
                                            !action.actionCompleted,
                                          );
                                        }}
                                        disabled={
                                          toggleActionCompleteMutation.isPending
                                        }
                                      >
                                        <CheckCircle className="h-4 w-4 mr-1" />
                                        Mark Complete
                                      </Button>
                                    </CardFooter>
                                  </Card>
                                ))}
                              </div>
                            </AccordionContent>
                          </AccordionItem>
                        );
                      })}
                  </Accordion>
                </div>
              ) : (
                <div className="space-y-8">
                  {/* Due Soon */}
                  {displayedActionItems.filter(
                    (a) =>
                      a.actionDueDate && isDateSoon(new Date(a.actionDueDate)),
                  ).length > 0 && (
                    <>
                      <h3 className="text-md font-medium text-red-500 flex items-center">
                        <AlertCircle className="h-4 w-4 mr-2" />
                        Due Soon
                      </h3>
                      <div className="space-y-3">
                        {displayedActionItems
                          .filter(
                            (a) =>
                              a.actionDueDate &&
                              isDateSoon(new Date(a.actionDueDate)),
                          )
                          .map((action) => (
                            <Card
                              key={action.id}
                              className="border-l-4 border-l-red-500 cursor-pointer hover:bg-gray-50 transition-colors"
                              onClick={() =>
                                navigate(
                                  `/coaching/actions/${action.id}?tab=notes`,
                                )
                              }
                            >
                              <CardHeader className="pb-2">
                                <div className="flex justify-between items-start">
                                  <div className="flex items-center">
                                    <Avatar className="h-8 w-8 mr-2">
                                      <AvatarImage
                                        src={
                                          action.author?.profileImage ||
                                          undefined
                                        }
                                      />
                                      <AvatarFallback>
                                        {getInitials(
                                          action.author?.displayName || "User",
                                        )}
                                      </AvatarFallback>
                                    </Avatar>
                                    <div>
                                      <div className="font-medium">
                                        {action.author?.displayName || "User"}
                                      </div>
                                      <div className="text-xs text-muted-foreground">
                                        {format(
                                          new Date(action.timestamp),
                                          "MMM d, yyyy • h:mm a",
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                  <div className="flex gap-2">
                                    <Badge
                                      variant="outline"
                                      className="bg-red-50 text-red-700 border-red-200"
                                    >
                                      Due Soon
                                    </Badge>
                                  </div>
                                </div>
                              </CardHeader>
                              <CardContent>
                                <p className="whitespace-pre-wrap">
                                  {action.content}
                                </p>

                                {/* Session info for coach to know which learner this is for */}
                                {action.session && (
                                  <div className="mt-2 text-sm flex items-center gap-1 text-muted-foreground">
                                    <Video className="h-3.5 w-3.5 mr-1" />
                                    <span className="font-medium">
                                      Session:
                                    </span>
                                    {action.session.topic}

                                    {/* Show learner info if available */}
                                    {action.session.id &&
                                      sessionToLearner[action.session.id] && (
                                        <span className="ml-2 flex items-center">
                                          <User className="h-3.5 w-3.5 mr-1" />
                                          <span className="font-medium">
                                            Learner:
                                          </span>
                                          {
                                            sessionToLearner[action.session.id]
                                              .name
                                          }
                                        </span>
                                      )}
                                  </div>
                                )}

                                {/* Date information */}
                                <div className="mt-3 space-y-1">
                                  {action.actionDueDate && (
                                    <div className="text-sm flex items-center bg-red-50 text-red-700 rounded-md px-2 py-1 w-fit">
                                      <Calendar className="h-4 w-4 mr-1.5" />
                                      Due:{" "}
                                      {format(
                                        new Date(action.actionDueDate),
                                        "MMM d, yyyy",
                                      )}
                                    </div>
                                  )}

                                  {/* Resource link */}
                                  {action.resourceLink && (
                                    <div className="text-sm flex items-center text-muted-foreground">
                                      <ExternalLink className="h-4 w-4 mr-1.5" />
                                      <a
                                        href={action.resourceLink}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-primary hover:underline truncate max-w-[300px]"
                                      >
                                        {action.resourceLink}
                                      </a>
                                    </div>
                                  )}
                                </div>
                              </CardContent>
                              <CardFooter className="pt-0 pb-3 flex justify-between">
                                <div className="text-xs text-muted-foreground flex items-center">
                                  <Link
                                    to={`/coaching/sessions/${action.sessionId}`}
                                    className="flex items-center hover:underline"
                                  >
                                    <Video className="h-3.5 w-3.5 mr-1" />
                                    {action.session?.topic ||
                                      `Session ${action.sessionId}`}
                                  </Link>
                                </div>
                                <div className="flex items-center gap-2">
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="bg-green-50 hover:bg-green-100 border-green-200 text-green-700"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleToggleComplete(
                                        action.id,
                                        !action.actionCompleted,
                                      );
                                    }}
                                    disabled={
                                      toggleActionCompleteMutation.isPending
                                    }
                                  >
                                    <CheckCircle className="h-4 w-4 mr-1" />
                                    Mark Complete
                                  </Button>
                                  <Link
                                    to={`/coaching/sessions/${action.sessionId}`}
                                  >
                                    <Button size="sm" variant="outline">
                                      View Session
                                    </Button>
                                  </Link>
                                </div>
                              </CardFooter>
                            </Card>
                          ))}
                      </div>
                    </>
                  )}

                  {/* Upcoming/Regular */}
                  {displayedActionItems.filter(
                    (a) =>
                      !a.actionDueDate ||
                      !isDateSoon(new Date(a.actionDueDate)),
                  ).length > 0 && (
                    <>
                      <h3 className="text-md font-medium text-muted-foreground mt-8">
                        Upcoming
                      </h3>
                      <div className="space-y-3">
                        {displayedActionItems
                          .filter(
                            (a) =>
                              !a.actionDueDate ||
                              !isDateSoon(new Date(a.actionDueDate)),
                          )
                          .map((action) => (
                            <Card
                              key={action.id}
                              className="border-l-4 border-l-blue-500 cursor-pointer hover:bg-gray-50 transition-colors"
                              onClick={() =>
                                navigate(
                                  `/coaching/actions/${action.id}?tab=notes`,
                                )
                              }
                            >
                              <CardHeader className="pb-2">
                                <div className="flex justify-between items-start">
                                  <div className="flex items-center">
                                    <Avatar className="h-8 w-8 mr-2">
                                      <AvatarImage
                                        src={
                                          action.author?.profileImage ||
                                          undefined
                                        }
                                      />
                                      <AvatarFallback>
                                        {getInitials(
                                          action.author?.displayName || "User",
                                        )}
                                      </AvatarFallback>
                                    </Avatar>
                                    <div>
                                      <div className="font-medium">
                                        {action.author?.displayName || "User"}
                                      </div>
                                      <div className="text-xs text-muted-foreground">
                                        {format(
                                          new Date(action.timestamp),
                                          "MMM d, yyyy • h:mm a",
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                  <div className="flex gap-2">
                                    <Badge
                                      variant="outline"
                                      className="bg-blue-50 text-blue-700 border-blue-200"
                                    >
                                      Pending
                                    </Badge>
                                  </div>
                                </div>
                              </CardHeader>
                              <CardContent>
                                <p className="whitespace-pre-wrap">
                                  {action.content}
                                </p>

                                {/* Session info for coach to know which learner this is for */}
                                {action.session && (
                                  <div className="mt-2 text-sm flex items-center gap-1 text-muted-foreground">
                                    <Video className="h-3.5 w-3.5 mr-1" />
                                    <span className="font-medium">
                                      Session:
                                    </span>
                                    {action.session.topic}

                                    {/* Show learner info if available */}
                                    {action.session.id &&
                                      sessionToLearner[action.session.id] && (
                                        <span className="ml-2 flex items-center">
                                          <User className="h-3.5 w-3.5 mr-1" />
                                          <span className="font-medium">
                                            Learner:
                                          </span>
                                          {
                                            sessionToLearner[action.session.id]
                                              .name
                                          }
                                        </span>
                                      )}
                                  </div>
                                )}

                                {/* Date information */}
                                <div className="mt-3 space-y-1">
                                  {action.actionDueDate && (
                                    <div className="text-sm flex items-center bg-gray-100 text-muted-foreground rounded-md px-2 py-1 w-fit">
                                      <Calendar className="h-4 w-4 mr-1.5" />
                                      Due:{" "}
                                      {format(
                                        new Date(action.actionDueDate),
                                        "MMM d, yyyy",
                                      )}
                                    </div>
                                  )}

                                  {/* Resource link */}
                                  {action.resourceLink && (
                                    <div className="text-sm flex items-center text-muted-foreground">
                                      <ExternalLink className="h-4 w-4 mr-1.5" />
                                      <a
                                        href={action.resourceLink}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-primary hover:underline truncate max-w-[300px]"
                                      >
                                        {action.resourceLink}
                                      </a>
                                    </div>
                                  )}
                                </div>
                              </CardContent>
                              <CardFooter className="pt-0 pb-3 flex justify-between">
                                <div className="text-xs text-muted-foreground flex items-center">
                                  <Link
                                    to={`/coaching/sessions/${action.sessionId}`}
                                    className="flex items-center hover:underline"
                                  >
                                    <Video className="h-3.5 w-3.5 mr-1" />
                                    {action.session?.topic ||
                                      `Session ${action.sessionId}`}
                                  </Link>
                                </div>
                                <div className="flex items-center gap-2">
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="bg-green-50 hover:bg-green-100 border-green-200 text-green-700"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleToggleComplete(
                                        action.id,
                                        !action.actionCompleted,
                                      );
                                    }}
                                    disabled={
                                      toggleActionCompleteMutation.isPending
                                    }
                                  >
                                    <CheckCircle className="h-4 w-4 mr-1" />
                                    Mark Complete
                                  </Button>
                                  <Link
                                    to={`/coaching/sessions/${action.sessionId}`}
                                  >
                                    <Button size="sm" variant="outline">
                                      View Session
                                    </Button>
                                  </Link>
                                </div>
                              </CardFooter>
                            </Card>
                          ))}
                      </div>
                    </>
                  )}
                </div>
              )}
            </TabsContent>

            <TabsContent value="completed" className="mt-0">
              {displayedActionItems.length === 0 ? (
                <div className="text-center py-12">
                  <CheckCircle className="h-12 w-12 text-muted-foreground/60 mx-auto mb-3" />
                  <h3 className="text-lg font-medium mb-1">
                    No completed action items
                  </h3>
                  <p className="text-muted-foreground mb-4">
                    {selectedLearner === "all"
                      ? "There are no completed action items for any of your learners"
                      : "This learner has no completed action items"}
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {displayedActionItems.map((action) => (
                    <Card
                      key={action.id}
                      className="border-l-4 border-l-green-500 opacity-80 cursor-pointer hover:bg-gray-50 transition-colors"
                      onClick={() =>
                        navigate(`/coaching/actions/${action.id}?tab=notes`)
                      }
                    >
                      <CardHeader className="pb-2">
                        <div className="flex justify-between items-start">
                          <div className="flex items-center">
                            <Avatar className="h-8 w-8 mr-2">
                              <AvatarImage
                                src={action.author?.profileImage || undefined}
                              />
                              <AvatarFallback>
                                {getInitials(
                                  action.author?.displayName || "User",
                                )}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <div className="font-medium">
                                {action.author?.displayName || "User"}
                              </div>
                              <div className="text-xs text-muted-foreground">
                                {format(
                                  new Date(action.timestamp),
                                  "MMM d, yyyy e�� h:mm a",
                                )}
                              </div>
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <Badge
                              variant="outline"
                              className="bg-green-50 text-green-700 border-green-200"
                            >
                              Completed
                            </Badge>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <p className="whitespace-pre-wrap line-through text-muted-foreground">
                          {action.content}
                        </p>

                        {/* Session info for coach to know which learner this is for */}
                        {action.session && (
                          <div className="mt-2 text-sm flex items-center gap-1 text-muted-foreground">
                            <Video className="h-3.5 w-3.5 mr-1" />
                            <span className="font-medium">Session:</span>
                            {action.session.topic}

                            {/* Show learner info if available */}
                            {action.session.id &&
                              sessionToLearner[action.session.id] && (
                                <span className="ml-2 flex items-center">
                                  <User className="h-3.5 w-3.5 mr-1" />
                                  <span className="font-medium">Learner:</span>
                                  {sessionToLearner[action.session.id].name}
                                </span>
                              )}
                          </div>
                        )}

                        {/* Date information */}
                        <div className="mt-3 space-y-1">
                          {action.actionDueDate && (
                            <div className="text-sm flex items-center bg-gray-100 text-muted-foreground line-through rounded-md px-2 py-1 w-fit">
                              <Calendar className="h-4 w-4 mr-1.5" />
                              Due:{" "}
                              {format(
                                new Date(action.actionDueDate),
                                "MMM d, yyyy",
                              )}
                            </div>
                          )}

                          {/* Resource link */}
                          {action.resourceLink && (
                            <div className="text-sm flex items-center text-muted-foreground">
                              <ExternalLink className="h-4 w-4 mr-1.5" />
                              <a
                                href={action.resourceLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-primary hover:underline truncate max-w-[300px] line-through"
                              >
                                {action.resourceLink}
                              </a>
                            </div>
                          )}
                        </div>
                      </CardContent>
                      <CardFooter className="pt-0 pb-3 flex justify-between">
                        <div className="text-xs text-muted-foreground flex items-center">
                          <Link
                            to={`/coaching/sessions/${action.sessionId}`}
                            className="flex items-center hover:underline"
                          >
                            <Video className="h-3.5 w-3.5 mr-1" />
                            {action.session?.topic ||
                              `Session ${action.sessionId}`}
                          </Link>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          className="bg-blue-50 hover:bg-blue-100 border-blue-200 text-blue-700"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleComplete(
                              action.id,
                              !action.actionCompleted,
                            );
                          }}
                          disabled={toggleActionCompleteMutation.isPending}
                        >
                          <X className="h-4 w-4 mr-1" />
                          Mark Incomplete
                        </Button>
                      </CardFooter>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>
          </div>
        </Tabs>

        {/* Learner Summary Section */}
        {selectedLearner === "all" && (
          <div className="p-6 border-t mt-4">
            <h3 className="text-md font-medium mb-4">Learner Summaries</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {learnersWithNotes.map((learner) => (
                <Card
                  key={learner.id}
                  className="hover:border-primary/50 transition-colors cursor-pointer"
                  onClick={() => setSelectedLearner(learner.id.toString())}
                >
                  <CardHeader className="pb-2">
                    <div className="flex items-center">
                      <Avatar className="h-8 w-8 mr-2">
                        <AvatarImage src={learner.profileImage || undefined} />
                        <AvatarFallback>
                          {getInitials(learner.name)}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="font-medium">{learner.name}</div>
                        <div className="text-xs text-muted-foreground">
                          {learner.email}
                        </div>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="pb-4">
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div className="flex items-center gap-1.5">
                        <div className="p-1.5 rounded-full bg-blue-50">
                          <ClipboardListIcon className="h-3.5 w-3.5 text-blue-700" />
                        </div>
                        <span>Pending: {learner.pendingActionCount}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <div className="p-1.5 rounded-full bg-green-50">
                          <CheckCircle className="h-3.5 w-3.5 text-green-700" />
                        </div>
                        <span>Completed: {learner.completedActionCount}</span>
                      </div>
                      <div className="flex items-center gap-1.5 col-span-2">
                        <div className="p-1.5 rounded-full bg-gray-100">
                          <FileText className="h-3.5 w-3.5 text-gray-700" />
                        </div>
                        <span>Total Notes: {learner.totalNotes}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// Calendar Settings Component
export function CalendarSettings() {
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const response = await fetch("/api/coach/calendar/settings");
      const data = await response.json();
      if (data.success) {
        setSettings(data.data);
      }
    } catch (error) {
      console.error("Error fetching settings:", error);
    } finally {
      setLoading(false);
    }
  };

  const updateSettings = async (newSettings) => {
    try {
      const response = await fetch("/api/coach/calendar/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newSettings),
      });

      const data = await response.json();
      if (data.success) {
        setSettings(newSettings);
      }
    } catch (error) {
      console.error("Error updating settings:", error);
    }
  };

  const syncCalendar = async () => {
    try {
      const response = await fetch("/api/coach/calendar/sync", {
        method: "POST",
      });

      const data = await response.json();
      if (data.success) {
        alert(
          `Sync completed: ${data.data.slotsDetected} slots detected, ${data.data.slotsCreated} slots created`,
        );
      }
    } catch (error) {
      console.error("Error syncing calendar:", error);
    }
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Calendar Integration Settings</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center space-x-2">
            <Switch
              checked={settings?.autoSyncEnabled || true}
              onCheckedChange={(checked) =>
                updateSettings({ ...settings, autoSyncEnabled: checked })
              }
            />
            <Label>Enable automatic calendar sync</Label>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="bufferBefore">Buffer before (minutes)</Label>
              <Input
                id="bufferBefore"
                type="number"
                value={settings?.bufferBefore || 15}
                onChange={(e) =>
                  updateSettings({
                    ...settings,
                    bufferBefore: parseInt(e.target.value),
                  })
                }
              />
            </div>

            <div>
              <Label htmlFor="bufferAfter">Buffer after (minutes)</Label>
              <Input
                id="bufferAfter"
                type="number"
                value={settings?.bufferAfter || 15}
                onChange={(e) =>
                  updateSettings({
                    ...settings,
                    bufferAfter: parseInt(e.target.value),
                  })
                }
              />
            </div>
          </div>

          <Button onClick={syncCalendar} className="w-full">
            Sync Calendar Now
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

// Availability Tab Component
const AvailabilityTab: React.FC<{
  coachProfile: CoachProfile | null;
  selectedDate: Date | undefined;
  setSelectedDate: (date: Date | undefined) => void;
  startTime: string;
  setStartTime: (time: string) => void;
  endTime: string;
  setEndTime: (time: string) => void;
  generalAvailability: string;
  setGeneralAvailability: (value: string) => void;
  timezone: string;
  setTimezone: (value: string) => void;
  handleAddAvailabilitySlot: () => void;
  handleUpdateGeneralAvailability: () => void;
  handleRemoveAvailabilitySlot: (index: number) => void;
  addAvailabilityMutation: any;
  showEditProfile: boolean;
  setShowEditProfile: (value: boolean) => void;
  showNewSlotDialog: boolean;
  setShowNewSlotDialog: (value: boolean) => void;
  showRecurringSlotDialog: boolean;
  setShowRecurringSlotDialog: (value: boolean) => void;
}> = ({
  coachProfile,
  selectedDate,
  setSelectedDate,
  startTime,
  setStartTime,
  endTime,
  setEndTime,
  generalAvailability,
  setGeneralAvailability,
  timezone,
  setTimezone,
  handleAddAvailabilitySlot,
  handleUpdateGeneralAvailability,
  handleRemoveAvailabilitySlot,
  addAvailabilityMutation,
  showEditProfile,
  setShowEditProfile,
  showNewSlotDialog,
  setShowNewSlotDialog,
  showRecurringSlotDialog,
  setShowRecurringSlotDialog,
}) => {
  // Add toast to component
  const { toast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  useEffect(() => {
    if (searchParams.get("calendar") === "connected") {
      setShowEditProfile(true);
    }
  }, [searchParams]);
  // Create handlers for dialog management within this component
  const handleNewSlotClick = () => {
    // Prepare for adding a new time slot
    const date = new Date();
    const formattedDate = date.toISOString().split("T")[0];

    // Open the new slot dialog using the state variable passed through props
    setShowNewSlotDialog(true);
  };

  const handleRecurringSlotClick = () => {
    // Open the recurring availability dialog using the state variable passed as props
    setShowRecurringSlotDialog(true);
  };

  console.log("coachProfile", coachProfile);
  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-md shadow-sm border">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold">Manage Availability</h2>
          <Button
            variant="outline"
            className="flex items-center gap-1"
            onClick={() => setShowEditProfile(!showEditProfile)}
          >
            {showEditProfile ? (
              <>
                <X className="h-4 w-4 mr-1" />
                Cancel Editing
              </>
            ) : (
              <>
                <PencilIcon className="h-4 w-4 mr-1" />
                Edit Profile
              </>
            )}
          </Button>
        </div>

        {!showEditProfile && (
          <div className="bg-amber-50 border border-amber-200 rounded-md p-4 mb-6 flex items-center text-amber-800">
            <AlertCircle className="h-5 w-5 mr-2 flex-shrink-0" />
            <p>
              Enable edit mode first - Click 'Edit Profile' to add new
              availability slots
            </p>
          </div>
        )}

        <div className="grid md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Your Timezone</CardTitle>
              <CardDescription>
                Set your primary timezone for scheduling
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="timezone">Your primary timezone</Label>
                <Select
                  value={timezone}
                  onValueChange={setTimezone}
                  disabled={!showEditProfile}
                >
                  <SelectTrigger id="timezone">
                    <SelectValue placeholder="Select timezone" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="UTC">
                      UTC (Coordinated Universal Time)
                    </SelectItem>
                    <SelectItem value="GMT">
                      GMT (Greenwich Mean Time)
                    </SelectItem>
                    <SelectItem value="EST">
                      EST (Eastern Standard Time)
                    </SelectItem>
                    <SelectItem value="CST">
                      CST (Central Standard Time)
                    </SelectItem>
                    <SelectItem value="MST">
                      MST (Mountain Standard Time)
                    </SelectItem>
                    <SelectItem value="PST">
                      PST (Pacific Standard Time)
                    </SelectItem>
                    <SelectItem value="IST">
                      IST (Indian Standard Time)
                    </SelectItem>
                    <SelectItem value="JST">
                      JST (Japan Standard Time)
                    </SelectItem>
                    <SelectItem value="AEST">
                      AEST (Australian Eastern Standard Time)
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
            <CardFooter>
              <Button
                onClick={handleUpdateGeneralAvailability}
                disabled={!showEditProfile}
              >
                Update Timezone
              </Button>
            </CardFooter>
          </Card>

          {showEditProfile && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Add Availability Slot</CardTitle>
                <CardDescription>
                  Add specific time slots when you're available
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Date</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className="w-full justify-start text-left font-normal"
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {selectedDate
                          ? format(selectedDate, "PPP")
                          : "Select a date"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <CalendarComponent
                        mode="single"
                        selected={selectedDate}
                        onSelect={setSelectedDate}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="start-time">Start Time</Label>
                    <Select value={startTime} onValueChange={setStartTime}>
                      <SelectTrigger id="start-time">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Array.from({ length: 24 }).map((_, hour) => (
                          <React.Fragment key={hour}>
                            <SelectItem
                              value={`${hour.toString().padStart(2, "0")}:00`}
                            >
                              {hour.toString().padStart(2, "0")}:00
                            </SelectItem>
                            <SelectItem
                              value={`${hour.toString().padStart(2, "0")}:30`}
                            >
                              {hour.toString().padStart(2, "0")}:30
                            </SelectItem>
                          </React.Fragment>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="end-time">End Time</Label>
                    <Select value={endTime} onValueChange={setEndTime}>
                      <SelectTrigger id="end-time">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Array.from({ length: 24 }).map((_, hour) => (
                          <React.Fragment key={hour}>
                            <SelectItem
                              value={`${hour.toString().padStart(2, "0")}:00`}
                            >
                              {hour.toString().padStart(2, "0")}:00
                            </SelectItem>
                            <SelectItem
                              value={`${hour.toString().padStart(2, "0")}:30`}
                            >
                              {hour.toString().padStart(2, "0")}:30
                            </SelectItem>
                          </React.Fragment>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardContent>
              <CardFooter>
                <Button
                  onClick={handleAddAvailabilitySlot}
                  disabled={addAvailabilityMutation.isPending}
                >
                  {addAvailabilityMutation.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Adding...
                    </>
                  ) : (
                    <>
                      <Plus className="mr-2 h-4 w-4" />
                      Add Availability
                    </>
                  )}
                </Button>
              </CardFooter>
            </Card>
          )}
        </div>
        <div className="mt-8">
          {isFeatureLive() && (
            <CalendarIntegration
              coachProfile={coachProfile}
              addAvailabilityMutation={addAvailabilityMutation}
              isEditable={showEditProfile}
            />
          )}
        </div>

        <div className="mt-8">
          <h3 className="text-lg font-medium mb-4">
            Your Available Time Slots
          </h3>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {coachProfile?.availability?.availabilitySlots?.length ? (
              [...coachProfile.availability.availabilitySlots]
                .sort(
                  (a, b) =>
                    new Date(a.date).getTime() - new Date(b.date).getTime(),
                )
                .map((slot, index) => {
                  const isBooked = slot.status === "booked";
                  const isTentative = slot.status === "tentative";

                  // Check if the slot is in the past
                  const now = new Date();
                  const slotEndTime = new Date(`${slot.date}T${slot.endTime}`);
                  const isPastSlot = slotEndTime < now;

                  // Create a truly unique key based on slot properties and index
                  // This will ensure React properly tracks which slots are being removed
                  const slotKey = `slot-${slot.date.replace(/-/g, "")}-${slot.startTime.replace(/:/g, "")}-${slot.endTime.replace(/:/g, "")}-${index}`;
                  if (isPastSlot && !isBooked) {
                    return null;
                  }

                  return (
                    <div
                      key={slotKey}
                      className={cn(
                        "border rounded-md p-4",
                        isPastSlot
                          ? "bg-gray-50 border-gray-200 opacity-70"
                          : isBooked
                            ? "bg-blue-50 border-blue-200"
                            : isTentative
                              ? "bg-amber-50 border-amber-200"
                              : "bg-green-50 border-green-200",
                      )}
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="font-medium">
                            {fancyDateFormat(slot.date)}
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {slot.startTime} - {slot.endTime}
                          </div>

                          <div className="flex flex-wrap gap-2 mt-2">
                            <Badge
                              variant="outline"
                              className={cn(
                                isBooked
                                  ? "bg-blue-100 text-blue-800 border-blue-200"
                                  : isTentative
                                    ? "bg-amber-100 text-amber-800 border-amber-200"
                                    : "bg-green-100 text-green-800 border-green-200",
                              )}
                            >
                              {isBooked
                                ? "Booked"
                                : isTentative
                                  ? "Tentative"
                                  : "Available"}
                            </Badge>

                            {isPastSlot && (
                              <Badge
                                variant="outline"
                                className="bg-gray-100 text-gray-600 border-gray-200"
                              >
                                Past
                              </Badge>
                            )}
                          </div>
                        </div>

                        <div className="flex space-x-2">
                          {(isBooked || isTentative) && slot.sessionId && (
                            <Button variant="ghost" size="sm" asChild>
                              <Link to={`/coaching/sessions/${slot.sessionId}`}>
                                View Session
                              </Link>
                            </Button>
                          )}

                          {/* Only show delete button for available slots, not in the past, and when in edit mode */}
                          {!isBooked &&
                            !isTentative &&
                            !isPastSlot &&
                            showEditProfile && (
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="text-red-500 hover:text-red-700 hover:bg-red-50"
                                    disabled={addAvailabilityMutation.isPending}
                                  >
                                    {addAvailabilityMutation.isPending ? (
                                      <Loader2 className="h-4 w-4 animate-spin mr-1" />
                                    ) : (
                                      <Trash2 className="h-4 w-4 mr-1" />
                                    )}
                                    Delete
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>
                                      Delete Availability Slot
                                    </AlertDialogTitle>
                                    <AlertDialogDescription>
                                      Are you sure you want to delete this
                                      availability slot for{" "}
                                      {new Date(slot.date).toLocaleDateString()}{" "}
                                      from {slot.startTime} to {slot.endTime}?
                                      This action cannot be undone.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>
                                      Cancel
                                    </AlertDialogCancel>
                                    <AlertDialogAction
                                      className="bg-red-500 hover:bg-red-600"
                                      onClick={() =>
                                        handleRemoveAvailabilitySlot(index)
                                      }
                                    >
                                      Delete Slot
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            )}
                        </div>
                      </div>
                    </div>
                  );
                })
            ) : (
              <div className="col-span-full text-center py-8">
                <CalendarDays className="h-12 w-12 text-muted-foreground/60 mx-auto mb-3" />
                <h4 className="text-lg font-medium mb-1">
                  No availability slots set
                </h4>
                <p className="text-muted-foreground mb-4">
                  Add your available time slots above
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const PracticeTab: React.FC<{
  assignedLearners?: any[];
}> = ({ assignedLearners = [] }) => {
  console.log("assignedLearners", assignedLearners);
  const [selectedLearner, setSelectedLearner] = useState<string>("all");
  console.log("selectedLearner", selectedLearner);
  return (
    <div>
      <div className="container mx-auto p-8">
        <div className="mb-8">
          <Select value={selectedLearner} onValueChange={setSelectedLearner}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Select Learner" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Learners</SelectItem>
              {assignedLearners && assignedLearners.length > 0 ? (
                assignedLearners.map(
                  (assignment) =>
                    assignment.learner && (
                      <SelectItem
                        key={assignment.learner.id}
                        value={assignment.learner.id.toString()}
                      >
                        {assignment.learner.displayName ||
                          assignment.learner.username ||
                          assignment.learner.email ||
                          `Learner ${assignment.learner.id}`}
                      </SelectItem>
                    ),
                )
              ) : (
                <SelectItem value="none" disabled>
                  No learners assigned
                </SelectItem>
              )}
            </SelectContent>
          </Select>
        </div>
        <h1 className="text-2xl font-bold mb-4">Session Context</h1>
        <SessionResults
          userId={
            selectedLearner === "all" ? undefined : parseInt(selectedLearner)
          }
        />
      </div>
    </div>
  );
};
export default function CoachDashboard() {
  const { user, isLoading } = useAuth();
  const { isCompanyCoach, isLoading: companyCheckLoading } = useCompanyCoach();
  const { toast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // Get the tab from URL query parameters or detect from path
  const [searchParams, setSearchParams] = useSearchParams();

  const tabFromUrl = searchParams.get("tab");
  const transcriptId = searchParams.get("id");

  // Check if we're on a specific dashboard route (like /coach-dashboard/invoices)
  const currentPath = location.pathname;
  const pathSegments = currentPath.split('/');
  const lastSegment = pathSegments[pathSegments.length - 1];
  
  // If the path ends with a specific segment like 'invoices', use that as the tab
  let defaultTab = 'dashboard';
  if (lastSegment === 'invoices') {
    defaultTab = 'invoices';
  }
  
  const finalTab = tabFromUrl || defaultTab;

  const [isPending, startTransition] = useTransition();

  // Product tour state — auto-shows once for new coaches
  const [showTour, setShowTour] = useState(() => {
    return !localStorage.getItem("coachTourCompleted");
  });

  const handleTourClose = () => {
    localStorage.setItem("coachTourCompleted", "true");
    setShowTour(false);
  };

  const [showPageTour, setShowPageTour] = useState(false);

  // State for tabs and forms
  // Default to "dashboard" or detect from path
  const [activeTab, setActiveTab] = useState(finalTab);

  // No redirection needed - same dashboard for all coaches with conditional content

  // Keep activeTab synchronized with URL changes
  useEffect(() => {
    const newTab = searchParams.get("tab");
    
    // Check for path-based routing
    const currentPath = location.pathname;
    const pathSegments = currentPath.split('/');
    const lastSegment = pathSegments[pathSegments.length - 1];
    
    let finalNewTab = 'dashboard';
    if (newTab) {
      finalNewTab = newTab;
    } else if (lastSegment === 'invoices') {
      finalNewTab = 'invoices';
    }
    
    if (finalNewTab !== activeTab) {
      startTransition(() => {
        setActiveTab(finalNewTab);
      });
    }
  }, [searchParams, location.pathname, activeTab, startTransition]);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("17:00");
  const [generalAvailability, setGeneralAvailability] = useState("");
  const [timezone, setTimezone] = useState("UTC");
  const [showEditProfile, setShowEditProfile] = useState(false);

  // Dialog states for availability management
  const [showNewSlotDialog, setShowNewSlotDialog] = useState(false);
  const [showRecurringSlotDialog, setShowRecurringSlotDialog] = useState(false);
  const [selectedDay, setSelectedDay] = useState<string>("Monday");
  const [recurringStartTime, setRecurringStartTime] = useState("09:00");
  const [recurringEndTime, setRecurringEndTime] = useState("17:00");
  const [repeatWeekly, setRepeatWeekly] = useState(true);

  // Dialog management helper functions for availability management
  const handleOpenNewSlotDialog = () => {
    setShowNewSlotDialog(true);
  };

  const handleOpenRecurringSlotDialog = () => {
    setShowRecurringSlotDialog(true);
  };

  // Determine if user is authenticated
  const isAuthenticated = !!user;

  // Handle user type checking with useEffect (must be before any conditional rendering)
  useEffect(() => {
    if (!isLoading && user && user?.userType !== "coach" && !user?.isAdmin) {
      console.log("User is not a coach or admin, ", window.location.pathname);
      // toast({
      //   title: "Access Denied",
      //   description: "You don't have permission to access the coach dashboard.",
      //   variant: "destructive",
      // });
    }
  }, [isLoading, user, toast]);

  // Fetch the coach profile with type
  const {
    data: coachProfileResponse,
    isLoading: profileLoading,
    error: profileError,
    refetch: refetchProfile,
  } = useQuery<ApiResponse<CoachProfile>>({
    queryKey: ["/api/coach/profile"],
    enabled: isAuthenticated && (user?.userType === "coach" || user?.isAdmin),
  });

  // Fetch the coach's sessions with type
  const {
    data: coachSessionsResponse,
    isLoading: sessionsLoading,
    error: sessionsError,
  } = useQuery<ApiResponse<CoachingSession[]>>({
    queryKey: ["/api/coach/sessions"],
    enabled: isAuthenticated && (user?.userType === "coach" || user?.isAdmin),
  });

  // Fetch the coach's session notes
  const {
    data: coachNotesResponse,
    isLoading: notesLoading,
    error: notesError,
  } = useQuery<ApiResponse<SessionNote[]>>({
    queryKey: ["/api/coach/notes"],
    enabled: isAuthenticated && (user?.userType === "coach" || user?.isAdmin),
  });

  // Extract the data from the responses
  const coachProfile = coachProfileResponse?.success
    ? coachProfileResponse.data
    : null;
  const coachSessions = coachSessionsResponse?.success
    ? coachSessionsResponse.data
    : null;

  const sessionNotes = coachNotesResponse?.success
    ? coachNotesResponse.data
    : null;

  // Profile completion prompt — state lives here so coachProfile is in scope
  const [showProfilePrompt, setShowProfilePrompt] = useState(false);
  const [profilePromptPending, setProfilePromptPending] = useState(false);

  const profileMissingFields = (() => {
    if (!coachProfile) return ["bio", "expertise"];
    const missing: string[] = [];
    if (!coachProfile.bio || coachProfile.bio.trim() === "") missing.push("bio");
    if (!coachProfile.expertiseAreas || coachProfile.expertiseAreas.length === 0)
      missing.push("expertise");
    return missing;
  })();

  useEffect(() => {
    if (!coachProfile) return;
    if (localStorage.getItem("coachProfilePromptShown")) return;
    const isMissingKey = profileMissingFields.length > 0;
    if (isMissingKey) setProfilePromptPending(true);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [coachProfile]);

  useEffect(() => {
    if (profilePromptPending && !showTour) {
      setShowProfilePrompt(true);
      setProfilePromptPending(false);
    }
  }, [profilePromptPending, showTour]);

  const handleProfilePromptLater = () => {
    localStorage.setItem("coachProfilePromptShown", "true");
    setShowProfilePrompt(false);
  };

  // Fetch assigned learners for the coach - use my-learners endpoint
  const {
    data: assignedLearnersResponse,
    isLoading: learnersLoading,
    error: learnersError,
  } = useQuery<ApiResponse<(CoachLearnerAssignment & { learner?: any })[]>>({
    queryKey: ["/api/coach-learner-assignments/my-learners"],
    enabled: isAuthenticated && (user?.userType === "coach" || user?.isAdmin),
  });

  // Log when assigned learners are loaded with more detailed information
  useEffect(() => {
    if (assignedLearnersResponse?.success) {
      console.log("Assigned learners loaded for coach ID:", coachProfile?.id);

      console.log(
        "Number of assigned learners:",
        assignedLearnersResponse.data.length,
      );
    } else if (learnersError) {
      console.error("Error loading assigned learners:", learnersError);
    }
  }, [assignedLearnersResponse, learnersError, coachProfile?.id]);

  const assignedLearners = assignedLearnersResponse?.success
    ? assignedLearnersResponse.data
    : [];

  // Handle errors with useEffect to avoid re-renders
  // useEffect(() => {
  //   if (profileError) {
  //     toast({
  //       title: "Error",
  //       description: "Failed to load coach profile. Please try again later.",
  //       variant: "destructive",
  //     });
  //   }
  // }, [profileError, toast]);

  // useEffect(() => {
  //   if (sessionsError) {
  //     toast({
  //       title: "Error",
  //       description:
  //         "Failed to load coaching sessions. Please try again later.",
  //       variant: "destructive",
  //     });
  //   }
  // }, [sessionsError, toast]);

  // useEffect(() => {
  //   if (notesError) {
  //     toast({
  //       title: "Error",
  //       description: "Failed to load session notes. Please try again later.",
  //       variant: "destructive",
  //     });
  //   }
  // }, [notesError, toast]);

  // Set up mutation for updating coach profile with improved error handling and cache control
  const updateCoachMutation = useMutation({
    mutationFn: async (updatedProfile: Partial<CoachProfile>) => {
      console.log(
        "Update Coach Mutation - Sending data:",
        JSON.stringify(updatedProfile),
      );

      const response = await fetch(`/api/coaches/${coachProfile?.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "no-cache",
          Pragma: "no-cache",
        },
        body: JSON.stringify(updatedProfile),
        cache: "no-cache",
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`Server error ${response.status}: ${errorText}`);
        throw new Error(
          `Server error: ${response.status} ${response.statusText}`,
        );
      }

      const responseData = await response.json();
      console.log("Update Coach Mutation - Server response:", responseData);
      return responseData;
    },
    onSuccess: (data) => {
      console.log("Update Coach Mutation - Success, data:", data);

      toast({
        title: "Success",
        description: "Your profile has been updated",
      });

      // Aggressive cache invalidation to ensure fresh data
      queryClient.removeQueries({ queryKey: ["/api/coach/profile"] });
      queryClient.invalidateQueries({ queryKey: ["/api/coach/profile"] });

      // Hide edit profile panel if it was showing
      setShowEditProfile(false);
    },
    onError: (error) => {
      console.error("Update Coach Mutation - Error:", error);

      toast({
        title: "Error",
        description: `Failed to update profile: ${error instanceof Error ? error.message : "Unknown error"}`,
        variant: "destructive",
      });

      // On error, refresh the data to ensure we have the latest state
      refetchProfile();
    },
  });

  // Set up mutation for toggling action item completion status
  const toggleActionCompleteMutation = useMutation({
    mutationFn: async ({
      id,
      completed,
    }: {
      id: number;
      completed: boolean;
    }) => {
      const response = await fetch(`/api/notes/${id}/complete`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ completed }),
      });

      if (!response.ok) {
        throw new Error("Failed to update action item status");
      }

      return response.json();
    },
    onSuccess: () => {
      // Refetch notes data after successful update
      queryClient.invalidateQueries({ queryKey: ["/api/coach/notes"] });
      toast({
        title: "Action item updated",
        description: "The status has been updated successfully",
      });
    },
    onError: (error) => {
      console.error("Error updating action item:", error);
      toast({
        title: "Update failed",
        description: "There was a problem updating the action item",
        variant: "destructive",
      });
    },
  });

  // Set up mutation for adding availability slot
  const addAvailabilityMutation = useMutation({
    mutationFn: async (newAvailability: Partial<CoachProfile>) => {
      console.log("Sending update to server:", JSON.stringify(newAvailability));
      const response = await fetch(`/api/coaches/${coachProfile?.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(newAvailability),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error("Server error:", errorText);
        throw new Error(`Failed to update availability: ${errorText}`);
      }

      const responseData = await response.json();
      console.log("Server response:", responseData);
      return responseData;
    },
    onSuccess: (data) => {
      console.log("Mutation success with data:", data);

      toast({
        title: "Success",
        description: "Availability updated successfully",
      });

      // Use a more specific invalidation - we need to make sure the UI updates
      queryClient.invalidateQueries({ queryKey: ["/api/coach/profile"] });
      // Force a refetch
      refetchProfile();

      // Reset form inputs
      setSelectedDate(undefined);
      setStartTime("09:00");
      setEndTime("17:00");
    },
    onError: (error) => {
      console.error("Mutation error:", error);
      toast({
        title: "Error",
        description: `Failed to update availability: ${error instanceof Error ? error.message : "Unknown error"}`,
        variant: "destructive",
      });
    },
  });

  // Set initial values for availability form when profile loads
  useEffect(() => {
    if (coachProfile?.availability) {
      setGeneralAvailability(
        coachProfile.availability.generalAvailability || "",
      );
      setTimezone(coachProfile.availability.timezone || "UTC");
    }
  }, [coachProfile]);

  // Function to handle tab changes and update URL
  const handleTabChange = useCallback((tab: string) => {
    setSearchParams({ tab });
    startTransition(() => {
      setActiveTab(tab);
    });
  }, [setSearchParams, startTransition]);

  const handleProfilePromptComplete = () => {
    localStorage.setItem("coachProfilePromptShown", "true");
    setShowProfilePrompt(false);
    handleTabChange("profile");
  };

  // Create the coach navigation sections with activeTab and our tab change handler
  const section = searchParams.get("section");
  const learner = searchParams.get("learner");

  // Determine the initial active section based on current tab
  const getInitialActiveSection = (tab: string) => {
    if (tab === "engagements" || tab === "clients" || tab === "invoices" || tab === "payment-gateways") {
      return "engagements";
    }
    if (tab === "coachees" || tab === "sessions" || tab === "availability") {
      return "coaching";
    }
    if (tab === "notes" || tab === "actions") {
      return "notes";
    }
    if (tab === "assessments" || tab === "content") {
      return "learning";
    }
    if (tab === "settings") {
      return "settings";
    }
    return tab;
  };

  const coachNavSections = useMemo(() => {
    let sections = createCoachNavSections(activeTab, handleTabChange, isCompanyCoach);

    console.log({ section, activeTab });
    if (activeTab === "coachees" && learner) {
      const coacheesMenu = sections.find((s) => s.id === "coachees");

      if (coacheesMenu) {
        coacheesMenu.items = [
          {
            label: "Profile",
            to: `/coach-dashboard?tab=coachees&learner=${learner}&section=profile`,
            icon: User,
            active: section === "profile",
           },
          {
            label: "Notes",
            to: `/coach-dashboard?tab=coachees&learner=${learner}&section=notes`,
            icon: ClipboardListIcon,
            active: section === "notes",
           },
          {
            label: "Sessions",
            to: `/coach-dashboard?tab=coachees&learner=${learner}&section=sessions`,
            icon: CalendarIcon,
            active: section === "sessions",
           },
          {
            label: "Courses",
            to: `/coach-dashboard?tab=coachees&learner=${learner}&section=courses`,
            icon: ClipboardListIcon,
            active: section === "courses",
           },
          {
            label: "Assessments",
            to: `/coach-dashboard?tab=coachees&learner=${learner}&section=assessments`,
            icon: ClipboardListIcon,
            active: section === "assessments",
           },
          {
            label: "Reports",
            to: `/coach-dashboard?tab=coachees&learner=${learner}&section=reports`,
            icon: ClipboardListIcon,
            active: section === "reports",
           },
        ];
      }
    }

    const isAvatarAllowed = isFeatureLive(user.username, user.userType, true);
    // user.username === "nirmalyaiitkgp" ||
    // process.env.NODE_ENV === "development";
    if (!isAvatarAllowed) {
      sections = sections.filter((section) => section.id !== "avatar");
    }
    return sections;
  }, [activeTab, section, learner, handleTabChange]);
  // When a top menu item is clicked, select that section and update all UI components accordingly
  const handleTopMenuClick = (tab: string) => {
    console.log(`Top menu clicked: ${tab}`);

    // Use our new handleTabChange function to update both state and URL
    handleTabChange(tab);
  };

  // Show loading state
  if (isLoading || profileLoading) {
    return (
      <ModernDashboardLayout
        navSections={coachNavSections}
        initialActiveSection={getInitialActiveSection(activeTab)}
      >
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p className="mt-4 text-lg">Loading coach dashboard...</p>
          </div>
        </div>
      </ModernDashboardLayout>
    );
  }

  // Redirect if not authenticated or not a coach
  if (!isLoading && !user) {
    return <Navigate to="/auth" />;
  }

  // Handle coach access redirection
  if (!isLoading && user && user?.userType !== "coach" && !user?.isAdmin) {
    return <Navigate to="/" />;
  }

  // Format dates for display
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return (
      date.toLocaleDateString() +
      " at " +
      date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    );
  };

  // Handle adding new availability slot
  const handleAddAvailabilitySlot = () => {
    if (!selectedDate || !startTime || !endTime) {
      toast({
        title: "Error",
        description: "Please select a date and time range.",
        variant: "destructive",
      });
      return;
    }

    // Validate that end time is after start time
    if (startTime >= endTime) {
      toast({
        title: "Error",
        description: "End time must be after start time.",
        variant: "destructive",
      });
      return;
    }

    // Validate that the slot is not in the past
    const now = new Date();
    const formattedDate = format(selectedDate, "yyyy-MM-dd");
    const slotDateTime = new Date(`${formattedDate}T${startTime}`);

    if (slotDateTime < now) {
      toast({
        title: "Error",
        description: "Cannot create availability slots in the past.",
        variant: "destructive",
      });
      return;
    }

    // Prepare the update data
    const availabilitySlots = [
      ...(coachProfile?.availability?.availabilitySlots || []),
    ];

    // Add the new slot
    availabilitySlots.push({
      date: format(selectedDate, "yyyy-MM-dd"),
      startTime,
      endTime,
      status: "available",
    });

    // Update the coach profile
    addAvailabilityMutation.mutate({
      availability: {
        ...coachProfile?.availability,
        availabilitySlots,
      },
    });
  };

  // Handle removing an availability slot with direct mutation approach
  const handleRemoveAvailabilitySlot = async (index: number) => {
    if (!coachProfile?.availability?.availabilitySlots || !coachProfile?.id) {
      console.error("No availability slots found or coach ID missing");
      return;
    }

    console.log("DELETE SLOT - Removing availability slot", index);
    console.log(
      "DELETE SLOT - Current slots before removal:",
      JSON.stringify(coachProfile.availability.availabilitySlots),
    );

    // Create a deep copy of the availability object to prevent reference issues
    const availabilityCopy = JSON.parse(
      JSON.stringify(coachProfile.availability),
    );

    // Create a new array without the slot to be removed
    availabilityCopy.availabilitySlots =
      coachProfile.availability.availabilitySlots.filter((_, i) => i !== index);

    console.log(
      "DELETE SLOT - Filtered slots after removal:",
      JSON.stringify(availabilityCopy.availabilitySlots),
    );

    // Show toast while processing
    toast({
      title: "Processing...",
      description: "Removing availability slot",
    });

    try {
      // Create a direct replacement of the entire availability object
      // This will make the server fully replace the availability object instead of merging
      const updatePayload = {
        // Set a special flag to inform the server this is an explicit slot update
        // This ensures the server completely replaces the slots rather than merging
        isAvailabilitySlotsUpdate: true,

        availability: {
          // Include all properties exactly as they are in the cleaned copy
          ...availabilityCopy,
          // Make sure we're setting all fields to prevent server-side merging issues
          generalAvailability: availabilityCopy.generalAvailability || "",
          timezone: availabilityCopy.timezone || "UTC",
          recurringAvailability: availabilityCopy.recurringAvailability || [],
          // This is now the filtered array without the removed slot
          availabilitySlots: availabilityCopy.availabilitySlots,
        },
      };

      console.log(
        "DELETE SLOT - Sending complete replacement payload:",
        JSON.stringify(updatePayload),
      );
      console.log(
        `DELETE SLOT - New payload has ${availabilityCopy.availabilitySlots.length} slots vs original ${coachProfile.availability.availabilitySlots.length} slots`,
      );

      // Make a direct fetch call with controlled caching instead of using the mutation
      const response = await fetch(`/api/coaches/${coachProfile.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "no-cache, no-store, must-revalidate",
          Pragma: "no-cache",
          Expires: "0",
          "X-Availability-Slots-Update": "true", // Add a custom header as a secondary indicator
        },
        body: JSON.stringify(updatePayload),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error(
          `DELETE SLOT - Server error: ${response.status} - ${errorText}`,
        );
        throw new Error(`Server error: ${response.status}`);
      }

      const result = await response.json();
      console.log("DELETE SLOT - Server response:", result);

      // Show success message
      toast({
        title: "Success",
        description: "Availability slot removed successfully",
      });

      // Force a complete refetch after the update
      queryClient.removeQueries({ queryKey: ["/api/coach/profile"] });

      // Time delay to ensure server state is settled
      setTimeout(() => {
        refetchProfile().then((updatedData) => {
          if (
            updatedData.data?.success &&
            updatedData.data?.data?.availability?.availabilitySlots
          ) {
            const serverSlots =
              updatedData.data.data.availability.availabilitySlots;
            console.log(
              `DELETE SLOT - After refetch: Server now has ${serverSlots.length} slots`,
            );
          }
        });
      }, 500);
    } catch (error) {
      console.error("DELETE SLOT - Error in deletion process:", error);

      toast({
        title: "Error",
        description: `Failed to remove availability slot: ${error instanceof Error ? error.message : "Unknown error"}`,
        variant: "destructive",
      });

      // Refresh to ensure we show the correct state
      refetchProfile();
    }
  };

  // Handle updating general availability settings
  const handleUpdateGeneralAvailability = () => {
    updateCoachMutation.mutate({
      availability: {
        ...coachProfile?.availability,
        generalAvailability,
        timezone,
      },
    });
  };

  // Handle updating coach profile
  // Function to handle profile image upload
  const handleProfileImageUpload = async (file: File) => {
    if (!coachProfile?.id) {
      toast({
        title: "Error",
        description: "Coach profile ID not found",
        variant: "destructive",
      });
      return;
    }

    // Create a FormData object to send the file
    const formData = new FormData();
    formData.append("file", file);

    try {
      toast({
        title: "Uploading",
        description: "Uploading profile image...",
      });

      // Send the image file to the server
      const response = await fetch(
        `/api/coaches/${coachProfile.id}/profile-image`,
        {
          method: "POST",
          body: formData,
        },
      );

      if (!response.ok) {
        throw new Error("Failed to upload profile image");
      }

      const result = await response.json();

      // Show success message
      toast({
        title: "Success",
        description: "Profile image uploaded successfully",
      });

      // Refresh the coach profile to show the new image
      queryClient.invalidateQueries({ queryKey: ["/api/coach/profile"] });
    } catch (error) {
      console.error("Error uploading profile image:", error);
      toast({
        title: "Error",
        description: `Failed to upload profile image: ${error instanceof Error ? error.message : "Unknown error"}`,
        variant: "destructive",
      });
    }
  };

  /**
   * Handle the coach profile update
   * This function collects form data and sends it to the server
   *
   * Important notes:
   * - The backend expects certifications and education as string arrays
   * - The frontend may display them as structured objects, but for saving
   *   we need to convert to simple string arrays
   */
  const handleUpdateCoachProfile = () => {
    const bioElement = document.getElementById(
      "coach-bio",
    ) as HTMLTextAreaElement;
    const briefProfileElement = document.getElementById(
      "coach-brief-profile",
    ) as HTMLTextAreaElement;
    const linkedinElement = document.getElementById(
      "coach-linkedin",
    ) as HTMLInputElement;
    const expertiseElement = document.getElementById(
      "coach-expertise",
    ) as HTMLTextAreaElement;
    const languagesElement = document.getElementById(
      "coach-languages",
    ) as HTMLTextAreaElement;
    const certificationsElement = document.getElementById(
      "coach-certifications",
    ) as HTMLTextAreaElement;
    const educationElement = document.getElementById(
      "coach-education",
    ) as HTMLTextAreaElement;

    // Prepare the update data
    const updateData: Partial<CoachProfile> = {};

    // Bio updates
    if (bioElement) {
      updateData.bio = bioElement.value;
    }

    // Brief profile updates
    if (briefProfileElement) {
      updateData.briefProfile = briefProfileElement.value;
    }

    // LinkedIn profile updates
    if (linkedinElement) {
      updateData.linkedinProfile = linkedinElement.value;
    }

    // Expertise areas updates
    if (expertiseElement) {
      updateData.expertiseAreas = expertiseElement.value
        .split(",")
        .map((area) => area.trim())
        .filter((area) => area.length > 0);
    }

    // Languages updates
    if (languagesElement) {
      updateData.languages = languagesElement.value
        .split(",")
        .map((lang) => lang.trim())
        .filter((lang) => lang.length > 0);
    }

    // Certifications updates - backend expects JSONB format
    if (certificationsElement) {
      // Split by line and clean up
      const certifications = certificationsElement.value
        .split("\n")
        .map((line) => line.trim())
        .filter((line) => line.length > 0);

      // Convert to expected JSONB format - a list of strings (not a simple array)
      updateData.certifications = JSON.stringify(certifications) as any;
    }

    // Education updates - backend expects JSONB format
    if (educationElement) {
      // Split by line and clean up
      const education = educationElement.value
        .split("\n")
        .map((line) => line.trim())
        .filter((line) => line.length > 0);

      // Convert to expected JSONB format - a list of strings (not a simple array)
      updateData.education = JSON.stringify(education) as any;
    }

    // Display message before update
    toast({
      title: "Updating profile...",
      description: "Your profile information is being updated",
    });

    // Send the update
    updateCoachMutation.mutate(updateData);
  };

  return (
    <ModernDashboardLayout
      navSections={coachNavSections}
      initialActiveSection={getInitialActiveSection(activeTab)}
      onTourClick={() => setShowPageTour(true)}
      headerContent={
        <div className="flex items-center gap-2 px-3 py-2">
          {isCompanyCoach && (
            <>
              <Badge variant="secondary" className="bg-blue-100 text-blue-800 border-blue-200">
                <Building className="h-3 w-3 mr-1" />
                Company Coach
              </Badge>
              <span className="text-sm text-muted-foreground">
                Viewing assigned engagements only
              </span>
            </>
          )}
          <button
            onClick={() => setShowTour(true)}
            title="Product tour"
            className="ml-auto flex items-center justify-center h-7 w-7 rounded-full border border-slate-200 bg-white text-slate-500 hover:text-[#fa6793] hover:border-[#fa6793] transition-colors text-xs font-semibold shadow-sm"
          >
            ?
          </button>
        </div>
      }
    >
      <div className={`container mx-auto p-4 md:p-6 transition-opacity duration-150 ${isPending ? "opacity-60" : "opacity-100"}`}>
        {activeTab === "dashboard" && (
          <div data-tour="tab-dashboard">
            <DashboardTab
              coachProfile={coachProfile}
              coachSessions={coachSessions}
              activeTab={activeTab}
              setActiveTab={handleTabChange}
            />
          </div>
        )}

        {activeTab === "profile" && (
          <div data-tour="tab-profile">
            <ProfileTab
              coachProfile={coachProfile}
              user={user}
              showEditProfile={showEditProfile}
              setShowEditProfile={setShowEditProfile}
              handleUpdateCoachProfile={handleUpdateCoachProfile}
            />
          </div>
        )}

        {activeTab === "sessions" && (
          <div data-tour="tab-sessions">
            <SessionsTab
              coachSessions={coachSessions}
              formatDate={formatDate}
              coachProfile={coachProfile}
            />
          </div>
        )}

        {activeTab === "assessments" && (
          <div data-tour="tab-assessments">
            <AssessmentsTab coachProfile={coachProfile} />
          </div>
        )}

        {activeTab === "content" && (
          <div data-tour="tab-content">
            <ContentTab coachProfile={coachProfile} />
          </div>
        )}

        {activeTab === "notes" && (
          <NotesPage />
        )}

        {activeTab === "actions" && (
          <div data-tour="tab-actions">
            <ActionsPage />
          </div>
        )}
        {activeTab === "avatar" && (
          <div data-tour="tab-avatar">
            <>
              {transcriptId ? (
                <SessionAnalysisResults />
              ) : (
                <PracticeTab assignedLearners={assignedLearners} />
              )}
            </>
          </div>
        )}

        {activeTab === "availability" && (
          <div data-tour="tab-availability">
            <AvailabilityTab
              coachProfile={coachProfile}
              selectedDate={selectedDate}
              setSelectedDate={setSelectedDate}
              startTime={startTime}
              setStartTime={setStartTime}
              endTime={endTime}
              setEndTime={setEndTime}
              generalAvailability={generalAvailability}
              setGeneralAvailability={setGeneralAvailability}
              timezone={timezone}
              setTimezone={setTimezone}
              handleAddAvailabilitySlot={handleAddAvailabilitySlot}
              handleUpdateGeneralAvailability={handleUpdateGeneralAvailability}
              handleRemoveAvailabilitySlot={handleRemoveAvailabilitySlot}
              addAvailabilityMutation={addAvailabilityMutation}
              showEditProfile={showEditProfile}
              setShowEditProfile={setShowEditProfile}
              showNewSlotDialog={showNewSlotDialog}
              setShowNewSlotDialog={setShowNewSlotDialog}
              showRecurringSlotDialog={showRecurringSlotDialog}
              setShowRecurringSlotDialog={setShowRecurringSlotDialog}
            />
          </div>
        )}

        {activeTab === "coachees" && (
          <div data-tour="tab-coachees">
            <CoacheesTab
              coachProfile={coachProfile}
              coachSessions={coachSessions}
            />
          </div>
        )}

        {activeTab === "engagements" && (
          <div className="space-y-6" data-tour="tab-engagements">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold">Business Center</h1>
                <p className="text-muted-foreground">
                  Manage your coaching engagements and track progress
                </p>
              </div>
            </div>
            
            {/* <div style={{padding: '10px', backgroundColor: '#f0f8ff', margin: '10px 0', border: '1px solid #ccc'}}>
              Debug Info: isCompanyCoach = {String(isCompanyCoach)}, userType = {user?.userType}, userId = {user?.id}, loading = {String(companyCheckLoading)}
              <br/>
              Rendering: {companyCheckLoading ? 'Loading... ⏳' : (isCompanyCoach ? 'CompanyCoachEngagements 🔴' : 'EngagementsOnly 🔵')}
            </div> */}
            {companyCheckLoading ? (
              <div className="flex items-center justify-center p-8">
                <Loader2 className="h-6 w-6 animate-spin mr-2" />
                Checking company assignment...
              </div>
            ) : (
              isCompanyCoach ? <CompanyCoachEngagements /> : <EngagementsOnly />
            )}
          </div>
        )}

        {activeTab === "clients" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold">Clients</h1>
                <p className="text-muted-foreground">
                  Manage your client companies and individual clients
                </p>
              </div>
            </div>
            
            {/* <div style={{padding: '10px', backgroundColor: '#f0f8ff', margin: '10px 0', border: '1px solid #ccc'}}>
              Debug Info: isCompanyCoach = {String(isCompanyCoach)}, userType = {user?.userType}, userId = {user?.id}, loading = {String(companyCheckLoading)}
              <br/>
              Rendering: {companyCheckLoading ? 'Loading... ⏳' : (isCompanyCoach ? 'CompanyCoachClients 🔴' : 'ClientsOnly 🔵')}
            </div> */}
            {companyCheckLoading ? (
              <div className="flex items-center justify-center p-8">
                <Loader2 className="h-6 w-6 animate-spin mr-2" />
                Checking company assignment...
              </div>
            ) : (
              isCompanyCoach ? <CompanyCoachClients /> : <ClientsOnly />
            )}
            
          </div>
        )}

        {activeTab === "invoices" && !isCompanyCoach && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold">Invoices</h1>
                <p className="text-muted-foreground">
                  Manage your invoices and track payment status
                </p>
              </div>
            </div>
            
            <InvoicesOnly />
          </div>
        )}
       

        {activeTab === "payment-gateways" && !isCompanyCoach && (
      < >
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold">Payment Gateways</h1>
              <p className="text-muted-foreground">
                Connect and manage your payment providers (Stripe, Razorpay)
              </p>
            </div>
          </div>

          <ProfessionalPaymentGateway userType="coach" />
        </div>
      </ >
        )}

        {activeTab === "analytics" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold">Performance Analytics</h1>
                <p className="text-muted-foreground">
                  Track your coaching performance and key metrics
                </p>
              </div>
            </div>
            
            <CoachAnalytics coachId={coachProfile?.id} />
          </div>
        )}

        {activeTab === "reports" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold">Custom Reports</h1>
                <p className="text-muted-foreground">
                  Generate detailed reports on your coaching activities
                </p>
              </div>
            </div>
            
            <CoachReports coachId={coachProfile?.id} />
          </div>
        )}

        {activeTab === "settings" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold">Settings</h1>
                <p className="text-muted-foreground">
                  Manage your account preferences and display settings
                </p>
              </div>
            </div>
            
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <span>Currency Preferences</span>
                </CardTitle>
                <CardDescription>
                  Customize how financial information is displayed across your dashboard
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  Currency preferences functionality is being implemented. Coming soon!
                </p>
              </CardContent>
            </Card>
          </div>
        )}

      </div>

      {/* Add New Availability Slot Dialog */}
      <Dialog open={showNewSlotDialog} onOpenChange={setShowNewSlotDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add New Availability Slot</DialogTitle>
            <DialogDescription>
              Set a new date and time when you are available for coaching
              sessions.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="date">Date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !selectedDate && "text-muted-foreground",
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {selectedDate
                      ? format(selectedDate, "PPP")
                      : "Select a date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <CalendarComponent
                    mode="single"
                    selected={selectedDate}
                    onSelect={setSelectedDate}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="startTime">Start Time</Label>
                <Input
                  id="startTime"
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="endTime">End Time</Label>
                <Input
                  id="endTime"
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                />
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowNewSlotDialog(false)}
            >
              Cancel
            </Button>
            <Button
              onClick={() => {
                handleAddAvailabilitySlot();
                setShowNewSlotDialog(false);
              }}
              disabled={!selectedDate || startTime >= endTime}
            >
              Add Slot
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Recurring Availability Dialog */}
      <Dialog
        open={showRecurringSlotDialog}
        onOpenChange={setShowRecurringSlotDialog}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add Recurring Availability</DialogTitle>
            <DialogDescription>
              Set recurring time slots when you are regularly available for
              coaching sessions.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="day">Day of Week</Label>
              <Select value={selectedDay} onValueChange={setSelectedDay}>
                <SelectTrigger>
                  <SelectValue placeholder="Select day" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Monday">Monday</SelectItem>
                  <SelectItem value="Tuesday">Tuesday</SelectItem>
                  <SelectItem value="Wednesday">Wednesday</SelectItem>
                  <SelectItem value="Thursday">Thursday</SelectItem>
                  <SelectItem value="Friday">Friday</SelectItem>
                  <SelectItem value="Saturday">Saturday</SelectItem>
                  <SelectItem value="Sunday">Sunday</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="recurringStartTime">Start Time</Label>
                <Input
                  id="recurringStartTime"
                  type="time"
                  value={recurringStartTime}
                  onChange={(e) => setRecurringStartTime(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="recurringEndTime">End Time</Label>
                <Input
                  id="recurringEndTime"
                  type="time"
                  value={recurringEndTime}
                  onChange={(e) => setRecurringEndTime(e.target.value)}
                />
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="repeatWeekly"
                checked={repeatWeekly}
                onCheckedChange={(checked) => setRepeatWeekly(!!checked)}
              />
              <Label htmlFor="repeatWeekly">Repeat weekly</Label>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowRecurringSlotDialog(false)}
            >
              Cancel
            </Button>
            <Button
              onClick={() => {
                // Handle adding recurring availability
                const recurringAvailability = [
                  ...(coachProfile?.availability?.recurringAvailability || []),
                ];

                // Check if we already have an entry for this day
                const existingDayIndex = recurringAvailability.findIndex(
                  (item) => item.day === selectedDay,
                );

                if (existingDayIndex >= 0) {
                  // Add to existing day
                  recurringAvailability[existingDayIndex].slots.push({
                    startTime: recurringStartTime,
                    endTime: recurringEndTime,
                  });
                } else {
                  // Create new day entry
                  recurringAvailability.push({
                    day: selectedDay,
                    slots: [
                      {
                        startTime: recurringStartTime,
                        endTime: recurringEndTime,
                      },
                    ],
                    repeatWeekly,
                  });
                }

                // Update coach profile
                addAvailabilityMutation.mutate({
                  availability: {
                    ...coachProfile?.availability,
                    recurringAvailability,
                  },
                });

                setShowRecurringSlotDialog(false);
              }}
              disabled={recurringStartTime >= recurringEndTime}
            >
              Add Recurring Slot
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <CoachProductTour open={showTour} onClose={handleTourClose} onNavigate={handleTabChange} />
      <CoachProfilePrompt
        open={showProfilePrompt}
        missingFields={profileMissingFields}
        onComplete={handleProfilePromptComplete}
        onLater={handleProfilePromptLater}
      />
      <CoachPageTour
        open={showPageTour}
        onClose={() => setShowPageTour(false)}
        activeSection={getInitialActiveSection(activeTab)}
      />
    </ModernDashboardLayout>
  );
}
