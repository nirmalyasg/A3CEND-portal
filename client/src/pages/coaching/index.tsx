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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Loader2, Calendar, Clock, Video, Eye, Edit, AlertCircle, CheckCircle, AlertTriangle } from "lucide-react";
import { useCoachCheck } from "@/components/coaching/coach-check";
import MyCoach from "@/components/coaching/my-coach";
import { format, isFuture, isPast } from "date-fns";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ScheduleSessionForm } from "../../pages/coaching-sessions";

// SessionsList component to display coaching sessions
function SessionsList() {
  const { user } = useAuth();
  const navigate = useNavigate();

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
  
  // Mark past sessions as completed for display purposes
  const pastSessions = sessions
    ?.filter(s => isPast(new Date(s.scheduledAt)) && s.status !== 'cancelled')
    .map(session => ({
      ...session,
      status: 'completed' // Override status for past sessions
    }))
    .sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime());
  
  const cancelledSessions = sessions
    ?.filter(s => s.status === 'cancelled')
    .sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime());

  // Handle edit session click
  const handleEditSession = (session: CoachingSession) => {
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
    <div>
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-semibold">My Coaching Sessions</h2>
        <Button 
          variant="outline"
          onClick={() => navigate("/coaching/sessions")}
        >
          View All Sessions
        </Button>
      </div>
      
      <Tabs defaultValue="upcoming" className="mt-4">
        <TabsList className="inline-flex p-1 bg-blue-50 rounded-lg">
          <TabsTrigger 
            value="upcoming" 
            className="rounded-md px-4 py-2 data-[state=active]:bg-white data-[state=active]:text-[#04aac4] text-gray-600 transition-all"
          >
            Upcoming
          </TabsTrigger>
          <TabsTrigger 
            value="past" 
            className="rounded-md px-4 py-2 data-[state=active]:bg-white data-[state=active]:text-[#04aac4] text-gray-600 transition-all"
          >
            Past
          </TabsTrigger>
          <TabsTrigger 
            value="cancelled" 
            className="rounded-md px-4 py-2 data-[state=active]:bg-white data-[state=active]:text-[#04aac4] text-gray-600 transition-all"
          >
            Cancelled
          </TabsTrigger>
        </TabsList>
        
        <TabsContent value="upcoming" className="mt-4">
          {upcomingSessions?.length === 0 ? (
            <div className="text-center py-10">
              <p className="text-muted-foreground">You don't have any upcoming coaching sessions.</p>
              <Button 
                className="mt-4 bg-[#fa6793] hover:bg-[#fa6793]/90 text-white" 
                onClick={() => navigate("/coaching/sessions/schedule")}
              >
                <Calendar className="mr-2 h-4 w-4" />
                Schedule a Session
              </Button>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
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
        
        <TabsContent value="past" className="mt-4">
          {pastSessions?.length === 0 ? (
            <div className="text-center py-10">
              <p className="text-muted-foreground">You don't have any past coaching sessions.</p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {pastSessions.map((session) => (
                <SessionCard key={session.id} session={session} />
              ))}
            </div>
          )}
        </TabsContent>
        
        <TabsContent value="cancelled" className="mt-4">
          {cancelledSessions?.length === 0 ? (
            <div className="text-center py-10">
              <p className="text-muted-foreground">You don't have any cancelled coaching sessions.</p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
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
  const { user } = useAuth();
  const isUpcoming = isFuture(new Date(session.scheduledAt));
  const isCancelled = session.status === 'cancelled';
  const isCompleted = session.status === 'completed';
  
  // Format the date and time for display
  const formattedDate = format(new Date(session.scheduledAt), 'MMMM d, yyyy');
  const formattedTime = format(new Date(session.scheduledAt), 'h:mm a');
  
  // Calculate days remaining
  const now = new Date();
  const sessionTime = new Date(session.scheduledAt);
  const diffMs = sessionTime.getTime() - now.getTime();
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  
  // Determine status badge color and text
  let statusBadge = null;
  if (isCancelled) {
    statusBadge = (
      <div className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-red-100 text-red-800 mt-2">
        <AlertTriangle className="h-3 w-3 mr-1" />
        Cancelled
      </div>
    );
  } else if (isCompleted) {
    statusBadge = (
      <div className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-green-100 text-green-800 mt-2">
        <CheckCircle className="h-3 w-3 mr-1" />
        Completed
      </div>
    );
  } else {
    statusBadge = (
      <div className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-pink-100 text-[#fa6793] mt-2">
        <Calendar className="h-3 w-3 mr-1" />
        Scheduled
      </div>
    );
  }
  
  return (
    <div className={`border rounded-md overflow-hidden ${
      isCancelled ? 'bg-gray-50' : 
      isCompleted ? 'bg-white' : 
      'bg-white'
    }`}>
      <div className="p-3">
        <div className="flex items-center justify-between">
          <div className="text-lg font-semibold">Session with Coach</div>
          {statusBadge}
        </div>
        
        <div className="flex gap-1 items-center mt-2">
          <Calendar className="h-4 w-4 text-gray-500" />
          <span>{formattedDate}</span>
          <Clock className="h-4 w-4 text-gray-500 ml-2" />
          <span>{formattedTime}</span>
          <span className="ml-1">{session.duration} minutes</span>
        </div>
        
        {isUpcoming && (
          <div className="mt-1 text-sm text-[#fa6793]">
            {diffDays > 0 && `${diffDays} days remaining`}
          </div>
        )}
        
        <div className="text-sm mt-3">
          Meeting Type: {session.meetingType === 'jitsi' ? 'Jitsi Meeting' : 
                         session.meetingType === 'teams' ? 'Teams Meeting' : 
                         'Video Meeting'}
        </div>
        
        <div className="flex mt-4 gap-2">
          <Button
            variant="secondary"
            size="sm"
            className="flex-1 bg-[#04aac4] hover:bg-[#04aac4]/90 text-white"
            onClick={() => navigate(`/coaching-session-details/${session.id}`)}
          >
            <Eye className="mr-2 h-4 w-4" />
            View Details
          </Button>
          
          {isUpcoming && onEditSession && (
            <Button
              variant="outline"
              size="sm"
              className="flex-1 border-[#fa6793] text-[#fa6793] hover:bg-pink-50"
              onClick={() => onEditSession(session)}
            >
              <Edit className="mr-2 h-4 w-4" />
              Edit Session
            </Button>
          )}
        </div>
      </div>
    </div>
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
          <TabsList className="inline-flex p-1 bg-blue-50 rounded-lg">
            <TabsTrigger 
              value="coaches" 
              className="rounded-md px-4 py-2 data-[state=active]:bg-white data-[state=active]:text-[#04aac4] text-gray-600 transition-all"
            >
              {hasAssignedCoach ? "My Coach" : "Available Coaches"}
            </TabsTrigger>
            <TabsTrigger 
              value="sessions" 
              className="rounded-md px-4 py-2 data-[state=active]:bg-white data-[state=active]:text-[#04aac4] text-gray-600 transition-all"
            >
              My Sessions
            </TabsTrigger>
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
                        className="flex flex-col hover:shadow-lg transition-shadow overflow-hidden"
                      >
                        <div className="flex flex-col items-center p-6 border-b border-blue-50">
                          <Avatar className="h-28 w-28 mb-4 border-3 border-[#04aac4]">
                            <AvatarImage src={coach.profileImage || undefined} alt={coach.name} />
                            <AvatarFallback className="bg-[#04aac4] text-white text-xl">{(coach.name || "Coach").split(' ').map(n => n[0]).join('')}</AvatarFallback>
                          </Avatar>
                          <div className="text-center w-full">
                            <h3 className="text-xl font-semibold text-gray-800">{coach.name || coach.userId}</h3>
                            <div className="flex gap-2 flex-wrap mt-2 mb-2 justify-center">
                              {coach.expertiseAreas && coach.expertiseAreas.map((area, index) => (
                                <span 
                                  key={index} 
                                  className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-[#04aac4]/10 text-[#04aac4] font-medium"
                                >
                                  {area}
                                </span>
                              ))}
                            </div>
                            <p className="text-gray-600 text-sm mt-2 line-clamp-3">{coach.bio}</p>
                          </div>
                        </div>
                        
                        <div className="px-6 py-3 bg-gray-50/50">
                          <div className="grid grid-cols-1 gap-2">
                            {coach.languages && coach.languages.length > 0 && (
                              <p className="text-sm">
                                <span className="font-medium text-[#04aac4]">Languages:</span>{" "}
                                {coach.languages?.join(", ")}
                              </p>
                            )}
                            
                            {coach.certifications && (
                              <p className="text-sm">
                                <span className="font-medium text-[#04aac4]">Certifications:</span>{" "}
                                {coach.certifications?.join(", ") || "ICF Certified Coach"}
                              </p>
                            )}
                          </div>
                        </div>
                        
                        <div className="p-5 grid grid-cols-2 gap-3">
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button
                                className="w-full bg-[#fa6793] hover:bg-[#fa6793]/90 text-white"
                                onClick={(e) => {
                                  e.stopPropagation();
                                }}
                              >
                                <Calendar className="mr-2 h-4 w-4" />
                                Schedule Session
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-2xl" onClick={(e) => e.stopPropagation()}>
                              <DialogHeader>
                                <DialogTitle>Schedule Coaching Session</DialogTitle>
                              </DialogHeader>
                              <ScheduleSessionForm onScheduled={() => {}} initialCoachId={coach.id.toString()} />
                            </DialogContent>
                          </Dialog>
                          
                          <Button
                            variant="outline"
                            className="w-full border-[#04aac4] text-[#04aac4] hover:bg-[#04aac4]/10"
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate(`/coaching/profile/${coach.id}`);
                            }}
                          >
                            <Eye className="mr-2 h-4 w-4" />
                            View Profile
                          </Button>
                        </div>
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