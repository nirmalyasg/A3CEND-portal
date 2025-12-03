import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { CoachingSession as BaseCoachingSession, Coach } from "@shared/schema";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Loader2,
  Calendar,
  Clock,
  Video,
  MapPin,
  Plus,
  CalendarDays,
  Timer,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { format, isFuture, isPast } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface CoachingSession extends BaseCoachingSession {
  coach?: Coach & {
    user?: {
      displayName?: string;
      profileImage?: string;
    };
  };
}

export default function CoachingSessionsRedesigned() {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [cancelSessionId, setCancelSessionId] = useState<number | null>(null);
  const [rescheduleSessionId, setRescheduleSessionId] = useState<number | null>(null);

  const { data: sessionsResponse, isLoading } = useQuery<{
    success: boolean;
    data: CoachingSession[];
  }>({
    queryKey: ["/api/coaching-sessions"],
    enabled: !!user?.id,
  });

  const { data: coaches } = useQuery<Coach[]>({
    queryKey: ["/api/coaches"],
  });

  const sessions = sessionsResponse?.success ? sessionsResponse.data : [];

  const upcomingSessions = sessions
    .filter((s) => isFuture(new Date(s.scheduledAt)) && s.status !== "cancelled")
    .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime());

  const completedSessions = sessions.filter(
    (s) => isPast(new Date(s.scheduledAt)) || s.status === "completed"
  );

  const totalHours = sessions
    .filter((s) => s.status === "completed" || isPast(new Date(s.scheduledAt)))
    .reduce((acc, s) => acc + (s.duration || 0), 0) / 60;

  const cancelMutation = useMutation({
    mutationFn: async (sessionId: number) => {
      const response = await apiRequest(`/api/coaching-sessions/${sessionId}`, {
        method: "PATCH",
        body: JSON.stringify({ status: "cancelled" }),
        headers: { "Content-Type": "application/json" },
      });
      return response;
    },
    onSuccess: () => {
      toast({
        title: "Session cancelled",
        description: "Your coaching session has been cancelled.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/coaching-sessions"] });
      setCancelSessionId(null);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to cancel session",
        variant: "destructive",
      });
    },
  });

  const getCoachInfo = (session: CoachingSession) => {
    if (session.coach) return session.coach;
    return coaches?.find((c) => c.id === session.coachId);
  };

  const getInitials = (name?: string) => {
    if (!name) return "?";
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase();
  };

  const getSessionLocation = (session: CoachingSession) => {
    if (session.meetingType === "jitsi" || session.meetingType === "teams") {
      return "Virtual Session";
    }
    return session.location || "Virtual Session";
  };

  if (isLoading) {
    return (
      <ModernDashboardLayout>
        <div className="flex justify-center items-center min-h-[400px]">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </ModernDashboardLayout>
    );
  }

  return (
    <ModernDashboardLayout>
      <div className="p-6 max-w-6xl">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900" data-testid="text-page-title">
              My Coaching Sessions
            </h1>
            <p className="text-gray-500 mt-1">View and manage your coaching sessions</p>
          </div>
          <Button
            onClick={() => navigate("/coaching/coaches")}
            className="bg-[#fa6793] hover:bg-[#e55a87] text-white"
            data-testid="button-schedule-new"
          >
            <Plus className="h-4 w-4 mr-2" />
            Schedule New Session
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <Card className="border-l-4 border-l-blue-500">
            <CardContent className="p-4">
              <div className="text-sm text-gray-500">Upcoming Sessions</div>
              <div className="text-2xl font-bold text-gray-900" data-testid="stat-upcoming">
                {upcomingSessions.length}
              </div>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-green-500">
            <CardContent className="p-4">
              <div className="text-sm text-gray-500">Completed Sessions</div>
              <div className="text-2xl font-bold text-gray-900" data-testid="stat-completed">
                {completedSessions.length}
              </div>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-purple-500">
            <CardContent className="p-4">
              <div className="text-sm text-gray-500">Total Hours</div>
              <div className="text-2xl font-bold text-gray-900" data-testid="stat-hours">
                {totalHours.toFixed(1)} hrs
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="mb-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Upcoming Sessions</h2>
          
          {upcomingSessions.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center justify-center py-12">
                <CalendarDays className="h-12 w-12 text-gray-300 mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No Upcoming Sessions</h3>
                <p className="text-gray-500 text-center max-w-md mb-4">
                  You don't have any upcoming coaching sessions scheduled.
                </p>
                <Button
                  onClick={() => navigate("/coaching/coaches")}
                  variant="outline"
                  className="border-[#fa6793] text-[#fa6793] hover:bg-[#fa6793]/10"
                >
                  Schedule a Session
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {upcomingSessions.map((session) => {
                const coach = getCoachInfo(session);
                const sessionDate = new Date(session.scheduledAt);

                return (
                  <Card
                    key={session.id}
                    className="overflow-hidden hover:shadow-md transition-shadow"
                    data-testid={`card-session-${session.id}`}
                  >
                    <CardContent className="p-6">
                      <div className="flex items-start gap-4">
                        <Avatar className="h-12 w-12 flex-shrink-0">
                          <AvatarImage
                            src={coach?.profileImage || coach?.user?.profileImage}
                            alt={coach?.name}
                          />
                          <AvatarFallback className="bg-gradient-to-br from-[#04aac4] to-[#036a79] text-white">
                            {getInitials(coach?.name)}
                          </AvatarFallback>
                        </Avatar>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-4">
                            <div>
                              <h3 className="text-lg font-semibold text-gray-900">
                                {coach?.name || "Coach"}
                              </h3>
                              <p className="text-[#fa6793] text-sm font-medium">
                                {coach?.specialization || "Professional Coach"}
                              </p>
                              {session.topic && (
                                <p className="text-gray-600 text-sm mt-1">{session.topic}</p>
                              )}
                            </div>

                            <Badge
                              variant="outline"
                              className="bg-blue-50 text-blue-700 border-blue-200 flex-shrink-0"
                            >
                              Upcoming
                            </Badge>
                          </div>

                          <div className="flex flex-wrap items-center gap-4 mt-4 text-sm text-gray-600">
                            <div className="flex items-center gap-1">
                              <Calendar className="h-4 w-4 text-gray-400" />
                              {format(sessionDate, "MMMM d, yyyy")}
                            </div>
                            <div className="flex items-center gap-1">
                              <Clock className="h-4 w-4 text-gray-400" />
                              {format(sessionDate, "h:mm a")} • {session.duration} min
                            </div>
                          </div>

                          <div className="flex items-center gap-1 mt-2 text-sm text-gray-600">
                            {session.meetingType === "jitsi" || session.meetingType === "teams" ? (
                              <Video className="h-4 w-4 text-gray-400" />
                            ) : (
                              <MapPin className="h-4 w-4 text-gray-400" />
                            )}
                            {getSessionLocation(session)}
                          </div>

                          <div className="flex items-center gap-3 mt-4">
                            <Button
                              className="bg-[#fa6793] hover:bg-[#e55a87] text-white flex-1 md:flex-none"
                              onClick={() => {
                                if (session.meetingUrl) {
                                  window.open(session.meetingUrl, "_blank");
                                } else {
                                  navigate(`/coaching/sessions/${session.id}/meeting`);
                                }
                              }}
                              data-testid={`button-join-${session.id}`}
                            >
                              Join Session
                            </Button>
                            <Button
                              variant="outline"
                              onClick={() => setRescheduleSessionId(session.id)}
                              data-testid={`button-reschedule-${session.id}`}
                            >
                              Reschedule
                            </Button>
                            <Button
                              variant="outline"
                              className="text-gray-500 hover:text-red-600 hover:border-red-300"
                              onClick={() => setCancelSessionId(session.id)}
                              data-testid={`button-cancel-${session.id}`}
                            >
                              Cancel
                            </Button>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>

        <AlertDialog open={!!cancelSessionId} onOpenChange={() => setCancelSessionId(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Cancel Session</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to cancel this coaching session? This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel data-testid="button-keep-session">Keep Session</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => cancelSessionId && cancelMutation.mutate(cancelSessionId)}
                className="bg-red-600 hover:bg-red-700"
                data-testid="button-confirm-cancel"
              >
                {cancelMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Cancelling...
                  </>
                ) : (
                  "Cancel Session"
                )}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <Dialog open={!!rescheduleSessionId} onOpenChange={() => setRescheduleSessionId(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Reschedule Session</DialogTitle>
              <DialogDescription>
                To reschedule this session, please cancel it and schedule a new one with your coach.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setRescheduleSessionId(null)} data-testid="button-close-reschedule">
                Close
              </Button>
              <Button
                onClick={() => {
                  setCancelSessionId(rescheduleSessionId);
                  setRescheduleSessionId(null);
                }}
                variant="outline"
                className="border-red-300 text-red-600 hover:bg-red-50"
                data-testid="button-cancel-reschedule"
              >
                Cancel & Reschedule
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </ModernDashboardLayout>
  );
}
