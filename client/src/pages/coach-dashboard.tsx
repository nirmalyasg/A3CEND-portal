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
import { Checkbox } from '@/components/ui/checkbox';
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
  LogOut,
  Trash2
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

// Define the navigation section structure
const createCoachNavSections = (setTabFn: (tab: string) => void) => [
  {
    id: "dashboard",
    label: "Dashboard",
    icon: Home,
    items: [
      { to: "#", onClick: () => setTabFn('dashboard'), label: "Coach Dashboard", icon: Home },
    ]
  },
  {
    id: "profile",
    label: "Profile",
    icon: UserIcon,
    items: [
      { to: "#", onClick: () => setTabFn('profile'), label: "My Profile", icon: UserIcon },
    ]
  },
  {
    id: "sessions",
    label: "Sessions",
    icon: CalendarIcon,
    items: [
      { to: "#", onClick: () => setTabFn('sessions'), label: "Upcoming Sessions", icon: CalendarIcon },
    ]
  },
  {
    id: "notes",
    label: "Notes & Actions",
    icon: ClipboardListIcon,
    items: [
      { to: "#", onClick: () => setTabFn('notes'), label: "Session Notes", icon: ClipboardListIcon },
    ]
  },
  {
    id: "availability",
    label: "Availability",
    icon: Clock,
    items: [
      { to: "#", onClick: () => setTabFn('availability'), label: "Manage Availability", icon: CalendarDays },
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
  
  // Set up mutation for toggling action item completion status
  const toggleActionCompleteMutation = useMutation({
    mutationFn: async ({ id, completed }: { id: number, completed: boolean }) => {
      const response = await fetch(`/api/notes/${id}/complete`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ completed }),
      });
      
      if (!response.ok) {
        throw new Error('Failed to update action item status');
      }
      
      return response.json();
    },
    onSuccess: () => {
      // Refetch notes data after successful update
      queryClient.invalidateQueries({ queryKey: ['/api/coach/notes'] });
      toast({
        title: "Action item updated",
        description: "The status has been updated successfully",
      });
    },
    onError: (error) => {
      console.error("Error updating action item:", error);
      toast({
        title: "Update failed",
        description: "There was a problem updating the action item",
        variant: "destructive",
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

  // Create the coach navigation sections with the actual setActiveTab function
  const coachNavSections = createCoachNavSections(setActiveTab);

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

  // Improved session organization with better categorization
  const now = new Date();
  
  // Get today's date with time set to start of day for date comparisons
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  // Get tomorrow's date for grouping
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  
  // Get next week's date for grouping
  const nextWeek = new Date(today);
  nextWeek.setDate(nextWeek.getDate() + 7);
  
  // Get last week's date for grouping past sessions
  const lastWeek = new Date(today);
  lastWeek.setDate(lastWeek.getDate() - 7);
  
  // Get last month's date for grouping past sessions
  const lastMonth = new Date(today);
  lastMonth.setMonth(lastMonth.getMonth() - 1);
  
  // Categorize upcoming sessions
  const todaySessions = coachSessions?.filter(
    session => {
      const sessionDate = new Date(session.scheduledAt);
      return sessionDate >= now && sessionDate.getDate() === today.getDate() && 
        sessionDate.getMonth() === today.getMonth() && 
        sessionDate.getFullYear() === today.getFullYear();
    }
  ).sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime());
  
  const tomorrowSessions = coachSessions?.filter(
    session => {
      const sessionDate = new Date(session.scheduledAt);
      sessionDate.setHours(0, 0, 0, 0); // Compare only the date part
      return sessionDate.getTime() === tomorrow.getTime();
    }
  ).sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime());
  
  const thisWeekSessions = coachSessions?.filter(
    session => {
      const sessionDate = new Date(session.scheduledAt);
      sessionDate.setHours(0, 0, 0, 0); // Compare only the date part
      return sessionDate > tomorrow && sessionDate < nextWeek;
    }
  ).sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime());
  
  const laterSessions = coachSessions?.filter(
    session => {
      const sessionDate = new Date(session.scheduledAt);
      sessionDate.setHours(0, 0, 0, 0); // Compare only the date part
      return sessionDate >= nextWeek;
    }
  ).sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime());
  
  // All upcoming sessions
  const upcomingSessions = coachSessions?.filter(
    session => new Date(session.scheduledAt) >= now
  ).sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime());
  
  // Categorize past sessions
  const recentSessions = coachSessions?.filter(
    session => {
      const sessionDate = new Date(session.scheduledAt);
      sessionDate.setHours(0, 0, 0, 0);
      return sessionDate < today && sessionDate >= lastWeek;
    }
  ).sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime());
  
  const olderSessions = coachSessions?.filter(
    session => {
      const sessionDate = new Date(session.scheduledAt);
      sessionDate.setHours(0, 0, 0, 0);
      return sessionDate < lastWeek && sessionDate >= lastMonth;
    }
  ).sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime());
  
  const archivedSessions = coachSessions?.filter(
    session => {
      const sessionDate = new Date(session.scheduledAt);
      sessionDate.setHours(0, 0, 0, 0);
      return sessionDate < lastMonth;
    }
  ).sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime());
  
  // All past sessions  
  const pastSessions = coachSessions?.filter(
    session => new Date(session.scheduledAt) < now
  ).sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime());
  
  // Filter by status
  const completedSessions = coachSessions?.filter(
    session => session.status === 'completed'
  ).sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime());
  
  const cancelledSessions = coachSessions?.filter(
    session => session.status === 'cancelled'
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

  // Sessions tab component
  const SessionsTab = () => {
    // State for filtering sessions
    const [sessionView, setSessionView] = useState("upcoming");
    
    // Session card renderer for consistent UI
    const renderSessionCard = (session: CoachSession, showJoin: boolean = false) => {
      // Color coding for different session statuses
      const getBorderColor = () => {
        if (session.status === 'completed') return 'border-green-500';
        if (session.status === 'cancelled') return 'border-red-500';
        if (session.status === 'rescheduled') return 'border-yellow-500';
        
        // Default border for active upcoming sessions based on timing
        const sessionDate = new Date(session.scheduledAt);
        const now = new Date();
        
        // Color code based on how soon the upcoming session is
        if (sessionDate.toDateString() === now.toDateString()) {
          // Today's sessions
          return 'border-primary';
        } else if (sessionDate > now && sessionDate < new Date(now.getTime() + 24 * 60 * 60 * 1000)) {
          // Tomorrow's sessions
          return 'border-blue-500';
        } else {
          return 'border-primary/70';
        }
      };
      
      return (
        <Card key={session.id} className="overflow-hidden">
          <div className={`border-l-4 ${getBorderColor()}`}>
            <CardHeader className="p-4">
              <div className="flex justify-between">
                <CardTitle className="text-lg">{session.topic}</CardTitle>
                <Badge 
                  variant={session.status === 'scheduled' ? 'default' : 'outline'}
                  className={session.status === 'cancelled' ? 'bg-red-100 text-red-800 hover:bg-red-100' : ''}
                >
                  {session.status}
                </Badge>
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
              {showJoin && (
                <Button size="sm" asChild>
                  <Link to={`/coaching-sessions/${session.id}`}>Join Session</Link>
                </Button>
              )}
            </CardFooter>
          </div>
        </Card>
      );
    };
    
    // Render section with title and sessions list
    const renderSessionSection = (title: string, sessions: CoachSession[] | undefined, showJoin: boolean = false) => {
      if (!sessions || sessions.length === 0) return null;
      
      return (
        <>
          <div className="flex justify-between items-center mt-6">
            <h3 className="text-lg font-medium">{title}</h3>
            <Badge variant="outline" className="text-xs">{sessions.length}</Badge>
          </div>
          <div className="space-y-4 mt-2">
            {sessions.map(session => renderSessionCard(session, showJoin))}
          </div>
        </>
      );
    };
    
    // If loading
    if (sessionsLoading) {
      return (
        <div className="animate-pulse space-y-4">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-16 bg-muted rounded"></div>
          ))}
        </div>
      );
    }
    
    // If no sessions at all
    if (!coachSessions || coachSessions.length === 0) {
      return (
        <Card>
          <CardContent className="p-6">
            <div className="text-center">
              <p className="text-muted-foreground mb-4">No coaching sessions found</p>
              <Button variant="outline" asChild>
                <Link to="/coaching">Schedule a Session</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      );
    }
    
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-semibold">Coaching Sessions</h2>
          <Tabs value={sessionView} onValueChange={setSessionView} className="w-auto">
            <TabsList className="grid grid-cols-3 h-8">
              <TabsTrigger value="upcoming" className="text-xs">Upcoming</TabsTrigger>
              <TabsTrigger value="past" className="text-xs">Past</TabsTrigger>
              <TabsTrigger value="all" className="text-xs">All</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
        
        {/* Upcoming Sessions View */}
        {sessionView === 'upcoming' && (
          <>
            {upcomingSessions && upcomingSessions.length > 0 ? (
              <div>
                {renderSessionSection("Today", todaySessions, true)}
                {renderSessionSection("Tomorrow", tomorrowSessions, false)}
                {renderSessionSection("This Week", thisWeekSessions, false)}
                {renderSessionSection("Later", laterSessions, false)}
                
                {upcomingSessions.length === 0 && (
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
          </>
        )}
        
        {/* Past Sessions View */}
        {sessionView === 'past' && (
          <>
            {pastSessions && pastSessions.length > 0 ? (
              <div>
                <div className="flex justify-between items-center">
                  <Select defaultValue="recent" onValueChange={(value) => console.log(value)}>
                    <SelectTrigger className="w-[180px]">
                      <SelectValue placeholder="Filter by time" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="recent">Recent (Last Week)</SelectItem>
                      <SelectItem value="last_month">Last Month</SelectItem>
                      <SelectItem value="all_past">All Past Sessions</SelectItem>
                    </SelectContent>
                  </Select>
                  
                  <Select defaultValue="all_statuses" onValueChange={(value) => console.log(value)}>
                    <SelectTrigger className="w-[180px]">
                      <SelectValue placeholder="Filter by status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all_statuses">All Statuses</SelectItem>
                      <SelectItem value="completed">Completed</SelectItem>
                      <SelectItem value="cancelled">Cancelled</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                {renderSessionSection("Last Week", recentSessions)}
                {renderSessionSection("Last Month", olderSessions)}
                {renderSessionSection("Older", archivedSessions)}
              </div>
            ) : (
              <Card>
                <CardContent className="p-6">
                  <div className="text-center">
                    <p className="text-muted-foreground">No past sessions found</p>
                  </div>
                </CardContent>
              </Card>
            )}
          </>
        )}
        
        {/* All Sessions View */}
        {sessionView === 'all' && (
          <>
            <div className="flex justify-between items-center">
              <Select defaultValue="all" onValueChange={(value) => console.log(value)}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Sessions</SelectItem>
                  <SelectItem value="scheduled">Scheduled</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
              
              <Input placeholder="Search by topic or name" className="max-w-xs" />
            </div>
            
            <div className="space-y-6">
              {coachSessions.length > 0 ? (
                <div className="space-y-4">
                  {coachSessions
                    .sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime())
                    .map(session => renderSessionCard(session, new Date(session.scheduledAt) >= new Date()))}
                </div>
              ) : (
                <Card>
                  <CardContent className="p-6">
                    <div className="text-center">
                      <p className="text-muted-foreground">No sessions found</p>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </>
        )}
      </div>
    );
  };

  // Notes tab component
  const NotesTab = () => {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-semibold">Session Notes & Action Items</h2>
        </div>
        
        {notesLoading ? (
          <div className="animate-pulse space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-16 bg-muted rounded"></div>
            ))}
          </div>
        ) : sessionNotes && sessionNotes.length > 0 ? (
          <Tabs defaultValue="all" className="w-full">
            <TabsList className="grid grid-cols-3 mb-4">
              <TabsTrigger value="all">All Notes</TabsTrigger>
              <TabsTrigger value="actions">Action Items</TabsTrigger>
              <TabsTrigger value="key_points">Key Points</TabsTrigger>
            </TabsList>
            
            <TabsContent value="all" className="space-y-4">
              {sessionNotes.map((note) => (
                <Card key={note.id} className={`overflow-hidden ${note.noteType === 'action_item' || note.isAction ? 'border-l-4 border-primary' : ''}`}>
                  <CardHeader className="p-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          {note.session && (
                            <Badge variant="outline" className="font-normal">
                              {note.session.topic || `Session ${note.sessionId}`}
                            </Badge>
                          )}
                          {note.noteType === 'action_item' || note.isAction ? (
                            <Badge>Action Item</Badge>
                          ) : note.noteType === 'key_point' ? (
                            <Badge variant="secondary">Key Point</Badge>
                          ) : (
                            <Badge variant="outline">Note</Badge>
                          )}
                        </div>
                        <CardTitle className="text-base font-medium">
                          {note.content.length > 100 ? note.content.substring(0, 100) + '...' : note.content}
                        </CardTitle>
                        <CardDescription className="flex items-center gap-1 mt-1 text-xs">
                          {note.session && note.session.scheduledAt && formatDate(note.session.scheduledAt)}
                        </CardDescription>
                      </div>
                      {(note.noteType === 'action_item' || note.isAction) && (
                        <Checkbox 
                          id={`action-${note.id}`}
                          checked={note.actionCompleted || false}
                          onCheckedChange={(checked) => 
                            toggleActionCompleteMutation.mutate({ 
                              id: note.id, 
                              completed: checked === true 
                            })
                          }
                          disabled={toggleActionCompleteMutation.isPending}
                        />
                      )}
                    </div>
                  </CardHeader>
                </Card>
              ))}
            </TabsContent>
            
            <TabsContent value="actions" className="space-y-4">
              {sessionNotes.filter(note => note.noteType === 'action_item' || note.isAction).length > 0 ? (
                sessionNotes
                  .filter(note => note.noteType === 'action_item' || note.isAction)
                  .map((note) => (
                    <Card key={note.id} className="overflow-hidden border-l-4 border-primary">
                      <CardHeader className="p-4">
                        <div className="flex justify-between items-start">
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              {note.session && (
                                <Badge variant="outline" className="font-normal">
                                  {note.session.topic || `Session ${note.sessionId}`}
                                </Badge>
                              )}
                              <Badge>Action Item</Badge>
                            </div>
                            <CardTitle className="text-base font-medium">{note.content}</CardTitle>
                            <CardDescription className="flex items-center gap-1 mt-1 text-xs">
                              {note.session && note.session.scheduledAt && formatDate(note.session.scheduledAt)}
                              {note.actionDueDate && (
                                <span className="ml-2 text-destructive">Due: {new Date(note.actionDueDate).toLocaleDateString()}</span>
                              )}
                            </CardDescription>
                          </div>
                          <Checkbox 
                            id={`action-${note.id}`} 
                            checked={note.actionCompleted || false}
                            onCheckedChange={(checked) => 
                              toggleActionCompleteMutation.mutate({ 
                                id: note.id, 
                                completed: checked === true 
                              })
                            }
                            disabled={toggleActionCompleteMutation.isPending}
                          />
                        </div>
                      </CardHeader>
                    </Card>
                  ))
              ) : (
                <Card>
                  <CardContent className="p-6">
                    <div className="text-center">
                      <p className="text-muted-foreground">No action items found</p>
                    </div>
                  </CardContent>
                </Card>
              )}
            </TabsContent>
            
            <TabsContent value="key_points" className="space-y-4">
              {sessionNotes.filter(note => note.noteType === 'key_point').length > 0 ? (
                sessionNotes
                  .filter(note => note.noteType === 'key_point')
                  .map((note) => (
                    <Card key={note.id} className="overflow-hidden">
                      <CardHeader className="p-4">
                        <div className="flex items-center gap-2 mb-1">
                          {note.session && (
                            <Badge variant="outline" className="font-normal">
                              {note.session.topic || `Session ${note.sessionId}`}
                            </Badge>
                          )}
                          <Badge variant="secondary">Key Point</Badge>
                        </div>
                        <CardTitle className="text-base font-medium">{note.content}</CardTitle>
                        <CardDescription className="flex items-center gap-1 mt-1 text-xs">
                          {note.session && note.session.scheduledAt && formatDate(note.session.scheduledAt)}
                        </CardDescription>
                      </CardHeader>
                    </Card>
                  ))
              ) : (
                <Card>
                  <CardContent className="p-6">
                    <div className="text-center">
                      <p className="text-muted-foreground">No key points found</p>
                    </div>
                  </CardContent>
                </Card>
              )}
            </TabsContent>
          </Tabs>
        ) : (
          <Card>
            <CardContent className="p-6">
              <div className="text-center">
                <p className="text-muted-foreground mb-4">No session notes found</p>
                <Button variant="outline" asChild>
                  <Link to="/coaching-sessions">Go to Sessions</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    );
  };

  // Availability tab component
  const AvailabilityTab = () => {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-semibold">Manage Availability</h2>
        </div>
        
        <Tabs defaultValue="general" className="w-full">
          <TabsList className="grid grid-cols-2 mb-4">
            <TabsTrigger value="general">General Settings</TabsTrigger>
            <TabsTrigger value="specific">Specific Time Slots</TabsTrigger>
          </TabsList>
          
          <TabsContent value="general" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>General Availability Settings</CardTitle>
                <CardDescription>Set your general working hours and timezone</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="timezone">Timezone</Label>
                  <Select value={timezone} onValueChange={setTimezone}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a timezone" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="UTC">UTC</SelectItem>
                      <SelectItem value="America/New_York">Eastern Time (ET)</SelectItem>
                      <SelectItem value="America/Chicago">Central Time (CT)</SelectItem>
                      <SelectItem value="America/Denver">Mountain Time (MT)</SelectItem>
                      <SelectItem value="America/Los_Angeles">Pacific Time (PT)</SelectItem>
                      <SelectItem value="Europe/London">London (GMT)</SelectItem>
                      <SelectItem value="Europe/Paris">Central European Time (CET)</SelectItem>
                      <SelectItem value="Asia/Tokyo">Japan (JST)</SelectItem>
                      <SelectItem value="Asia/Shanghai">China (CST)</SelectItem>
                      <SelectItem value="Asia/Kolkata">India (IST)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label htmlFor="generalAvailability">General Availability Description</Label>
                  <Textarea 
                    id="generalAvailability" 
                    placeholder="E.g. Available Monday-Friday, 9 AM - 5 PM" 
                    value={generalAvailability}
                    onChange={(e) => setGeneralAvailability(e.target.value)}
                    className="min-h-[100px]"
                  />
                </div>
                
                <Button onClick={handleUpdateGeneralAvailability}>
                  Save General Availability
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Recurring Availability</CardTitle>
                <CardDescription>Set specific recurring days and times when you're available for coaching</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {coachProfile?.availability?.recurringAvailability && coachProfile.availability.recurringAvailability.length > 0 ? (
                  <div className="space-y-4">
                    {coachProfile.availability.recurringAvailability.map((recur, index) => (
                      <div key={index} className="flex justify-between items-center p-3 border rounded-md">
                        <div>
                          <p className="font-medium">{recur.day}</p>
                          <div className="text-sm text-muted-foreground">
                            {recur.slots.map((slot, slotIndex) => (
                              <span key={slotIndex}>
                                {slot.startTime} - {slot.endTime}
                                {slotIndex < recur.slots.length - 1 ? ', ' : ''}
                              </span>
                            ))}
                          </div>
                          <div className="text-xs mt-1">
                            {recur.repeatWeekly ? "Repeats weekly" : "One-time only"}
                          </div>
                        </div>
                        <Button variant="outline" size="sm">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center p-4 border border-dashed rounded-md">
                    <p className="text-muted-foreground">No recurring availability set up yet</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="specific" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Add Specific Time Slot</CardTitle>
                <CardDescription>Add a specific date and time when you're available for coaching</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="date">Date</Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          className="w-full justify-start text-left font-normal"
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
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="startTime">Start Time</Label>
                      <Select value={startTime} onValueChange={setStartTime}>
                        <SelectTrigger>
                          <SelectValue placeholder="Start time" />
                        </SelectTrigger>
                        <SelectContent>
                          {Array.from({length: 24}, (_, i) => {
                            const hour = i.toString().padStart(2, '0');
                            return (
                              <React.Fragment key={hour}>
                                <SelectItem value={`${hour}:00`}>{`${hour}:00`}</SelectItem>
                                <SelectItem value={`${hour}:30`}>{`${hour}:30`}</SelectItem>
                              </React.Fragment>
                            );
                          })}
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="endTime">End Time</Label>
                      <Select value={endTime} onValueChange={setEndTime}>
                        <SelectTrigger>
                          <SelectValue placeholder="End time" />
                        </SelectTrigger>
                        <SelectContent>
                          {Array.from({length: 24}, (_, i) => {
                            const hour = i.toString().padStart(2, '0');
                            return (
                              <React.Fragment key={hour}>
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
                  disabled={!selectedDate || addAvailabilityMutation.isPending}
                  className="w-full mt-4"
                >
                  {addAvailabilityMutation.isPending ? (
                    <>
                      <span className="animate-spin mr-2">⟳</span>
                      Adding...
                    </>
                  ) : (
                    "Add Availability Slot"
                  )}
                </Button>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Your Availability Slots</CardTitle>
                <CardDescription>Manage your specific availability time slots</CardDescription>
              </CardHeader>
              <CardContent>
                {coachProfile?.availability?.availabilitySlots && coachProfile.availability.availabilitySlots.length > 0 ? (
                  <div className="space-y-4">
                    {coachProfile.availability.availabilitySlots
                      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
                      .map((slot, index) => (
                        <div 
                          key={index} 
                          className={`flex justify-between items-center p-3 border rounded-md ${
                            slot.status === 'booked' ? 'bg-muted' : ''
                          }`}
                        >
                          <div>
                            <p className="font-medium">
                              {new Date(slot.date).toLocaleDateString()}
                            </p>
                            <div className="text-sm text-muted-foreground">
                              {slot.startTime} - {slot.endTime}
                            </div>
                            <Badge variant={slot.status === 'available' ? 'outline' : 'secondary'}>
                              {slot.status}
                            </Badge>
                          </div>
                          {slot.status === 'available' && (
                            <Button variant="outline" size="sm">
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      ))}
                  </div>
                ) : (
                  <div className="text-center p-4 border border-dashed rounded-md">
                    <p className="text-muted-foreground">No availability slots added yet</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    );
  };

  // Render based on active tab
  const renderActiveTabContent = () => {
    switch (activeTab) {
      case 'profile':
        return (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-semibold">My Profile</h2>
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
          </div>
        );
      case 'sessions':
        return <SessionsTab />;
      case 'notes':
        return <NotesTab />;
      case 'availability':
        return <AvailabilityTab />;
      default:
        // Dashboard is the default view
        return (
          <div className="space-y-8">
            <section>
              <h2 className="text-2xl font-semibold mb-4">Overview</h2>
              <DashboardSummary />
            </section>
            
            <section>
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-2xl font-semibold">Upcoming Sessions</h2>
                <Button variant="outline" size="sm" onClick={() => setActiveTab('sessions')}>
                  View All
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
        );
    }
  };

  return (
    <DashboardLayout navSections={coachNavSections}>
      <div className="container py-6 px-4 max-w-6xl">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold">
            {activeTab === 'dashboard' && 'Coach Dashboard'}
            {activeTab === 'profile' && 'My Profile'}
            {activeTab === 'sessions' && 'Coaching Sessions'}
            {activeTab === 'notes' && 'Session Notes & Actions'}
            {activeTab === 'availability' && 'Manage Availability'}
          </h1>
        </div>
        
        {/* Main content area */}
        <div>
          {renderActiveTabContent()}
        </div>
      </div>
    </DashboardLayout>
  );
}