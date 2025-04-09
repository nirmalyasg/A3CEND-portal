import React, { useEffect, useState, useRef } from 'react';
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
  Trash2,
  CheckCircle,
  Upload,
  ClipboardCheck,
  ArrowRight,
  CalendarCheck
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
  description?: string;
  scheduledAt: string;
  duration: number;
  status: string;
  notes: string | null;
  user?: {
    id: number;
    displayName: string;
    email: string;
    profileImage?: string;
  };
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
  
  // File input reference for profile image upload
  const fileInputRef = useRef<HTMLInputElement>(null);
  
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
    error: sessionsError,
    refetch: refetchSessions
  } = useQuery<ApiResponse<CoachSession[]>>({
    queryKey: ['/api/coach/sessions'],
    enabled: isAuthenticated && (user?.userType === 'coach' || user?.isAdmin)
  });

  // Fetch session notes
  const {
    data: notesResponse,
    isLoading: notesLoading,
    error: notesError
  } = useQuery<ApiResponse<SessionNote[]>>({
    queryKey: ['/api/coach/notes'],
    enabled: isAuthenticated && (user?.userType === 'coach' || user?.isAdmin)
  });
  
  // Set up mutation for updating coach profile
  const updateCoachMutation = useMutation({
    mutationFn: async (updatedProfile: Partial<CoachProfile>) => {
      const response = await fetch(`/api/coaches/${coachProfileResponse?.data?.id}`, {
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

  // Set up mutation for uploading profile image
  const uploadProfileImageMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      const response = await fetch(`/api/coaches/${coachProfileResponse?.data?.id}/profile-image`, {
        method: 'POST',
        body: formData,
        // Don't set Content-Type here, it will be set automatically with FormData
      });
      
      if (!response.ok) {
        throw new Error('Failed to upload profile image');
      }
      
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: 'Success',
        description: 'Profile image uploaded successfully',
      });
      queryClient.invalidateQueries({ queryKey: ['/api/coach/profile'] });
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: `Failed to upload profile image: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: 'destructive',
      });
    },
  });

  // Set up mutation for adding availability slot
  const addAvailabilityMutation = useMutation({
    mutationFn: async (newAvailability: Partial<CoachProfile>) => {
      const response = await fetch(`/api/coaches/${coachProfileResponse?.data?.id}`, {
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
  
  // Extract the data from the responses
  const coachProfile = coachProfileResponse?.data;
  const coachSessions = coachSessionsResponse?.data;
  const sessionNotes = notesResponse?.data;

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

  // Redirect if not authenticated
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

  // Handle profile update
  const handleUpdateProfile = (profileData: Partial<CoachProfile>) => {
    updateCoachMutation.mutate(profileData);
  };
  
  // Handle profile image upload click
  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };
  
  // Handle file change event
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    const formData = new FormData();
    formData.append("file", file);
    
    console.log("Uploading profile image:", file.name, "size:", file.size);
    uploadProfileImageMutation.mutate(formData);
  };

  // Filter sessions by status
  const upcomingSessions = coachSessions?.filter(
    session => new Date(session.scheduledAt) >= new Date()
  ).sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime());
  
  const pastSessions = coachSessions?.filter(
    session => new Date(session.scheduledAt) < new Date()
  ).sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime());
  
  // Filter action items from notes
  const actionItems = sessionNotes?.filter(note => note.noteType === 'action_item' || note.isAction);
  const pendingActions = actionItems?.filter(note => !note.actionCompleted);
  const completedActions = actionItems?.filter(note => note.actionCompleted);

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
                <div className="h-12 bg-gray-200 rounded"></div>
                <div className="h-24 bg-gray-200 rounded"></div>
                <div className="h-12 bg-gray-200 rounded"></div>
              </div>
            ) : coachProfile ? (
              <Card>
                <CardHeader className="flex flex-row gap-4 items-start">
                  <div className="relative">
                    <Avatar className="h-20 w-20">
                      <AvatarImage src={coachProfile.profileImage || ''} alt={coachProfile.name} />
                      <AvatarFallback className="text-2xl">{coachProfile.name?.charAt(0) || user?.username?.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <Button 
                      variant="outline" 
                      size="icon" 
                      className="absolute -bottom-2 -right-2 rounded-full h-8 w-8" 
                      onClick={handleUploadClick}
                    >
                      <Upload className="h-4 w-4" />
                    </Button>
                    <input 
                      type="file" 
                      ref={fileInputRef} 
                      accept="image/*" 
                      onChange={handleFileChange} 
                      className="hidden" 
                    />
                  </div>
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
                          onChange={(e) => {
                            // This would be hooked up to a form system in a real implementation
                          }}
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
                        <Button onClick={() => handleUpdateProfile({
                          // This would be populated with actual form data in a real implementation
                          bio: coachProfile.bio,
                          expertiseAreas: coachProfile.expertiseAreas,
                          languages: coachProfile.languages
                        })}>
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
            <div className="grid gap-6 md:grid-cols-2">
              <Card className="md:col-span-2">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <CalendarCheck className="h-5 w-5 text-primary" />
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
                                <div>
                                  <CardTitle className="text-lg">{session.topic}</CardTitle>
                                  <CardDescription className="flex items-center gap-1">
                                    <Clock className="h-3 w-3" />
                                    {formatDate(session.scheduledAt)} ({session.duration} minutes)
                                  </CardDescription>
                                </div>
                                <Badge>{session.status}</Badge>
                              </div>
                            </CardHeader>
                            <CardContent className="p-4 pt-0">
                              {session.user && (
                                <div className="flex items-center gap-2 mt-2">
                                  <Avatar className="h-6 w-6">
                                    <AvatarImage src={session.user.profileImage || ''} alt={session.user.displayName} />
                                    <AvatarFallback>{session.user.displayName?.charAt(0)}</AvatarFallback>
                                  </Avatar>
                                  <span className="text-sm">{session.user.displayName}</span>
                                </div>
                              )}
                              {session.description && (
                                <p className="text-sm mt-2 text-muted-foreground">{session.description}</p>
                              )}
                            </CardContent>
                            <CardFooter className="p-4 pt-0 flex justify-end gap-2">
                              <Button variant="outline" size="sm" asChild>
                                <Link to={`/coaching/sessions/${session.id}`}>View Details</Link>
                              </Button>
                              <Button size="sm" asChild>
                                <Link to={`/coaching/sessions/${session.id}`}>Join Session</Link>
                              </Button>
                            </CardFooter>
                          </div>
                        </Card>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <p className="text-muted-foreground">No upcoming sessions scheduled</p>
                      <Button variant="outline" className="mt-4">
                        <Link to="/coaching">Schedule New Session</Link>
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
              
              <Card className="md:col-span-2">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <ClipboardCheck className="h-5 w-5 text-primary" />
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
                      {pastSessions.slice(0, 5).map((session) => (
                        <Card key={session.id} className="overflow-hidden">
                          <div className="border-l-4 border-muted">
                            <CardHeader className="p-4">
                              <div className="flex justify-between">
                                <div>
                                  <CardTitle className="text-lg">{session.topic}</CardTitle>
                                  <CardDescription className="flex items-center gap-1">
                                    <Clock className="h-3 w-3" />
                                    {formatDate(session.scheduledAt)} ({session.duration} minutes)
                                  </CardDescription>
                                </div>
                                <Badge variant="outline">{session.status}</Badge>
                              </div>
                            </CardHeader>
                            <CardFooter className="p-4 pt-0 flex justify-end gap-2">
                              <Button variant="outline" size="sm" asChild>
                                <Link to={`/coaching/sessions/${session.id}`}>View Notes</Link>
                              </Button>
                            </CardFooter>
                          </div>
                        </Card>
                      ))}
                      {pastSessions.length > 5 && (
                        <div className="text-center mt-4">
                          <Button variant="link" asChild>
                            <Link to="/coaching/sessions">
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
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <ClipboardListIcon className="h-5 w-5 text-primary" />
                    Recent Session Notes
                  </CardTitle>
                  <CardDescription>
                    Notes from your recent coaching sessions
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
                        .filter(note => note.noteType !== 'action_item' && !note.isAction)
                        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
                        .slice(0, 5)
                        .map((note) => (
                          <Card key={note.id} className="p-4">
                            <div className="flex justify-between mb-2">
                              <div className="font-medium">
                                {note.session?.topic || 'Session Note'}
                              </div>
                              <div className="text-sm text-muted-foreground">
                                {format(new Date(note.timestamp), 'MMM d, yyyy')}
                              </div>
                            </div>
                            <p className="text-sm">{note.content}</p>
                            {note.session && (
                              <div className="mt-2">
                                <Button variant="link" size="sm" className="p-0 h-auto" asChild>
                                  <Link to={`/coaching/sessions/${note.session.id}`}>
                                    View Session
                                  </Link>
                                </Button>
                              </div>
                            )}
                          </Card>
                        ))}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <p className="text-muted-foreground">No session notes found</p>
                    </div>
                  )}
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <CheckCircle className="h-5 w-5 text-primary" />
                    Action Items
                  </CardTitle>
                  <CardDescription>
                    Follow-up tasks from your coaching sessions
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {notesLoading ? (
                    <div className="animate-pulse space-y-4">
                      {[1, 2].map(i => (
                        <div key={i} className="h-16 bg-muted rounded"></div>
                      ))}
                    </div>
                  ) : pendingActions && pendingActions.length > 0 ? (
                    <div className="space-y-4">
                      <h3 className="font-medium">Pending Actions</h3>
                      {pendingActions
                        .sort((a, b) => {
                          if (a.actionDueDate && b.actionDueDate) {
                            return new Date(a.actionDueDate).getTime() - new Date(b.actionDueDate).getTime();
                          }
                          return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
                        })
                        .map((action) => (
                          <Card key={action.id} className="p-4">
                            <div className="flex justify-between mb-2">
                              <div className="font-medium">
                                {action.session?.topic || 'Action Item'}
                              </div>
                              {action.actionDueDate && (
                                <Badge variant={
                                  new Date(action.actionDueDate) < new Date() ? "destructive" : "outline"
                                }>
                                  Due: {format(new Date(action.actionDueDate), 'MMM d, yyyy')}
                                </Badge>
                              )}
                            </div>
                            <p className="text-sm">{action.content}</p>
                            {action.session && (
                              <div className="mt-2">
                                <Button variant="link" size="sm" className="p-0 h-auto" asChild>
                                  <Link to={`/coaching/sessions/${action.session.id}`}>
                                    View Session
                                  </Link>
                                </Button>
                              </div>
                            )}
                          </Card>
                        ))}
                    
                      {completedActions && completedActions.length > 0 && (
                        <div className="mt-6">
                          <h3 className="font-medium">Completed Actions</h3>
                          <div className="space-y-2 mt-2">
                            {completedActions
                              .slice(0, 3)
                              .map((action) => (
                                <div key={action.id} className="p-3 border rounded-md">
                                  <div className="flex items-center gap-2">
                                    <CheckCircle className="h-4 w-4 text-primary" />
                                    <p className="text-sm">{action.content}</p>
                                  </div>
                                </div>
                              ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <p className="text-muted-foreground">No action items found</p>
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
        </Tabs>
      </div>
    </DashboardLayout>
  );
}