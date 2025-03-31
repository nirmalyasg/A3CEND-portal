import React, { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import { Navigate, Link, useLocation } from 'react-router-dom';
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
  AlertCircle,
  Home,
  BookOpen,
  GraduationCap,
  LifeBuoy,
  Settings,
  Menu,
  LogOut
} from 'lucide-react';
import DashboardLayout from '@/components/layout/dashboard-layout';
import { cn } from '@/lib/utils';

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

// Coach navigation sections
const coachNavSections = [
  {
    id: "dashboard",
    label: "Dashboard",
    icon: Home,
    items: [
      { to: "/coach-dashboard", label: "Dashboard", icon: Home },
      { to: "/user-profile", label: "My Profile", icon: UserIcon },
    ]
  },
  {
    id: "sessions",
    label: "Coaching",
    icon: CalendarIcon,
    items: [
      { to: "/coaching-sessions", label: "Upcoming Sessions", icon: CalendarIcon },
      { to: "/coaching/notes-and-actions", label: "Notes & Actions", icon: ClipboardListIcon },
    ]
  },
  {
    id: "availability",
    label: "Availability",
    icon: Clock,
    items: [
      { to: "/coach-dashboard?tab=availability", label: "Manage Availability", icon: CalendarDays },
    ]
  },
];

// Profile Tab Component type
interface ProfileTabProps {
  coachProfile: CoachProfile | null;
  user: any;
  showEditProfile: boolean;
  setShowEditProfile: (value: boolean) => void;
  handleUpdateCoachProfile: () => void;
}

// Tab Components
const ProfileTab: React.FC<ProfileTabProps> = ({ coachProfile, user, showEditProfile, setShowEditProfile, handleUpdateCoachProfile }) => {
  return (
    <Card>
      <CardHeader className="flex flex-row gap-4 items-start">
        <Avatar className="h-20 w-20">
          <AvatarImage src={coachProfile?.profileImage || ''} alt={coachProfile?.name} />
          <AvatarFallback className="text-2xl">{coachProfile?.name?.charAt(0) || user?.username?.charAt(0)}</AvatarFallback>
        </Avatar>
        <div className="flex-1">
          <div className="flex justify-between items-start">
            <div>
              <CardTitle className="text-2xl">{coachProfile?.name}</CardTitle>
              <CardDescription className="text-lg">{coachProfile?.email}</CardDescription>
              <div className="text-sm text-muted-foreground mt-1">
                {coachProfile?.location}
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
                defaultValue={coachProfile?.bio}
                rows={5}
              />
            </div>
            <div>
              <Label htmlFor="expertiseAreas">Areas of Expertise (comma separated)</Label>
              <Input 
                id="expertiseAreas" 
                className="mt-1" 
                defaultValue={coachProfile?.expertiseAreas?.join(', ')}
              />
            </div>
            <div>
              <Label htmlFor="languages">Languages (comma separated)</Label>
              <Input 
                id="languages" 
                className="mt-1" 
                defaultValue={coachProfile?.languages?.join(', ')}
              />
            </div>
            <div className="flex justify-end">
              <Button onClick={handleUpdateCoachProfile}>
                Save Changes
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div>
              <h3 className="font-medium text-lg">Bio</h3>
              <p className="mt-1">{coachProfile?.bio}</p>
            </div>
            
            {coachProfile?.expertiseAreas && coachProfile.expertiseAreas.length > 0 && (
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
            
            {coachProfile?.languages && coachProfile.languages.length > 0 && (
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
  );
};

export default function CoachDashboard() {
  const { user, isLoading } = useAuth();
  const { toast } = useToast();
  const location = useLocation();
  const queryClient = useQueryClient();
  
  // Get the tab from URL query parameters if exists
  const searchParams = new URLSearchParams(location.search);
  const tabFromUrl = searchParams.get('tab');
  
  // State for tabs and forms
  const [activeTab, setActiveTab] = useState(tabFromUrl || "dashboard");
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("17:00");
  const [generalAvailability, setGeneralAvailability] = useState("");
  const [timezone, setTimezone] = useState("UTC");
  const [showEditProfile, setShowEditProfile] = useState(false);
  
  // Determine if user is authenticated
  const isAuthenticated = !!user;
  
  // Handle user type checking with useEffect (must be before any conditional rendering)
  useEffect(() => {
    if (!isLoading && user && user?.userType !== 'coach' && !user?.isAdmin) {
      toast({
        title: "Access Denied",
        description: "You don't have permission to access the coach dashboard.",
        variant: "destructive"
      });
    }
  }, [isLoading, user, toast]);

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
  
  // Handle errors with useEffect to avoid re-renders
  useEffect(() => {
    if (profileError) {
      toast({
        title: "Error",
        description: "Failed to load coach profile. Please try again later.",
        variant: "destructive"
      });
    }
  }, [profileError, toast]);
  
  useEffect(() => {
    if (sessionsError) {
      toast({
        title: "Error",
        description: "Failed to load coaching sessions. Please try again later.",
        variant: "destructive"
      });
    }
  }, [sessionsError, toast]);
  
  useEffect(() => {
    if (notesError) {
      toast({
        title: "Error",
        description: "Failed to load session notes. Please try again later.",
        variant: "destructive"
      });
    }
  }, [notesError, toast]);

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
      <DashboardLayout navSections={coachNavSections}>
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

  // Handle coach access redirection
  if (!isLoading && user && user?.userType !== 'coach' && !user?.isAdmin) {
    return <Navigate to="/" />;
  }

  // Format dates for display
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' at ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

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

  // Handle updating coach profile
  const handleUpdateCoachProfile = () => {
    const bioElement = document.getElementById('bio') as HTMLTextAreaElement;
    const expertiseElement = document.getElementById('expertiseAreas') as HTMLInputElement;
    const languagesElement = document.getElementById('languages') as HTMLInputElement;
    
    if (!bioElement || !expertiseElement || !languagesElement) {
      toast({
        title: "Error",
        description: "Could not find all form fields",
        variant: "destructive"
      });
      return;
    }
    
    const bio = bioElement.value;
    const expertiseAreas = expertiseElement.value.split(',').map(area => area.trim()).filter(Boolean);
    const languages = languagesElement.value.split(',').map(lang => lang.trim()).filter(Boolean);
    
    updateCoachMutation.mutate({
      bio,
      expertiseAreas,
      languages
    });
  };

  // Create summary cards for dashboard view
  const DashboardSummary = () => {
    return (
      <div className="grid gap-6 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg font-medium flex items-center gap-2">
              <CalendarIcon className="h-5 w-5 text-primary" />
              Upcoming Sessions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{upcomingSessions?.length || 0}</div>
            <p className="text-sm text-muted-foreground mt-1">Scheduled coaching sessions</p>
          </CardContent>
          <CardFooter>
            <Button variant="outline" size="sm" className="w-full" asChild>
              <Link to="/coaching-sessions">View All Sessions</Link>
            </Button>
          </CardFooter>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg font-medium flex items-center gap-2">
              <ClipboardListIcon className="h-5 w-5 text-primary" />
              Action Items
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">
              {sessionNotes?.filter(note => (note.noteType === 'action_item' || note.isAction) && !note.actionCompleted).length || 0}
            </div>
            <p className="text-sm text-muted-foreground mt-1">Pending action items</p>
          </CardContent>
          <CardFooter>
            <Button variant="outline" size="sm" className="w-full" asChild>
              <Link to="/coaching/notes-and-actions">View Actions</Link>
            </Button>
          </CardFooter>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg font-medium flex items-center gap-2">
              <CalendarDays className="h-5 w-5 text-primary" />
              Availability
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">
              {coachProfile?.availability?.availabilitySlots?.filter(slot => 
                new Date(`${slot.date}T${slot.endTime}`) > new Date() && 
                slot.status === 'available'
              ).length || 0}
            </div>
            <p className="text-sm text-muted-foreground mt-1">Available time slots</p>
          </CardContent>
          <CardFooter>
            <Button variant="outline" size="sm" className="w-full" onClick={() => setActiveTab('availability')}>
              Manage Availability
            </Button>
          </CardFooter>
        </Card>
      </div>
    );
  };

  return (
    <DashboardLayout navSections={coachNavSections}>
      <div className="container py-6 px-4 max-w-6xl">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold">Coach Dashboard</h1>
        </div>
        
        {/* Main content area */}
        <div className="space-y-8">
          {/* Overview section */}
          <section>
            <h2 className="text-2xl font-semibold mb-4">Overview</h2>
            <DashboardSummary />
          </section>
          
          {/* Profile section */}
          <section>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-semibold">Coach Profile</h2>
              {!showEditProfile && (
                <Button variant="outline" size="sm" onClick={() => setShowEditProfile(true)}>
                  <PencilIcon className="h-4 w-4 mr-2" />
                  Edit Profile
                </Button>
              )}
            </div>
            
            {profileLoading ? (
              <div className="animate-pulse space-y-4">
                <div className="h-12 bg-muted rounded"></div>
                <div className="h-24 bg-muted rounded"></div>
                <div className="h-12 bg-muted rounded"></div>
              </div>
            ) : coachProfile ? (
              <ProfileTab 
                coachProfile={coachProfile}
                user={user}
                showEditProfile={showEditProfile}
                setShowEditProfile={setShowEditProfile}
                handleUpdateCoachProfile={handleUpdateCoachProfile}
              />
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
          </section>
          
          {/* Upcoming sessions section */}
          <section>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-semibold">Upcoming Sessions</h2>
              <Button variant="outline" size="sm" asChild>
                <Link to="/coaching-sessions">View All</Link>
              </Button>
            </div>
            
            {sessionsLoading ? (
              <div className="animate-pulse space-y-4">
                {[1, 2].map(i => (
                  <div key={i} className="h-16 bg-muted rounded"></div>
                ))}
              </div>
            ) : upcomingSessions && upcomingSessions.length > 0 ? (
              <div className="space-y-4">
                {upcomingSessions.slice(0, 3).map((session) => (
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
                {upcomingSessions.length > 3 && (
                  <div className="text-center mt-4">
                    <Button variant="link" asChild>
                      <Link to="/coaching-sessions">
                        View All Sessions ({upcomingSessions.length})
                        <ArrowRight className="ml-2 h-4 w-4" />
                      </Link>
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              <Card>
                <CardContent className="p-6">
                  <div className="text-center">
                    <p className="text-muted-foreground mb-4">No upcoming sessions scheduled</p>
                    <Button variant="outline" asChild>
                      <Link to="/coaching">Schedule a Session</Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </section>
        </div>
      </div>
    </DashboardLayout>
  );
}