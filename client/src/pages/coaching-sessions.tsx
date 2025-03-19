import { useState, useEffect } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { format, addDays } from 'date-fns';
import { CalendarClock, Clock, UserRound, Calendar, Info } from 'lucide-react';
import { Link } from 'wouter';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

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
import DashboardLayout from '@/components/layout/dashboard-layout';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { queryClient } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';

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
          <Link to={`/coaching/sessions/${session.id}`}>View Details</Link>
        </Button>
        {session.status === 'scheduled' && session.meetingUrl && (
          <Button>
            <a href={session.meetingUrl} target="_blank" rel="noopener noreferrer">
              Join Meeting
            </a>
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}

// Define form schema for creating a coaching session
const scheduleSessionSchema = z.object({
  coachId: z.string().min(1, 'Please select a coach'),
  topic: z.string().min(3, 'Topic must be at least 3 characters').max(100),
  scheduledAt: z.date({
    required_error: "Please select a date and time",
  }),
  duration: z.coerce.number().min(15, 'Minimum duration is 15 minutes').max(120, 'Maximum duration is 120 minutes'),
  meetingType: z.enum(['teams', 'zoom', 'meet', 'in-person'], {
    required_error: "Please select a meeting type",
  }),
  notes: z.string().optional(),
});

type ScheduleSessionFormData = z.infer<typeof scheduleSessionSchema>;

interface Coach {
  id: number;
  userId: number;
  specialization: string;
  rating: number;
  isActive: boolean;
  user: {
    id: number;
    displayName: string;
    email: string;
  };
}

const MEETING_TYPES = [
  { value: 'teams', label: 'Microsoft Teams' },
  { value: 'zoom', label: 'Zoom' },
  { value: 'meet', label: 'Google Meet' },
  { value: 'in-person', label: 'In-person' },
];

const DURATIONS = [
  { value: 15, label: '15 minutes' },
  { value: 30, label: '30 minutes' },
  { value: 45, label: '45 minutes' },
  { value: 60, label: '1 hour' },
  { value: 90, label: '1.5 hours' },
  { value: 120, label: '2 hours' },
];

function ScheduleSessionForm({ onScheduled }: { onScheduled: () => void }) {
  const { toast } = useToast();
  const [date, setDate] = useState<Date | undefined>(undefined);
  const [timeOfDay, setTimeOfDay] = useState<string>('');
  
  // Fetch all coaches
  const { data: coaches, isLoading: isLoadingCoaches } = useQuery<Coach[]>({
    queryKey: ['/api/coaches'],
    refetchOnWindowFocus: false,
  });
  
  const form = useForm<ScheduleSessionFormData>({
    resolver: zodResolver(scheduleSessionSchema),
    defaultValues: {
      coachId: '',
      topic: '',
      duration: 30,
      notes: '',
      meetingType: 'teams',
    }
  });
  
  // Handle form submission
  const mutation = useMutation({
    mutationFn: async (data: ScheduleSessionFormData) => {
      // Ensure the time part of the date is set correctly
      if (data.scheduledAt && timeOfDay) {
        const [hours, minutes] = timeOfDay.split(':').map(Number);
        const dateTime = new Date(data.scheduledAt);
        dateTime.setHours(hours, minutes);
        data.scheduledAt = dateTime;
      }
      
      // Send to API
      const response = await fetch('/api/coaching-sessions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(data)
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to schedule session');
      }
      
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: 'Success',
        description: 'Your coaching session has been scheduled.',
        variant: 'default',
      });
      queryClient.invalidateQueries({ queryKey: ['/api/coaching-sessions'] });
      
      // Close the dialog and reset form
      form.reset();
      onScheduled();
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to schedule coaching session',
        variant: 'destructive',
      });
    }
  });
  
  async function onSubmit(data: ScheduleSessionFormData) {
    mutation.mutate(data);
  }
  
  // Generate time slots for the selected date
  const timeSlots = [
    '09:00', '09:30', '10:00', '10:30', '11:00', '11:30', 
    '12:00', '12:30', '13:00', '13:30', '14:00', '14:30',
    '15:00', '15:30', '16:00', '16:30', '17:00'
  ];
  
  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <FormField
          control={form.control}
          name="coachId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Coach</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a coach" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {isLoadingCoaches ? (
                    <SelectItem value="loading" disabled>Loading coaches...</SelectItem>
                  ) : coaches && coaches.length > 0 ? (
                    coaches.map((coach: Coach) => (
                      <SelectItem key={coach.id} value={coach.id.toString()}>
                        {coach.user.displayName} - {coach.specialization}
                      </SelectItem>
                    ))
                  ) : (
                    <SelectItem value="none" disabled>No coaches available</SelectItem>
                  )}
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
                <Input placeholder="E.g., Career Development, Technical Skills..." {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="scheduledAt"
            render={({ field }) => (
              <FormItem className="flex flex-col">
                <FormLabel>Date</FormLabel>
                <Popover>
                  <PopoverTrigger asChild>
                    <FormControl>
                      <Button
                        variant={"outline"}
                        className={`w-full pl-3 text-left font-normal ${!field.value && "text-muted-foreground"}`}
                      >
                        {field.value ? (
                          format(field.value, "PPP")
                        ) : (
                          <span>Pick a date</span>
                        )}
                        <Calendar className="ml-auto h-4 w-4 opacity-50" />
                      </Button>
                    </FormControl>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <CalendarComponent
                      mode="single"
                      selected={field.value}
                      onSelect={(date) => {
                        field.onChange(date);
                        setDate(date);
                      }}
                      disabled={(date) => date < new Date() || date > addDays(new Date(), 60)}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
                <FormMessage />
              </FormItem>
            )}
          />
          
          <FormItem>
            <FormLabel>Time</FormLabel>
            <Select onValueChange={setTimeOfDay}>
              <FormControl>
                <SelectTrigger>
                  <SelectValue placeholder="Select a time" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                {timeSlots.map(time => (
                  <SelectItem key={time} value={time}>
                    {time}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {!timeOfDay && form.formState.isSubmitted && (
              <p className="text-sm font-medium text-destructive mt-1">Please select a time</p>
            )}
          </FormItem>
        </div>
        
        <FormField
          control={form.control}
          name="duration"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Duration</FormLabel>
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
                  {DURATIONS.map(({ value, label }) => (
                    <SelectItem key={value} value={value.toString()}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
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
                  className="flex flex-col space-y-1"
                >
                  {MEETING_TYPES.map(type => (
                    <FormItem key={type.value} className="flex items-center space-x-3 space-y-0">
                      <FormControl>
                        <RadioGroupItem value={type.value} />
                      </FormControl>
                      <FormLabel className="font-normal">
                        {type.label}
                      </FormLabel>
                    </FormItem>
                  ))}
                </RadioGroup>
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
                  placeholder="Additional notes about what you'd like to discuss in this session"
                  className="resize-none"
                  {...field}
                />
              </FormControl>
              <FormDescription>
                Add any specific topics you want to cover or questions you have
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <div className="flex justify-end items-center gap-4 pt-4">
          {mutation.isPending && <span className="text-sm text-muted-foreground">Scheduling session...</span>}
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? "Scheduling..." : "Schedule Session"}
          </Button>
        </div>
        
        {form.formState.errors.root && (
          <Alert variant="destructive">
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>
              {form.formState.errors.root.message}
            </AlertDescription>
          </Alert>
        )}
      </form>
    </Form>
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

  const { data: sessions, isLoading, error } = useQuery<CoachingSession[]>({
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

  const sessionsArray = sessions || [];
  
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
              <ScheduleSessionForm onScheduled={() => setActiveTab('upcoming')} />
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
                    <ScheduleSessionForm onScheduled={() => setActiveTab('upcoming')} />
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