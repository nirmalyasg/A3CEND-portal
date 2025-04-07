import { useState } from "react";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { useQuery } from "@tanstack/react-query";
import { Coach, CoachingSession, Skill } from "@shared/schema";
import { useAuth } from "@/hooks/use-auth";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Link, useNavigate } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Loader2, Calendar, Clock, Video, Eye, Edit, AlertCircle, CheckCircle, AlertTriangle } from "lucide-react";
import { useCoachCheck } from "@/components/coaching/coach-check";
import MyCoach from "@/components/coaching/my-coach";
import { format, isFuture, isPast } from "date-fns";

// SessionsList component to display coaching sessions
function SessionsList() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [selectedSession, setSelectedSession] = useState<CoachingSession | null>(null);

  // Fetch user's coaching sessions
  const { data: sessionsResponse, isLoading } = useQuery<{ success: boolean, data: CoachingSession[] }>({
    queryKey: ["/api/coaching-sessions"],
  });
  
  // Extract the sessions from the API response
  const sessions = sessionsResponse?.success ? sessionsResponse.data : [];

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

  // Handle edit session click
  const handleEditSession = (session: CoachingSession) => {
    setSelectedSession(session);
    navigate(`/coaching/sessions/${session.id}/edit`);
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
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold">My Coaching Sessions</h2>
        <Button onClick={() => navigate("/coaching/sessions")}>
          View All Sessions
        </Button>
      </div>
      
      <Tabs defaultValue="upcoming">
        <TabsList>
          <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
          <TabsTrigger value="past">Past</TabsTrigger>
          <TabsTrigger value="cancelled">Cancelled</TabsTrigger>
        </TabsList>
        
        <TabsContent value="upcoming">
          {upcomingSessions?.length === 0 ? (
            <div className="text-center py-10">
              <p className="text-muted-foreground">You don't have any upcoming coaching sessions.</p>
              <Button className="mt-4" onClick={() => navigate("/coaching/sessions/schedule")}>
                Schedule a Session
              </Button>
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2">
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
        
        <TabsContent value="past">
          {pastSessions?.length === 0 ? (
            <div className="text-center py-10">
              <p className="text-muted-foreground">You don't have any past coaching sessions.</p>
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2">
              {pastSessions.map((session) => (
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
  onEditSession 
}: { 
  session: CoachingSession; 
  onEditSession?: (session: CoachingSession) => void;
}) {
  const navigate = useNavigate();
  const isUpcoming = isFuture(new Date(session.scheduledAt));
  const isPast = !isUpcoming;
  const isCancelled = session.status === 'cancelled';
  
  // Format the date and time for display
  const formattedDate = format(new Date(session.scheduledAt), 'MMMM do, yyyy');
  const formattedTime = format(new Date(session.scheduledAt), 'h:mm a');
  
  // Determine if joining is allowed (15 minutes before session starts)
  const now = new Date();
  const sessionTime = new Date(session.scheduledAt);
  const joinTimeWindow = new Date(sessionTime);
  joinTimeWindow.setMinutes(joinTimeWindow.getMinutes() - 15);
  const canJoin = now >= joinTimeWindow && now <= sessionTime && !isCancelled;
  
  // Calculate days or hours remaining
  const diffMs = sessionTime.getTime() - now.getTime();
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  const diffHours = Math.ceil(diffMs / (1000 * 60 * 60));
  
  let timeRemainingText = '';
  if (diffDays > 1) {
    timeRemainingText = `${diffDays} days remaining`;
  } else if (diffHours > 1) {
    timeRemainingText = `${diffHours} hrs remaining`;
  } else if (diffMs > 0) {
    const diffMinutes = Math.ceil(diffMs / (1000 * 60));
    timeRemainingText = `${diffMinutes} mins remaining`;
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-xl">Session with {session.coachName}</CardTitle>
        <CardDescription>
          <span className="inline-flex items-center gap-1">
            <Calendar className="h-4 w-4" />
            {formattedDate}
          </span>
          <span className="ml-3 inline-flex items-center gap-1">
            <Clock className="h-4 w-4" />
            {formattedTime}
          </span>
          <span className="ml-3">
            {session.duration} minutes
          </span>
        </CardDescription>
      </CardHeader>
      <CardContent className="pb-2">
        {isCancelled ? (
          <div className="flex items-center text-destructive my-1">
            <AlertCircle className="h-4 w-4 mr-1" />
            <span>Cancelled</span>
          </div>
        ) : isUpcoming ? (
          <div className="flex items-center text-primary my-1">
            <CheckCircle className="h-4 w-4 mr-1" />
            <span>{timeRemainingText}</span>
          </div>
        ) : (
          <div className="flex items-center text-muted-foreground my-1">
            <CheckCircle className="h-4 w-4 mr-1" />
            <span>Completed</span>
          </div>
        )}
        
        <div className="mt-2">
          <p className="text-sm">
            <span className="font-medium">Meeting Type:</span>{" "}
            {session.meetingType === 'jitsi' ? 'Jitsi Meeting' : 
             session.meetingType === 'teams' ? 'Teams Meeting' : 
             'Video Meeting'}
          </p>
          {session.agenda && (
            <p className="text-sm mt-2">
              <span className="font-medium">Agenda:</span>{" "}
              {session.agenda}
            </p>
          )}
        </div>
      </CardContent>
      <CardFooter className="flex flex-wrap gap-2">
        {canJoin && (
          <Button 
            variant="default" 
            className="flex-1"
            onClick={() => navigate(`/coaching/sessions/${session.id}/join`)}
          >
            <Video className="mr-2 h-4 w-4" />
            Join Session
          </Button>
        )}
        
        <Button
          variant="outline"
          className="flex-1"
          onClick={() => navigate(`/coaching/sessions/${session.id}`)}
        >
          <Eye className="mr-2 h-4 w-4" />
          View Details
        </Button>
        
        {isUpcoming && !isCancelled && onEditSession && (
          <Button
            variant="outline"
            className="flex-1"
            onClick={() => onEditSession(session)}
          >
            <Edit className="mr-2 h-4 w-4" />
            Edit Session
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}

export default function CoachingPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [selectedSkill, setSelectedSkill] = useState<string>("all");
  
  // Use the coach check hook to determine if user has assigned coaches
  const { hasAssignedCoach, isLoading: checkingCoach } = useCoachCheck();
  
  // Query for all coaches (only enabled if user doesn't have an assigned coach)
  const { data: allCoaches, isLoading: loadingAllCoaches } = useQuery<Coach[]>({
    queryKey: ["/api/coaches"],
    enabled: !!user?.id && !hasAssignedCoach, // Only fetch all coaches if user doesn't have an assigned coach
  });
  
  // Fetch skills for filtering
  const { data: skills, isLoading: loadingSkills } = useQuery<Skill[]>({
    queryKey: ["/api/skills"],
    enabled: !!user?.id && !hasAssignedCoach, // Only fetch skills if user doesn't have an assigned coach
  });
  
  // Filter coaches based on selected skill
  const filteredCoaches = allCoaches?.filter((coach) => {
    if (selectedSkill === "all") return true;
    // Simple filter by ID since we don't have coach skills data here
    return coach.expertiseAreas?.includes(selectedSkill);
  });
  
  const isLoading = checkingCoach || loadingAllCoaches || loadingSkills;
  
  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex justify-center items-center min-h-screen">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </DashboardLayout>
    );
  }
  
  return (
    <DashboardLayout>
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
        
        <Tabs defaultValue="coaches" className="space-y-4">
          <TabsList>
            <TabsTrigger value="coaches">
              {hasAssignedCoach ? "My Coach" : "Available Coaches"}
            </TabsTrigger>
            <TabsTrigger value="sessions">My Sessions</TabsTrigger>
          </TabsList>
          
          <TabsContent value="coaches" className="space-y-4">
            {/* Show skill filter only when displaying all coaches */}
            {!hasAssignedCoach && (
              <div className="flex gap-4 mb-4">
                <Select
                  value={selectedSkill}
                  onValueChange={setSelectedSkill}
                >
                  <SelectTrigger className="w-[200px]">
                    <SelectValue placeholder="Filter by skill" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Skills</SelectItem>
                    {skills?.map((skill) => (
                      <SelectItem key={skill.id} value={skill.name}>
                        {skill.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            
            {/* Show either assigned coach or all coaches */}
            {hasAssignedCoach ? (
              <MyCoach userId={user?.id || 0} />
            ) : (
              <>
                {!filteredCoaches || filteredCoaches.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-muted-foreground">
                      No coaches are currently available in the system
                    </p>
                  </div>
                ) : (
                  <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {filteredCoaches.map((coach) => (
                      <Card
                        key={coach.id}
                        className="flex flex-col cursor-pointer hover:shadow-lg transition-shadow bg-gradient-to-br from-white to-blue-50"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/coaching/profile/${coach.id}`);
                        }}
                      >
                        <CardHeader className="flex flex-col items-center sm:items-start sm:flex-row sm:gap-4">
                          <Avatar className="h-16 w-16 mb-2 sm:mb-0">
                            <AvatarImage src={coach.profileImage || undefined} alt={coach.name} />
                            <AvatarFallback>{(coach.name || "Coach").split(' ').map(n => n[0]).join('')}</AvatarFallback>
                          </Avatar>
                          <div>
                            <CardTitle>Coach {coach.name || coach.userId}</CardTitle>
                            <CardDescription>{coach.bio}</CardDescription>
                          </div>
                        </CardHeader>
                        <CardContent className="flex-1">
                          <div className="space-y-2">
                            <p className="text-sm">
                              <span className="font-medium">Languages:</span>{" "}
                              {coach.languages?.join(", ") || "Not specified"}
                            </p>
                          </div>
                        </CardContent>
                        <CardFooter>
                          <Button
                            className="w-full"
                            onClick={(e) => {
                              e.stopPropagation(); 
                              navigate(`/coaching/schedule/${coach.id}`);
                            }}
                          >
                            <Calendar className="mr-2 h-4 w-4" />
                            Schedule Session
                          </Button>
                        </CardFooter>
                      </Card>
                    ))}
                  </div>
                )}
              </>
            )}
          </TabsContent>
          
          <TabsContent value="sessions">
            {/* Load and display sessions */}
            <SessionsList />
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}