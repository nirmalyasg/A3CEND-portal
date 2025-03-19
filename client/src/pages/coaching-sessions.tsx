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

  const sessionsArray = sessions as CoachingSession[] || [];
  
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