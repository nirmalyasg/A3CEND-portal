import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import {
  CoachingSession as BaseCoachingSession,
  Coach as SchemaCoach,
} from "@shared/schema";
import { formatDateForDateTimeInput } from "@shared/timezone";
import { useCoachCheck } from "@/components/coaching/coach-check";
import { CancelSessionButton } from "@/components/coaching/CancelSessionButton";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { Badge } from "@/components/ui/badge"; // Define User interface for client-side operations
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
interface User {
  id: number;
  displayName: string;
  username?: string; // Added username field
  email?: string;
  profileImage?: string;
  userType?: string;
  isAdmin?: boolean;
}

// Extend CoachingSession to include the user-related fields that come from server joins
interface CoachingSession extends BaseCoachingSession {
  user?: User;
  creator?: User;
  coach?: {
    id: number;
    name: string;
    userId: number;
    user?: User;
  };
}
import { useAuth } from "@/hooks/use-auth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import {
  Calendar,
  Clock,
  Edit,
  Loader2,
  AlertTriangle,
  AlertCircle,
  CheckCircle,
  Video,
  Eye,
  ClipboardList,
  User,
  CalendarDays,
  List,
  Search,
  X,
  SearchX,
  CalendarClock,
} from "lucide-react";
import { format, parseISO, isFuture, isPast } from "date-fns";
import { z } from "zod";
import { Link, useParams } from "react-router-dom";
import { cn } from "@/lib/utils";

export function getStatusColor(status: string) {
  switch (status.toLowerCase()) {
    case "scheduled":
      return "bg-blue-100 text-blue-800";
    case "completed":
      return "bg-green-100 text-green-800";
    case "cancelled":
      return "bg-red-100 text-red-800";
    default:
      return "bg-gray-100 text-gray-800";
  }
}

function TeamsSetupAlert() {
  return (
    <Alert className="mb-4 bg-amber-50 border-amber-200 text-amber-800">
      <AlertTriangle className="h-4 w-4" />
      <AlertTitle>Microsoft Teams Not Configured</AlertTitle>
      <AlertDescription>
        Calendar invites and meeting links require Microsoft Teams
        configuration.{" "}
        <Link to="/teams-config" className="font-medium underline">
          Configure Teams
        </Link>
      </AlertDescription>
    </Alert>
  );
}

function CalendarInviteButton({
  sessionId,
  needsUpdate = false,
}: {
  sessionId: number;
  needsUpdate?: boolean;
}) {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  const handleSendInvite = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(
        `/api/calendar/coaching-session/${sessionId}/calendar-invite`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
        },
      );

      const result = await response.json();

      if (result.success) {
        toast({
          title: needsUpdate
            ? "Calendar invite updated"
            : "Calendar invite sent",
          description: needsUpdate
            ? "Teams meeting has been updated and new calendar invites have been sent"
            : "Teams meeting has been created and calendar invites have been sent",
        });
        queryClient.invalidateQueries({ queryKey: ["/api/coaching-sessions"] });
      } else {
        throw new Error(result.error || "Failed to create calendar invite");
      }
    } catch (error) {
      console.error("Calendar invite error:", error);
      toast({
        title: `Failed to ${needsUpdate ? "update" : "send"} calendar invite`,
        description:
          error instanceof Error ? error.message : "Unknown error occurred",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Button
      size="sm"
      variant={needsUpdate ? "default" : "outline"}
      className={`w-full ${needsUpdate ? "bg-blue-600 hover:bg-blue-700" : ""}`}
      onClick={handleSendInvite}
      disabled={isLoading}
    >
      {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
      {needsUpdate ? "Update Calendar Invite" : "Generate Meeting Link"}
    </Button>
  );
}

// User interface is already defined above

function SessionCard({
  session,
  onEditSession,
}: {
  session: CoachingSession;
  onEditSession?: (session: CoachingSession) => void;
}) {
  const { data: coaches } = useQuery<Coach[]>({
    queryKey: ["/api/coaches"],
  });

  // User information from the session directly (coming from server)
  const learner = session.user;

  // Creator information from the session directly if it exists
  const creator = session.creator;

  // Enhanced debugging to understand how admin scheduling is detected
  console.log("Session details:", session, {
    sessionId: session.id,
    userId: session.userId,
    createdBy: session.createdBy,
    user: session.user,
    creator: session.creator,
    learner: learner,
    isLearnerCreated: creator?.id === session.userId,
    isAdminCreated: creator?.userType === "admin",
    creatorDifferentFromUser: creator && creator.id !== session.userId,
  });
  // Determine if this was admin-scheduled by checking ONLY if creator exists and is an admin
  // We need to be strict about what qualifies as "admin-scheduled"
  const isAdminScheduled = creator?.userType === "admin";

  // For display purposes, we'll show creator info based on availability
  const creatorDisplayName =
    creator?.displayName ||
    (isAdminScheduled ? "Admin" : learner?.displayName || "Unknown");

  // Display different text based on whether session was scheduled by admin or learner
  const organizerLabel = isAdminScheduled
    ? `Admin (on behalf of ${learner?.displayName || "learner"})`
    : creator?.displayName || learner?.displayName || "Unknown";
  const { toast } = useToast();

  // Coach cancel functionality has been moved to the CancelSessionButton component

  const getCoachName = (coachId: number) => {
    const coach = coaches?.find((c) => c.id === coachId);
    return coach ? coach.name || `Coach ${coach.userId}` : "Unknown Coach";
  };

  // Only show edit/cancel options for upcoming sessions
  const isUpcoming = isFuture(new Date(session.scheduledAt));
  const isPastSession = isPast(new Date(session.scheduledAt));
  const isCancelled = session.status === "cancelled";
  const isCompleted = session.status === "completed";

  // Check if session is within 15 minutes of start time or is in progress
  const sessionDate = new Date(session.scheduledAt);
  const now = new Date();
  const fifteenMinBefore = new Date(sessionDate.getTime() - 15 * 60000);
  const thirtyMinAfter = new Date(
    sessionDate.getTime() + session.duration * 60000 + 30 * 60000,
  );
  const canJoin =
    isUpcoming && now >= fifteenMinBefore && now <= thirtyMinAfter;

  // Get time remaining for upcoming sessions
  const getTimeRemaining = () => {
    if (!isUpcoming) return null;

    const diffMs = sessionDate.getTime() - now.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    const diffHours = Math.floor(
      (diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60),
    );
    const diffMinutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));

    if (diffDays > 0) {
      return `${diffDays} day${diffDays > 1 ? "s" : ""} ${diffHours} hr${diffHours > 1 ? "s" : ""} remaining`;
    } else if (diffHours > 0) {
      return `${diffHours} hr${diffHours > 1 ? "s" : ""} ${diffMinutes} min remaining`;
    } else if (diffMinutes > 0) {
      return `${diffMinutes} min remaining`;
    } else {
      return "Starting now";
    }
  };

  // handleCancel has been moved to the CancelSessionButton component

  return (
    <Card
      key={session.id}
      className={`flex flex-col ${isUpcoming ? "border-l-4 border-primary" : isCompleted ? "border-l-4 border-green-500" : isCancelled ? "border-l-4 border-red-500" : "border-l-4 border-muted"}`}
    >
      <CardHeader className="pb-2">
        {/* TITLE - First row */}
        <div className="flex justify-between items-start">
          <CardTitle>
            {session.topic || `Session with ${getCoachName(session.coachId)}`}
          </CardTitle>
          <div className="flex items-center space-x-2">
            <span
              className={`text-xs px-2 py-1 rounded-full font-medium ${getStatusColor(session.status)}`}
            >
              {session.status.charAt(0).toUpperCase() + session.status.slice(1)}
            </span>
            {session.meetingNeedsUpdate && (
              <div className="group relative cursor-help">
                <AlertCircle className="h-5 w-5 text-red-500" />
                <span className="absolute hidden group-hover:inline-block bg-black text-white text-xs rounded px-2 py-1 -mt-1 ml-5 z-10">
                  Calendar invite needs to be updated
                </span>
              </div>
            )}
          </div>
        </div>

        {/* PARTICIPANTS - Second row */}
        <div className="mt-2 text-xs text-muted-foreground mb-1">
          Participants
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {/* Coach information */}
          <div className="flex items-center bg-slate-50 px-3 py-1.5 rounded-md">
            <div className="h-6 w-6 rounded-full bg-primary/10 text-primary flex items-center justify-center mr-2">
              <span className="font-medium">C</span>
            </div>
            <div>
              <div className="text-sm font-medium">
                {getCoachName(session.coachId)}
              </div>
              <div className="text-xs text-muted-foreground">Coach</div>
            </div>
          </div>

          {/* Learner information - always show, even if we have to display placeholder */}
          <div className="flex items-center bg-slate-50 px-3 py-1.5 rounded-md">
            {learner?.profileImage ? (
              <img
                src={learner.profileImage}
                alt={learner.displayName || "Learner"}
                className="h-6 w-6 rounded-full mr-2 object-cover"
              />
            ) : (
              <div className="h-6 w-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center mr-2">
                <span className="font-medium">
                  {learner?.displayName ? learner.displayName.charAt(0) : "L"}
                </span>
              </div>
            )}
            <div>
              <div className="text-sm font-medium">
                {learner?.displayName ||
                  learner?.username ||
                  learner?.email || (
                    <span className="opacity-70 italic">Unknown Learner</span>
                  )}
              </div>
              <div className="text-xs text-muted-foreground">Learner</div>
            </div>
          </div>

          {/* Organizer information */}
          <div className="flex items-center bg-slate-50 px-3 py-1.5 rounded-md">
            <div className="h-6 w-6 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center mr-2">
              <span className="font-medium">O</span>
            </div>
            <div>
              <div className="text-sm font-medium">
                {isAdminScheduled ? (
                  <>
                    <span>{creator?.displayName || "Admin"}</span>
                    <span className="ml-1 text-xs text-amber-600">
                      (for{" "}
                      {learner?.displayName ||
                        learner?.username ||
                        learner?.email ||
                        "Learner"}
                      )
                    </span>
                  </>
                ) : (
                  <>
                    {creator?.displayName ||
                      creator?.username ||
                      creator?.email ||
                      learner?.displayName ||
                      "Unknown"}
                  </>
                )}
              </div>
              <div className="text-xs text-muted-foreground">Organizer</div>
            </div>
          </div>
        </div>

        {/* DATE AND TIME - Third row */}
        <div className="mt-2 flex items-center gap-4">
          <div className="flex items-center text-sm">
            <Calendar className="h-4 w-4 mr-2 text-muted-foreground" />
            {format(new Date(session.scheduledAt), "PPP p")}
          </div>
          <div className="flex items-center text-sm">
            <Clock className="h-4 w-4 mr-2 text-muted-foreground" />
            {session.duration} minutes
          </div>
        </div>
      </CardHeader>

      <CardContent className="flex-1 pt-0">
        <div className="space-y-3">
          {/* Session notes if available */}
          {session.notes && (
            <div className="text-sm mt-2 text-muted-foreground">
              <p>{session.notes}</p>
            </div>
          )}

          {/* Session status information */}
          {session.status === "scheduled" && isUpcoming && (
            <div className="flex items-center mt-2 mb-2 bg-blue-50 p-2.5 rounded-md">
              <Video className="h-4 w-4 text-blue-600 mr-2.5" />
              <div className="flex-1">
                <div className="text-xs font-medium text-blue-700">
                  {canJoin
                    ? "Join session now"
                    : "Session joining available 15 minutes before start time"}
                </div>
                <div className="text-xs text-blue-600 mt-0.5">
                  {getTimeRemaining()}
                </div>
              </div>
            </div>
          )}

          {session.status === "completed" && (
            <div className="flex items-center mt-2 mb-2 bg-green-50 p-2.5 rounded-md">
              <CheckCircle className="h-4 w-4 text-green-600 mr-2.5" />
              <div className="text-xs text-green-700">
                <span className="font-medium">
                  Session completed on{" "}
                  {format(new Date(session.scheduledAt), "PPP")}
                </span>
              </div>
            </div>
          )}

          {session.status === "cancelled" && (
            <div className="flex items-center mt-2 mb-2 bg-red-50 p-2.5 rounded-md">
              <AlertCircle className="h-4 w-4 text-red-600 mr-2.5" />
              <div className="text-xs text-red-700">
                <span className="font-medium">Session cancelled</span>
              </div>
            </div>
          )}

          {/* MEETING INFORMATION - Fourth row */}
          {session.meetingUrl && (
            <div className="mt-2 p-3 bg-blue-50 border border-blue-100 rounded-md">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-medium text-blue-800">
                    {session.meetingType === "teams"
                      ? "Microsoft Teams Meeting"
                      : session.meetingType === "jitsi"
                        ? "In-App Meeting"
                        : "Online Meeting"}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Join this coaching session online
                  </p>

                  {/* Display the meeting URL in a format similar to learner views */}
                  <div className="mt-2 p-2 bg-white rounded overflow-hidden border border-blue-100">
                    <p
                      className="text-xs text-gray-600 font-mono truncate"
                      title={session.meetingUrl}
                    >
                      {session.meetingUrl.length > 40
                        ? `${session.meetingUrl.substring(0, 40)}...`
                        : session.meetingUrl}
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  {/* For Teams meetings, only show "Join Meeting" button */}
                  {/* Handle different meeting types appropriately */}
                  {session.meetingType === "jitsi" ? (
                    <Link
                      to={`/coaching/sessions/${session.id}/meeting`}
                      className="inline-flex h-8 items-center justify-center rounded-md bg-green-600 px-3 py-1 text-xs font-medium text-white hover:bg-green-700 focus-visible:outline-none"
                    >
                      Open Meeting
                    </Link>
                  ) : session.meetingUrl ? (
                    <a
                      href={session.meetingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-8 items-center justify-center rounded-md bg-blue-600 px-3 py-1 text-xs font-medium text-white hover:bg-blue-700 focus-visible:outline-none"
                    >
                      Join Meeting
                    </a>
                  ) : (
                    <Link
                      to={`/coaching-session-details/${session.id}`}
                      className="inline-flex h-8 items-center justify-center rounded-md bg-green-600 px-3 py-1 text-xs font-medium text-white hover:bg-green-700 focus-visible:outline-none"
                    >
                      View Details
                    </Link>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </CardContent>

      {/* ACTIONS - Last row */}
      <CardFooter className="flex flex-col gap-3 pt-4">
        <div className="flex justify-end gap-2 w-full">
          {/* View Notes button for completed or cancelled sessions */}
          {(isCompleted || isCancelled) && (
            <Button
              variant="outline"
              size="sm"
              asChild
              className="h-8 px-3 py-1 text-xs"
            >
              <Link to={`/coaching/notes-and-actions?session=${session.id}`}>
                <span className="flex items-center gap-1">
                  <ClipboardList className="h-3.5 w-3.5" />
                  View Notes
                </span>
              </Link>
            </Button>
          )}

          <Button
            variant="outline"
            size="sm"
            asChild
            className="h-8 px-3 py-1 text-xs"
          >
            <Link to={`/coaching/sessions/${session.id}`}>
              <span className="flex items-center gap-1">
                <Eye className="h-3.5 w-3.5" />
                View Details
              </span>
            </Link>
          </Button>

          {canJoin && (
            <Button
              size="sm"
              asChild
              className="h-8 px-3 py-1 text-xs bg-primary hover:bg-primary/90"
            >
              {session.meetingType === "jitsi" ? (
                <Link to={`/coaching/sessions/${session.id}/meeting`}>
                  <span className="flex items-center gap-1">
                    <Video className="h-3.5 w-3.5" />
                    Open Meeting
                  </span>
                </Link>
              ) : session.meetingUrl ? (
                <a
                  href={session.meetingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span className="flex items-center gap-1">
                    <Video className="h-3.5 w-3.5" />
                    Join Meeting
                  </span>
                </a>
              ) : (
                <Link to={`/coaching/sessions/${session.id}`}>
                  <span className="flex items-center gap-1">
                    <Video className="h-3.5 w-3.5" />
                    View Session
                  </span>
                </Link>
              )}
            </Button>
          )}
        </div>

        {isUpcoming && !isCancelled && (
          <div className="flex gap-2 w-full">
            {onEditSession && (
              <Button
                variant="outline"
                className="flex-1 flex items-center gap-2"
                onClick={() => onEditSession(session)}
              >
                <Edit className="h-4 w-4" />
                Edit Details
              </Button>
            )}
            <CancelSessionButton sessionId={session.id} />
          </div>
        )}

        {/* If no meeting URL exists, show the generate button */}
        {!session.meetingUrl && isUpcoming && !isCancelled && (
          <CalendarInviteButton sessionId={session.id} />
        )}

        {/* If meeting exists and needs update, show the update button */}
        {session.meetingUrl &&
          session.meetingNeedsUpdate &&
          isUpcoming &&
          !isCancelled && (
            <CalendarInviteButton sessionId={session.id} needsUpdate={true} />
          )}
      </CardFooter>
    </Card>
  );
}

// Coach availability slot interface
interface AvailabilitySlot {
  date: string;
  startTime: string;
  endTime: string;
  status: "available" | "booked" | "tentative";
  sessionId?: number;
}

// Coach recurring availability interface
interface RecurringAvailability {
  day: string; // Monday, Tuesday, etc.
  slots: {
    start: string;
    end: string;
    startTime?: string; // For compatibility with the other interface
    endTime?: string; // For compatibility with the other interface
  }[];
}

// Complete coach availability interface
interface CoachAvailability {
  availabilitySlots: AvailabilitySlot[];
  recurringAvailability: RecurringAvailability[];
  generalAvailability: string;
  timezone: string;
}

interface Coach {
  id: number;
  userId: number;
  name: string;
  bio: string;
  expertiseAreas: string[];
  languages: string[];
  location: string;
  hourlyRate: number;
  currency: string;
  availability?: CoachAvailability;
  isActive: boolean;
  user?: {
    id: number;
    username: string;
    email: string;
    displayName: string;
  };
}

const sessionFormSchema = z.object({
  scheduledAt: z.string().refine(
    (val) => {
      const date = new Date(val);
      return !isNaN(date.getTime()) && date > new Date();
    },
    {
      message: "Session must be scheduled in the future",
    },
  ),
  duration: z
    .number()
    .min(15, "Duration must be at least 15 minutes")
    .max(180, "Duration cannot exceed 3 hours"),
  notes: z.string().optional(),
  topic: z.string().optional(),
  meetingType: z.enum(["teams", "jitsi"]),
});

type SessionFormValues = z.infer<typeof sessionFormSchema>;

export function ScheduleSessionForm({
  onScheduled,
  initialCoachId,
}: {
  onScheduled: () => void;
  initialCoachId?: string;
}) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [selectedCoach, setSelectedCoach] = useState<number | null>(
    initialCoachId ? parseInt(initialCoachId) : null,
  );
  const [selectedLearner, setSelectedLearner] = useState<number | null>(null);
  const [availableTimeSlots, setAvailableTimeSlots] = useState<string[]>([]);
  const [isTimeSlotValid, setIsTimeSlotValid] = useState<boolean>(true);

  // Check if the current user is an admin
  const isAdmin = user?.userType === "admin";

  // Get assigned coach information using the useCoachCheck hook
  const {
    hasAssignedCoach,
    assignedCoaches,
    isLoading: loadingAssignedCoaches,
  } = useCoachCheck();

  // Fetch all coaches to get their details
  const { data: allCoaches, isLoading: loadingAllCoaches } = useQuery<Coach[]>({
    queryKey: ["/api/coaches"],
    // We need this regardless of admin status to get coach details
  });

  // If user has an assigned coach and no coach is selected, auto-select their assigned coach
  useEffect(() => {
    if (
      !isAdmin &&
      hasAssignedCoach &&
      assignedCoaches?.length > 0 &&
      !selectedCoach
    ) {
      // Select the first assigned coach
      setSelectedCoach(assignedCoaches[0].coachId);
    }
  }, [hasAssignedCoach, assignedCoaches, selectedCoach, isAdmin]);

  // Form setup
  const form = useForm<SessionFormValues>({
    resolver: zodResolver(sessionFormSchema),
    defaultValues: {
      scheduledAt: new Date(Date.now() + 24 * 60 * 60 * 1000)
        .toISOString()
        .slice(0, 16),
      duration: 60,
      notes: "",
      topic: "",
      meetingType: "jitsi",
    },
  });

  // Fetch the list of coaches (only for admin users)
  const { data: coaches, isLoading: loadingCoaches } = useQuery<Coach[]>({
    queryKey: ["/api/coaches"],
    enabled: isAdmin, // Only fetch all coaches if user is admin
  });

  // Fetch the list of learners (only for admin users)
  const { data: learnersResponse, isLoading: loadingLearners } = useQuery({
    queryKey: ["/api/users", "learner"],
    queryFn: async () => {
      const response = await fetch("/api/users?userType=learner");
      return response.json();
    },
    enabled: isAdmin, // Only fetch if user is admin
  });

  // Extract learners from response
  const learners = learnersResponse?.success ? learnersResponse.data : [];

  // Fetch the selected coach's availability
  const { data: coachAvailability, isLoading: loadingAvailability } = useQuery<{
    success: boolean;
    data: CoachAvailability;
  }>({
    queryKey: [`/api/coaches/${selectedCoach}/availability`],
    enabled: !!selectedCoach, // Only run this query when a coach is selected
  });

  // Process coach availability to generate time slots
  useEffect(() => {
    if (coachAvailability?.success && coachAvailability.data) {
      const availability = coachAvailability.data;
      const availableSlots: string[] = [];

      console.log(
        "[DEBUG] Raw availability slots:",
        availability.availabilitySlots,
      );
      console.log(
        "[DEBUG] Looking at session booking for coach:",
        selectedCoach,
      );

      // Process specific date slots (availabilitySlots)
      if (
        availability.availabilitySlots &&
        availability.availabilitySlots.length > 0
      ) {
        // Log the status of each slot for debugging
        availability.availabilitySlots.forEach((slot) => {
          console.log(
            `[DEBUG] Slot ${slot.date} ${slot.startTime} has status: ${slot.status}`,
          );
        });

        // Filter to only include slots with status 'available'
        const filteredSlots = availability.availabilitySlots.filter((slot) => {
          // Strict checking for available status only - exclude booked or tentative
          const isSlotAvailable = slot.status === "available";
          console.log(
            `[DEBUG] Is slot ${slot.date} ${slot.startTime} available? ${isSlotAvailable}`,
          );
          return isSlotAvailable;
        });

        console.log("[DEBUG] Filtered slots:", filteredSlots);

        filteredSlots.forEach((slot) => {
          const dateStr = slot.date;
          const startTime = slot.startTime;
          // Create datetime string in format YYYY-MM-DDThh:mm
          const datetimeStr = `${dateStr}T${startTime}`;
          availableSlots.push(datetimeStr);
        });
      }

      // Process recurring weekly slots (recurringAvailability)
      // if (
      //   availability.recurringAvailability &&
      //   availability.recurringAvailability.length > 0
      // ) {
      //   console.log("[DEBUG] Processing recurring availability");

      //   // Get next 4 weeks of dates
      //   const today = new Date();
      //   const next4Weeks = new Date(today);
      //   next4Weeks.setDate(today.getDate() + 28);

      //   const dayMapping: { [key: string]: number } = {
      //     Monday: 1,
      //     Tuesday: 2,
      //     Wednesday: 3,
      //     Thursday: 4,
      //     Friday: 5,
      //     Saturday: 6,
      //     Sunday: 0,
      //   };

      //   // For each day in recurring availability
      //   availability.recurringAvailability.forEach((recurring) => {
      //     const dayOfWeek = dayMapping[recurring.day];
      //     if (
      //       dayOfWeek !== undefined &&
      //       recurring.slots &&
      //       recurring.slots.length > 0
      //     ) {
      //       console.log(`[DEBUG] Processing slots for ${recurring.day}`);

      //       // Generate dates for the next 4 weeks for this day
      //       let currentDate = new Date(today);
      //       while (currentDate <= next4Weeks) {
      //         if (currentDate.getDay() === dayOfWeek && currentDate > today) {
      //           const dateStr = currentDate.toISOString().split("T")[0];

      //           // Check if this date already has a booked appointment from availabilitySlots
      //           // If a date has a booked slot, we don't want to generate recurring slots for it
      //           const dateHasBookedSlot = availability.availabilitySlots.some(
      //             (slot) => slot.date === dateStr && slot.status === "booked",
      //           );

      //           if (!dateHasBookedSlot) {
      //             // Add each time slot for this day
      //             recurring.slots.forEach((slot) => {
      //               // Support both slot formats: {start, end} and {startTime, endTime}
      //               const startTime = slot.startTime || slot.start;
      //               const endTime = slot.endTime || slot.end;

      //               // Check if this specific time slot is already booked
      //               const timeSlotIsBooked =
      //                 availability.availabilitySlots.some(
      //                   (existingSlot) =>
      //                     existingSlot.date === dateStr &&
      //                     existingSlot.startTime === startTime &&
      //                     existingSlot.status === "booked",
      //                 );

      //               if (!timeSlotIsBooked) {
      //                 const datetimeStr = `${dateStr}T${startTime}`;
      //                 console.log(
      //                   `[DEBUG] Adding recurring slot: ${datetimeStr}`,
      //                 );
      //                 availableSlots.push(datetimeStr);
      //               } else {
      //                 console.log(
      //                   `[DEBUG] Skipping already booked recurring slot: ${dateStr}T${startTime}`,
      //                 );
      //               }
      //             });
      //           } else {
      //             console.log(
      //               `[DEBUG] Skipping date with booked slots: ${dateStr}`,
      //             );
      //           }
      //         }
      //         currentDate.setDate(currentDate.getDate() + 1);
      //       }
      //     }
      //   });
      // }

      // Sort the slots chronologically
      availableSlots.sort();

      // Filter out past slots
      const now = new Date();
      const validSlots = availableSlots.filter((slot) => new Date(slot) > now);

      setAvailableTimeSlots(validSlots);
    }
  }, [coachAvailability]);

  // Validate that the selected time is within available slots
  useEffect(() => {
    if (!form || !selectedCoach || availableTimeSlots.length === 0) {
      // If no coach is selected or no slots available, any time is valid
      setIsTimeSlotValid(true);
      return;
    }

    try {
      const scheduledAt = form.getValues("scheduledAt");

      // If no time is selected yet, use the first available slot
      if (!scheduledAt && availableTimeSlots.length > 0) {
        form.setValue("scheduledAt", availableTimeSlots[0]);
        setIsTimeSlotValid(true);
        return;
      }
      console.log("availableTimeSlots", availableTimeSlots);
      if (!availableTimeSlots?.length) return;
      // Check if selected time is in available slots
      const isValid = availableTimeSlots.some((slot, i) => {
        const slotTime = new Date(slot).getTime();
        const selectedTime = new Date(scheduledAt).getTime();
        // Allow a 5-minute window for matching
        return Math.abs(slotTime - selectedTime) < 5 * 60 * 1000;
      });

      setIsTimeSlotValid(isValid);
    } catch (error) {
      console.error("Error validating time slot:", error);
      setIsTimeSlotValid(true); // Fallback to allowing any time
    }
  }, [selectedCoach, availableTimeSlots, form, form.watch("scheduledAt")]);

  const createMutation = useMutation({
    mutationFn: async (data: SessionFormValues & { userId?: number }) => {
      try {
        const response = await fetch("/api/coaching-sessions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            ...data,
            coachId: selectedCoach,
            status: "scheduled",
            ...(isAdmin && selectedLearner ? { userId: selectedLearner } : {}),
          }),
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.message || "Failed to schedule session");
        }

        return result;
      } catch (error) {
        console.error("Session scheduling error:", error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/coaching-sessions"] });
      toast({ title: "Session scheduled successfully" });
      form.reset();
      onScheduled();
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to schedule session",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: SessionFormValues) => {
    if (!selectedCoach) {
      toast({
        title: "Please select a coach",
        variant: "destructive",
      });
      return;
    }

    if (isAdmin && !selectedLearner) {
      toast({
        title: "Please select a learner",
        variant: "destructive",
      });
      return;
    }
    console.log(data);
    return;
    // The userId is now handled in the JSON.stringify of the request body
    createMutation.mutate(data);
  };

  if (loadingAvailability || loadingCoaches || loadingAssignedCoaches) {
    return <Skeleton className="h-10 w-full" />;
  }

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4">
          <label className="block text-sm font-medium mb-2">Select Coach</label>

          {/* Loading state */}
          {(loadingCoaches || loadingAssignedCoaches) && (
            <Skeleton className="h-10 w-full" />
          )}

          {/* Admin view - show all coaches */}
          {!loadingCoaches && isAdmin && (
            <div className="grid gap-2 grid-cols-1 sm:grid-cols-2">
              {coaches?.map((coach) => (
                <div
                  key={coach.id}
                  onClick={() => setSelectedCoach(coach.id)}
                  className={`
                    border rounded-md p-3 cursor-pointer transition-colors
                    ${selectedCoach === coach.id ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"}
                  `}
                >
                  <div className="font-medium">{coach.name}</div>
                  <div className="text-xs text-muted-foreground mt-1">
                    {coach.expertiseAreas?.join(", ")}
                  </div>
                </div>
              ))}
              {(!coaches || coaches.length === 0) && (
                <div className="text-muted-foreground text-sm">
                  No coaches available
                </div>
              )}
            </div>
          )}

          {/* Learner view - show only assigned coaches */}
          {!loadingAssignedCoaches && !isAdmin && (
            <>
              {hasAssignedCoach ? (
                <div className="grid gap-2 grid-cols-1 sm:grid-cols-1">
                  {assignedCoaches.map((assignment) => {
                    // Get coach ID from the assignment
                    const coachId = assignment.coachId;

                    // Find coach details in the allCoaches array
                    const coachDetails = allCoaches?.find(
                      (coach) => coach.id === coachId,
                    );

                    // Use coach name from details if available, otherwise fallback to a default
                    const coachName = coachDetails?.name || `Coach ${coachId}`;

                    return (
                      <div
                        key={coachId}
                        onClick={() => setSelectedCoach(coachId)}
                        className={`
                          border rounded-md p-3 cursor-pointer transition-colors
                          ${selectedCoach === coachId ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"}
                        `}
                      >
                        <div className="font-medium">{coachName}</div>
                        <div className="text-xs text-muted-foreground mt-1">
                          Your assigned coach
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="p-4 bg-amber-50 border border-amber-200 rounded-md">
                  <p className="text-amber-800">
                    You have not been assigned a coach yet.
                  </p>
                  <p className="text-sm text-amber-700 mt-1">
                    Please contact an administrator to get a coach assigned to
                    you.
                  </p>
                </div>
              )}
            </>
          )}
        </div>

        {isAdmin && (
          <div className="mb-4">
            <label className="block text-sm font-medium mb-2">
              Select Learner (Admin Only)
            </label>
            {loadingLearners ? (
              <Skeleton className="h-10 w-full" />
            ) : (
              <Select
                value={selectedLearner?.toString() || ""}
                onValueChange={(value) => setSelectedLearner(parseInt(value))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a learner" />
                </SelectTrigger>
                <SelectContent>
                  {learners?.map((learner) => (
                    <SelectItem key={learner.id} value={learner.id.toString()}>
                      {learner.displayName || learner.username} ({learner.email}
                      )
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            {!loadingLearners && (!learners || learners.length === 0) && (
              <div className="text-muted-foreground text-sm">
                No learners available
              </div>
            )}
            <p className="text-xs text-muted-foreground mt-1">
              As an admin, you can schedule sessions on behalf of learners
            </p>
          </div>
        )}

        <FormField
          control={form.control}
          name="scheduledAt"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Date and Time</FormLabel>
              {selectedCoach && !loadingAvailability ? (
                <>
                  {availableTimeSlots.length > 0 ? (
                    <>
                      <FormControl>
                        <Select
                          value={field.value}
                          onValueChange={field.onChange}
                        >
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Select an available time slot" />
                          </SelectTrigger>
                          <SelectContent>
                            {availableTimeSlots.map((slot, index) => {
                              // Create date and display it in IST format without conversion
                              // since we're assuming slot time is already in IST
                              const date = new Date(slot);
                              return (
                                <SelectItem key={index} value={slot}>
                                  {format(date, "PPP p")} (IST)
                                </SelectItem>
                              );
                            })}
                          </SelectContent>
                        </Select>
                      </FormControl>
                      <p className="text-sm text-muted-foreground mt-1">
                        Please select from the coach's available time slots
                      </p>
                    </>
                  ) : (
                    <div className="p-4 border border-amber-200 bg-amber-50 rounded-md">
                      <p className="text-amber-800">
                        This coach has no available time slots in the next 4
                        weeks. Please select a different coach or contact them
                        directly to arrange a time.
                      </p>
                    </div>
                  )}
                </>
              ) : (
                <>
                  <FormControl>
                    {selectedCoach && availableTimeSlots.length > 0 ? (
                      <Select
                        value={field.value}
                        onValueChange={field.onChange}
                        disabled={!selectedCoach}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select an available time slot" />
                        </SelectTrigger>
                        <SelectContent>
                          {availableTimeSlots.map((slot, index) => {
                            // Create date and display it in IST format without conversion
                            const date = new Date(slot);
                            return (
                              <SelectItem key={index} value={slot}>
                                {format(date, "PPP p")} (IST)
                              </SelectItem>
                            );
                          })}
                        </SelectContent>
                      </Select>
                    ) : (
                      <div>
                        <Input
                          type="datetime-local"
                          {...field}
                          value={
                            field.value
                              ? new Date(field.value).toISOString().slice(0, 16)
                              : ""
                          }
                          onChange={(e) => field.onChange(e.target.value)}
                          disabled={!selectedCoach} // Disable the field when no coach is selected
                        />
                        <p className="text-xs text-muted-foreground mt-1">
                          Time is in Indian Standard Time (IST)
                        </p>
                      </div>
                    )}
                  </FormControl>
                  {selectedCoach && loadingAvailability && (
                    <div className="flex items-center space-x-2 mt-2">
                      <Loader2 className="h-4 w-4 text-muted-foreground animate-spin" />
                      <p className="text-sm text-muted-foreground">
                        Loading coach's availability...
                      </p>
                    </div>
                  )}
                  {!selectedCoach && (
                    <p className="text-sm text-muted-foreground mt-1">
                      Select a coach to see their available time slots
                    </p>
                  )}
                </>
              )}
              {selectedCoach && !isTimeSlotValid && (
                <p className="text-sm text-red-500 mt-1">
                  The selected time is not available. Please choose from the
                  available slots.
                </p>
              )}
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="duration"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Duration (minutes)</FormLabel>
              <FormControl>
                <Input
                  type="number"
                  {...field}
                  onChange={(e) => field.onChange(parseInt(e.target.value))}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="topic"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Topic</FormLabel>
              <FormControl>
                <Input {...field} placeholder="Meeting topic" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="notes"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Session Notes</FormLabel>
              <FormControl>
                <Textarea
                  {...field}
                  placeholder="What would you like to discuss?"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="meetingType"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Meeting Type</FormLabel>
              <Select value={field.value} onValueChange={field.onChange}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select meeting type" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="jitsi">In-App Meeting</SelectItem>
                  <SelectItem value="teams">Microsoft Teams</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-sm text-muted-foreground mt-1">
                Calendar invites will be generated for online meetings
              </p>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button
          type="submit"
          disabled={createMutation.isPending || !selectedCoach}
        >
          {createMutation.isPending && (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          )}
          Schedule Session
        </Button>
      </form>
    </Form>
  );
}

const editSessionSchema = z.object({
  scheduledAt: z.string().refine(
    (val) => {
      const date = new Date(val);
      return !isNaN(date.getTime()) && date > new Date();
    },
    {
      message: "Session must be scheduled in the future",
    },
  ),
  duration: z
    .number()
    .min(15, "Duration must be at least 15 minutes")
    .max(180, "Duration cannot exceed 3 hours"),
  notes: z.string().optional(),
  topic: z.string().optional(),
  meetingType: z.enum(["teams", "jitsi"]),
  status: z.enum(["scheduled", "completed", "cancelled"]),
});
type EditSessionValues = z.infer<typeof editSessionSchema>;

export function EditSessionForm({
  session,
  onUpdated,
  onCancel,
}: {
  session: CoachingSession;
  onUpdated: () => void;
  onCancel: () => void;
}) {
  const { toast } = useToast();
  const [availableTimeSlots, setAvailableTimeSlots] = useState<string[]>([]);
  const [isTimeSlotValid, setIsTimeSlotValid] = useState<boolean>(true);

  const [selectedCoach, setSelectedCoach] = useState<number | null>(
    session?.coachId,
  );

  // Format the date for the form input, preserving the IST timezone
  // Instead of using the formatter, just use a direct approach for now to avoid import issues
  const sessionDate = new Date(session.scheduledAt);
  const formattedDate = format(sessionDate, "yyyy-MM-dd'T'HH:mm");

  console.log(
    `[Edit Session] Using original session date: ${sessionDate}, formatted as: ${formattedDate}`,
  );

  const form = useForm<EditSessionValues>({
    resolver: zodResolver(editSessionSchema),
    defaultValues: {
      scheduledAt: formattedDate, // Use the formatted date string directly
      duration: session.duration,
      notes: session.notes || "",
      topic: session.topic || "",
      meetingType: session.meetingType as any,
      status: session.status as any,
    },
  });

  const { data: coachAvailability, isLoading: loadingAvailability } = useQuery<{
    success: boolean;
    data: CoachAvailability;
  }>({
    queryKey: [`/api/coaches/${selectedCoach}/availability`],
    enabled: !!selectedCoach, // Only run this query when a coach is selected
  });

  // Process coach availability to generate time slots
  useEffect(() => {
    if (coachAvailability?.success && coachAvailability.data) {
      const availability = coachAvailability.data;
      const availableSlots: string[] = [];

      console.log(
        "[DEBUG] Raw availability slots:",
        availability.availabilitySlots,
      );
      console.log(
        "[DEBUG] Looking at session booking for coach:",
        selectedCoach,
      );

      // Process specific date slots (availabilitySlots)
      if (
        availability.availabilitySlots &&
        availability.availabilitySlots.length > 0
      ) {
        // Log the status of each slot for debugging
        availability.availabilitySlots.forEach((slot) => {
          console.log(
            `[DEBUG] Slot ${slot.date} ${slot.startTime} has status: ${slot.status}`,
          );
        });
        const formatDate = (slot: AvailabilitySlot) => {
          const dateStr = slot.date;
          const startTime = slot.startTime;
          return `${dateStr}T${startTime}`;
        };
        // Filter to only include slots with status 'available'
        const filteredSlots = availability.availabilitySlots.filter((slot) => {
          //this slot is the one we are editing, so we need to include it
          //in available slots even if it is booked
          if (formatDate(slot) === formattedDate) {
            return true;
          }
          // Strict checking for available status only - exclude booked or tentative
          const isSlotAvailable = slot.status === "available";
          console.log(
            `[DEBUG] Is slot ${slot.date} ${slot.startTime} available? ${isSlotAvailable}`,
          );
          return isSlotAvailable;
        });

        console.log("[DEBUG] Filtered slots:", filteredSlots);

        filteredSlots.forEach((slot) => {
          // Create datetime string in format YYYY-MM-DDThh:mm
          const datetimeStr = formatDate(slot);
          availableSlots.push(datetimeStr);
        });
      }

      // Process recurring weekly slots (recurringAvailability)
      // if (
      //   availability.recurringAvailability &&
      //   availability.recurringAvailability.length > 0
      // ) {
      //   console.log("[DEBUG] Processing recurring availability");

      //   // Get next 4 weeks of dates
      //   const today = new Date();
      //   const next4Weeks = new Date(today);
      //   next4Weeks.setDate(today.getDate() + 28);

      //   const dayMapping: { [key: string]: number } = {
      //     Monday: 1,
      //     Tuesday: 2,
      //     Wednesday: 3,
      //     Thursday: 4,
      //     Friday: 5,
      //     Saturday: 6,
      //     Sunday: 0,
      //   };

      //   // For each day in recurring availability
      //   availability.recurringAvailability.forEach((recurring) => {
      //     const dayOfWeek = dayMapping[recurring.day];
      //     if (
      //       dayOfWeek !== undefined &&
      //       recurring.slots &&
      //       recurring.slots.length > 0
      //     ) {
      //       console.log(`[DEBUG] Processing slots for ${recurring.day}`);

      //       // Generate dates for the next 4 weeks for this day
      //       let currentDate = new Date(today);
      //       while (currentDate <= next4Weeks) {
      //         if (currentDate.getDay() === dayOfWeek && currentDate > today) {
      //           const dateStr = currentDate.toISOString().split("T")[0];

      //           // Check if this date already has a booked appointment from availabilitySlots
      //           // If a date has a booked slot, we don't want to generate recurring slots for it
      //           const dateHasBookedSlot = availability.availabilitySlots.some(
      //             (slot) => slot.date === dateStr && slot.status === "booked",
      //           );

      //           if (!dateHasBookedSlot) {
      //             // Add each time slot for this day
      //             recurring.slots.forEach((slot) => {
      //               // Support both slot formats: {start, end} and {startTime, endTime}
      //               const startTime = slot.startTime || slot.start;
      //               const endTime = slot.endTime || slot.end;

      //               // Check if this specific time slot is already booked
      //               const timeSlotIsBooked =
      //                 availability.availabilitySlots.some(
      //                   (existingSlot) =>
      //                     existingSlot.date === dateStr &&
      //                     existingSlot.startTime === startTime &&
      //                     existingSlot.status === "booked",
      //                 );

      //               if (!timeSlotIsBooked) {
      //                 const datetimeStr = `${dateStr}T${startTime}`;
      //                 console.log(
      //                   `[DEBUG] Adding recurring slot: ${datetimeStr}`,
      //                 );
      //                 availableSlots.push(datetimeStr);
      //               } else {
      //                 console.log(
      //                   `[DEBUG] Skipping already booked recurring slot: ${dateStr}T${startTime}`,
      //                 );
      //               }
      //             });
      //           } else {
      //             console.log(
      //               `[DEBUG] Skipping date with booked slots: ${dateStr}`,
      //             );
      //           }
      //         }
      //         currentDate.setDate(currentDate.getDate() + 1);
      //       }
      //     }
      //   });
      // }

      // Sort the slots chronologically
      availableSlots.sort();

      // Filter out past slots
      const now = new Date();
      const validSlots = availableSlots.filter((slot) => new Date(slot) > now);

      setAvailableTimeSlots(validSlots);
    }
  }, [coachAvailability]);

  const updateMutation = useMutation({
    mutationFn: async (data: EditSessionValues) => {
      const response = await apiRequest(
        `/api/coaching-sessions/${session.id}`,
        {
          method: "PATCH",
          body: JSON.stringify(data),
        },
      );

      if (!response.success) {
        throw new Error(response.message || "Failed to update session");
      }

      return response;
    },
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: ["/api/coaching-sessions"] });

      // Check if calendar was updated automatically
      if (response.calendarUpdate?.success) {
        toast({
          title: "Session updated successfully",
          description:
            "Calendar invites have been updated and sent to participants",
        });
      } else if (response.message?.includes("Calendar")) {
        toast({
          title: "Session updated successfully",
          description:
            "Note: You'll need to regenerate the calendar invite to notify participants of changes",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Session updated successfully",
        });
      }

      onUpdated();
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to update session",
        description: error.message,
        variant: "destructive",
      });
    },
  });
  const onSubmit = (data: EditSessionValues) => {
    if (
      new Date(data.scheduledAt) < new Date() &&
      data.status === "scheduled"
    ) {
      form.setError("scheduledAt", {
        message: "Date is in the past. It cannot be book.",
      });
      return;
    }
    if (
      availableTimeSlots?.length &&
      !availableTimeSlots?.includes(data.scheduledAt)
    ) {
      form.setError("scheduledAt", {
        message: "Please select from the available time slots",
      });
      return;
    }
 
    updateMutation.mutate(data);
  };

  console.log(
    "[Edit Session] scheduledAt slots:",
    form.getValues("scheduledAt"),
    availableTimeSlots,
    coachAvailability?.data?.availabilitySlots,
  );
  if (selectedCoach && loadingAvailability) {
    return (
      <div className="flex justify-center items-center space-x-2 mt-2">
        <Loader2 className="h-4 w-4 text-muted-foreground animate-spin" />
      </div>
    );
  }

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <FormField
          control={form.control}
          name="scheduledAt"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Date and Time</FormLabel>
              <>
                <FormControl>
                  {selectedCoach && availableTimeSlots.length > 0 ? (
                    <Select
                      value={field.value}
                      onValueChange={field.onChange}
                      disabled={!selectedCoach}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select an available time slot" />
                      </SelectTrigger>
                      <SelectContent>
                        {availableTimeSlots.map((slot, index) => {
                          // Create date and display it in IST format without conversion
                          const date = new Date(slot);
                          return (
                            <SelectItem key={index} value={slot}>
                              {format(date, "PPP p")} (IST)
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                  ) : (
                    <div>
                      <Input
                        type="datetime-local"
                        {...field}
                        value={
                          field.value
                            ? new Date(field.value).toISOString().slice(0, 16)
                            : ""
                        }
                        onChange={(e) => field.onChange(e.target.value)}
                        disabled={!selectedCoach} // Disable the field when no coach is selected
                      />
                      <p className="text-xs text-muted-foreground mt-1">
                        Time is in Indian Standard Time (IST)
                      </p>
                    </div>
                  )}
                </FormControl>

                {/* {!selectedCoach && (
                  <p className="text-sm text-muted-foreground mt-1">
                    Select a coach to see their available time slots
                  </p>
                )} */}
              </>
              {/* <div>
                <FormControl>
                  <Input
                    type="datetime-local"
                    {...field}
                    value={field.value ? new Date(field.value).toISOString().slice(0, 16) : ''}
                    onChange={(e) => field.onChange(e.target.value)}
                  />
                </FormControl>
                <p className="text-xs text-muted-foreground mt-1">Time is in Indian Standard Time (IST)</p>
              </div> */}
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="duration"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Duration (minutes)</FormLabel>
              <FormControl>
                <Input
                  type="number"
                  {...field}
                  onChange={(e) => field.onChange(parseInt(e.target.value))}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="topic"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Topic</FormLabel>
              <FormControl>
                <Input {...field} placeholder="Meeting topic" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="notes"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Session Notes</FormLabel>
              <FormControl>
                <Textarea
                  {...field}
                  placeholder="What would you like to discuss?"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="meetingType"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Meeting Type</FormLabel>
              <Select value={field.value} onValueChange={field.onChange}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select meeting type" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="jitsi">In-App Meeting</SelectItem>
                  <SelectItem value="teams">Microsoft Teams</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="status"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Status</FormLabel>
              <Select value={field.value} onValueChange={field.onChange}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="scheduled">Scheduled</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="flex justify-end gap-2 mt-4">
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" disabled={updateMutation.isPending}>
            {updateMutation.isPending && (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            )}
            Update Session
          </Button>
        </div>
      </form>
    </Form>
  );
}

function SkeletonCard() {
  return (
    <Card>
      <CardHeader>
        <Skeleton className="h-6 w-3/4" />
        <Skeleton className="h-4 w-1/4 mt-2" />
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-3/4" />
        </div>
      </CardContent>
      <CardFooter>
        <Skeleton className="h-10 w-full" />
      </CardFooter>
    </Card>
  );
}

export default function CoachingSessionsPage({
  params,
}: {
  params?: { id: string };
}) {
  const { user } = useAuth();
  const { toast } = useToast();
  const routeParams = useParams<{ id: string }>();
  const coachId = params?.id || routeParams.id;
  const isAdmin = user?.userType === "admin";
  const [openScheduleDialog, setOpenScheduleDialog] = useState(false);
  const [selectedSession, setSelectedSession] =
    useState<CoachingSession | null>(null);
  const [coachFilter, setCoachFilter] = useState<string>(coachId || "all");
  const [learnerFilter, setLearnerFilter] = useState<string>("all");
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

  // Fetch user's coaching sessions
  const { data: sessionsResponse, isLoading: loadingSessions } = useQuery<{
    success: boolean;
    data: CoachingSession[];
  }>({
    queryKey: ["/api/coaching-sessions"],
  });

  // Fetch coaches for filtering
  const { data: coaches = [] } = useQuery<SchemaCoach[]>({
    queryKey: ["/api/coaches"],
    select: (data) => {
      if (Array.isArray(data)) return data;
      // Handle if the API returns a different format
      const coachesData = data?.data || [];
      return Array.isArray(coachesData) ? coachesData : [];
    },
  });

  // Fetch learners (users with userType=learner) for filtering
  const { data: learners = [] } = useQuery<any[]>({
    queryKey: ["/api/users"],
    select: (data) => {
      if (!data?.success) return [];
      // Filter users with userType='learner'
      const users = data.data || [];
      return users.filter((user) => user.userType === "learner");
    },
  });

  // Extract the sessions from the API response
  // For admin users, get ALL sessions, not just their own
  const sessions = sessionsResponse?.success ? sessionsResponse.data : [];
  // Handle edit session click
  const handleEditSession = (session: CoachingSession) => {
    setSelectedSession(session);
  };

  // Apply filters to sessions
  const applyFilters = (sessionsList: any[]) => {
    let filtered = [...sessionsList];

    // Apply coach filter
    if (coachFilter !== "all") {
      const coachId = parseInt(coachFilter);
      filtered = filtered.filter((session) => session.coachId === coachId);
    }

    // Apply learner filter
    if (learnerFilter !== "all") {
      const learnerId = parseInt(learnerFilter);
      filtered = filtered.filter((session) => session.userId === learnerId);
    }

    return filtered;
  };

  // Group sessions by status and date
  const upcomingSessions = applyFilters(
    sessions
      ?.filter(
        (s) => isFuture(new Date(s.scheduledAt)) && s.status !== "cancelled",
      )
      .sort(
        (a, b) =>
          new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime(),
      ) || [],
  );

  // Mark past sessions as completed for display purposes
  const pastSessions = applyFilters(
    sessions
      ?.filter(
        (s) => isPast(new Date(s.scheduledAt)) && s.status !== "cancelled",
      )
      .map((session) => ({
        ...session,
        status: "completed", // Override status for past sessions
      }))
      .sort(
        (a, b) =>
          new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime(),
      ) || [],
  );

  const cancelledSessions = applyFilters(
    sessions
      ?.filter((s) => s.status === "cancelled")
      .sort(
        (a, b) =>
          new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime(),
      ) || [],
  );

  // Loading state
  // We don't need custom navigation since the DashboardLayout already has
  // the My Coachees link in both Sessions and Coaching sections

  // For consistent coach experience, always use "sessions" as the active section
  // when the user is a coach, regardless of how the page is accessed
  const isCoach = user?.userType === "coach";
  const activeSection = isCoach
    ? "sessions"
    : coachId
      ? "coaching"
      :user?.userType === "learner"?'coaching' :"sessions";

  if (loadingSessions) {
    return (
      <ModernDashboardLayout initialActiveSection={activeSection}>
        <div className="container py-6">
          <h1 className="text-3xl font-bold tracking-tight mb-6">
            Coaching Sessions
          </h1>
          <div className="grid gap-6 md:grid-cols-2">
            <SkeletonCard />
            <SkeletonCard />
          </div>
        </div>
      </ModernDashboardLayout>
    );
  }
  const getDateStr = (date: Date): string => {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  };
  // Filter sessions as before for the list view
  const filteredSessions = sessions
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
        const learnerName =
          session.user?.displayName || session.user?.username || "";
        const matchesTopic = session?.topic
          ?.toLowerCase()
          .includes(searchLower);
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
    if (sessions) {
      sessions.forEach((session) => {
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
            const title = session.topic || "";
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
              title: session.topic || "",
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

    return events;
  };

  const calendarEvents = createCalendarEvents();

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
  // Format dates for display
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return (
      date.toLocaleDateString() +
      " at " +
      date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    );
  };

  const selectedDateEvents = getSessionsForDate(selectedDate);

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

          <Link
            to={
              isAdmin
                ? `/coaching/sessions/${session.id}`
                : `/coaching/sessions/${session.id}/meeting`
            }
          >
            <Button variant="ghost" size="sm">
              <Eye className="h-4 w-4 mr-1" />
              {isAdmin ? "Details" : "Open Meeting"}
            </Button>
          </Link>
        </div>

        <div className="mt-3 pt-3 border-t flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Avatar className="h-6 w-6">
              <AvatarImage
                src={session.user?.profileImage || ""}
                alt={
                  session.user?.displayName ||
                  session?.user?.username ||
                  "Learner"
                }
              />
              <AvatarFallback>
                {session.user?.displayName
                  ? session.user.displayName.charAt(0)
                  : session.user?.username
                    ? session?.user?.username?.charAt(0)
                    : "L"}
              </AvatarFallback>
            </Avatar>
            <span className="text-sm">
              {session.user?.displayName ||
                session.user?.displayName ||
                session.user?.username ||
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
      const session = sessions?.find((s) => s.id === event.sessionId);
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
    <ModernDashboardLayout initialActiveSection={activeSection}>
      <div className="container py-6">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              Coaching Sessions
            </h1>
            <p className="text-muted-foreground">
              View and manage your coaching sessions
            </p>
          </div>
          <Dialog
            open={openScheduleDialog}
            onOpenChange={setOpenScheduleDialog}
          >
            <DialogTrigger asChild>
              <Button>Schedule New Session</Button>
            </DialogTrigger>
            <DialogContent
              className="max-w-2xl overflow-scroll max-h-[90vh]"
              onClick={(e) => e.stopPropagation()}
            >
              <DialogHeader>
                <DialogTitle>Schedule Coaching Session</DialogTitle>
              </DialogHeader>
              <ScheduleSessionForm
                onScheduled={() => setOpenScheduleDialog(false)}
                initialCoachId={coachId}
              />
            </DialogContent>
          </Dialog>
        </div>

        {/* Filter section for admin users */}
        {user?.isAdmin && (
          <div className="bg-slate-50 p-4 rounded-lg mb-6">
            <h3 className="text-md font-medium mb-3">Filter Sessions</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Coach filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Filter by Coach
                </label>
                <Select value={coachFilter} onValueChange={setCoachFilter}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select a coach" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Coaches</SelectItem>
                    {coaches?.map((coach) => (
                      <SelectItem key={coach.id} value={coach.id.toString()}>
                        {coach.name || `Coach ID: ${coach.id}`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Learner filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Filter by Learner
                </label>
                <Select value={learnerFilter} onValueChange={setLearnerFilter}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select a learner" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Learners</SelectItem>
                    {learners?.map((learner) => (
                      <SelectItem
                        key={learner.id}
                        value={learner.id.toString()}
                      >
                        {learner.displayName ||
                          learner.username ||
                          `User ID: ${learner.id}`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        )}

        {/* Edit session dialog */}
        <Dialog
          open={!!selectedSession}
          onOpenChange={(open) => !open && setSelectedSession(null)}
        >
          <DialogContent
            className="max-w-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <DialogHeader>
              <DialogTitle>Edit Coaching Session</DialogTitle>
            </DialogHeader>
            {selectedSession && (
              <EditSessionForm
                session={selectedSession}
                onUpdated={() => setSelectedSession(null)}
                onCancel={() => setSelectedSession(null)}
              />
            )}
          </DialogContent>
        </Dialog>
        <div className="bg-white py-6 px-4 rounded-md shadow-sm border">
          <div className="flex flex-col sm:flex-row items-center gap-3 mb-6">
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
                  {/* <div className="flex items-center">
                    <div className="h-3 w-3 rounded-full bg-green-500 mr-2" />
                    <span>Available Slots</span>
                  </div> */}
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
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredSessions && filteredSessions.length > 0 ? (
                filteredSessions.map((session) => (
                  <SessionCard
                    key={session.id}
                    session={session}
                    onEditSession={handleEditSession}
                  />
                ))
              ) : (
                <div className="text-center py-12">
                  <SearchX className="h-12 w-12 text-muted-foreground/60 mx-auto mb-3" />
                  <h3 className="text-lg font-medium mb-1">
                    No sessions found
                  </h3>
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
        {/* <Tabs defaultValue="upcoming" className="space-y-4">
          <TabsList>
            <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
            <TabsTrigger value="past">Past</TabsTrigger>
            <TabsTrigger value="cancelled">Cancelled</TabsTrigger>
          </TabsList>

          <TabsContent value="upcoming">
            {upcomingSessions?.length === 0 ? (
              <div className="text-center py-10">
                <p className="text-muted-foreground">
                  You don't have any upcoming coaching sessions.
                </p>
                <Button
                  className="mt-4"
                  onClick={() => setOpenScheduleDialog(true)}
                >
                  Schedule a Session
                </Button>
              </div>
            ) : (
              <div className="grid gap-6 md:grid-cols-2">
                {upcomingSessions.map((session: CoachingSession) => (
                  <SessionCard
                    key={session.id}
                    session={session}
                    onEditSession={handleEditSession}
                  />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="past">
            {pastSessions?.length === 0 ? (
              <div className="text-center py-10">
                <p className="text-muted-foreground">
                  You don't have any past coaching sessions.
                </p>
              </div>
            ) : (
              <div className="grid gap-6 md:grid-cols-2">
                {pastSessions.map((session: CoachingSession) => (
                  <SessionCard key={session.id} session={session} />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="cancelled">
            {cancelledSessions?.length === 0 ? (
              <div className="text-center py-10">
                <p className="text-muted-foreground">
                  You don't have any cancelled coaching sessions.
                </p>
              </div>
            ) : (
              <div className="grid gap-6 md:grid-cols-2">
                {cancelledSessions.map((session: CoachingSession) => (
                  <SessionCard key={session.id} session={session} />
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs> */}
      </div>
    </ModernDashboardLayout>
  );
}
