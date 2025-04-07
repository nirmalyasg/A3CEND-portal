import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { format, isPast } from "date-fns";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardFooter, 
  CardHeader, 
  CardTitle 
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { 
  ArrowLeft, 
  Clock, 
  Calendar, 
  Video, 
  FileEdit, 
  CheckSquare,
  User,
  MapPin
} from "lucide-react";
import SessionNotesList from "@/components/SessionNotesList";
import SessionNotesForm from "@/components/SessionNotesForm";
import StructuredSessionNotesList from "@/components/StructuredSessionNotesList";
import StructuredSessionNotesForm from "@/components/StructuredSessionNotesForm";

export default function CoachingSessionDetailsPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const { user } = useAuth();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("info");
  
  // Fetch session details
  const { data: sessionResponse, isLoading } = useQuery<{
    success: boolean;
    data: {
      id: number;
      coachId: number;
      userId: number;
      scheduledAt: string;
      duration: number;
      status: string;
      notes: string;
      topic: string;
      meetingType: string;
      meetingUrl: string;
      coach?: {
        id: number;
        name: string;
        email: string;
        specialty: string;
        profileImage?: string;
      };
      user?: {
        id: number;
        displayName: string;
        email: string;
      };
    };
  }>({
    queryKey: [`/api/coaching-sessions/${sessionId}`],
    enabled: !!sessionId,
  });
  
  const session = sessionResponse?.data || null;
  
  // Check if the session date has passed
  const isMeetingExpired = session ? isPast(new Date(session.scheduledAt)) : false;
  
  // Handle loading state
  if (isLoading) {
    return (
      <DashboardLayout initialActiveSection="coaching">
        <div className="container py-6">
          <div className="flex justify-center items-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
          </div>
        </div>
      </DashboardLayout>
    );
  }
  
  // Handle case when session is not found
  if (!session) {
    return (
      <DashboardLayout initialActiveSection="coaching">
        <div className="container py-6">
          <Card>
            <CardHeader>
              <CardTitle>Session not found</CardTitle>
            </CardHeader>
            <CardContent>
              <p>The coaching session you're looking for doesn't exist or you don't have permission to view it.</p>
              <Button asChild className="mt-4">
                <Link to="/coaching/sessions">
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Return to Sessions
                </Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    );
  }
  
  return (
    <DashboardLayout initialActiveSection="coaching">
      <div className="container py-6">
        {/* Back button and header */}
        <div className="mb-6">
          <Button asChild variant="ghost" size="sm" className="mb-2">
            <Link to="/coaching/sessions">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Sessions
            </Link>
          </Button>
          <div className="flex flex-col md:flex-row md:items-center md:justify-between">
            <div>
              <h1 className="text-3xl font-bold">{session.topic || 'Coaching Session'}</h1>
              <div className="flex flex-wrap gap-2 mt-2">
                <div className="flex items-center text-muted-foreground">
                  <Calendar className="h-4 w-4 mr-2" />
                  {format(new Date(session.scheduledAt), "EEEE, MMMM d, yyyy")}
                </div>
                <div className="flex items-center text-muted-foreground">
                  <Clock className="h-4 w-4 mr-2" />
                  {format(new Date(session.scheduledAt), "h:mm a")} ({session.duration} minutes)
                </div>
              </div>
            </div>
            <div className="mt-4 md:mt-0">
              <Badge 
                className={
                  session.status === 'scheduled' ? 'bg-blue-100 text-blue-800 hover:bg-blue-100' :
                  session.status === 'completed' ? 'bg-green-100 text-green-800 hover:bg-green-100' :
                  session.status === 'cancelled' ? 'bg-red-100 text-red-800 hover:bg-red-100' :
                  'bg-amber-100 text-amber-800 hover:bg-amber-100'
                }
              >
                {session.status.charAt(0).toUpperCase() + session.status.slice(1)}
              </Badge>
            </div>
          </div>
        </div>
        
        {/* Main content area with tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList>
            <TabsTrigger value="info">Information</TabsTrigger>
            <TabsTrigger value="notes">Notes</TabsTrigger>
            <TabsTrigger value="actions">Action Items</TabsTrigger>
          </TabsList>
          
          {/* Information tab */}
          <TabsContent value="info">
            <div className="grid gap-6 md:grid-cols-2">
              {/* Session details card */}
              <Card>
                <CardHeader>
                  <CardTitle>Session Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <h3 className="font-medium">Topic</h3>
                    <p>{session.topic || 'Not specified'}</p>
                  </div>
                  
                  <div className="space-y-2">
                    <h3 className="font-medium">Type</h3>
                    <p>{session.meetingType.charAt(0).toUpperCase() + session.meetingType.slice(1)} Meeting</p>
                  </div>
                  
                  <div className="space-y-2">
                    <h3 className="font-medium">Status</h3>
                    <Badge 
                      className={
                        session.status === 'scheduled' ? 'bg-blue-100 text-blue-800 hover:bg-blue-100' :
                        session.status === 'completed' ? 'bg-green-100 text-green-800 hover:bg-green-100' :
                        session.status === 'cancelled' ? 'bg-red-100 text-red-800 hover:bg-red-100' :
                        'bg-amber-100 text-amber-800 hover:bg-amber-100'
                      }
                    >
                      {session.status.charAt(0).toUpperCase() + session.status.slice(1)}
                    </Badge>
                  </div>
                  
                  {session.notes && (
                    <div className="space-y-2">
                      <h3 className="font-medium">Notes</h3>
                      <p className="text-muted-foreground">{session.notes}</p>
                    </div>
                  )}
                </CardContent>
                <CardFooter>
                  {session.meetingUrl && !isMeetingExpired ? (
                    <Button asChild className="w-full">
                      <Link to={`/coaching/sessions/${sessionId}/meeting`}>
                        <Video className="mr-2 h-4 w-4" />
                        Join Meeting
                      </Link>
                    </Button>
                  ) : isMeetingExpired ? (
                    <Button variant="outline" disabled className="w-full">
                      <Clock className="mr-2 h-4 w-4" />
                      Meeting Expired
                    </Button>
                  ) : (
                    <Button variant="outline" disabled className="w-full">
                      No Meeting Link Available
                    </Button>
                  )}
                </CardFooter>
              </Card>
              
              {/* Participant details card */}
              <Card>
                <CardHeader>
                  <CardTitle>Participants</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Coach information */}
                  {session.coach && (
                    <div className="flex items-start gap-4">
                      <Avatar className="h-12 w-12">
                        <AvatarImage src={session.coach.profileImage} alt={session.coach.name} />
                        <AvatarFallback>
                          {session.coach.name.split(' ').map(n => n[0]).join('')}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <h3 className="font-medium flex items-center">
                          <User className="h-4 w-4 mr-2 text-primary" />
                          Coach
                        </h3>
                        <p className="text-lg font-medium">{session.coach.name}</p>
                        <p className="text-sm text-muted-foreground">{session.coach.email}</p>
                        {session.coach.specialty && (
                          <p className="text-sm">Specialty: {session.coach.specialty}</p>
                        )}
                      </div>
                    </div>
                  )}
                  
                  {/* User/Learner information */}
                  {session.user && (
                    <div className="flex items-start gap-4">
                      <Avatar className="h-12 w-12">
                        <AvatarFallback>
                          {session.user.displayName.split(' ').map(n => n[0]).join('')}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <h3 className="font-medium flex items-center">
                          <User className="h-4 w-4 mr-2 text-primary" />
                          Learner
                        </h3>
                        <p className="text-lg font-medium">{session.user.displayName}</p>
                        <p className="text-sm text-muted-foreground">{session.user.email}</p>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>
          
          {/* Notes tab */}
          <TabsContent value="notes">
            <div className="grid gap-6 md:grid-cols-3">
              <div className="md:col-span-2">
                <SessionNotesList sessionId={parseInt(sessionId as string)} />
                <StructuredSessionNotesList sessionId={parseInt(sessionId as string)} />
              </div>
              <div>
                <Card>
                  <CardHeader>
                    <CardTitle>Add Notes</CardTitle>
                    <CardDescription>
                      Take notes for this coaching session
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <SessionNotesForm sessionId={parseInt(sessionId as string)} />
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>
          
          {/* Action Items tab */}
          <TabsContent value="actions">
            <div className="grid gap-6 md:grid-cols-3">
              <div className="md:col-span-2">
                <Card>
                  <CardHeader>
                    <CardTitle>Action Items</CardTitle>
                    <CardDescription>
                      Track progress on action items from this coaching session
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <SessionNotesList 
                      sessionId={parseInt(sessionId as string)}
                      filterNoteType="action_item"
                    />
                  </CardContent>
                </Card>
              </div>
              <div>
                <Card>
                  <CardHeader>
                    <CardTitle>Add Action Item</CardTitle>
                    <CardDescription>
                      Create a new action item for this session
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <StructuredSessionNotesForm 
                      sessionId={parseInt(sessionId as string)}
                      defaultNoteType="action_item"
                    />
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}