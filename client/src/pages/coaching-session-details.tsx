import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { format } from 'date-fns';
import { CalendarClock, Clock, UserRound, Calendar, ArrowLeft, FileCheck, MessageSquare, Pencil } from 'lucide-react';
import { Link, useLocation } from 'wouter';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { apiRequest, queryClient } from '@/lib/queryClient';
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
      profileImage?: string;
    }
  };
  user: {
    id: number;
    username: string;
    email: string;
    displayName: string;
    profileImage?: string;
  };
}

interface FormNote {
  content: string;
  timestamp: string;
  author: 'coach' | 'user';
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

export default function CoachingSessionDetails({ params }: { params: { id: string } }) {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<string>('details');
  const [feedbackNote, setFeedbackNote] = useState('');
  const [cancelReason, setCancelReason] = useState('');
  const [isSubmittingFeedback, setIsSubmittingFeedback] = useState(false);
  const [isOpenCancelDialog, setIsOpenCancelDialog] = useState(false);

  const { data: session, isLoading, error, refetch } = useQuery<CoachingSession>({
    queryKey: [`/api/coaching-sessions/${params.id}`],
    refetchOnWindowFocus: false
  });

  const cancelSessionMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest('PATCH', `/api/coaching-sessions/${params.id}/cancel`, {
        reason: cancelReason
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to cancel session');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/coaching-sessions/${params.id}`] });
      queryClient.invalidateQueries({ queryKey: ['/api/coaching-sessions'] });
      toast({
        title: 'Session cancelled',
        description: 'The coaching session has been cancelled successfully.'
      });
      setIsOpenCancelDialog(false);
      refetch();
    },
    onError: (error: Error) => {
      toast({
        title: 'Failed to cancel session',
        description: error.message,
        variant: 'destructive'
      });
    }
  });

  const completeSessionMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest('PATCH', `/api/coaching-sessions/${params.id}/complete`, {
        feedback: feedbackNote
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to complete session');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/coaching-sessions/${params.id}`] });
      queryClient.invalidateQueries({ queryKey: ['/api/coaching-sessions'] });
      toast({
        title: 'Session completed',
        description: 'The coaching session has been marked as completed.'
      });
      setFeedbackNote('');
      setIsSubmittingFeedback(false);
      refetch();
    },
    onError: (error: Error) => {
      toast({
        title: 'Failed to complete session',
        description: error.message,
        variant: 'destructive'
      });
      setIsSubmittingFeedback(false);
    }
  });

  const generateMeetingMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch(`/api/calendar/coaching-session/${params.id}/calendar-invite`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        }
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to generate meeting');
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/coaching-sessions/${params.id}`] });
      queryClient.invalidateQueries({ queryKey: ['/api/coaching-sessions'] });
      toast({
        title: 'Meeting generated',
        description: 'Teams meeting has been created and calendar invites have been sent'
      });
      refetch();
    },
    onError: (error: Error) => {
      toast({
        title: 'Failed to generate meeting',
        description: error.message,
        variant: 'destructive'
      });
    }
  });

  const handleCancel = () => {
    if (!cancelReason.trim()) {
      toast({
        title: 'Reason required',
        description: 'Please provide a reason for cancellation',
        variant: 'destructive'
      });
      return;
    }
    cancelSessionMutation.mutate();
  };

  const handleComplete = () => {
    setIsSubmittingFeedback(true);
    completeSessionMutation.mutate();
  };

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="container mx-auto py-8">
          <div className="flex items-center gap-2 mb-6">
            <Skeleton className="h-8 w-24" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2">
              <Skeleton className="h-12 w-1/2 mb-4" />
              <Skeleton className="h-6 w-1/3 mb-2" />
              <Skeleton className="h-6 w-1/4 mb-6" />
              <Skeleton className="h-24 w-full mb-4" />
              <div className="grid grid-cols-2 gap-4 mb-6">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
              <Skeleton className="h-8 w-full mb-4" />
              <Skeleton className="h-32 w-full" />
            </div>
            <div>
              <Skeleton className="h-10 w-full mb-4" />
              <Skeleton className="h-64 w-full" />
            </div>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (error || !session) {
    return (
      <DashboardLayout>
        <div className="container mx-auto py-8">
          <div className="mb-6">
            <Button variant="outline" size="sm" onClick={() => setLocation('/coaching/sessions')}>
              <ArrowLeft className="h-4 w-4 mr-2" /> Back to Sessions
            </Button>
          </div>
          <Alert variant="destructive">
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>
              {error instanceof Error ? error.message : 'Failed to load coaching session details. Please try again later.'}
            </AlertDescription>
          </Alert>
        </div>
      </DashboardLayout>
    );
  }

  // Format dates
  const formattedDate = format(new Date(session.scheduledAt), 'PPP');
  const formattedTime = format(new Date(session.scheduledAt), 'p');
  const formattedCompletionTime = session.status === 'completed' && session.updatedAt
    ? format(new Date(session.updatedAt), 'PPP p')
    : null;

  // Mock notes data - would come from backend in real implementation
  const sessionNotes: FormNote[] = [
    {
      content: session.notes || 'No pre-session notes provided.',
      timestamp: session.createdAt,
      author: 'user'
    }
  ];

  return (
    <DashboardLayout>
      <div className="container mx-auto py-8">
        <div className="mb-6">
          <Button variant="outline" size="sm" onClick={() => setLocation('/coaching/sessions')}>
            <ArrowLeft className="h-4 w-4 mr-2" /> Back to Sessions
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2">
            <div className="mb-6">
              <div className="flex justify-between items-start">
                <div>
                  <h1 className="text-3xl font-bold mb-2">
                    {session.topic || 'Coaching Session'}
                  </h1>
                  <div className="flex items-center mb-1">
                    <Calendar className="h-4 w-4 mr-2 text-muted-foreground" />
                    <span className="text-muted-foreground">{formattedDate} at {formattedTime}</span>
                  </div>
                  <div className="flex items-center">
                    <Clock className="h-4 w-4 mr-2 text-muted-foreground" />
                    <span className="text-muted-foreground">{session.duration} minutes</span>
                  </div>
                </div>
                <Badge className={getStatusColor(session.status)}>
                  {session.status.charAt(0).toUpperCase() + session.status.slice(1)}
                </Badge>
              </div>
            </div>

            <div className="mb-6">
              <Tabs value={activeTab} onValueChange={setActiveTab}>
                <TabsList>
                  <TabsTrigger value="details">Details</TabsTrigger>
                  <TabsTrigger value="notes">Notes</TabsTrigger>
                </TabsList>

                <TabsContent value="details" className="pt-4">
                  <div className="space-y-6">
                    <div>
                      <h3 className="font-medium mb-2">Session Description</h3>
                      <p className="text-muted-foreground">
                        {session.notes || 'No session description provided.'}
                      </p>
                    </div>
                    
                    {session.status === 'completed' && (
                      <div>
                        <h3 className="font-medium mb-2">Completion</h3>
                        <p className="text-muted-foreground">This session was completed on {formattedCompletionTime}.</p>
                      </div>
                    )}

                    {session.status === 'cancelled' && (
                      <div>
                        <h3 className="font-medium mb-2">Cancellation</h3>
                        <p className="text-muted-foreground">This session was cancelled.</p>
                      </div>
                    )}

                    {session.meetingType && (
                      <div>
                        <h3 className="font-medium mb-2">Meeting Type</h3>
                        <p className="capitalize text-muted-foreground">{session.meetingType}</p>
                      </div>
                    )}

                    {session.meetingUrl && (
                      <div className="p-4 bg-blue-50 border border-blue-100 rounded-md">
                        <div className="flex items-start justify-between">
                          <div>
                            <p className="font-medium text-blue-800">Teams Meeting</p>
                            <p className="text-xs text-muted-foreground mt-1">Join this coaching session online</p>
                            {session.meetingId && (
                              <p className="text-xs mt-2">Meeting ID: {session.meetingId}</p>
                            )}
                          </div>
                          <a 
                            href={session.meetingUrl} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="inline-flex h-9 items-center justify-center rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus-visible:outline-none"
                          >
                            Join Meeting
                          </a>
                        </div>
                      </div>
                    )}
                  </div>
                </TabsContent>

                <TabsContent value="notes" className="pt-4">
                  <div className="space-y-4">
                    {sessionNotes.map((note, index) => (
                      <div key={index} className="p-4 border rounded-md">
                        <div className="flex justify-between mb-2">
                          <span className="font-medium">
                            {note.author === 'user' ? 'Pre-session notes' : 'Coach notes'}
                          </span>
                          <span className="text-sm text-muted-foreground">
                            {format(new Date(note.timestamp), 'PPP p')}
                          </span>
                        </div>
                        <p className="text-muted-foreground">{note.content}</p>
                      </div>
                    ))}

                    {session.status === 'scheduled' && (
                      <div className="p-4 border border-dashed rounded-md">
                        <div className="text-center">
                          <MessageSquare className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                          <p className="text-muted-foreground mb-4">
                            Additional notes will be available after the session is completed.
                          </p>
                        </div>
                      </div>
                    )}

                    {session.status === 'completed' && (
                      <div className="p-4 border rounded-md">
                        <h3 className="font-medium mb-2">Session Feedback</h3>
                        <p className="text-muted-foreground">
                          {feedbackNote || 'No feedback recorded for this session.'}
                        </p>
                      </div>
                    )}
                  </div>
                </TabsContent>
              </Tabs>
            </div>

            <div className="flex flex-wrap gap-3 mt-6">
              {session.status === 'scheduled' && !session.meetingUrl && (
                <Button 
                  onClick={() => generateMeetingMutation.mutate()}
                  disabled={generateMeetingMutation.isPending}
                >
                  {generateMeetingMutation.isPending ? (
                    <>Generating Meeting...</>
                  ) : (
                    <>Generate Meeting</>
                  )}
                </Button>
              )}

              {session.status === 'scheduled' && (
                <Dialog 
                  open={isOpenCancelDialog} 
                  onOpenChange={(open) => setIsOpenCancelDialog(open)}
                >
                  <DialogTrigger asChild>
                    <Button variant="outline">Cancel Session</Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Cancel Coaching Session</DialogTitle>
                      <DialogDescription>
                        This will cancel your scheduled coaching session. Please provide a reason for cancellation.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="py-4">
                      <Label htmlFor="cancel-reason">Reason for Cancellation</Label>
                      <Textarea
                        id="cancel-reason"
                        value={cancelReason}
                        onChange={(e) => setCancelReason(e.target.value)}
                        placeholder="Please explain why you're cancelling this session"
                        className="mt-2"
                      />
                    </div>
                    <DialogFooter>
                      <Button 
                        variant="outline" 
                        onClick={() => setIsOpenCancelDialog(false)}
                      >
                        Keep Session
                      </Button>
                      <Button 
                        variant="destructive" 
                        onClick={handleCancel}
                        disabled={cancelSessionMutation.isPending}
                      >
                        {cancelSessionMutation.isPending ? 'Cancelling...' : 'Confirm Cancellation'}
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              )}

              {session.status === 'scheduled' && (
                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="outline">Reschedule</Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Reschedule Session</DialogTitle>
                      <DialogDescription>
                        Choose a new date and time for your coaching session.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="py-4">
                      <Label htmlFor="new-date">New Date & Time</Label>
                      <Input
                        id="new-date"
                        type="datetime-local"
                        defaultValue={new Date(session.scheduledAt).toISOString().slice(0, 16)}
                        className="mt-2"
                      />
                    </div>
                    <DialogFooter>
                      <Button type="submit">
                        Reschedule Session
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              )}

              {session.status === 'scheduled' && (
                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="outline">
                      <FileCheck className="h-4 w-4 mr-2" />
                      Mark as Completed
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Complete Session</DialogTitle>
                      <DialogDescription>
                        Mark this session as completed and provide feedback.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="py-4">
                      <Label htmlFor="feedback">Session Feedback</Label>
                      <Textarea
                        id="feedback"
                        value={feedbackNote}
                        onChange={(e) => setFeedbackNote(e.target.value)}
                        placeholder="Add notes about what was discussed and any action items"
                        className="mt-2"
                      />
                    </div>
                    <DialogFooter>
                      <Button 
                        onClick={handleComplete}
                        disabled={isSubmittingFeedback}
                      >
                        {isSubmittingFeedback ? 'Submitting...' : 'Complete Session'}
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              )}
            </div>
          </div>

          <div>
            <Card>
              <CardHeader>
                <CardTitle>Coach</CardTitle>
                <CardDescription>Your session coach</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-4 mb-4">
                  <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                    {session.coach.user.profileImage ? (
                      <img 
                        src={session.coach.user.profileImage} 
                        alt={session.coach.user.displayName}
                        className="w-full h-full rounded-full object-cover"
                      />
                    ) : (
                      <UserRound className="h-6 w-6 text-primary" />
                    )}
                  </div>
                  <div>
                    <h3 className="font-medium">{session.coach.user.displayName}</h3>
                    <p className="text-sm text-muted-foreground">
                      {session.coach.specialization || 'Coach'}
                    </p>
                  </div>
                </div>

                <Separator className="my-4" />
                
                <div className="space-y-4">
                  <div>
                    <h4 className="text-sm font-medium mb-1">Email</h4>
                    <p className="text-sm">{session.coach.user.email}</p>
                  </div>
                  
                  <Button 
                    variant="outline" 
                    className="w-full"
                    asChild
                  >
                    <Link to={`/coaching/profile/${session.coach.id}`}>
                      <UserRound className="h-4 w-4 mr-2" />
                      View Coach Profile
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}