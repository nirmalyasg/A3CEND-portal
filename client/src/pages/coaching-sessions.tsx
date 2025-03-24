import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { CoachingSession, Coach as SchemaCoach } from "@shared/schema";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { Calendar, Clock, Edit, Loader2, AlertTriangle, AlertCircle } from "lucide-react";
import { format, parseISO, isFuture, isPast } from "date-fns";
import { z } from "zod";
import { Link } from "wouter";

function getStatusColor(status: string) {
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
        Calendar invites and meeting links require Microsoft Teams configuration.{" "}
        <Link href="/teams-config" className="font-medium underline">
          Configure Teams
        </Link>
      </AlertDescription>
    </Alert>
  );
}

function CalendarInviteButton({ sessionId, needsUpdate = false }: { sessionId: number, needsUpdate?: boolean }) {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  const handleSendInvite = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(`/api/calendar/coaching-session/${sessionId}/calendar-invite`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        }
      });
      
      const result = await response.json();
      
      if (result.success) {
        toast({
          title: needsUpdate ? "Calendar invite updated" : "Calendar invite sent",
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
        title: `Failed to ${needsUpdate ? 'update' : 'send'} calendar invite`,
        description: error instanceof Error ? error.message : "Unknown error occurred",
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
      className={`w-full ${needsUpdate ? 'bg-blue-600 hover:bg-blue-700' : ''}`}
      onClick={handleSendInvite}
      disabled={isLoading}
    >
      {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
      {needsUpdate ? "Update Calendar Invite" : "Generate Teams Meeting"}
    </Button>
  );
}

function SessionCard({ session, onEditSession }: { 
  session: CoachingSession, 
  onEditSession?: (session: CoachingSession) => void 
}) {
  const { data: coaches } = useQuery<Coach[]>({
    queryKey: ["/api/coaches"],
  });
  const { toast } = useToast();
  
  // Create a mutation for quick cancellation
  const cancelMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest(`/api/coaching-sessions/${session.id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: "cancelled" }),
      });
      
      if (!response.success) {
        throw new Error(response.message || "Failed to cancel session");
      }
      
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/coaching-sessions"] });
      toast({ title: "Session cancelled successfully" });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to cancel session",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const getCoachName = (coachId: number) => {
    const coach = coaches?.find((c) => c.id === coachId);
    return coach ? coach.name || `Coach ${coach.userId}` : "Unknown Coach";
  };

  // Only show edit/cancel options for upcoming sessions
  const isUpcoming = isFuture(new Date(session.scheduledAt));
  const isCancelled = session.status === "cancelled";
  
  const handleCancel = () => {
    if (confirm("Are you sure you want to cancel this coaching session?")) {
      cancelMutation.mutate();
    }
  };
  
  return (
    <Card key={session.id} className="flex flex-col">
      <CardHeader className="pb-2">
        <div className="flex justify-between items-start">
          <CardTitle>Session with {getCoachName(session.coachId)}</CardTitle>
          {session.meetingNeedsUpdate && (
            <div className="group relative cursor-help">
              <AlertCircle className="h-5 w-5 text-red-500" />
              <span className="absolute hidden group-hover:inline-block bg-black text-white text-xs rounded px-2 py-1 -mt-1 ml-5 z-10">
                Calendar invite needs to be updated
              </span>
            </div>
          )}
        </div>
        <div className="flex items-center space-x-2 mt-1">
          <span className={`text-xs px-2 py-1 rounded-full font-medium ${getStatusColor(session.status)}`}>
            {session.status.charAt(0).toUpperCase() + session.status.slice(1)}
          </span>
          {session.topic && (
            <span className="text-xs px-2 py-1 rounded-full bg-gray-100 text-gray-800">
              {session.topic}
            </span>
          )}
          {session.meetingNeedsUpdate && (
            <span className="text-xs px-2 py-1 rounded-full bg-red-100 text-red-800">
              Calendar Update Needed
            </span>
          )}
        </div>
      </CardHeader>
      <CardContent className="flex-1">
        <div className="space-y-3">
          <div className="flex items-center gap-4">
            <div className="flex items-center text-sm">
              <Calendar className="h-4 w-4 mr-2 text-muted-foreground" />
              {format(new Date(session.scheduledAt), "PPP p")}
            </div>
            <div className="flex items-center text-sm">
              <Clock className="h-4 w-4 mr-2 text-muted-foreground" />
              {session.duration} minutes
            </div>
          </div>
          
          {session.notes && (
            <div className="text-sm mt-2 text-muted-foreground">
              <p>{session.notes}</p>
            </div>
          )}
          
          {session.meetingUrl && (
            <div className="mt-2 p-3 bg-blue-50 border border-blue-100 rounded-md">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-medium text-blue-800">{session.meetingType === 'teams' ? 'Teams Meeting' : 'Online Meeting'}</p>
                  <p className="text-xs text-muted-foreground mt-1">Join this coaching session online</p>
                </div>
                <a 
                  href={session.meetingUrl} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="inline-flex h-8 items-center justify-center rounded-md bg-blue-600 px-3 py-1 text-xs font-medium text-white hover:bg-blue-700 focus-visible:outline-none"
                >
                  Join Meeting
                </a>
              </div>
            </div>
          )}
        </div>
      </CardContent>
      <CardFooter className="flex flex-col gap-3 pt-4">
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
            <Button 
              variant="outline" 
              className="flex-1 text-red-600 hover:text-red-700 border-red-200 hover:bg-red-50"
              onClick={handleCancel}
              disabled={cancelMutation.isPending}
            >
              {cancelMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <span>Cancel Session</span>
              )}
            </Button>
          </div>
        )}
        {/* Only show the generate button if no meeting URL exists */}
        {!session.meetingUrl && isUpcoming && !isCancelled && (
          <CalendarInviteButton sessionId={session.id} />
        )}
        
        {/* Show informational message if meeting needs update but calendar will update automatically */}
        {session.meetingUrl && session.meetingNeedsUpdate && isUpcoming && !isCancelled && (
          <div className="w-full p-3 bg-amber-50 border border-amber-200 rounded-md text-sm text-amber-800">
            Calendar invite will be updated automatically when you edit this session.
          </div>
        )}
      </CardFooter>
    </Card>
  );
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
  availabilitySchedule?: {
    day: string;
    slots: { start: string; end: string }[];
  }[];
  isActive: boolean;
  user?: {
    id: number;
    username: string;
    email: string;
    displayName: string;
  };
}

const sessionFormSchema = z.object({
  scheduledAt: z.string()
    .refine(val => {
      const date = new Date(val);
      return !isNaN(date.getTime()) && date > new Date();
    }, {
      message: "Session must be scheduled in the future"
    }),
  duration: z.number()
    .min(15, "Duration must be at least 15 minutes")
    .max(180, "Duration cannot exceed 3 hours"),
  notes: z.string().optional(),
  topic: z.string().optional(),
  meetingType: z.enum(["teams", "zoom", "meet", "in-person"])
});

type SessionFormValues = z.infer<typeof sessionFormSchema>;

function ScheduleSessionForm({ onScheduled }: { onScheduled: () => void }) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [selectedCoach, setSelectedCoach] = useState<number | null>(null);

  const { data: coaches, isLoading: loadingCoaches } = useQuery<Coach[]>({
    queryKey: ["/api/coaches"],
  });

  const form = useForm<SessionFormValues>({
    resolver: zodResolver(sessionFormSchema),
    defaultValues: {
      scheduledAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 16),
      duration: 60,
      notes: "",
      topic: "",
      meetingType: "teams",
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: SessionFormValues) => {
      try {
        const response = await fetch("/api/coaching-sessions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            ...data,
            coachId: selectedCoach,
            userId: user?.id,
            status: "scheduled",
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
    createMutation.mutate(data);
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <div className="mb-4">
          <label className="block text-sm font-medium mb-2">Select Coach</label>
          {loadingCoaches ? (
            <Skeleton className="h-10 w-full" />
          ) : (
            <div className="grid gap-2 grid-cols-1 sm:grid-cols-2">
              {coaches?.map((coach) => (
                <div 
                  key={coach.id}
                  onClick={() => setSelectedCoach(coach.id)} 
                  className={`
                    border rounded-md p-3 cursor-pointer transition-colors
                    ${selectedCoach === coach.id ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'}
                  `}
                >
                  <div className="font-medium">{coach.name}</div>
                  <div className="text-xs text-muted-foreground mt-1">{coach.expertiseAreas?.join(", ")}</div>
                </div>
              ))}
            </div>
          )}
          {!loadingCoaches && (!coaches || coaches.length === 0) && (
            <div className="text-muted-foreground text-sm">No coaches available</div>
          )}
        </div>

        <FormField
          control={form.control}
          name="scheduledAt"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Date and Time</FormLabel>
              <FormControl>
                <Input
                  type="datetime-local"
                  {...field}
                  value={field.value ? new Date(field.value).toISOString().slice(0, 16) : ''}
                  onChange={(e) => {
                    console.log("Raw datetime value:", e.target.value);
                    const date = new Date(e.target.value);
                    console.log("ISO date:", date.toISOString());
                    field.onChange(date.toISOString());
                  }}
                />
              </FormControl>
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
                <Textarea {...field} placeholder="What would you like to discuss?" />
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
              <Select
                value={field.value}
                onValueChange={field.onChange}
              >
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select meeting type" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="teams">Microsoft Teams</SelectItem>
                  <SelectItem value="zoom">Zoom</SelectItem>
                  <SelectItem value="meet">Google Meet</SelectItem>
                  <SelectItem value="in-person">In Person</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-sm text-muted-foreground mt-1">
                Calendar invites will be generated for online meetings
              </p>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" disabled={createMutation.isPending || !selectedCoach}>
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
  scheduledAt: z.string()
    .refine(val => {
      const date = new Date(val);
      return !isNaN(date.getTime()) && date > new Date();
    }, {
      message: "Session must be scheduled in the future"
    }),
  duration: z.number()
    .min(15, "Duration must be at least 15 minutes")
    .max(180, "Duration cannot exceed 3 hours"),
  notes: z.string().optional(),
  topic: z.string().optional(),
  meetingType: z.enum(["teams", "zoom", "meet", "in-person"]),
  status: z.enum(["scheduled", "completed", "cancelled"])
});

function EditSessionForm({ session, onUpdated, onCancel }: { 
  session: CoachingSession, 
  onUpdated: () => void, 
  onCancel: () => void 
}) {
  const { toast } = useToast();
  
  type EditSessionValues = z.infer<typeof editSessionSchema>;
  
  const form = useForm<EditSessionValues>({
    resolver: zodResolver(editSessionSchema),
    defaultValues: {
      scheduledAt: new Date(session.scheduledAt).toISOString().slice(0, 16),
      duration: session.duration,
      notes: session.notes || "",
      topic: session.topic || "",
      meetingType: session.meetingType as any,
      status: session.status as any
    },
  });
  
  console.log("Initial date value:", new Date(session.scheduledAt).toISOString());
  
  // For debugging the date handling
  useEffect(() => {
    console.log("Current form values:", form.getValues());
  }, [form]);

  const updateMutation = useMutation({
    mutationFn: async (data: EditSessionValues) => {
      const response = await apiRequest(`/api/coaching-sessions/${session.id}`, {
        method: "PATCH",
        body: JSON.stringify(data),
      });
      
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
          description: "Calendar invites have been automatically updated and sent to participants",
        });
      } else if (response.data?.meetingNeedsUpdate && response.data?.meetingUrl) {
        // Meeting exists but needs update
        toast({ 
          title: "Session updated successfully", 
          description: "Calendar invites will be updated automatically when you save your changes",
        });
      } else if (response.message?.includes('Calendar')) {
        toast({ 
          title: "Session updated successfully", 
          description: "Calendar invite needs to be generated for this session",
        });
      } else {
        toast({ 
          title: "Session updated successfully" 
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
    console.log('Edit form submitting with date:', data.scheduledAt);
    console.log('Date converted to Date object:', new Date(data.scheduledAt).toISOString());
    updateMutation.mutate(data);
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="scheduledAt"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Date and Time</FormLabel>
              <FormControl>
                <Input
                  type="datetime-local"
                  {...field}
                  value={field.value ? new Date(field.value).toISOString().slice(0, 16) : ''}
                  onChange={(e) => {
                    console.log("Raw datetime value:", e.target.value);
                    const date = new Date(e.target.value);
                    console.log("ISO date:", date.toISOString());
                    field.onChange(date.toISOString());
                  }}
                />
              </FormControl>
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
                <Textarea {...field} placeholder="What would you like to discuss?" />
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
              <Select
                value={field.value}
                onValueChange={field.onChange}
              >
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select meeting type" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="teams">Microsoft Teams</SelectItem>
                  <SelectItem value="zoom">Zoom</SelectItem>
                  <SelectItem value="meet">Google Meet</SelectItem>
                  <SelectItem value="in-person">In Person</SelectItem>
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
              <Select
                value={field.value}
                onValueChange={field.onChange}
              >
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

export default function CoachingSessionsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [openScheduleDialog, setOpenScheduleDialog] = useState(false);
  const [selectedSession, setSelectedSession] = useState<CoachingSession | null>(null);

  // Fetch user's coaching sessions
  const { data: sessionsResponse, isLoading: loadingSessions } = useQuery<{ success: boolean, data: CoachingSession[] }>({
    queryKey: ["/api/coaching-sessions"],
  });
  
  // Extract the sessions from the API response
  const sessions = sessionsResponse?.success ? sessionsResponse.data : [];

  // Handle edit session click
  const handleEditSession = (session: CoachingSession) => {
    setSelectedSession(session);
  };

  // Group sessions by status and date
  const upcomingSessions = sessions
    ?.filter(s => isFuture(new Date(s.scheduledAt)) && s.status !== 'cancelled')
    .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime());
  
  const pastSessions = sessions
    ?.filter(s => isPast(new Date(s.scheduledAt)) && s.status !== 'cancelled')
    .sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime());
  
  const cancelledSessions = sessions
    ?.filter(s => s.status === 'cancelled')
    .sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime());

  // Loading state
  if (loadingSessions) {
    return (
      <DashboardLayout>
        <div className="container py-6">
          <h1 className="text-3xl font-bold tracking-tight mb-6">Coaching Sessions</h1>
          <div className="grid gap-6 md:grid-cols-2">
            <SkeletonCard />
            <SkeletonCard />
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="container py-6">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Coaching Sessions</h1>
            <p className="text-muted-foreground">View and manage your coaching sessions</p>
          </div>
          <Dialog open={openScheduleDialog} onOpenChange={setOpenScheduleDialog}>
            <DialogTrigger asChild>
              <Button>
                Schedule New Session
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Schedule Coaching Session</DialogTitle>
              </DialogHeader>
              <ScheduleSessionForm onScheduled={() => setOpenScheduleDialog(false)} />
            </DialogContent>
          </Dialog>
        </div>

        {/* Edit session dialog */}
        <Dialog 
          open={!!selectedSession} 
          onOpenChange={(open) => !open && setSelectedSession(null)}
        >
          <DialogContent className="max-w-2xl">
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

        <Tabs defaultValue="upcoming" className="space-y-4">
          <TabsList>
            <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
            <TabsTrigger value="past">Past</TabsTrigger>
            <TabsTrigger value="cancelled">Cancelled</TabsTrigger>
          </TabsList>

          <TabsContent value="upcoming">
            {upcomingSessions?.length === 0 ? (
              <div className="text-center py-10">
                <p className="text-muted-foreground">You don't have any upcoming coaching sessions.</p>
                <Button className="mt-4" onClick={() => setOpenScheduleDialog(true)}>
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
                <p className="text-muted-foreground">You don't have any past coaching sessions.</p>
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
                <p className="text-muted-foreground">You don't have any cancelled coaching sessions.</p>
              </div>
            ) : (
              <div className="grid gap-6 md:grid-cols-2">
                {cancelledSessions.map((session: CoachingSession) => (
                  <SessionCard key={session.id} session={session} />
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}