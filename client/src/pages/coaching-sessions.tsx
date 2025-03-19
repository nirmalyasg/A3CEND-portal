import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { format, addDays, parse, isAfter, startOfDay, set, isValid } from 'date-fns';
import { CalendarClock, Clock, UserRound, Calendar, Loader2, Users, CheckCircle2 } from 'lucide-react';
import { Link } from 'wouter';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useToast } from '@/hooks/use-toast';
import { ToastAction } from '@/components/ui/toast';
import { apiRequest } from '@/lib/queryClient';
import { useAuth } from '@/hooks/use-auth';
import DashboardLayout from '@/components/layout/dashboard-layout';

interface CoachingSession {
  id: number;
  coachId: number;
  userId: number;
  scheduledAt: string;
  duration: number;
  status: 'scheduled' | 'completed' | 'cancelled';
  notes?: string;
  topic?: string;
  meetingType: 'teams' | 'zoom' | 'meet' | 'in-person';
  meetingUrl?: string;
  meetingId?: string;
  meetingPassword?: string;
  calendarEventId?: string;
  createdAt: string;
  updatedAt: string;
  coach: {
    id: number;
    userId: number;
    specialization: string;
    availability: any;
    rating: number;
    isActive: boolean;
    user: {
      id: number;
      username: string;
      email: string;
      displayName: string;
    }
  };
  user: {
    id: number;
    username: string;
    email: string;
    displayName: string;
  };
}

function getStatusColor(status: string) {
  switch (status) {
    case 'scheduled':
      return 'bg-blue-100 text-blue-800';
    case 'completed':
      return 'bg-green-100 text-green-800';
    case 'cancelled':
      return 'bg-red-100 text-red-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
}

function CalendarInviteButton({ sessionId }: { sessionId: number }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isGenerating, setIsGenerating] = useState(false);
  
  const handleGenerateInvite = async () => {
    setIsGenerating(true);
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
          title: "Calendar invite sent",
          description: "Teams meeting has been created and calendar invites have been sent",
        });
        // Refresh the sessions data
        queryClient.invalidateQueries({ queryKey: ["/api/coaching-sessions"] });
      } else {
        throw new Error(result.error || "Failed to create calendar invite");
      }
    } catch (error) {
      console.error("Calendar invite error:", error);
      toast({
        title: "Failed to send calendar invite",
        description: error instanceof Error ? error.message : "Unknown error occurred",
        variant: "destructive",
      });
      
      // Check if it's a Microsoft Teams configuration error
      if (error instanceof Error && error.message.includes("Microsoft Teams")) {
        toast({
          title: "Microsoft Teams Configuration Required",
          description: "Please make sure Microsoft Teams integration is properly configured in your environment settings",
          variant: "destructive",
        });
      }
    } finally {
      setIsGenerating(false);
    }
  };
  
  return (
    <Button onClick={handleGenerateInvite} disabled={isGenerating}>
      {isGenerating ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Generating...
        </>
      ) : (
        <>
          <Calendar className="mr-2 h-4 w-4" />
          Send Teams Invite
        </>
      )}
    </Button>
  );
}

function SessionCard({ session }: { session: CoachingSession }) {
  const formattedDate = format(new Date(session.scheduledAt), 'PPP');
  const formattedTime = format(new Date(session.scheduledAt), 'p');
  
  return (
    <Card className="mb-4">
      <CardHeader>
        <div className="flex justify-between items-start">
          <div>
            <CardTitle className="text-xl">{session.topic || 'Coaching Session'}</CardTitle>
            <CardDescription>
              <span className="flex items-center">
                <UserRound className="h-4 w-4 mr-2" />
                With {session.coach.user.displayName}
              </span>
            </CardDescription>
          </div>
          <Badge className={getStatusColor(session.status)}>
            {session.status.charAt(0).toUpperCase() + session.status.slice(1)}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          <div className="flex items-center">
            <Calendar className="h-4 w-4 mr-2 text-muted-foreground" />
            <span>{formattedDate}</span>
          </div>
          <div className="flex items-center">
            <CalendarClock className="h-4 w-4 mr-2 text-muted-foreground" />
            <span>{formattedTime}</span>
          </div>
          <div className="flex items-center">
            <Clock className="h-4 w-4 mr-2 text-muted-foreground" />
            <span>{session.duration} minutes</span>
          </div>
          {session.notes && (
            <div className="mt-4">
              <h4 className="text-sm font-medium mb-1">Notes:</h4>
              <p className="text-sm text-muted-foreground">{session.notes}</p>
            </div>
          )}
        </div>
      </CardContent>
      <CardFooter className="flex justify-between">
        <Button variant="outline" asChild>
          <Link to={`/coaching-sessions/${session.id}`}>View Details</Link>
        </Button>
        {session.status === 'scheduled' && session.meetingUrl ? (
          <Button>
            <a href={session.meetingUrl} target="_blank" rel="noopener noreferrer">
              Join Meeting
            </a>
          </Button>
        ) : session.status === 'scheduled' && !session.meetingUrl && (
          <CalendarInviteButton sessionId={session.id} />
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
  coachId: z.number({
    required_error: "Please select a coach",
  }),
  scheduledAt: z.string({
    required_error: "Please select a date and time",
  }).refine((val) => {
    // Validate date is in the future
    const date = new Date(val);
    return isValid(date) && isAfter(date, new Date());
  }, {
    message: "Date and time must be in the future",
  }),
  duration: z.number({
    required_error: "Please select a duration",
  }).min(15, {
    message: "Duration must be at least 15 minutes",
  }),
  topic: z.string().optional(),
  notes: z.string().optional(),
  meetingType: z.enum(['teams', 'zoom', 'other'], {
    required_error: "Please select a meeting type",
  }),
});

type SessionFormValues = z.infer<typeof sessionFormSchema>;

function ScheduleSessionForm({ onScheduled }: { onScheduled: () => void }) {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedDate, setSelectedDate] = useState<string>(""); 
  const [selectedCoach, setSelectedCoach] = useState<Coach | null>(null);
  const [availableSlots, setAvailableSlots] = useState<{time: string, label: string}[]>([]);
  
  // Fetch coaches
  const { data: coaches, isLoading: loadingCoaches } = useQuery<Coach[]>({
    queryKey: ["/api/coaches"],
  });
  
  const form = useForm<SessionFormValues>({
    resolver: zodResolver(sessionFormSchema),
    defaultValues: {
      coachId: undefined,
      scheduledAt: "",
      duration: 60,
      topic: "",
      notes: "",
      meetingType: "teams",
    },
  });
  
  const watchCoachId = form.watch("coachId");
  
  // When coach selection changes, update selectedCoach and reset date/time
  useEffect(() => {
    if (watchCoachId && coaches) {
      const coach = coaches.find(c => c.id === watchCoachId);
      if (coach) {
        setSelectedCoach(coach);
        form.setValue("scheduledAt", "");
        setSelectedDate("");
      }
    }
  }, [watchCoachId, coaches, form]);
  
  // When date changes, calculate available slots
  useEffect(() => {
    if (selectedDate && selectedCoach?.availabilitySchedule) {
      const date = parse(selectedDate, 'yyyy-MM-dd', new Date());
      const day = format(date, 'EEEE').toLowerCase();
      
      // Find the coach's availability for this day
      const daySchedule = selectedCoach.availabilitySchedule.find(
        schedule => schedule.day.toLowerCase() === day
      );
      
      if (daySchedule && daySchedule.slots.length > 0) {
        // Create available time slots from the schedule
        const slots = daySchedule.slots.flatMap(slot => {
          const startTime = parse(slot.start, 'HH:mm', date);
          const endTime = parse(slot.end, 'HH:mm', date);
          
          // Create 30-minute slots
          const timeSlots = [];
          let currentTime = startTime;
          
          while (currentTime < endTime) {
            const timeString = format(currentTime, 'HH:mm');
            const formattedTime = format(currentTime, 'h:mm a');
            
            timeSlots.push({
              time: timeString,
              label: formattedTime,
            });
            
            // Add 30 minutes for next slot
            currentTime = addDays(currentTime, 0.5/24); // 30 minutes in days
          }
          
          return timeSlots;
        });
        
        setAvailableSlots(slots);
      } else {
        // No availability for this day
        setAvailableSlots([]);
      }
    }
  }, [selectedDate, selectedCoach]);
  
  const scheduleMutation = useMutation({
    mutationFn: async (data: SessionFormValues) => {
      // Format the date and time properly
      let scheduledDateTime = data.scheduledAt;
      
      // If separate date and time selection, combine them
      if (selectedDate && scheduledDateTime && !scheduledDateTime.includes('T')) {
        scheduledDateTime = `${selectedDate}T${scheduledDateTime}`;
      }
      
      // Create the session data
      const sessionData = {
        ...data,
        scheduledAt: scheduledDateTime,
        userId: user?.id,
        status: "scheduled",
      };
      
      const response = await apiRequest("/api/coaching-sessions", { 
        method: "POST", 
        body: JSON.stringify(sessionData),
        headers: {
          "Content-Type": "application/json"
        }
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to schedule session");
      }
      
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/coaching-sessions"] });
      toast({ 
        title: "Session scheduled", 
        description: "Your coaching session has been scheduled successfully." 
      });
      
      // Ask if user wants to generate a calendar invite immediately
      toast({
        title: "Generate Calendar Invite?",
        description: "Would you like to generate a Teams meeting invite now?",
        action: (
          <ToastAction 
            altText="Generate invite" 
            onClick={() => handleGenerateCalendarInvite(data.data.id)}
          >
            Generate Invite
          </ToastAction>
        ),
      });
      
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
  
  // Handle generating calendar invite after session creation
  const handleGenerateCalendarInvite = async (sessionId: number) => {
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
          title: "Calendar invite sent",
          description: "Teams meeting has been created and calendar invites have been sent",
        });
        // Refresh the sessions data
        queryClient.invalidateQueries({ queryKey: ["/api/coaching-sessions"] });
      } else {
        throw new Error(result.error || "Failed to create calendar invite");
      }
    } catch (error) {
      console.error("Calendar invite error:", error);
      toast({
        title: "Failed to send calendar invite",
        description: error instanceof Error ? error.message : "Unknown error occurred",
        variant: "destructive",
      });
      
      // Check if it's a Microsoft Teams configuration error
      if (error instanceof Error && error.message.includes("Microsoft Teams")) {
        toast({
          title: "Microsoft Teams Configuration Required",
          description: "Please make sure Microsoft Teams integration is properly configured in your environment settings",
          variant: "destructive",
        });
      }
    }
  };
  
  const onSubmit = (data: SessionFormValues) => {
    scheduleMutation.mutate(data);
  };
  
  // Generate time slots for the selected date
  const timeSlots = availableSlots.length > 0 
    ? availableSlots 
    : Array.from({ length: 8 }).map((_, i) => {
        const hour = 9 + i;
        return {
          time: `${hour}:00`,
          label: `${hour % 12 || 12}:00 ${hour >= 12 ? 'PM' : 'AM'}`,
        };
      });

  return (
    <div className="py-4">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="coachId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Coach</FormLabel>
                <Select
                  disabled={loadingCoaches}
                  onValueChange={(value) => field.onChange(parseInt(value))}
                  value={field.value?.toString()}
                >
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a coach" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {loadingCoaches ? (
                      <div className="flex items-center justify-center p-4">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span className="ml-2">Loading coaches...</span>
                      </div>
                    ) : coaches?.length ? (
                      coaches.map((coach) => (
                        <SelectItem key={coach.id} value={coach.id.toString()}>
                          {coach.name}
                        </SelectItem>
                      ))
                    ) : (
                      <div className="p-2 text-center text-sm">No coaches available</div>
                    )}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          
          {selectedCoach && (
            <div className="rounded-lg border p-3 shadow-sm">
              <div className="flex flex-col gap-1">
                <h3 className="font-medium">{selectedCoach.name}</h3>
                <p className="text-sm text-muted-foreground">{selectedCoach.bio}</p>
                <div className="mt-2 flex flex-wrap gap-1">
                  {selectedCoach.expertiseAreas?.map((area) => (
                    <Badge key={area} variant="secondary">{area}</Badge>
                  ))}
                </div>
              </div>
            </div>
          )}
          
          <div className="grid gap-4 md:grid-cols-2">
            <FormField
              control={form.control}
              name="scheduledAt"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Date</FormLabel>
                  <FormControl>
                    <Input
                      type="date"
                      min={format(addDays(new Date(), 1), 'yyyy-MM-dd')}
                      {...field}
                      onChange={(e) => {
                        field.onChange(e.target.value);
                        setSelectedDate(e.target.value);
                      }}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="scheduledAt"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Time</FormLabel>
                  <Select
                    disabled={!selectedDate}
                    onValueChange={(value) => {
                      const fullDateTime = `${selectedDate}T${value}:00`;
                      field.onChange(fullDateTime);
                    }}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a time" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {availableSlots.length === 0 && selectedDate ? (
                        <div className="p-2 text-center text-sm">
                          No available slots for this date
                        </div>
                      ) : (
                        timeSlots.map((slot) => (
                          <SelectItem key={slot.time} value={slot.time}>
                            {slot.label}
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          
          <FormField
            control={form.control}
            name="duration"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Duration (minutes)</FormLabel>
                <Select
                  onValueChange={(value) => field.onChange(parseInt(value))}
                  defaultValue={field.value.toString()}
                >
                  <FormControl>
                    <SelectTrigger>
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
                <FormLabel>Topic</FormLabel>
                <FormControl>
                  <Input placeholder="What would you like to discuss?" {...field} />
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
                <FormLabel>Notes</FormLabel>
                <FormControl>
                  <Textarea 
                    placeholder="Add any additional notes or questions for your coach" 
                    className="min-h-[80px]"
                    {...field} 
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
                <FormControl>
                  <RadioGroup
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                    className="flex space-x-4"
                  >
                    <FormItem className="flex items-center space-x-2 space-y-0">
                      <FormControl>
                        <RadioGroupItem value="teams" />
                      </FormControl>
                      <FormLabel className="font-normal">Microsoft Teams</FormLabel>
                    </FormItem>
                    <FormItem className="flex items-center space-x-2 space-y-0">
                      <FormControl>
                        <RadioGroupItem value="zoom" />
                      </FormControl>
                      <FormLabel className="font-normal">Zoom</FormLabel>
                    </FormItem>
                    <FormItem className="flex items-center space-x-2 space-y-0">
                      <FormControl>
                        <RadioGroupItem value="other" />
                      </FormControl>
                      <FormLabel className="font-normal">Other</FormLabel>
                    </FormItem>
                  </RadioGroup>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          
          <div className="flex justify-end space-x-2 pt-4">
            <Button
              type="submit"
              disabled={scheduleMutation.isPending}
            >
              {scheduleMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Scheduling...
                </>
              ) : (
                "Schedule Session"
              )}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}

function SkeletonCard() {
  return (
    <Card className="mb-4">
      <CardHeader>
        <div className="flex justify-between items-start">
          <div>
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-32 mt-2" />
          </div>
          <Skeleton className="h-5 w-24" />
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          <div className="flex items-center">
            <Skeleton className="h-4 w-4 mr-2" />
            <Skeleton className="h-4 w-32" />
          </div>
          <div className="flex items-center">
            <Skeleton className="h-4 w-4 mr-2" />
            <Skeleton className="h-4 w-24" />
          </div>
          <div className="flex items-center">
            <Skeleton className="h-4 w-4 mr-2" />
            <Skeleton className="h-4 w-28" />
          </div>
          <div className="mt-4">
            <Skeleton className="h-4 w-16 mb-1" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3 mt-1" />
          </div>
        </div>
      </CardContent>
      <CardFooter className="flex justify-between">
        <Skeleton className="h-10 w-32" />
        <Skeleton className="h-10 w-32" />
      </CardFooter>
    </Card>
  );
}

export default function CoachingSessionsPage() {
  const [activeTab, setActiveTab] = useState<string>('upcoming');

  const { data: sessions, isLoading, error } = useQuery({
    queryKey: ['/api/coaching-sessions'],
    refetchOnWindowFocus: false,
  });

  if (error) {
    return (
      <DashboardLayout>
        <div className="container mx-auto py-6">
          <Alert variant="destructive">
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>
              Failed to load coaching sessions. Please try again later.
            </AlertDescription>
          </Alert>
        </div>
      </DashboardLayout>
    );
  }

  const sessionsArray = (sessions as CoachingSession[] || []);
  
  const upcomingSessions = sessionsArray.filter(
    (session) => 
      session.status === 'scheduled' && 
      new Date(session.scheduledAt) > new Date()
  );
  
  const pastSessions = sessionsArray.filter(
    (session) => 
      session.status === 'completed' || 
      (session.status === 'scheduled' && new Date(session.scheduledAt) < new Date())
  );
  
  const cancelledSessions = sessionsArray.filter(
    (session) => session.status === 'cancelled'
  );

  return (
    <DashboardLayout>
      <div className="container mx-auto py-6">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold">Coaching Sessions</h1>
          <Dialog>
            <DialogTrigger asChild>
              <Button>Schedule New Session</Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[600px]">
              <DialogHeader>
                <DialogTitle>Schedule a Coaching Session</DialogTitle>
                <DialogDescription>
                  Choose a coach and time slot for your coaching session.
                </DialogDescription>
              </DialogHeader>
              <ScheduleSessionForm onScheduled={() => {
                setActiveTab('upcoming');
              }} />
            </DialogContent>
          </Dialog>
        </div>

        <Tabs defaultValue="upcoming" value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-6">
            <TabsTrigger value="upcoming">
              Upcoming
              {upcomingSessions.length > 0 && 
                <Badge variant="secondary" className="ml-2">{upcomingSessions.length}</Badge>
              }
            </TabsTrigger>
            <TabsTrigger value="past">
              Past
              {pastSessions.length > 0 && 
                <Badge variant="secondary" className="ml-2">{pastSessions.length}</Badge>
              }
            </TabsTrigger>
            <TabsTrigger value="cancelled">
              Cancelled
              {cancelledSessions.length > 0 && 
                <Badge variant="secondary" className="ml-2">{cancelledSessions.length}</Badge>
              }
            </TabsTrigger>
          </TabsList>

          <TabsContent value="upcoming">
            {isLoading ? (
              <div className="space-y-4">
                <SkeletonCard />
                <SkeletonCard />
              </div>
            ) : upcomingSessions.length > 0 ? (
              <div className="space-y-4">
                {upcomingSessions.map((session: CoachingSession) => (
                  <SessionCard key={session.id} session={session} />
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <h3 className="text-lg font-medium mb-2">No upcoming sessions</h3>
                <p className="text-muted-foreground mb-6">
                  You don't have any upcoming coaching sessions scheduled.
                </p>
                <Dialog>
                  <DialogTrigger asChild>
                    <Button>Schedule Your First Session</Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-[600px]">
                    <DialogHeader>
                      <DialogTitle>Schedule a Coaching Session</DialogTitle>
                      <DialogDescription>
                        Choose a coach and time slot for your coaching session.
                      </DialogDescription>
                    </DialogHeader>
                    <ScheduleSessionForm onScheduled={() => {
                      setActiveTab('upcoming');
                    }} />
                  </DialogContent>
                </Dialog>
              </div>
            )}
          </TabsContent>

          <TabsContent value="past">
            {isLoading ? (
              <div className="space-y-4">
                <SkeletonCard />
                <SkeletonCard />
              </div>
            ) : pastSessions.length > 0 ? (
              <div className="space-y-4">
                {pastSessions.map((session: CoachingSession) => (
                  <SessionCard key={session.id} session={session} />
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <h3 className="text-lg font-medium">No past sessions</h3>
                <p className="text-muted-foreground">
                  You haven't completed any coaching sessions yet.
                </p>
              </div>
            )}
          </TabsContent>

          <TabsContent value="cancelled">
            {isLoading ? (
              <div className="space-y-4">
                <SkeletonCard />
              </div>
            ) : cancelledSessions.length > 0 ? (
              <div className="space-y-4">
                {cancelledSessions.map((session: CoachingSession) => (
                  <SessionCard key={session.id} session={session} />
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <h3 className="text-lg font-medium">No cancelled sessions</h3>
                <p className="text-muted-foreground">
                  You don't have any cancelled coaching sessions.
                </p>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}