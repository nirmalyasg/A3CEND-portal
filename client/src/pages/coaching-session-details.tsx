import React, { useState } from 'react';
import { useParams, useLocation } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { format, isBefore } from 'date-fns';
import {
  CalendarIcon,
  Clock,
  Users,
  ArrowLeft,
  Video,
  Edit,
  Calendar,
  Check,
  Lock,
  ExternalLink,
  PlusCircle
} from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import DashboardLayout from '@/components/layout/dashboard-layout';
import { SessionNotesList, SessionNotesForm } from '@/components';
import { useToast } from '@/hooks/use-toast';

interface CoachingSession {
  id: number;
  userId: number;
  coachId: number;
  title: string;
  description: string;
  scheduledAt: string;
  endTime: string;
  status: string;
  meetingUrl: string;
  coachName: string;
  coachEmail: string;
  coachProfileImage: string | null;
  coachExpertiseAreas: string[] | null;
  learnerName: string;
  learnerEmail: string;
}

export default function CoachingSessionDetailsPage() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const params = useParams();
  const sessionId = parseInt(params.id, 10);
  const [activeTab, setActiveTab] = useState('details');
  
  // Fetch session details
  const { data, isLoading, error } = useQuery({
    queryKey: [`/api/coaching-sessions/${sessionId}`],
    queryFn: async () => {
      const response = await fetch(`/api/coaching-sessions/${sessionId}`);
      if (!response.ok) {
        throw new Error('Failed to fetch session details');
      }
      return response.json();
    },
  });

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center min-h-[50vh]">
          <div className="flex flex-col items-center gap-2">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            <p className="text-sm text-muted-foreground">Loading session details...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (error || !data?.success) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center min-h-[50vh]">
          <div className="bg-destructive/10 p-4 rounded-md text-destructive max-w-md mx-auto text-center">
            <h3 className="text-lg font-medium mb-2">Error Loading Session</h3>
            <p className="text-sm">
              We couldn't load the session details. The session may have been removed or you might not have permission to view it.
            </p>
            <Button 
              variant="outline" 
              className="mt-4"
              onClick={() => setLocation('/coaching-sessions')}
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Sessions
            </Button>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  const session: CoachingSession = data.data;
  
  const formattedDate = format(new Date(session.scheduledAt), 'EEEE, MMMM d, yyyy');
  const formattedStartTime = format(new Date(session.scheduledAt), 'h:mm a');
  const formattedEndTime = format(new Date(session.endTime), 'h:mm a');
  
  // Check if session is in the past
  const isSessionPast = isBefore(new Date(session.endTime), new Date());
  
  // Format coach expertise areas
  const expertiseAreas = session.coachExpertiseAreas || [];

  return (
    <DashboardLayout>
      <div className="container py-6 max-w-7xl">
        <div className="mb-6">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setLocation('/coaching-sessions')}
            className="mb-4"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Sessions
          </Button>
          
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight">{session.title}</h1>
              <div className="flex items-center gap-2 mt-1 text-muted-foreground">
                <Calendar className="h-4 w-4" />
                <span>{formattedDate}</span>
                <span className="text-muted-foreground/60">•</span>
                <Clock className="h-4 w-4" />
                <span>{formattedStartTime} - {formattedEndTime}</span>
              </div>
            </div>
            
            {!isSessionPast && (
              <Button
                variant="default"
                size="lg"
                className="gap-2"
                onClick={() => {
                  if (session.meetingUrl) {
                    window.open(session.meetingUrl, '_blank');
                  } else {
                    toast({
                      title: "No meeting link available",
                      description: "This session doesn't have a meeting link configured.",
                      variant: "destructive"
                    });
                  }
                }}
              >
                <Video className="h-5 w-5" />
                Join Session
                <ExternalLink className="h-4 w-4 ml-1" />
              </Button>
            )}
          </div>
        </div>
        
        <Separator className="my-6" />
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2">
            <Tabs defaultValue="details" className="w-full" onValueChange={setActiveTab}>
              <TabsList className="mb-6">
                <TabsTrigger value="details">Details</TabsTrigger>
                <TabsTrigger value="notes">Notes & Actions</TabsTrigger>
              </TabsList>
              
              <TabsContent value="details" className="p-1">
                <div className="space-y-6">
                  <Card>
                    <CardHeader>
                      <CardTitle>Session Information</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        <div>
                          <h3 className="text-sm font-medium text-muted-foreground mb-2">Description</h3>
                          <p className="text-sm">
                            {session.description || "No description provided for this session."}
                          </p>
                        </div>
                        
                        <div>
                          <h3 className="text-sm font-medium text-muted-foreground mb-2">Status</h3>
                          <Badge 
                            variant={
                              isSessionPast ? "outline" :
                              session.status === "confirmed" ? "default" :
                              session.status === "pending" ? "secondary" : "outline"
                            }
                          >
                            {isSessionPast ? "Completed" : 
                             session.status === "confirmed" ? "Confirmed" : 
                             session.status === "pending" ? "Pending" : 
                             session.status}
                          </Badge>
                        </div>
                        
                        {isSessionPast && (
                          <div className="bg-muted p-3 rounded-md flex items-center gap-2 text-sm">
                            <Lock className="h-4 w-4 text-muted-foreground" />
                            <span>
                              This session has ended. The meeting link is no longer available.
                            </span>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>
              
              <TabsContent value="notes" className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="space-y-6">
                    <Card>
                      <CardHeader className="pb-3">
                        <div className="flex items-center justify-between">
                          <CardTitle>Session Notes</CardTitle>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            className="h-8"
                            onClick={() => {
                              const notesSection = document.getElementById('add-notes-section');
                              if (notesSection) {
                                notesSection.scrollIntoView({ behavior: 'smooth' });
                              }
                            }}
                          >
                            <PlusCircle className="h-4 w-4 mr-1" />
                            Add Note
                          </Button>
                        </div>
                        <CardDescription>
                          Notes and action items for this coaching session
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <SessionNotesList sessionId={sessionId} />
                      </CardContent>
                    </Card>
                  </div>
                  
                  <div className="space-y-6" id="add-notes-section">
                    <Card>
                      <CardHeader>
                        <CardTitle>Add Note</CardTitle>
                        <CardDescription>
                          Record notes, feedback, or action items for this session
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <SessionNotesForm sessionId={sessionId} />
                      </CardContent>
                    </Card>
                  </div>
                </div>
              </TabsContent>
            </Tabs>
          </div>
          
          <div>
            <Card>
              <CardHeader>
                <CardTitle>Participants</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div>
                  <h3 className="text-sm font-medium mb-3">Coach</h3>
                  <div className="flex items-start gap-3">
                    <Avatar className="h-10 w-10 border">
                      <AvatarImage src={session.coachProfileImage || `https://ui-avatars.com/api/?name=${encodeURIComponent(session.coachName)}&background=random`} />
                      <AvatarFallback>{session.coachName.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div>
                      <div className="font-medium">{session.coachName}</div>
                      <div className="text-sm text-muted-foreground">{session.coachEmail}</div>
                      
                      {expertiseAreas.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-2">
                          {expertiseAreas.slice(0, 3).map((area, i) => (
                            <Badge key={i} variant="outline" className="text-xs font-normal">
                              {area}
                            </Badge>
                          ))}
                          {expertiseAreas.length > 3 && (
                            <Badge variant="outline" className="text-xs font-normal">
                              +{expertiseAreas.length - 3} more
                            </Badge>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                
                <Separator />
                
                <div>
                  <h3 className="text-sm font-medium mb-3">Learner</h3>
                  <div className="flex items-start gap-3">
                    <Avatar className="h-10 w-10 border">
                      <AvatarImage src={`https://ui-avatars.com/api/?name=${encodeURIComponent(session.learnerName)}&background=random`} />
                      <AvatarFallback>{session.learnerName.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div>
                      <div className="font-medium">{session.learnerName}</div>
                      <div className="text-sm text-muted-foreground">{session.learnerEmail}</div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}