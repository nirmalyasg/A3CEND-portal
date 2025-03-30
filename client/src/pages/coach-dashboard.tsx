import React, { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import { Navigate, Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { DashboardLayout } from '@/components/dashboard-layout';
import { format } from 'date-fns';
import { 
  UserIcon, 
  CalendarIcon, 
  ClipboardListIcon, 
  UsersIcon, 
  Clock, 
  CalendarDays, 
  CalendarClock,
  PencilIcon,
  Plus,
  CheckCircle,
  ArrowRight,
  CheckSquare,
  AlertCircle
} from 'lucide-react';

// Define types for the API responses
interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

interface CoachProfile {
  id: number;
  name: string;
  email: string;
  bio: string;
  briefProfile: string | null;
  linkedinProfile: string | null;
  expertiseAreas: string[] | null;
  languages: string[] | null;
  location: string;
  profileImage: string | null;
  availability: {
    generalAvailability?: string;
    timezone?: string;
    availabilitySlots?: AvailabilitySlot[];
    recurringAvailability?: RecurringAvailability[];
  };
  isActive: boolean;
  userId: number;
}

interface AvailabilitySlot {
  date: string;
  startTime: string;
  endTime: string;
  status: 'available' | 'booked' | 'tentative';
  sessionId?: number;
}

interface RecurringAvailability {
  day: string;
  slots: { startTime: string; endTime: string }[];
  repeatWeekly: boolean;
}

interface CoachSession {
  id: number;
  coachId: number;
  userId: number;
  topic: string;
  description: string;
  scheduledAt: string;
  duration: number;
  status: string;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

interface SessionNote {
  id: number;
  sessionId: number;
  authorId: number;
  content: string;
  noteType?: 'note' | 'key_point' | 'action_item';
  timestamp: string;
  isPrivate: boolean;
  isAction?: boolean;
  actionDueDate?: string;
  actionCompleted?: boolean;
  author?: {
    id: number;
    displayName: string;
    profileImage?: string;
  };
  session?: {
    id: number;
    topic?: string;
    scheduledAt: string;
  };
}

export default function CoachDashboard() {
  const { user, isLoading } = useAuth();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("profile");
  const queryClient = useQueryClient();
  
  // State for availability form
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("17:00");
  const [generalAvailability, setGeneralAvailability] = useState("");
  const [timezone, setTimezone] = useState("UTC");
  const [showEditProfile, setShowEditProfile] = useState(false);
  
  // Determine if user is authenticated based on user object
  const isAuthenticated = !!user;

  // Fetch the coach profile with type
  const {
    data: coachProfileResponse,
    isLoading: profileLoading,
    error: profileError,
    refetch: refetchProfile
  } = useQuery<ApiResponse<CoachProfile>>({
    queryKey: ['/api/coach/profile'],
    enabled: isAuthenticated && (user?.userType === 'coach' || user?.isAdmin)
  });

  // Fetch the coach's sessions with type
  const {
    data: coachSessionsResponse,
    isLoading: sessionsLoading,
    error: sessionsError
  } = useQuery<ApiResponse<CoachSession[]>>({
    queryKey: ['/api/coach/sessions'],
    enabled: isAuthenticated && (user?.userType === 'coach' || user?.isAdmin)
  });
  
  // Fetch the coach's session notes
  const {
    data: coachNotesResponse,
    isLoading: notesLoading,
    error: notesError
  } = useQuery<ApiResponse<SessionNote[]>>({
    queryKey: ['/api/coach/notes'],
    enabled: isAuthenticated && (user?.userType === 'coach' || user?.isAdmin)
  });
  
  // Extract the data from the responses
  const coachProfile = coachProfileResponse?.success ? coachProfileResponse.data : null;
  const coachSessions = coachSessionsResponse?.success ? coachSessionsResponse.data : null;
  const sessionNotes = coachNotesResponse?.success ? coachNotesResponse.data : null;

  // Set up mutation for updating coach profile
  const updateCoachMutation = useMutation({
    mutationFn: async (updatedProfile: Partial<CoachProfile>) => {
      const response = await fetch(`/api/coaches/${coachProfile?.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updatedProfile),
      });
      
      if (!response.ok) {
        throw new Error('Failed to update coach profile');
      }
      
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: 'Success',
        description: 'Your profile has been updated',
      });
      queryClient.invalidateQueries({ queryKey: ['/api/coach/profile'] });
      setShowEditProfile(false);
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: `Failed to update profile: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: 'destructive',
      });
    },
  });

  // Set up mutation for adding availability slot
  const addAvailabilityMutation = useMutation({
    mutationFn: async (newAvailability: Partial<CoachProfile>) => {
      const response = await fetch(`/api/coaches/${coachProfile?.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(newAvailability),
      });
      
      if (!response.ok) {
        throw new Error('Failed to update availability');
      }
      
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: 'Success',
        description: 'Availability updated successfully',
      });
      queryClient.invalidateQueries({ queryKey: ['/api/coach/profile'] });
      
      // Reset form inputs
      setSelectedDate(undefined);
      setStartTime("09:00");
      setEndTime("17:00");
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: `Failed to update availability: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: 'destructive',
      });
    },
  });

  // Set initial values for availability form when profile loads
  useEffect(() => {
    if (coachProfile?.availability) {
      setGeneralAvailability(coachProfile.availability.generalAvailability || "");
      setTimezone(coachProfile.availability.timezone || "UTC");
    }
  }, [coachProfile]);

  // Show loading state
  if (isLoading || profileLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p className="mt-4 text-lg">Loading coach dashboard...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  // Redirect if not authenticated or not a coach
  if (!isLoading && !user) {
    return <Navigate to="/auth" />;
  }

  // Check if user is a coach
  if (!isLoading && user && user?.userType !== 'coach' && !user?.isAdmin) {
    toast({
      title: "Access Denied",
      description: "You don't have permission to access the coach dashboard.",
      variant: "destructive"
    });
    return <Navigate to="/" />;
  }

  // Format dates for display
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' at ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  // Handle profile error
  if (profileError) {
    toast({
      title: "Error",
      description: "Failed to load coach profile. Please try again later.",
      variant: "destructive"
    });
  }

  // Handle sessions error
  if (sessionsError) {
    toast({
      title: "Error",
      description: "Failed to load coaching sessions. Please try again later.",
      variant: "destructive"
    });
  }
  
  // Handle notes error
  if (notesError) {
    toast({
      title: "Error",
      description: "Failed to load session notes. Please try again later.",
      variant: "destructive"
    });
  }

  // Handle adding new availability slot
  const handleAddAvailabilitySlot = () => {
    if (!selectedDate || !startTime || !endTime) {
      toast({
        title: "Error",
        description: "Please select a date and time range.",
        variant: "destructive"
      });
      return;
    }
    
    // Validate that end time is after start time
    if (startTime >= endTime) {
      toast({
        title: "Error",
        description: "End time must be after start time.",
        variant: "destructive"
      });
      return;
    }
    
    // Prepare the update data
    const availabilitySlots = [...(coachProfile?.availability?.availabilitySlots || [])];
    
    // Add the new slot
    availabilitySlots.push({
      date: format(selectedDate, 'yyyy-MM-dd'),
      startTime,
      endTime,
      status: 'available'
    });
    
    // Update the coach profile
    addAvailabilityMutation.mutate({
      availability: {
        ...coachProfile?.availability,
        availabilitySlots
      }
    });
  };

  // Handle updating general availability settings
  const handleUpdateGeneralAvailability = () => {
    updateCoachMutation.mutate({
      availability: {
        ...coachProfile?.availability,
        generalAvailability,
        timezone
      }
    });
  };

  // Filter sessions by status
  const upcomingSessions = coachSessions?.filter(
    session => new Date(session.scheduledAt) >= new Date()
  ).sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime());
  
  const pastSessions = coachSessions?.filter(
    session => new Date(session.scheduledAt) < new Date()
  ).sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime());

  return (
    <DashboardLayout>
      <div className="container mx-auto py-6">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold">Coach Dashboard</h1>
          {coachProfile && (
            <div className="flex items-center gap-2">
              <Avatar className="h-10 w-10">
                <AvatarImage src={coachProfile.profileImage || ''} alt={coachProfile.name} />
                <AvatarFallback>{coachProfile.name?.charAt(0) || user?.username?.charAt(0)}</AvatarFallback>
              </Avatar>
              <div>
                <p className="font-medium">{coachProfile.name}</p>
                <p className="text-sm text-muted-foreground">{coachProfile.email}</p>
              </div>
            </div>
          )}
        </div>
        
        <Tabs 
          value={activeTab} 
          onValueChange={setActiveTab}
          className="space-y-6"
        >
          <TabsList className="grid grid-cols-4 gap-4 mb-8">
            <TabsTrigger value="profile" className="flex items-center gap-2">
              <UserIcon className="h-4 w-4" />
              <span>Profile</span>
            </TabsTrigger>
            <TabsTrigger value="sessions" className="flex items-center gap-2">
              <CalendarIcon className="h-4 w-4" />
              <span>Sessions</span>
            </TabsTrigger>
            <TabsTrigger value="notes" className="flex items-center gap-2">
              <ClipboardListIcon className="h-4 w-4" />
              <span>Notes & Actions</span>
            </TabsTrigger>
            <TabsTrigger value="availability" className="flex items-center gap-2">
              <Clock className="h-4 w-4" />
              <span>Availability</span>
            </TabsTrigger>
          </TabsList>
          
          {/* Profile Tab */}
          <TabsContent value="profile" className="space-y-6">
            {profileLoading ? (
              <div className="animate-pulse space-y-4">
                <div className="h-12 bg-muted rounded"></div>
                <div className="h-24 bg-muted rounded"></div>
                <div className="h-12 bg-muted rounded"></div>
              </div>
            ) : coachProfile ? (
              <Card>
                <CardHeader className="flex flex-row gap-4 items-start">
                  <Avatar className="h-20 w-20">
                    <AvatarImage src={coachProfile.profileImage || ''} alt={coachProfile.name} />
                    <AvatarFallback className="text-2xl">{coachProfile.name?.charAt(0) || user?.username?.charAt(0)}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle className="text-2xl">{coachProfile.name}</CardTitle>
                        <CardDescription className="text-lg">{coachProfile.email}</CardDescription>
                        <div className="text-sm text-muted-foreground mt-1">
                          {coachProfile.location}
                        </div>
                      </div>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="flex gap-1 items-center"
                        onClick={() => setShowEditProfile(!showEditProfile)}
                      >
                        {showEditProfile ? "Cancel" : (
                          <>
                            <PencilIcon className="h-4 w-4" />
                            Edit Profile
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {showEditProfile ? (
                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="bio">Bio</Label>
                        <Textarea 
                          id="bio" 
                          className="mt-1" 
                          defaultValue={coachProfile.bio}
                          rows={5}
                        />
                      </div>
                      <div>
                        <Label htmlFor="expertiseAreas">Areas of Expertise (comma separated)</Label>
                        <Input 
                          id="expertiseAreas" 
                          className="mt-1" 
                          defaultValue={coachProfile.expertiseAreas?.join(', ')}
                        />
                      </div>
                      <div>
                        <Label htmlFor="languages">Languages (comma separated)</Label>
                        <Input 
                          id="languages" 
                          className="mt-1" 
                          defaultValue={coachProfile.languages?.join(', ')}
                        />
                      </div>
                      <div className="flex justify-end">
                        <Button onClick={() => handleUpdateCoachProfile()}>
                          Save Changes
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div>
                        <h3 className="font-medium text-lg">Bio</h3>
                        <p className="mt-1">{coachProfile.bio}</p>
                      </div>
                      
                      {coachProfile.expertiseAreas && coachProfile.expertiseAreas.length > 0 && (
                        <div>
                          <h3 className="font-medium text-lg">Areas of Expertise</h3>
                          <div className="flex flex-wrap gap-2 mt-1">
                            {coachProfile.expertiseAreas.map((area: string, index: number) => (
                              <span key={index} className="px-3 py-1 bg-secondary text-secondary-foreground rounded-full text-sm">
                                {area}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                      
                      {coachProfile.languages && coachProfile.languages.length > 0 && (
                        <div>
                          <h3 className="font-medium text-lg">Languages</h3>
                          <div className="flex flex-wrap gap-2 mt-1">
                            {coachProfile.languages.map((language: string, index: number) => (
                              <span key={index} className="px-3 py-1 bg-secondary/50 text-secondary-foreground rounded-full text-sm">
                                {language}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </CardContent>
                {!showEditProfile && (
                  <CardFooter className="flex justify-end">
                    <Button variant="outline" onClick={() => setShowEditProfile(true)}>Edit Profile</Button>
                  </CardFooter>
                )}
              </Card>
            ) : (
              <div className="text-center py-8">
                <p className="text-xl">Failed to load coach profile</p>
                <Button 
                  variant="outline" 
                  className="mt-4"
                  onClick={() => refetchProfile()}
                >
                  Retry
                </Button>
              </div>
            )}
          </TabsContent>
          
          {/* Sessions Tab */}
          <TabsContent value="sessions" className="space-y-6">
            <div className="grid gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <CalendarIcon className="h-5 w-5 text-primary" />
                    Upcoming Sessions
                  </CardTitle>
                  <CardDescription>
                    Your scheduled coaching sessions
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {sessionsLoading ? (
                    <div className="animate-pulse space-y-4">
                      {[1, 2, 3].map(i => (
                        <div key={i} className="h-16 bg-muted rounded"></div>
                      ))}
                    </div>
                  ) : upcomingSessions && upcomingSessions.length > 0 ? (
                    <div className="space-y-4">
                      {upcomingSessions.map((session) => (
                        <Card key={session.id} className="overflow-hidden">
                          <div className="border-l-4 border-primary">
                            <CardHeader className="p-4">
                              <div className="flex justify-between">
                                <CardTitle className="text-lg">{session.topic}</CardTitle>
                                <Badge>{session.status}</Badge>
                              </div>
                              <CardDescription className="flex items-center gap-1 mt-1">
                                <Clock className="h-3 w-3" />
                                {formatDate(session.scheduledAt)} ({session.duration} minutes)
                              </CardDescription>
                            </CardHeader>
                            <CardContent className="p-4 pt-0">
                              {session.description && (
                                <p className="text-sm mt-2 text-muted-foreground">{session.description}</p>
                              )}
                            </CardContent>
                            <CardFooter className="p-4 pt-0 flex justify-end gap-2">
                              <Button variant="outline" size="sm" asChild>
                                <Link to={`/coaching-sessions/${session.id}`}>View Details</Link>
                              </Button>
                              <Button size="sm" asChild>
                                <Link to={`/coaching-sessions/${session.id}`}>Join Session</Link>
                              </Button>
                            </CardFooter>
                          </div>
                        </Card>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <p className="text-muted-foreground">No upcoming sessions scheduled</p>
                      <Button variant="outline" className="mt-4" asChild>
                        <Link to="/coaching">Schedule New Session</Link>
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <CheckCircle className="h-5 w-5 text-primary" />
                    Past Sessions
                  </CardTitle>
                  <CardDescription>
                    Review your completed coaching sessions
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {sessionsLoading ? (
                    <div className="animate-pulse space-y-4">
                      {[1, 2].map(i => (
                        <div key={i} className="h-16 bg-muted rounded"></div>
                      ))}
                    </div>
                  ) : pastSessions && pastSessions.length > 0 ? (
                    <div className="space-y-4">
                      {pastSessions
                        .slice(0, 5) // Show only 5 most recent
                        .map((session) => (
                          <Card key={session.id} className="overflow-hidden">
                            <div className="border-l-4 border-muted">
                              <CardHeader className="p-4">
                                <div className="flex justify-between">
                                  <CardTitle className="text-lg">{session.topic}</CardTitle>
                                  <span className="text-sm text-muted-foreground">{formatDate(session.scheduledAt)}</span>
                                </div>
                              </CardHeader>
                              <CardFooter className="p-4 pt-0 flex justify-end gap-2">
                                <Button variant="outline" size="sm" asChild>
                                  <Link to={`/coaching-sessions/${session.id}`}>View Notes</Link>
                                </Button>
                              </CardFooter>
                            </div>
                          </Card>
                        ))}
                      {pastSessions.length > 5 && (
                        <div className="text-center mt-4">
                          <Button variant="link" asChild>
                            <Link to="/coaching-sessions">
                              View All Past Sessions ({pastSessions.length})
                              <ArrowRight className="ml-2 h-4 w-4" />
                            </Link>
                          </Button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <p className="text-muted-foreground">No past sessions found</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>
          
          {/* Notes & Actions Tab */}
          <TabsContent value="notes" className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2">
              {/* Session Notes Card */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <ClipboardListIcon className="h-5 w-5 text-primary" />
                    Session Notes
                  </CardTitle>
                  <CardDescription>
                    Recent notes from your coaching sessions
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {notesLoading ? (
                    <div className="animate-pulse space-y-4">
                      {[1, 2, 3].map(i => (
                        <div key={i} className="h-16 bg-muted rounded"></div>
                      ))}
                    </div>
                  ) : sessionNotes && sessionNotes.length > 0 ? (
                    <div className="space-y-4">
                      {sessionNotes
                        .filter(note => note.noteType === 'note' || !note.noteType)
                        .slice(0, 5)
                        .map((note) => (
                          <Card key={note.id} className="overflow-hidden">
                            <div className="border-l-4 border-primary/70">
                              <CardHeader className="p-4">
                                <div className="flex justify-between">
                                  <CardTitle className="text-md">
                                    {note.session?.topic || 'Coaching Session'}
                                  </CardTitle>
                                  <span className="text-sm text-muted-foreground">
                                    {formatDate(note.session?.scheduledAt || note.timestamp)}
                                  </span>
                                </div>
                              </CardHeader>
                              <CardContent className="p-4 pt-0">
                                <p className="text-sm">{note.content}</p>
                              </CardContent>
                              <CardFooter className="p-4 pt-0 flex justify-end">
                                <Button variant="outline" size="sm" asChild>
                                  <Link to={`/coaching-sessions/${note.sessionId}`}>View Session</Link>
                                </Button>
                              </CardFooter>
                            </div>
                          </Card>
                        ))}
                      {sessionNotes.filter(note => note.noteType === 'note' || !note.noteType).length > 5 && (
                        <div className="text-center mt-4">
                          <Button variant="link" asChild>
                            <Link to="/coaching-sessions">
                              View All Notes
                              <ArrowRight className="ml-2 h-4 w-4" />
                            </Link>
                          </Button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <p className="text-muted-foreground mb-2">No session notes found</p>
                      <Button variant="outline" asChild>
                        <Link to="/coaching-sessions">
                          View Your Sessions
                        </Link>
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
              
              {/* Action Items Card */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <CheckSquare className="h-5 w-5 text-primary" />
                    Action Items
                  </CardTitle>
                  <CardDescription>
                    Tasks and follow-ups from your coaching sessions
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {notesLoading ? (
                    <div className="animate-pulse space-y-4">
                      {[1, 2, 3].map(i => (
                        <div key={i} className="h-16 bg-muted rounded"></div>
                      ))}
                    </div>
                  ) : sessionNotes && sessionNotes.filter(note => note.noteType === 'action_item' || note.isAction).length > 0 ? (
                    <div className="space-y-4">
                      {sessionNotes
                        .filter(note => note.noteType === 'action_item' || note.isAction)
                        .slice(0, 5)
                        .map((note) => (
                          <Card key={note.id} className="overflow-hidden">
                            <div className={`border-l-4 ${note.actionCompleted ? 'border-green-500' : 'border-orange-500'}`}>
                              <CardHeader className="p-4">
                                <div className="flex gap-2 items-center">
                                  {note.actionCompleted ? (
                                    <CheckCircle className="h-4 w-4 text-green-500" />
                                  ) : (
                                    <AlertCircle className="h-4 w-4 text-orange-500" />
                                  )}
                                  <CardTitle className="text-md flex-1">
                                    {note.content}
                                  </CardTitle>
                                </div>
                              </CardHeader>
                              <CardContent className="p-4 pt-0">
                                <div className="flex justify-between">
                                  <span className="text-sm text-muted-foreground">
                                    From: {note.session?.topic || 'Coaching Session'}
                                  </span>
                                  {note.actionDueDate && (
                                    <span className={`text-sm ${new Date(note.actionDueDate) < new Date() && !note.actionCompleted ? 'text-red-500' : 'text-muted-foreground'}`}>
                                      Due: {format(new Date(note.actionDueDate), 'MMM d, yyyy')}
                                    </span>
                                  )}
                                </div>
                              </CardContent>
                              <CardFooter className="p-4 pt-0 flex justify-end">
                                <Button variant="outline" size="sm" asChild>
                                  <Link to={`/coaching-sessions/${note.sessionId}`}>View Session</Link>
                                </Button>
                              </CardFooter>
                            </div>
                          </Card>
                        ))}
                      {sessionNotes.filter(note => note.noteType === 'action_item' || note.isAction).length > 5 && (
                        <div className="text-center mt-4">
                          <Button variant="link" asChild>
                            <Link to="/coaching-sessions">
                              View All Action Items
                              <ArrowRight className="ml-2 h-4 w-4" />
                            </Link>
                          </Button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <p className="text-muted-foreground mb-2">No action items found</p>
                      <Button variant="outline" asChild>
                        <Link to="/coaching-sessions">
                          View Your Sessions
                        </Link>
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>
          
          {/* Availability Tab */}
          <TabsContent value="availability" className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <CalendarDays className="h-5 w-5 text-primary" />
                    General Availability
                  </CardTitle>
                  <CardDescription>
                    Set your overall availability and preferences
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="timezone">Timezone</Label>
                    <Select 
                      value={timezone} 
                      onValueChange={setTimezone}
                    >
                      <SelectTrigger id="timezone" className="w-full">
                        <SelectValue placeholder="Select timezone" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="UTC">UTC</SelectItem>
                        <SelectItem value="America/New_York">Eastern Time (ET)</SelectItem>
                        <SelectItem value="America/Chicago">Central Time (CT)</SelectItem>
                        <SelectItem value="America/Denver">Mountain Time (MT)</SelectItem>
                        <SelectItem value="America/Los_Angeles">Pacific Time (PT)</SelectItem>
                        <SelectItem value="Asia/Kolkata">India (IST)</SelectItem>
                        <SelectItem value="Europe/London">London (GMT)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div>
                    <Label htmlFor="generalAvailability">General Availability Description</Label>
                    <Textarea 
                      id="generalAvailability" 
                      placeholder="E.g., Available weekdays between 9 AM and 5 PM"
                      value={generalAvailability}
                      onChange={(e) => setGeneralAvailability(e.target.value)}
                      className="mt-1"
                    />
                  </div>
                  
                  <Button onClick={handleUpdateGeneralAvailability}>
                    Save General Availability
                  </Button>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <CalendarClock className="h-5 w-5 text-primary" />
                    Add Availability Slots
                  </CardTitle>
                  <CardDescription>
                    Add specific dates and times when you're available
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label>Date</Label>
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            className="w-full justify-start text-left font-normal mt-1"
                          >
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {selectedDate ? format(selectedDate, 'PPP') : <span>Pick a date</span>}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0">
                          <Calendar
                            mode="single"
                            selected={selectedDate}
                            onSelect={setSelectedDate}
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                    </div>
                    
                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="startTime">Start Time</Label>
                        <Select 
                          value={startTime} 
                          onValueChange={setStartTime}
                        >
                          <SelectTrigger id="startTime" className="w-full mt-1">
                            <SelectValue placeholder="Start time" />
                          </SelectTrigger>
                          <SelectContent>
                            {Array.from({ length: 24 }).map((_, i) => {
                              const hour = i.toString().padStart(2, '0');
                              return (
                                <React.Fragment key={`hour-${i}`}>
                                  <SelectItem value={`${hour}:00`}>{`${hour}:00`}</SelectItem>
                                  <SelectItem value={`${hour}:30`}>{`${hour}:30`}</SelectItem>
                                </React.Fragment>
                              );
                            })}
                          </SelectContent>
                        </Select>
                      </div>
                      
                      <div>
                        <Label htmlFor="endTime">End Time</Label>
                        <Select 
                          value={endTime} 
                          onValueChange={setEndTime}
                        >
                          <SelectTrigger id="endTime" className="w-full mt-1">
                            <SelectValue placeholder="End time" />
                          </SelectTrigger>
                          <SelectContent>
                            {Array.from({ length: 24 }).map((_, i) => {
                              const hour = i.toString().padStart(2, '0');
                              return (
                                <React.Fragment key={`hour-${i}`}>
                                  <SelectItem value={`${hour}:00`}>{`${hour}:00`}</SelectItem>
                                  <SelectItem value={`${hour}:30`}>{`${hour}:30`}</SelectItem>
                                </React.Fragment>
                              );
                            })}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                  
                  <Button 
                    onClick={handleAddAvailabilitySlot}
                    disabled={addAvailabilityMutation.isPending}
                    className="w-full"
                  >
                    {addAvailabilityMutation.isPending ? (
                      <>
                        <div className="animate-spin w-4 h-4 border-2 border-current border-t-transparent rounded-full mr-2"></div>
                        Adding...
                      </>
                    ) : (
                      <>
                        <Plus className="h-4 w-4 mr-2" />
                        Add Availability Slot
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>
              
              <Card className="md:col-span-2">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <CalendarDays className="h-5 w-5 text-primary" />
                    Current Availability Slots
                  </CardTitle>
                  <CardDescription>
                    Your upcoming available time slots
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {profileLoading ? (
                    <div className="animate-pulse space-y-4">
                      {[1, 2, 3].map(i => (
                        <div key={i} className="h-16 bg-muted rounded"></div>
                      ))}
                    </div>
                  ) : coachProfile?.availability?.availabilitySlots && coachProfile.availability.availabilitySlots.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                      {coachProfile.availability.availabilitySlots
                        .filter(slot => slot.status === 'available')
                        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
                        .map((slot, index) => (
                          <div key={index} className="p-3 border rounded-md text-sm hover:bg-muted/50 transition-colors">
                            <p className="font-medium text-primary">
                              {format(new Date(slot.date), "EEE, MMM d, yyyy")}
                            </p>
                            <div className="flex items-center mt-2">
                              <Clock className="h-3 w-3 mr-1 text-primary/70" />
                              <span>{slot.startTime} - {slot.endTime}</span>
                            </div>
                            <Badge className="mt-2" variant="outline">Available</Badge>
                          </div>
                        ))}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <p className="text-muted-foreground">No availability slots configured</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>
          
          {/* Clients Tab */}
          <TabsContent value="clients" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Your Clients</CardTitle>
                <CardDescription>
                  Manage your coaching relationships
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8">
                  <p className="text-muted-foreground">Client management coming soon</p>
                  <Button variant="outline" className="mt-4">Request Feature</Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
  
  // Placeholder for updating coach profile (would connect to form)
  function handleUpdateCoachProfile() {
    if (!coachProfile) return;
    
    toast({
      title: "Feature in progress",
      description: "Profile editing will be available soon."
    });
  }
}