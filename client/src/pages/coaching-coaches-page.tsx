import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Coach, CoachLearnerAssignment, CoachingSession } from "@shared/schema";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Loader2,
  Search,
  Calendar,
  Users,
  MapPin,
  Clock,
  CalendarIcon,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { format, isFuture } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";

interface AvailabilitySlot {
  date: string;
  startTime: string;
  endTime: string;
  status: "available" | "booked" | "tentative";
  sessionId?: number;
}

interface ScheduleSessionFormValues {
  timeSlot: string;
  duration: number;
  topic: string;
  notes: string;
  meetingType: "jitsi" | "teams";
}

interface CoachWithStats extends Coach {
  completedSessions?: number;
  nextSession?: string | null;
  hasUpcomingSession?: boolean;
}

export default function CoachingCoachesPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [isScheduleDialogOpen, setIsScheduleDialogOpen] = useState(false);
  const [selectedCoach, setSelectedCoach] = useState<Coach | null>(null);

  const { data: assignmentsResponse, isLoading: loadingAssignments } =
    useQuery<{ success: boolean; data: CoachLearnerAssignment[] }>({
      queryKey: ["/api/coach-learner-assignments/my-coaches"],
      enabled: !!user?.id,
    });

  const { data: sessionsResponse, isLoading: loadingSessions } = useQuery<{
    success: boolean;
    data: CoachingSession[];
  }>({
    queryKey: ["/api/coaching-sessions"],
    enabled: !!user?.id,
  });

  const assignments = assignmentsResponse?.success
    ? assignmentsResponse.data
    : [];
  const sessions = sessionsResponse?.success ? sessionsResponse.data : [];

  const coachesWithStats: CoachWithStats[] = assignments.map((assignment) => {
    const coach = assignment.coach as CoachWithStats;
    const coachSessions = sessions.filter((s) => s.coachId === coach?.id);
    const completedSessions = coachSessions.filter(
      (s) => s.status === "completed" || !isFuture(new Date(s.scheduledAt))
    ).length;
    const upcomingSessions = coachSessions
      .filter((s) => isFuture(new Date(s.scheduledAt)) && s.status !== "cancelled")
      .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime());
    
    return {
      ...coach,
      completedSessions,
      nextSession: upcomingSessions[0]?.scheduledAt || null,
      hasUpcomingSession: upcomingSessions.length > 0,
    };
  });

  const filteredCoaches = coachesWithStats.filter((coach) => {
    if (!coach) return false;
    const matchesSearch =
      searchQuery === "" ||
      coach.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      coach.specialization?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      coach.bio?.toLowerCase().includes(searchQuery.toLowerCase());

    if (activeTab === "available") {
      return matchesSearch && !coach.hasUpcomingSession;
    }
    if (activeTab === "scheduled") {
      return matchesSearch && coach.hasUpcomingSession;
    }
    return matchesSearch;
  });

  const availableCount = coachesWithStats.filter((c) => c && !c.hasUpcomingSession).length;
  const scheduledCount = coachesWithStats.filter((c) => c && c.hasUpcomingSession).length;

  const FormSchema = z.object({
    timeSlot: z.string().min(1, "Please select an available time slot"),
    duration: z.number().int().min(30, "Duration must be at least 30 minutes"),
    topic: z.string().min(1, "Please provide a topic for this coaching session"),
    notes: z.string().optional().default(""),
    meetingType: z.enum(["jitsi", "teams"], {
      required_error: "Please select a meeting type",
    }),
  });

  const form = useForm<ScheduleSessionFormValues>({
    resolver: zodResolver(FormSchema),
    defaultValues: {
      timeSlot: "",
      duration: 30,
      topic: "",
      notes: "",
      meetingType: "jitsi",
    },
  });

  const { data: availabilityResponse, isLoading: loadingAvailability } =
    useQuery<{
      success: boolean;
      data: { availabilitySlots: AvailabilitySlot[] };
    }>({
      queryKey: ["/api/coaches", selectedCoach?.id, "availability"],
      queryFn: async () => {
        if (!selectedCoach?.id)
          return { success: false, data: { availabilitySlots: [] } };
        const response = await fetch(
          `/api/coaches/${selectedCoach.id}/availability`
        );
        if (!response.ok) {
          throw new Error("Failed to fetch coach availability");
        }
        return response.json();
      },
      enabled: !!selectedCoach?.id && isScheduleDialogOpen,
    });

  const availabilityData = availabilityResponse?.success
    ? availabilityResponse.data.availabilitySlots
    : [];

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const availableSlots =
    availabilityData?.filter((slot) => {
      const slotDate = new Date(slot.date);
      return slotDate >= today && slot.status === "available";
    }) || [];

  const createSessionMutation = useMutation({
    mutationFn: async (sessionData: any) => {
      const response = await apiRequest("/api/coaching-sessions", {
        method: "POST",
        body: JSON.stringify(sessionData),
        headers: { "Content-Type": "application/json" },
      });
      if (!response.success) {
        throw new Error(response.message || "Failed to schedule session");
      }
      return response;
    },
    onSuccess: () => {
      toast({
        title: "Session scheduled",
        description: "Your coaching session has been successfully scheduled.",
      });
      setIsScheduleDialogOpen(false);
      form.reset();
      queryClient.invalidateQueries({ queryKey: ["/api/coaching-sessions"] });
    },
    onError: (error: any) => {
      toast({
        title: "Scheduling Error",
        description: error.message || "There was a problem scheduling your session.",
        variant: "destructive",
      });
    },
  });

  const onScheduleSubmit = (values: ScheduleSessionFormValues) => {
    if (!selectedCoach || !user) return;

    const [dateStr, timeStr] = values.timeSlot.split("T");
    const scheduledAt = new Date(`${dateStr}T${timeStr}`);

    createSessionMutation.mutate({
      coachId: selectedCoach.id,
      userId: user.id,
      scheduledAt: scheduledAt.toISOString(),
      duration: values.duration,
      topic: values.topic,
      notes: values.notes,
      meetingType: values.meetingType,
      status: "scheduled",
    });
  };

  const openScheduleDialog = (coach: Coach) => {
    setSelectedCoach(coach);
    setIsScheduleDialogOpen(true);
  };

  const getInitials = (name: string) => {
    return name
      ?.split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase() || "?";
  };

  const getSpecializationTags = (specialization?: string) => {
    if (!specialization) return [];
    return specialization.split(",").map((s) => s.trim()).filter(Boolean);
  };

  if (loadingAssignments || loadingSessions) {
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
        <div className="mb-6">
          <h1 className="text-2xl font-semibold text-gray-900" data-testid="text-page-title">My Coaches</h1>
          <p className="text-gray-500 mt-1">View and connect with your assigned coaches</p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-6">
          <TabsList className="bg-transparent border-b border-gray-200 w-full justify-start rounded-none p-0 h-auto">
            <TabsTrigger
              value="all"
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-[#fa6793] data-[state=active]:text-[#fa6793] data-[state=active]:bg-transparent px-4 py-3 font-medium"
              data-testid="tab-all-coaches"
            >
              All ({coachesWithStats.length})
            </TabsTrigger>
            <TabsTrigger
              value="available"
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-[#fa6793] data-[state=active]:text-[#fa6793] data-[state=active]:bg-transparent px-4 py-3 font-medium"
              data-testid="tab-available-coaches"
            >
              Available ({availableCount})
            </TabsTrigger>
            <TabsTrigger
              value="scheduled"
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-[#fa6793] data-[state=active]:text-[#fa6793] data-[state=active]:bg-transparent px-4 py-3 font-medium"
              data-testid="tab-scheduled-coaches"
            >
              Scheduled ({scheduledCount})
            </TabsTrigger>
          </TabsList>
        </Tabs>

        {coachesWithStats.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-16">
              <Users className="h-12 w-12 text-gray-300 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No Coaches Assigned</h3>
              <p className="text-gray-500 text-center max-w-md">
                You don't have any coaches assigned yet. Contact your administrator to get matched with a coach.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {filteredCoaches.map((coach) => (
              <Card
                key={coach.id}
                className="overflow-hidden hover:shadow-md transition-shadow"
                data-testid={`card-coach-${coach.id}`}
              >
                <CardContent className="p-6">
                  <div className="flex items-start gap-6">
                    <Avatar className="h-16 w-16 flex-shrink-0">
                      <AvatarImage src={coach.profileImage || undefined} alt={coach.name} />
                      <AvatarFallback className="bg-gradient-to-br from-[#04aac4] to-[#036a79] text-white text-lg">
                        {getInitials(coach.name)}
                      </AvatarFallback>
                    </Avatar>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <h3 className="text-lg font-semibold text-gray-900" data-testid={`text-coach-name-${coach.id}`}>
                            {coach.name}
                          </h3>
                          <p className="text-[#fa6793] text-sm font-medium">Professional Coach</p>
                        </div>

                        <div className="flex flex-col items-end gap-2">
                          <Badge
                            variant="outline"
                            className={
                              coach.hasUpcomingSession
                                ? "bg-blue-50 text-blue-700 border-blue-200"
                                : "bg-green-50 text-green-700 border-green-200"
                            }
                            data-testid={`badge-status-${coach.id}`}
                          >
                            {coach.hasUpcomingSession ? "Scheduled" : "Available"}
                          </Badge>

                          <div className="text-right text-sm text-gray-500">
                            <div>Completed Sessions</div>
                            <div className="font-semibold text-gray-900">{coach.completedSessions || 0}</div>
                          </div>

                          {coach.nextSession && (
                            <div className="text-right text-sm text-gray-500">
                              <div>Next Session</div>
                              <div className="font-semibold text-gray-900 flex items-center gap-1">
                                <CalendarIcon className="h-3 w-3" />
                                {format(new Date(coach.nextSession), "M/d/yyyy")}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>

                      {coach.bio && (
                        <p className="text-gray-600 text-sm mt-3 line-clamp-2">{coach.bio}</p>
                      )}

                      <div className="flex items-center justify-between mt-4">
                        <div className="flex flex-wrap gap-2">
                          {getSpecializationTags(coach.specialization).map((tag, idx) => (
                            <Badge
                              key={idx}
                              variant="outline"
                              className="bg-white text-gray-700 border-gray-300 font-normal"
                            >
                              {tag}
                            </Badge>
                          ))}
                        </div>

                        <Button
                          onClick={() => openScheduleDialog(coach)}
                          className="bg-[#fa6793] hover:bg-[#e55a87] text-white"
                          data-testid={`button-schedule-${coach.id}`}
                        >
                          Schedule Session
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        <Dialog open={isScheduleDialogOpen} onOpenChange={setIsScheduleDialogOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Schedule Session with {selectedCoach?.name}</DialogTitle>
              <DialogDescription>
                Select an available time slot and provide details for your coaching session.
              </DialogDescription>
            </DialogHeader>

            <Form {...form}>
              <form onSubmit={form.handleSubmit(onScheduleSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="timeSlot"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Available Time Slots</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-timeslot">
                            <SelectValue placeholder="Select a time slot" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {loadingAvailability ? (
                            <SelectItem value="loading" disabled>
                              Loading availability...
                            </SelectItem>
                          ) : availableSlots.length === 0 ? (
                            <SelectItem value="none" disabled>
                              No available slots
                            </SelectItem>
                          ) : (
                            availableSlots.map((slot, idx) => (
                              <SelectItem
                                key={idx}
                                value={`${slot.date}T${slot.startTime}`}
                              >
                                {format(new Date(slot.date), "EEE, MMM d")} at {slot.startTime} - {slot.endTime}
                              </SelectItem>
                            ))
                          )}
                        </SelectContent>
                      </Select>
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
                      <Select
                        onValueChange={(val) => field.onChange(parseInt(val))}
                        value={field.value?.toString()}
                      >
                        <FormControl>
                          <SelectTrigger data-testid="select-duration">
                            <SelectValue placeholder="Select duration" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="30">30 minutes</SelectItem>
                          <SelectItem value="45">45 minutes</SelectItem>
                          <SelectItem value="60">60 minutes</SelectItem>
                          <SelectItem value="90">90 minutes</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="topic"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Session Topic</FormLabel>
                      <FormControl>
                        <Input placeholder="What would you like to discuss?" {...field} data-testid="input-topic" />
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
                      <FormLabel>Additional Notes (Optional)</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Any additional context or preparation notes..."
                          {...field}
                          data-testid="input-notes"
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
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-meeting-type">
                            <SelectValue placeholder="Select meeting type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="jitsi">Virtual Session (In-App)</SelectItem>
                          <SelectItem value="teams">Microsoft Teams</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsScheduleDialogOpen(false)}
                    data-testid="button-cancel-dialog"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    className="bg-[#fa6793] hover:bg-[#e55a87]"
                    disabled={createSessionMutation.isPending}
                    data-testid="button-submit-schedule"
                  >
                    {createSessionMutation.isPending ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Scheduling...
                      </>
                    ) : (
                      "Schedule Session"
                    )}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>
    </ModernDashboardLayout>
  );
}
