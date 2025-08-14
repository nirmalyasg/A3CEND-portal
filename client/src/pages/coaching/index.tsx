import { useState } from "react";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import { useQuery } from "@tanstack/react-query";
import { Coach, CoachingSession, Skill } from "@shared/schema";
import { useAuth } from "@/hooks/use-auth";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import {
  Loader2,
  Calendar,
  Clock,
  Video,
  Eye,
  Edit,
  AlertCircle,
  CheckCircle,
  AlertTriangle,
} from "lucide-react";
import { useCoachCheck } from "@/components/coaching/coach-check";
import MyCoach from "@/components/coaching/my-coach";
import { format, isFuture, isPast } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { EditSessionForm } from "../coaching-sessions";
// SessionsList component to display coaching sessions
function SessionsList() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [selectedSession, setSelectedSession] =
    useState<CoachingSession | null>(null);

  // Fetch user's coaching sessions
  const { data: sessionsResponse, isLoading } = useQuery<{
    success: boolean;
    data: CoachingSession[];
  }>({
    queryKey: ["/api/coaching-sessions"],
  });

  // Extract the sessions from the API response
  const sessions = sessionsResponse?.success ? sessionsResponse.data : [];

  // Group sessions by status and date
  const upcomingSessions = sessions
    ?.filter(
      (s) => isFuture(new Date(s.scheduledAt)) && s.status !== "cancelled",
    )
    .sort(
      (a, b) =>
        new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime(),
    );

  // Mark past sessions as completed for display purposes
  const pastSessions = sessions
    ?.filter((s) => isPast(new Date(s.scheduledAt)) && s.status !== "cancelled")
    .map((session) => ({
      ...session,
      status: "completed", // Override status for past sessions
    }))
    .sort(
      (a, b) =>
        new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime(),
    );

  const cancelledSessions = sessions
    ?.filter((s) => s.status === "cancelled")
    .sort(
      (a, b) =>
        new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime(),
    );

  // Handle edit session click
  const handleEditSession = (session: CoachingSession) => {
    // setLocation(`/coaching/sessions/${session.id}/edit`);
    setSelectedSession(session);
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center p-8">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-2xl font-semibold text-gray-800">My Coaching Sessions</h2>
          <p className="text-gray-600 mt-1">Track your upcoming and completed sessions</p>
        </div>
        <Button
          variant="outline"
          className="border-[#04aac4] text-[#04aac4] hover:bg-[#04aac4]/10 hover:border-[#04aac4] transition-all duration-200"
          onClick={() => setLocation("/coaching/sessions")}
        >
          View All Sessions
        </Button>
      </div>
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
      <Tabs defaultValue="upcoming" className="mt-6">
        <TabsList className="inline-flex p-1 bg-gradient-to-r from-blue-50 to-cyan-50 rounded-lg shadow-sm">
          <TabsTrigger
            value="upcoming"
            className="rounded-md px-5 py-3 data-[state=active]:bg-white data-[state=active]:text-[#04aac4] data-[state=active]:shadow-md text-gray-600 transition-all font-medium"
          >
            Upcoming ({upcomingSessions?.length || 0})
          </TabsTrigger>
          <TabsTrigger
            value="past"
            className="rounded-md px-5 py-3 data-[state=active]:bg-white data-[state=active]:text-[#04aac4] data-[state=active]:shadow-md text-gray-600 transition-all font-medium"
          >
            Past ({pastSessions?.length || 0})
          </TabsTrigger>
          <TabsTrigger
            value="cancelled"
            className="rounded-md px-5 py-3 data-[state=active]:bg-white data-[state=active]:text-[#04aac4] data-[state=active]:shadow-md text-gray-600 transition-all font-medium"
          >
            Cancelled ({cancelledSessions?.length || 0})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="upcoming" className="mt-6">
          {upcomingSessions?.length === 0 ? (
            <div className="text-center py-16">
              <div className="max-w-md mx-auto">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Calendar className="h-8 w-8 text-gray-400" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">No Upcoming Sessions</h3>
                <p className="text-gray-500 mb-6">
                  You don't have any upcoming coaching sessions scheduled.
                </p>
              </div>
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              {upcomingSessions.map((session) => (
                <SessionCard
                  key={session.id}
                  session={session}
                  onEditSession={handleEditSession}
                />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="past" className="mt-6">
          {pastSessions?.length === 0 ? (
            <div className="text-center py-16">
              <div className="max-w-md mx-auto">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Clock className="h-8 w-8 text-gray-400" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">No Past Sessions</h3>
                <p className="text-gray-500">
                  You don't have any completed coaching sessions yet.
                </p>
              </div>
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              {pastSessions.map((session) => (
                <SessionCard key={session.id} session={session} />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="cancelled" className="mt-6">
          {cancelledSessions?.length === 0 ? (
            <div className="text-center py-16">
              <div className="max-w-md mx-auto">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <AlertTriangle className="h-8 w-8 text-gray-400" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">No Cancelled Sessions</h3>
                <p className="text-gray-500">
                  You don't have any cancelled coaching sessions.
                </p>
              </div>
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              {cancelledSessions.map((session) => (
                <SessionCard key={session.id} session={session} />
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

// SessionCard component to display individual coaching session
function SessionCard({
  session,
  onEditSession,
}: {
  session: CoachingSession;
  onEditSession?: (session: CoachingSession) => void;
}) {
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const isUpcoming = isFuture(new Date(session.scheduledAt));
  const isCancelled = session.status === "cancelled";
  const isCompleted = session.status === "completed";

  // Format the date and time for display
  const formattedDate = format(new Date(session.scheduledAt), "MMMM d, yyyy");
  const formattedTime = format(new Date(session.scheduledAt), "h:mm a");

  // Calculate days remaining
  const now = new Date();
  const sessionTime = new Date(session.scheduledAt);
  const diffMs = sessionTime.getTime() - now.getTime();
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  // Determine status badge color and text
  let statusBadge = null;
  if (isCancelled) {
    statusBadge = (
      <div className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-red-100 text-red-800 mt-2">
        <AlertTriangle className="h-3 w-3 mr-1" />
        Cancelled
      </div>
    );
  } else if (isCompleted) {
    statusBadge = (
      <div className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-green-100 text-green-800 mt-2">
        <CheckCircle className="h-3 w-3 mr-1" />
        Completed
      </div>
    );
  } else {
    statusBadge = (
      <div className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-pink-100 text-[#fa6793] mt-2">
        <Calendar className="h-3 w-3 mr-1" />
        Scheduled
      </div>
    );
  }

  return (
    <div
      className={`border rounded-md overflow-hidden ${
        isCancelled ? "bg-gray-50" : isCompleted ? "bg-white" : "bg-white"
      }`}
    >
      <div className="p-3">
        <div className="flex items-center justify-between">
          <div className="text-lg font-semibold">Session with Coach</div>
          {statusBadge}
        </div>

        <div className="flex gap-1 items-center mt-2">
          <Calendar className="h-4 w-4 text-gray-500" />
          <span>{formattedDate}</span>
          <Clock className="h-4 w-4 text-gray-500 ml-2" />
          <span>{formattedTime}</span>
          <span className="ml-1">{session.duration} minutes</span>
        </div>

        {isUpcoming && (
          <div className="mt-1 text-sm text-[#fa6793]">
            {diffDays > 0 && `${diffDays} days remaining`}
          </div>
        )}

        <div className="text-sm mt-3 p-2 bg-blue-50 rounded">
          <div className="font-medium">
            {session.meetingType === "jitsi"
              ? "In-App Meeting"
              : session.meetingType === "teams"
                ? "Microsoft Teams Meeting"
                : "Online Meeting"}
          </div>
          <div className="text-xs text-gray-600 mt-1">
            Join the coaching session online
          </div>

          {/* Display meeting URL */}
          {session.meetingUrl && (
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
          )}

          {/* Join meeting button for upcoming sessions */}
          {isUpcoming && (
            <Button
              className="w-full mt-2 bg-green-600 hover:bg-green-700 text-white"
              size="sm"
              asChild
            >
              <a
                href={
                  session.meetingUrl ||
                  `https://meet.jit.si/a3cend-coaching-${session.id}`
                }
                target="_blank"
                rel="noopener noreferrer"
              >
                <Video className="mr-2 h-4 w-4" />
                Join Meeting
              </a>
            </Button>
          )}
        </div>

        <div className="flex mt-4 gap-2">
          <Button
            variant="secondary"
            size="sm"
            className="flex-1 bg-[#04aac4] hover:bg-[#04aac4]/90 text-white"
            onClick={() => setLocation(`/coaching/sessions/${session.id}`)}
          >
            <Eye className="mr-2 h-4 w-4" />
            View Details
          </Button>
          {isUpcoming && onEditSession && (
            <Button
              variant="outline"
              size="sm"
              className="flex-1 border-[#fa6793] text-[#fa6793] hover:bg-pink-50 hover:text-[#c02558]"
              onClick={() => onEditSession(session)}
            >
              <Edit className="mr-2 h-4 w-4" />
              Edit Session
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function CoachingPage() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();

  // Use the coach check hook to determine if user has assigned coaches
  const { hasAssignedCoach, isLoading: checkingCoach } = useCoachCheck();

  // We no longer fetch all coaches when user doesn't have assigned coaches
  // as per the requirement to not show any coaches in that case
  const { isLoading: loadingAllCoaches } = useQuery<Coach[]>({
    queryKey: ["/api/coaches"],
    enabled: false, // Disable this query as we don't want to fetch all coaches anymore
  });

  // We also don't need skills for filtering when not showing coaches
  const { isLoading: loadingSkills } = useQuery<Skill[]>({
    queryKey: ["/api/skills"],
    enabled: false, // Disable this query as we don't need skills anymore
  });

  const isLoading = checkingCoach || loadingAllCoaches || loadingSkills;

  if (isLoading) {
    return (
      <ModernDashboardLayout>
        <div className="flex justify-center items-center min-h-screen">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </ModernDashboardLayout>
    );
  }

  return (
    <ModernDashboardLayout>
      <div className="p-6">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold">Coaching</h1>
            <p className="text-muted-foreground">
              {hasAssignedCoach
                ? "View your assigned coach and schedule coaching sessions"
                : "Browse available coaches and schedule coaching sessions"}
            </p>
          </div>
        </div>

        <Tabs defaultValue="coaches" className="space-y-6">
          <TabsList className="inline-flex p-1 bg-gradient-to-r from-blue-50 to-cyan-50 rounded-lg shadow-sm">
            <TabsTrigger
              value="coaches"
              className="rounded-md px-6 py-3 data-[state=active]:bg-white data-[state=active]:text-[#04aac4] data-[state=active]:shadow-md text-gray-600 transition-all font-medium"
            >
              {hasAssignedCoach ? "My Coach" : "Available Coaches"}
            </TabsTrigger>
            <TabsTrigger
              value="sessions"
              className="rounded-md px-6 py-3 data-[state=active]:bg-white data-[state=active]:text-[#04aac4] data-[state=active]:shadow-md text-gray-600 transition-all font-medium"
            >
              My Sessions
            </TabsTrigger>
          </TabsList>

          <TabsContent value="coaches" className="space-y-6">
            {/* Show assigned coach if the user has one, otherwise show no coaches available message */}
            {hasAssignedCoach ? (
              <div className="space-y-4">
                <div className="flex items-center gap-2 mb-6">
                  <div className="w-1 h-6 bg-[#04aac4] rounded-full"></div>
                  <h2 className="text-xl font-semibold text-gray-800">Your Assigned Coach</h2>
                </div>
                <MyCoach userId={user?.id || 0} />
              </div>
            ) : (
              <div className="text-center py-16">
                <div className="max-w-md mx-auto">
                  <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Calendar className="h-8 w-8 text-gray-400" />
                  </div>
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No Coach Assigned Yet</h3>
                  <p className="text-gray-500 mb-4">
                    You don't have any assigned coaches yet. Contact your administrator to get matched with a coach.
                  </p>
                  <Button 
                    variant="outline" 
                    className="border-[#04aac4] text-[#04aac4] hover:bg-[#04aac4] hover:text-white"
                    onClick={() => setLocation("/help")}
                  >
                    Get Help
                  </Button>
                </div>
              </div>
            )}
          </TabsContent>

          <TabsContent value="sessions" className="space-y-6">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-1 h-6 bg-[#04aac4] rounded-full"></div>
              <h2 className="text-xl font-semibold text-gray-800">Your Coaching Sessions</h2>
            </div>
            <SessionsList />
          </TabsContent>
        </Tabs>
      </div>
    </ModernDashboardLayout>
  );
}
