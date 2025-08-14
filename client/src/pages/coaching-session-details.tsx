import React, { useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Calendar,
  Clock,
  MapPin,
  Video,
  ChevronLeft,
  Loader2,
  AlertTriangle,
  User,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { format, isAfter, isPast } from "date-fns";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import DashboardLayout from "@/components/layout/dashboard-layout";
import SessionNotesList from "@/components/SessionNotesList";
import SessionNotesForm from "@/components/SessionNotesForm";
import { CLIENT_METTING_TYPE } from "@/lib/utils";

// Coaching session interface
interface CoachingSession {
  id: number;
  coachId: number;
  userId: number;
  status: string;
  scheduledAt: string;
  duration: number;
  meetingType: string;
  meetingUrl: string | null;
  meetingNeedsUpdate: boolean;
  notes: string | null;
  topic: string | null;
  createdAt: string;
  updatedAt: string;
  coach?: {
    id: number;
    name: string;
    profileImage?: string;
    expertiseAreas?: string[];
    email?: string;
    bio?: string;
    userId?: number;
  };
  user?: {
    // This is the learner information
    id: number;
    displayName: string;
    profileImage?: string;
    email?: string;
  };
  // Keep learner for backward compatibility
  learner?: {
    id: number;
    displayName: string;
    profileImage?: string;
  };
}

export default function CoachingSessionDetailsPage() {
  const { id, sessionId: sessionIdParam } = useParams();

  // Handle different parameter naming depending on the route
  // In App.tsx, we have two routes:
  // - /coaching/sessions/:sessionId
  // - /coaching-session-details/:id
  const rawId = sessionIdParam || id;

  // Add validation to handle potential NaN situations with the ID
  const sessionId = rawId ? parseInt(rawId as string) : 0;

  // Log debugging information about the parsed ID
  console.log(
    `Coaching session details page - Raw ID param: ${rawId}, parsed sessionId: ${sessionId}`,
  );

  const { user } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("overview");

  // Fetch session details
  const {
    data: sessionResponse,
    isLoading,
    isError,
  } = useQuery<{ success: boolean; data: CoachingSession }>({
    queryKey: [`/api/coaching-sessions/${sessionId}`],
  });

  // Helper function to check if the meeting link should be active
  const isMeetingLinkActive = (scheduledDateTime: string, duration: number) => {
    const now = new Date();
    const sessionDate = new Date(scheduledDateTime);

    // Allow access 10 minutes before the session
    const sessionStartWindow = new Date(sessionDate);
    sessionStartWindow.setMinutes(sessionStartWindow.getMinutes() - 10);

    // End access 30 minutes after the session ends
    const sessionEndWindow = new Date(sessionDate);
    sessionEndWindow.setMinutes(sessionEndWindow.getMinutes() + duration + 30);

    return isAfter(now, sessionStartWindow) && !isAfter(now, sessionEndWindow);
  };

  if (isLoading) {
    return (
      <DashboardLayout initialActiveSection="sessions">
        <div className="container py-6">
          <div className="flex justify-center items-center min-h-[400px]">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        </div>
      </DashboardLayout>
    );
  }

  console.log(
    "Session response:",
    sessionResponse,
    isError,
    isError ||
      !sessionResponse ||
      (Array.isArray(sessionResponse?.data) &&
        !sessionResponse?.data?.length) ||
      !sessionResponse?.data,
  );
  if (
    isError ||
    !sessionResponse ||
    (Array.isArray(sessionResponse?.data) && !sessionResponse?.data?.length) ||
    !sessionResponse?.data
  ) {
    return (
      <DashboardLayout initialActiveSection="sessions">
        <div className="container py-6">
          <div className="flex flex-col items-center justify-center min-h-[400px] text-center max-w-md mx-auto">
            <AlertTriangle className="h-12 w-12 text-red-500 mb-4" />
            <h2 className="text-2xl font-bold mb-2">Session Not Found</h2>
            <p className="text-muted-foreground mb-6">
              The coaching session you're looking for doesn't exist or you don't
              have permission to view it.
            </p>
            <Button asChild>
              <Link to="/coach-dashboard?tab=sessions">
                <ChevronLeft className="h-4 w-4 mr-2" />
                Back to Sessions
              </Link>
            </Button>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  const sessionData = sessionResponse.data;
  const isSessionOwner = user?.id === sessionData.userId;
  // Check if the current user is the coach for this session
  // Use coach.userId if available (better match), else fallback to direct coachId comparison
  const isCoach =
    sessionData.coach?.userId === user?.id || user?.id === sessionData.coachId;

  const sessionDate = new Date(sessionData?.scheduledAt);
  const isPastSession = isPast(
    new Date(sessionDate.getTime() + sessionData.duration * 60000),
  );
  const isCancelled = sessionData.status === "cancelled";
  const isScheduled = sessionData.status === "scheduled";
  const isCompleted = sessionData.status === "completed";

  // Instead of using external Jitsi URLs, we'll use our embedded JaaS meeting page
  // This is the format the user wants: /coaching/sessions/id/meeting
  const internalMeetingUrl = `/coaching/sessions/${sessionData.id}/meeting`;

  // Keep the fallback Jitsi URL for reference or future use
  const fallbackUrl = `https://meet.jit.si/coaching-session-${sessionData.id}`;

  // Check if the meetingUrl already contains a valid URL pattern
  const isValidUrl =
    sessionData.meetingUrl &&
    (sessionData.meetingUrl.startsWith("http://") ||
      sessionData.meetingUrl.startsWith("https://"));

  // Always use the internal meeting URL for navigation
  const effectiveMeetingUrl = internalMeetingUrl;

  // Enhanced logging to help debug meeting URL issues
  console.log("Meeting URL debug:", {
    original: sessionData.meetingUrl,
    meetingType: sessionData.meetingType,
    effective: effectiveMeetingUrl,
    fallback: fallbackUrl,
    sessionId: sessionData.id,
    isCoach,
  });

  // Determine meeting link validity
  // Always allow joining for Jitsi meetings even if no explicit URL was provided
  // Coaches should always be able to join meetings a bit earlier to set up
  const isTimeWindowActive = isMeetingLinkActive(
    sessionData.scheduledAt,
    sessionData.duration,
  );

  // Enhanced meeting link availability logic
  // For coaches: ALWAYS allow access to upcoming sessions regardless of time window
  // This makes it easy for coaches to prepare for sessions
  const meetingLinkActive =
    isScheduled &&
    // For coaches: Always allow joining for future sessions regardless of time
    (isCoach ||
      // For regular users: Use the standard window logic
      (!isCoach && isTimeWindowActive));

  return (
    <DashboardLayout initialActiveSection="sessions">
      <div className="container py-6">
        <div className="mb-6">
          <Button variant="ghost" size="sm" asChild className="mb-4">
            <Link to={isCoach ? "/coach-dashboard?tab=sessions" : "/coaching"}>
              <ChevronLeft className="h-4 w-4 mr-1" />
              Back to {isCoach ? "All Sessions" : "Dashboard"}
            </Link>
          </Button>

          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">
                {sessionData.topic || "Coaching Session"}
              </h1>
              <p className="text-muted-foreground mb-2">
                {isCoach
                  ? "Session with your learner"
                  : "Session with your coach"}
              </p>

              {/* Prominent Meeting Link */}
              {meetingLinkActive ? (
                <Button asChild size="sm" className="mt-1">
                  <Link to={effectiveMeetingUrl || fallbackUrl}>
                    <Video className="h-4 w-4 mr-2" />
                    Join Meeting Now
                  </Link>
                </Button>
              ) : !isPastSession ? (
                <div className="text-sm flex items-center text-muted-foreground mt-1">
                  <Video className="h-4 w-4 mr-2" />
                  {isCoach
                    ? "Meeting link is active - Join anytime"
                    : "Meeting link will be available 10 minutes before the session"}
                </div>
              ) : null}
            </div>

            <div className="flex items-center gap-2">
              {isCancelled && <Badge variant="destructive">Cancelled</Badge>}

              {isPastSession && !isCancelled && !isCompleted && (
                <Badge variant="outline">Past Session</Badge>
              )}

              {isCompleted && (
                <Badge
                  variant="outline"
                  className="bg-green-100 text-green-800 border-green-200"
                >
                  Completed
                </Badge>
              )}

              {!isPastSession && !isCancelled && (
                <Badge
                  variant="outline"
                  className="bg-blue-50 text-blue-700 border-blue-200"
                >
                  Upcoming
                </Badge>
              )}

              {/* Show Join Meeting button in these conditions:
                  1. For all users during the active time window
                  2. For coaches at any time (if not past session)
                */}
              {meetingLinkActive || (isCoach && !isPastSession) ? (
                <Button asChild size="sm">
                  <Link to={effectiveMeetingUrl || fallbackUrl}>
                    <Video className="h-4 w-4 mr-1" />
                    Join Meeting
                  </Link>
                </Button>
              ) : isPastSession ? (
                <Button disabled size="sm" variant="outline">
                  <Video className="h-4 w-4 mr-1" />
                  Meeting Expired
                </Button>
              ) : (
                <Button disabled size="sm" variant="outline">
                  <Video className="h-4 w-4 mr-1" />
                  Not Yet Available
                </Button>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Left column - Session details */}
          <div className="md:col-span-1 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Session Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-start gap-3">
                  <Calendar className="h-6 w-6 text-primary mt-0.5" />
                  <div>
                    <p className="font-medium text-lg mb-1">Date & Time</p>
                    <p className="text-gray-800 font-medium text-base">
                      {format(sessionDate, "EEEE, MMMM d, yyyy")}
                    </p>
                    <p className="text-primary font-medium text-base">
                      {format(sessionDate, "h:mm a")} -{" "}
                      {format(
                        new Date(
                          sessionDate.getTime() + sessionData.duration * 60000,
                        ),
                        "h:mm a",
                      )}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Clock className="h-5 w-5 text-muted-foreground mt-0.5" />
                  <div>
                    <p className="font-medium">Duration</p>
                    <p className="text-muted-foreground">
                      {sessionData.duration} minutes
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <MapPin className="h-5 w-5 text-muted-foreground mt-0.5" />
                  <div>
                    <p className="font-medium">Meeting Type</p>
                    <p className="text-muted-foreground capitalize">
                      {CLIENT_METTING_TYPE[sessionData.meetingType as 'jitsi'|'teams'] || "Virtual"}
                    </p>
                  </div>
                </div>

                {/* Always show meeting section for both coaches and learners */}
                <div className="flex items-start gap-3">
                  <Video className="h-5 w-5 text-muted-foreground mt-0.5" />
                  <div>
                    <p className="font-medium">Meeting Link</p>
                    {meetingLinkActive ? (
                      <>
                        <Link
                          to={effectiveMeetingUrl || fallbackUrl}
                          className="text-blue-600 hover:text-blue-800 hover:underline"
                        >
                          Join Meeting
                        </Link>

                        {/* Display the actual meeting URL */}
                        <div className="mt-2 p-2 bg-gray-100 rounded text-xs font-mono break-all">
                          {effectiveMeetingUrl || fallbackUrl}
                        </div>
                      </>
                    ) : isPastSession ? (
                      <p className="text-muted-foreground">
                        Meeting link expired
                      </p>
                    ) : (
                      <>
                        <p className="text-muted-foreground">
                          {isCoach
                            ? "Meeting link is active - Join anytime"
                            : "Available 10 minutes before session"}
                        </p>

                        {/* Show the URL that will be used (for reference) */}
                        <div className="mt-2 p-2 bg-gray-100 rounded text-xs font-mono break-all text-gray-400">
                          {effectiveMeetingUrl || fallbackUrl}
                          <span className="block mt-1 text-gray-500 italic">
                            {isCoach
                              ? "(Link is always active for coaches)"
                              : "(Link will be active 10 min before session starts)"}
                          </span>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Coach Card */}
            <Card>
              <CardHeader>
                <CardTitle>Coach</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-4">
                  <Avatar className="h-16 w-16">
                    <AvatarImage src={sessionData.coach?.profileImage} />
                    <AvatarFallback>
                      <User className="h-8 w-8" />
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-medium text-lg">
                      {sessionData.coach?.name}
                    </p>
                    {sessionData.coach?.expertiseAreas && (
                      <p className="text-muted-foreground">
                        {sessionData.coach.expertiseAreas.join(", ")}
                      </p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Learner Card */}
            <Card>
              <CardHeader>
                <CardTitle>Learner</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-4">
                  <Avatar className="h-16 w-16">
                    <AvatarImage
                      src={
                        sessionData.user?.profileImage ||
                        sessionData.learner?.profileImage
                      }
                    />
                    <AvatarFallback>
                      {(
                        sessionData.user?.displayName ||
                        sessionData.learner?.displayName ||
                        ""
                      )
                        .split(" ")
                        .map((name) => name[0])
                        .join("")
                        .toUpperCase() || <User className="h-8 w-8" />}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-medium text-lg">
                      {/* Use all available data sources to find the learner name */}
                      {sessionData.user?.displayName ||
                        sessionData.learner?.displayName ||
                        sessionData.learner?.name ||
                        (typeof sessionData.userId === "number"
                          ? `Learner ID: ${sessionData.userId}`
                          : null)}
                    </p>
                    {sessionData.user?.email && (
                      <p className="text-muted-foreground text-sm">
                        {sessionData.user.email}
                      </p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right column - Content tabs */}
          <div className="md:col-span-2 space-y-6">
            <Card>
              <CardHeader className="pb-2">
                <Tabs
                  defaultValue="overview"
                  value={activeTab}
                  onValueChange={setActiveTab}
                >
                  <TabsList className="grid grid-cols-2">
                    <TabsTrigger value="overview">Overview</TabsTrigger>
                    <TabsTrigger value="notes">Notes & Actions</TabsTrigger>
                  </TabsList>
                </Tabs>
              </CardHeader>

              <CardContent className="pt-4">
                {activeTab === "overview" && (
                  <div className="space-y-4">
                    <div>
                      <h3 className="font-medium text-lg mb-2">
                        Session Topic
                      </h3>
                      <p>
                        {sessionData.topic ||
                          "No specific topic set for this session."}
                      </p>
                    </div>

                    {sessionData.notes && (
                      <div>
                        <h3 className="font-medium text-lg mb-2">
                          Pre-Session Notes
                        </h3>
                        <p className="whitespace-pre-wrap">
                          {sessionData.notes}
                        </p>
                      </div>
                    )}

                    {!sessionData.notes && (
                      <div className="text-muted-foreground italic">
                        No additional notes were provided for this session.
                      </div>
                    )}
                  </div>
                )}

                {activeTab === "notes" && (
                  <div className="space-y-6">
                    {/* Only show form if session is not cancelled and user is authorized */}
                    {!isCancelled && (isCoach || isSessionOwner) && (
                      <div className="mb-8">
                        <h3 className="font-medium text-lg mb-4">Add Note</h3>
                        <SessionNotesForm sessionId={sessionId} />
                      </div>
                    )}

                    <div>
                      <h3 className="font-medium text-lg mb-4">
                        Session Notes
                      </h3>
                      <SessionNotesList sessionId={sessionId} />
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
