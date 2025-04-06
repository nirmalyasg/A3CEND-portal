import React, { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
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
  Trash2,
  Eye,
  Video,
  Search,
  SearchX,
  History,
  X,
  PenLine as NotebookPen,
  FileText,
  FileCheck,
  Check,
  Circle as CircleDashed,
  CheckCircle as CheckCircle2,
  AlertTriangle,
  Link as LinkIcon,
  ExternalLink
} from 'lucide-react';
import DashboardLayout from '@/components/layout/dashboard-layout';
import { cn } from '@/lib/utils';
import { Separator } from "@/components/ui/separator";
import CourseBrowser from "@/components/CourseBrowser";
import { getEmbedUrl, isVideoUrl } from "@/lib/video-utils";
import { FilePlus, Loader2 } from 'lucide-react';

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

interface CourseResource {
  id: number;
  title: string;
  url: string;
  courseId: number;
  courseName: string;
}

interface SessionNote {
  id: number;
  sessionId: number;
  authorId: number;
  content: string;
  noteType?: 'note' | 'action_item' | 'feedback' | 'goal' | 'progress' | 'action_plan' | 'review';
  progressStage?: string;
  timestamp: string;
  isPrivate: boolean;
  isAction?: boolean;
  actionDueDate?: string;
  resourceLink?: string;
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
  createdAt?: string;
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
      // "All Sessions" link removed
    ]
  },
  {
    id: "notes",
    label: "Notes & Actions",
    icon: ClipboardListIcon,
    items: [
      { to: "#", onClick: () => setTabFn('notes'), label: "Session Notes", icon: ClipboardListIcon },
      // "All Notes & Actions" link removed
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
    window.location.href = "/auth";
    return null;
  }

  // Handle coach access redirection
  if (!isLoading && user && user?.userType !== 'coach' && !user?.isAdmin) {
    window.location.href = "/";
    return null;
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
        description: "Please provide a date and time range",
        variant: "destructive"
      });
      return;
    }

    // Format the date as YYYY-MM-DD
    const formattedDate = format(selectedDate, 'yyyy-MM-dd');
    
    // Create a new availability slot
    const newSlot: AvailabilitySlot = {
      date: formattedDate,
      startTime,
      endTime,
      status: 'available'
    };
    
    // Update the coach's availability
    const currentSlots = coachProfile?.availability?.availabilitySlots || [];
    addAvailabilityMutation.mutate({
      availability: {
        ...coachProfile?.availability,
        availabilitySlots: [...currentSlots, newSlot]
      }
    });
  };

  // Handle updating general availability
  const handleUpdateGeneralAvailability = () => {
    if (!coachProfile) return;
    
    addAvailabilityMutation.mutate({
      availability: {
        ...coachProfile.availability,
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
            {/* View All Sessions button removed */}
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
          {/* "View All Notes & Actions" button removed */}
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

      <div className="flex-1 space-y-4">
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="dueDate">Due Date</Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          className="w-full justify-start text-left font-normal"
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {editedDueDate ? (
                            format(editedDueDate, "PPP")
                          ) : (
                            <span>Pick a date</span>
                          )}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0">
                        <Calendar
                          mode="single"
                          selected={editedDueDate}
                          onSelect={setEditedDueDate}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="resourceLink">Resource Link (Optional)</Label>
                    <Input 
                      id="resourceLink"
                      placeholder="https://example.com/resource"
                      value={selectedResource}
                      onChange={(e) => setSelectedResource(e.target.value)}
                    />
                  </div>
                  
                  <div className="flex justify-end space-x-2 pt-4">
                    <Button 
                      variant="outline" 
                      onClick={() => {
                        setIsEditingAction(false);
                        // Reset to original values
                        if (selectedAction) {
                          setEditedContent(selectedAction.content);
                          setEditedDueDate(selectedAction.actionDueDate ? new Date(selectedAction.actionDueDate) : undefined);
                          setSelectedResource(selectedAction.resourceLink || "");
                        }
                      }}
                    >
                      Cancel
                    </Button>
                    <Button onClick={handleUpdateAction}>
                      Save Changes
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="flex items-start">
                    <Avatar className="h-10 w-10 mr-3">
                      <AvatarImage src={selectedAction.author?.profileImage || undefined} />
                      <AvatarFallback>{getInitials(selectedAction.author?.displayName || 'User')}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <div className="font-medium mb-1">{selectedAction.author?.displayName || 'User'}</div>
                      <div className="text-sm text-muted-foreground">
                        {new Date(selectedAction.timestamp).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                          hour: 'numeric',
                          minute: 'numeric',
                          hour12: true
                        })}
                      </div>
                    </div>
                    
                    <Badge variant="outline" className={
                      selectedAction.actionCompleted 
                        ? "bg-green-50 text-green-700 border-green-200"
                        : "bg-blue-50 text-blue-700 border-blue-200"
                    }>
                      {selectedAction.actionCompleted ? 'Completed' : 'Action Item'}
                    </Badge>
                  </div>
                  
                  <Separator />
                  
                  <div className="space-y-2">
                    <h3 className="text-sm font-semibold text-muted-foreground">Description</h3>
                    <p className="text-base whitespace-pre-wrap">{selectedAction.content}</p>
                  </div>
                  
                  {selectedAction.actionDueDate && (
                    <div className="flex items-center space-x-2">
                      <CalendarIcon className="h-4 w-4 text-muted-foreground" />
                      <span className={
                        isDateSoon(new Date(selectedAction.actionDueDate)) 
                          ? "text-red-700 font-medium" 
                          : "text-amber-700"
                      }>
                        Due: {new Date(selectedAction.actionDueDate).toLocaleDateString()}
                      </span>
                    </div>
                  )}
                  
                  {selectedAction.resourceLink && (
                    <div className="space-y-2">
                      <h3 className="text-sm font-semibold text-muted-foreground">Resource</h3>
                      <div className="flex items-center p-3 bg-muted rounded-md text-blue-600">
                        <LinkIcon className="h-4 w-4 mr-2" />
                        <a href={selectedAction.resourceLink} target="_blank" rel="noopener noreferrer" className="text-sm hover:underline truncate">
                          {selectedAction.resourceLink}
                        </a>
                      </div>
                    </div>
                  )}
                  
                  {isCoach && (
                    <>
                      <Separator />
                      
                      <div className="space-y-3">
                        <h3 className="text-sm font-semibold text-muted-foreground">Add Course Resource</h3>
                        <Tabs defaultValue="link">
                          <TabsList className="grid grid-cols-2 mb-4">
                            <TabsTrigger value="link">Link Resource</TabsTrigger>
                            <TabsTrigger value="browse">Browse Courses</TabsTrigger>
                          </TabsList>
                          <TabsContent value="link" className="space-y-4">
                            <div className="space-y-2">
                              <Input 
                                placeholder="Enter resource URL"
                                value={selectedResource}
                                onChange={(e) => setSelectedResource(e.target.value)}
                              />
                              <Button 
                                className="w-full"
                                disabled={!selectedResource}
                                onClick={handleUpdateAction}
                              >
                                Add Resource
                              </Button>
                            </div>
                          </TabsContent>
                          <TabsContent value="browse">
                            <CourseBrowser 
                              onSelectResource={(resource: CourseResource) => {
                                setSelectedResource(resource.url);
                                toast({
                                  title: "Resource selected",
                                  description: `Added ${resource.title} from ${resource.courseName}`,
                                });
                                // Update action with the new resource
                                updateActionMutation.mutate({
                                  id: selectedAction.id,
                                  resourceLink: resource.url
                                });
                              }}
                            />
                          </TabsContent>
                        </Tabs>
                      </div>
                    </>
                  )}
                  
                  <div className="flex justify-between pt-4">
                    {isCoach && (
                      <Button 
                        variant="outline" 
                        onClick={() => setIsEditingAction(true)}
                      >
                        <PencilIcon className="h-4 w-4 mr-2" />
                        Edit Action
                      </Button>
                    )}
                    
                    {!isCoach && !selectedAction.actionCompleted && (
                      <Button 
                        variant="default" 
                        onClick={() => handleToggleComplete(selectedAction.id, false)}
                      >
                        <Check className="h-4 w-4 mr-2" />
                        Mark as Completed
                      </Button>
                    )}
                    
                    {!isCoach && selectedAction.actionCompleted && (
                      <Button 
                        variant="outline" 
                        onClick={() => handleToggleComplete(selectedAction.id, true)}
                      >
                        <CircleDashed className="h-4 w-4 mr-2" />
                        Mark as Incomplete
                      </Button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </SheetContent>
        </Sheet>
      )}
    );
  };

  // Sessions tab component
  const SessionsTab = () => {
    // State for filtering sessions
    const [sessionView, setSessionView] = useState("upcoming");
    const [statusFilter, setStatusFilter] = useState("all_statuses");
    const [timeFilter, setTimeFilter] = useState("recent");
    const [searchTerm, setSearchTerm] = useState("");
    
    // Session card renderer for consistent UI
    const renderSessionCard = (session: CoachSession, showJoin: boolean = false) => {
      const sessionDate = new Date(session.scheduledAt);
      const now = new Date();
      const isToday = sessionDate.toDateString() === now.toDateString();
      const canJoin = isToday && showJoin;
      
      // Check if session is upcoming (scheduled for future)
      const isUpcoming = sessionDate >= now;
      
      // Status badge styling
      const getStatusBadge = () => {
        switch(session.status) {
          case 'scheduled':
            return <Badge className="bg-primary text-primary-foreground">Scheduled</Badge>;
          case 'completed':
            return <Badge variant="outline" className="bg-green-100 text-green-800 border-green-300">Completed</Badge>;
          case 'cancelled':
            return <Badge variant="outline" className="bg-red-100 text-red-800 border-red-300">Cancelled</Badge>;
          case 'rescheduled':
            return <Badge variant="outline" className="bg-yellow-100 text-yellow-800 border-yellow-300">Rescheduled</Badge>;
          default:
            return <Badge variant="outline">{session.status}</Badge>;
        }
      };
      
      // Format time from session.scheduledAt
      const formatTime = (dateStr: string) => {
        const date = new Date(dateStr);
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      };
      
      return (
        <div className="bg-white rounded-md border border-border overflow-hidden shadow-sm hover:shadow transition-all duration-200 mb-4">
          <div className={`${isUpcoming ? 'border-l-4 border-primary' : 'border-l-4 border-muted'}`}>
            <div className="p-4">
              <div className="flex justify-between items-start gap-4">
                <div className="flex-1">
                  <h3 className="font-medium text-lg mb-1">{session.topic}</h3>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
                    <Clock className="h-3.5 w-3.5" />
                    <span className="font-medium text-foreground">{formatDate(session.scheduledAt)}</span>
                    <span>at {formatTime(session.scheduledAt)}</span>
                    <span className="text-muted-foreground">({session.duration} min)</span>
                  </div>
                </div>
                <div>
                  {getStatusBadge()}
                </div>
              </div>
              
              <div className="flex justify-end gap-2 mt-3">
                <Button variant="outline" size="sm" asChild className="h-8 px-3 py-1 text-xs">
                  <Link to={`/coaching-sessions/${session.id}`}>
                    <span className="flex items-center gap-1">
                      <Eye className="h-3.5 w-3.5" />
                      View Details
                    </span>
                  </Link>
                </Button>
                {canJoin && (
                  <Button size="sm" asChild className="h-8 px-3 py-1 text-xs bg-primary hover:bg-primary/90">
                    <Link to={`/coaching-sessions/${session.id}`}>
                      <span className="flex items-center gap-1">
                        <Video className="h-3.5 w-3.5" />
                        Join Session
                      </span>
                    </Link>
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      );
    };
    
    // Render section with title and sessions list
    const renderSessionSection = (title: string, sessions: CoachSession[] | undefined, showJoin: boolean = false) => {
      if (!sessions || sessions.length === 0) return null;
      
      // Filter sessions by search term if there is one
      const filteredSessions = searchTerm 
        ? sessions.filter(session => session.topic.toLowerCase().includes(searchTerm.toLowerCase()))
        : sessions;
        
      if (filteredSessions.length === 0) return null;
      
      return (
        <div className="mb-8">
          <div className="flex justify-between items-center mb-3">
            <div className="flex items-center gap-2">
              <h3 className="text-lg font-medium">{title}</h3>
              <Badge variant="outline" className="rounded-full px-2 py-0.5 text-xs font-normal">
                {filteredSessions.length}
              </Badge>
            </div>
          </div>
          <div>
            {filteredSessions.map((session) => renderSessionCard(session, showJoin))}
          </div>
        </div>
      );
    };
    
    // If loading
    if (sessionsLoading) {
      return (
        <div className="space-y-4">
          {[1, 2, 3].map(i => (
            <div key={i} className="p-4 border rounded-md animate-pulse">
              <div className="h-5 bg-muted rounded w-1/3 mb-4"></div>
              <div className="h-4 bg-muted rounded w-1/2 mb-2"></div>
              <div className="h-4 bg-muted rounded w-1/4"></div>
              <div className="flex justify-end mt-4">
                <div className="h-8 bg-muted rounded w-24"></div>
              </div>
            </div>
          ))}
        </div>
      );
    }
    
    // Filter sessions based on search term and other filters
    const filterSessions = (sessions: CoachSession[] | undefined) => {
      if (!sessions) return [];
      
      let filtered = sessions;
      
      // Apply search filter
      if (searchTerm) {
        filtered = filtered.filter(session => 
          session.topic.toLowerCase().includes(searchTerm.toLowerCase())
        );
      }
      
      // Apply status filter for all and past views
      if (statusFilter !== "all_statuses" && (sessionView === "past" || sessionView === "all")) {
        filtered = filtered.filter(session => session.status === statusFilter);
      }
      
      return filtered;
    };
    
    // If no sessions at all
    if (!coachSessions || coachSessions.length === 0) {
      return (
        <div className="bg-white rounded-lg border p-8 text-center">
          <div className="flex flex-col items-center justify-center max-w-md mx-auto">
            <CalendarClock className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-xl font-medium mb-2">No coaching sessions found</h3>
            <p className="text-muted-foreground mb-6">You don't have any coaching sessions yet. Get started by scheduling your first session.</p>
            <Button asChild>
              <Link to="/coaching">Schedule a Session</Link>
            </Button>
          </div>
        </div>
      );
    }
    
    return (
      <div className="space-y-6">
        {/* Header with title and tabs */}
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
          <h2 className="text-2xl font-semibold">Coaching Sessions</h2>
          <Tabs value={sessionView} onValueChange={setSessionView} className="w-auto">
            <TabsList className="grid grid-cols-3">
              <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
              <TabsTrigger value="past">Past</TabsTrigger>
              <TabsTrigger value="all">All</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
        
        {/* Search bar for all views */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Search sessions by topic..." 
            className="pl-10 w-full md:max-w-sm"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        
        {/* Upcoming Sessions View */}
        {sessionView === 'upcoming' && (
          <>
            {filterSessions(upcomingSessions).length > 0 ? (
              <div>
                {renderSessionSection("Today", filterSessions(todaySessions), true)}
                {renderSessionSection("Tomorrow", filterSessions(tomorrowSessions), false)}
                {renderSessionSection("This Week", filterSessions(thisWeekSessions), false)}
                {renderSessionSection("Later", filterSessions(laterSessions), false)}
                
                {filterSessions(upcomingSessions).length === 0 && searchTerm && (
                  <div className="text-center p-8 border rounded-md bg-white">
                    <SearchX className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
                    <h3 className="text-lg font-medium mb-1">No matching sessions</h3>
                    <p className="text-muted-foreground mb-4">No sessions found matching "{searchTerm}"</p>
                    <Button variant="outline" onClick={() => setSearchTerm("")}>
                      Clear Search
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center p-8 border rounded-md bg-white">
                <CalendarClock className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
                <h3 className="text-lg font-medium mb-1">No upcoming sessions</h3>
                <p className="text-muted-foreground mb-4">You don't have any upcoming coaching sessions scheduled.</p>
                <Button asChild>
                  <Link to="/coaching">Schedule a Session</Link>
                </Button>
              </div>
            )}
          </>
        )}
        
        {/* Past Sessions View */}
        {sessionView === 'past' && (
          <>
            <div className="flex flex-col sm:flex-row gap-4 sm:items-center sm:justify-between">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full sm:w-[180px]">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all_statuses">All Statuses</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                  <SelectItem value="scheduled">Scheduled</SelectItem>
                </SelectContent>
              </Select>
              
              <Select value={timeFilter} onValueChange={setTimeFilter}>
                <SelectTrigger className="w-full sm:w-[180px]">
                  <SelectValue placeholder="Filter by time" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="recent">Last Week</SelectItem>
                  <SelectItem value="last_month">Last Month</SelectItem>
                  <SelectItem value="all_past">All Past Sessions</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            {filterSessions(pastSessions).length > 0 ? (
              <div className="mt-6">
                {timeFilter === 'recent' && renderSessionSection("Last Week", filterSessions(recentSessions))}
                {timeFilter === 'last_month' && renderSessionSection("Last Month", filterSessions(olderSessions))}
                {timeFilter === 'all_past' && renderSessionSection("All Past Sessions", filterSessions(pastSessions))}
                
                {filterSessions(pastSessions).length === 0 && (
                  <div className="text-center p-8 border rounded-md bg-white">
                    <SearchX className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
                    <h3 className="text-lg font-medium mb-1">No matching sessions</h3>
                    <p className="text-muted-foreground mb-4">
                      {searchTerm 
                        ? `No sessions found matching "${searchTerm}"`
                        : "No sessions found with the selected filters"}
                    </p>
                    <Button variant="outline" onClick={() => {
                      setSearchTerm("");
                      setStatusFilter("all_statuses");
                    }}>
                      Clear Filters
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center p-8 border rounded-md bg-white mt-6">
                <History className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
                <h3 className="text-lg font-medium mb-1">No past sessions</h3>
                <p className="text-muted-foreground mb-4">You don't have any past coaching sessions.</p>
                <Button asChild>
                  <Link to="/coaching">Schedule Your First Session</Link>
                </Button>
              </div>
            )}
          </>
        )}
        
        {/* All Sessions View */}
        {sessionView === 'all' && (
          <>
            <div className="flex flex-col sm:flex-row gap-4 sm:items-center sm:justify-between">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full sm:w-[180px]">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all_statuses">All Statuses</SelectItem>
                  <SelectItem value="scheduled">Scheduled</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
              
              <Button 
                variant="outline" 
                size="sm" 
                className={cn(
                  "flex items-center gap-1",
                  !(searchTerm || statusFilter !== "all_statuses") && "invisible"
                )}
                onClick={() => {
                  setSearchTerm("");
                  setStatusFilter("all_statuses");
                }}
              >
                <X className="h-3.5 w-3.5" />
                Clear Filters
              </Button>
            </div>
            
            <div className="mt-6">
              {filterSessions(coachSessions).length > 0 ? (
                <div>
                  {filterSessions(coachSessions)
                    .sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime())
                    .map(session => renderSessionCard(session, new Date(session.scheduledAt) >= new Date()))}
                </div>
              ) : (
                <div className="text-center p-8 border rounded-md bg-white">
                  <SearchX className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
                  <h3 className="text-lg font-medium mb-1">No matching sessions</h3>
                  <p className="text-muted-foreground mb-4">
                    {searchTerm 
                      ? `No sessions found matching "${searchTerm}"`
                      : "No sessions found with the selected filters"}
                  </p>
                  <Button variant="outline" onClick={() => {
                    setSearchTerm("");
                    setStatusFilter("all_statuses");
                  }}>
                    Clear Filters
                  </Button>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    );
  };

  // Notes tab component - redirects to the notes-and-actions page for consistency
  const NotesTab = () => {
    // State for tabs
    const [activeTab, setActiveTab] = useState("all-notes");
    const [selectedAction, setSelectedAction] = useState<SessionNote | null>(null);
    const [isEditingAction, setIsEditingAction] = useState(false);
    const [selectedResource, setSelectedResource] = useState("");
    const [editedContent, setEditedContent] = useState("");
    const [editedDueDate, setEditedDueDate] = useState<Date | undefined>(undefined);
    const [showAddContentForm, setShowAddContentForm] = useState(false);
    const [additionalContent, setAdditionalContent] = useState("");
    const { toast } = useToast();
    const queryClient = useQueryClient();
    const navigate = useNavigate();
    const isCoach = user?.userType === 'coach' || user?.isAdmin;
    
    // Helper function to determine if a date is within 7 days
    const isDateSoon = (date: Date): boolean => {
      const today = new Date();
      const nextWeek = new Date(today);
      nextWeek.setDate(today.getDate() + 7);
      return date > today && date < nextWeek;
    };
    
    // Helper function to get initials from a name
    const getInitials = (name: string): string => {
      return name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase();
    };
    
    // Get notes from the API response
    const allNotes = sessionNotes || [];
    
    // Filter and sort actions by completion status and due date
    const actionItems = allNotes
      .filter(note => note.noteType === 'action_item' || note.isAction)
      .sort((a, b) => {
        // First sort by completion status
        if ((a.actionCompleted || false) !== (b.actionCompleted || false)) {
          return (a.actionCompleted || false) ? 1 : -1; // Incomplete items first
        }
        
        // For incomplete items, prioritize those with due dates
        if (!(a.actionCompleted || false) && !(b.actionCompleted || false)) {
          // If both have due dates, sort by closest due date first
          if (a.actionDueDate && b.actionDueDate) {
            return new Date(a.actionDueDate).getTime() - new Date(b.actionDueDate).getTime();
          }
          
          // If only one has a due date, prioritize it
          if (a.actionDueDate && !b.actionDueDate) return -1; // a comes first
          if (!a.actionDueDate && b.actionDueDate) return 1;  // b comes first
        }
        
        // For completed items or items without due dates, sort by timestamp (most recent first)
        return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
      });
    
    // Filter incomplete action items and sort by due date (most urgent first)
    const pendingActions = actionItems
      .filter(note => !(note.actionCompleted || false))
      .sort((a, b) => {
        // If both items have due dates, sort by due date (most urgent first)
        if (a.actionDueDate && b.actionDueDate) {
          return new Date(a.actionDueDate).getTime() - new Date(b.actionDueDate).getTime();
        }
        
        // If only one has a due date, prioritize it
        if (a.actionDueDate && !b.actionDueDate) return -1; // a comes first
        if (!a.actionDueDate && b.actionDueDate) return 1;  // b comes first
        
        // If neither has a due date, sort by timestamp (most recent first)
        return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
      });
      
    // Filter completed action items
    const completedActions = actionItems.filter(note => note.actionCompleted || false);
    
    // Filter non-action notes
    const regularNotes = allNotes
      .filter(note => !(note.noteType === 'action_item' || note.isAction))
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    
    // Filter upcoming sessions
    const upcomingSessions = coachSessions 
      ? coachSessions
          .filter(session => new Date(session.scheduledAt) > new Date() && session.status !== 'cancelled')
          .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime())
      : [];
    
    // Handle toggle completion
    const handleToggleComplete = (id: number, currentStatus: boolean) => {
      toggleActionCompleteMutation.mutate({ 
        id, 
        completed: !currentStatus 
      });
    };

    // For action editing
    useEffect(() => {
      if (selectedAction) {
        setEditedContent(selectedAction.content);
        setEditedDueDate(selectedAction.actionDueDate ? new Date(selectedAction.actionDueDate) : undefined);
        setSelectedResource(selectedAction.resourceLink || "");
      }
    }, [selectedAction]);

    // Update action item
    const updateActionMutation = useMutation({
      mutationFn: async (updatedAction: Partial<SessionNote>) => {
        const response = await fetch(`/api/notes/${selectedAction?.id}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(updatedAction),
        });
        
        if (!response.ok) {
          throw new Error('Failed to update action item');
        }
        
        return response.json();
      },
      onSuccess: () => {
        // Refetch notes data after successful update
        queryClient.invalidateQueries({ queryKey: ['/api/coach/notes'] });
        toast({
          title: "Action item updated",
          description: "The action has been updated successfully",
        });
        setSelectedAction(null);
        setIsEditingAction(false);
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

    const handleUpdateAction = () => {
      if (!selectedAction) return;
      
      updateActionMutation.mutate({
        id: selectedAction.id,
        content: editedContent,
        actionDueDate: editedDueDate ? format(editedDueDate, 'yyyy-MM-dd') : undefined,
        resourceLink: selectedResource || undefined
      });
    };

    // Get the current date for calendar highlighting
    const today = new Date();
    
    return (
      <div className="space-y-6">
        <div className="flex flex-col gap-2 mb-6">
          <h1 className="text-2xl font-bold tracking-tight">Coaching Notes & Actions</h1>
          <p className="text-muted-foreground">
            View and manage your notes and action items from all coaching sessions
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Main content area */}
          <div className="md:col-span-2">
            <Tabs defaultValue="all-notes" value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="grid grid-cols-3 mb-6">
                <TabsTrigger value="all-notes">Notes</TabsTrigger>
                <TabsTrigger value="action-items">Action Items</TabsTrigger>
                <TabsTrigger value="upcoming">Upcoming Sessions</TabsTrigger>
              </TabsList>
              
              {/* Notes Tab - Non-Action Items Only */}
              <TabsContent value="all-notes" className="space-y-4">
                <h2 className="text-lg font-semibold mb-4">Recent Notes</h2>
                
                {notesLoading ? (
                  <Card>
                    <CardContent className="py-6">
                      <div className="flex items-center justify-center">
                        <div className="animate-pulse flex flex-col gap-4 w-full">
                          <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                          <div className="h-20 bg-gray-200 rounded w-full"></div>
                          <div className="h-20 bg-gray-200 rounded w-full"></div>
                          <div className="h-20 bg-gray-200 rounded w-full"></div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ) : regularNotes.length === 0 ? (
                  <Card>
                    <CardContent className="py-12 text-center">
                      <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                      <h3 className="text-lg font-medium mb-2">No notes found</h3>
                      <p className="text-muted-foreground mb-6">
                        You haven't taken any notes in your coaching sessions yet.
                      </p>
                      <Link to="/coaching/sessions">
                        <Button variant="outline">View Coaching Sessions</Button>
                      </Link>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="space-y-4">
                    {regularNotes.map(note => (
                      <Card key={note.id} className="border-l-4 border-l-gray-200">
                        <CardHeader className="pb-2">
                          <div className="flex justify-between items-start">
                            <div className="flex items-center">
                              <Avatar className="h-8 w-8 mr-2">
                                <AvatarImage src={note.author?.profileImage || undefined} />
                                <AvatarFallback>{getInitials(note.author?.displayName || 'User')}</AvatarFallback>
                              </Avatar>
                              <div>
                                <div className="font-medium">{note.author?.displayName || 'User'}</div>
                                <div className="text-xs text-muted-foreground">
                                  {new Date(note.timestamp).toLocaleDateString('en-US', {
                                    month: 'short',
                                    day: 'numeric',
                                    year: 'numeric',
                                    hour: 'numeric',
                                    minute: 'numeric',
                                    hour12: true
                                  })}
                                </div>
                              </div>
                            </div>
                            <div className="flex gap-2">
                              {note.isPrivate && (
                                <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200">
                                  Private
                                </Badge>
                              )}
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent>
                          <p className="whitespace-pre-wrap">{note.content}</p>
                        </CardContent>
                        <CardFooter className="pt-0 pb-3">
                          <div className="text-xs text-muted-foreground flex items-center">
                            <Link to={`/coaching-sessions/${note.sessionId}`} className="flex items-center hover:underline">
                              <Video className="h-3.5 w-3.5 mr-1" />
                              {note.session?.topic || `Session ${note.sessionId}`}
                            </Link>
                          </div>
                        </CardFooter>
                      </Card>
                    ))}
                  </div>
                )}
              </TabsContent>
              
              {/* Action Items Tab */}
              <TabsContent value="action-items" className="space-y-4">
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-lg font-semibold">Your Action Items</h2>
                  <Badge variant="outline" className="flex items-center gap-1">
                    <CircleDashed className="h-3.5 w-3.5" />
                    <span>{pendingActions.length} pending</span>
                  </Badge>
                </div>
                
                {notesLoading ? (
                  <Card>
                    <CardContent className="py-6">
                      <div className="flex items-center justify-center">
                        <div className="animate-pulse flex flex-col gap-4 w-full">
                          <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                          <div className="h-20 bg-gray-200 rounded w-full"></div>
                          <div className="h-20 bg-gray-200 rounded w-full"></div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ) : actionItems.length === 0 ? (
                  <Card>
                    <CardContent className="py-12 text-center">
                      <FileCheck className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                      <h3 className="text-lg font-medium mb-2">No action items</h3>
                      <p className="text-muted-foreground mb-6">
                        You don't have any action items from your coaching sessions yet.
                      </p>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="space-y-8">
                    {/* Pending Actions */}
                    {pendingActions.length > 0 && (
                      <>
                        <h3 className="text-md font-medium text-muted-foreground">Pending</h3>
                        <div className="space-y-3">
                          {pendingActions.map(action => (
                            <Card 
                              key={action.id} 
                              className="border-l-4 border-l-blue-500 cursor-pointer hover:bg-gray-50 transition-colors"
                              onClick={() => {
                                setSelectedAction(action);
                                setIsEditingAction(false);
                              }}
                            >
                              <CardHeader className="pb-2">
                                <div className="flex justify-between items-start">
                                  <div className="flex items-center">
                                    <Avatar className="h-8 w-8 mr-2">
                                      <AvatarImage src={action.author?.profileImage || undefined} />
                                      <AvatarFallback>{getInitials(action.author?.displayName || 'User')}</AvatarFallback>
                                    </Avatar>
                                    <div>
                                      <div className="font-medium">{action.author?.displayName || 'User'}</div>
                                      <div className="text-xs text-muted-foreground">
                                        {new Date(action.timestamp).toLocaleDateString('en-US', {
                                          month: 'short',
                                          day: 'numeric',
                                          year: 'numeric',
                                          hour: 'numeric',
                                          minute: 'numeric',
                                          hour12: true
                                        })}
                                      </div>
                                    </div>
                                  </div>
                                  <div className="flex gap-2">
                                    <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                                      Action Item
                                    </Badge>
                                    {action.actionDueDate && (
                                      <Badge variant="outline" className={
                                        isDateSoon(new Date(action.actionDueDate)) 
                                          ? "bg-red-50 text-red-700 border-red-200" 
                                          : "bg-amber-50 text-amber-700 border-amber-200"
                                      }>
                                        Due: {new Date(action.actionDueDate).toLocaleDateString()}
                                      </Badge>
                                    )}
                                  </div>
                                </div>
                              </CardHeader>
                              <CardContent className="pb-2">
                                <p className="mb-2">{action.content}</p>
                                {action.resourceLink && (
                                  <div className="flex items-center text-xs text-blue-600 mb-2">
                                    <LinkIcon className="h-3.5 w-3.5 mr-1" />
                                    <a href={action.resourceLink} target="_blank" rel="noopener noreferrer" className="hover:underline">
                                      {action.resourceLink}
                                    </a>
                                  </div>
                                )}
                              </CardContent>
                              <CardFooter className="pt-0 pb-2 flex justify-between">
                                <div className="text-xs text-muted-foreground flex items-center">
                                  <Link to={`/coaching-sessions/${action.sessionId}`} className="flex items-center hover:underline">
                                    <Video className="h-3.5 w-3.5 mr-1" />
                                    {action.session?.topic || `Session ${action.sessionId}`}
                                  </Link>
                                </div>
                                {!isCoach && (
                                  <div>
                                    <Button 
                                      size="sm" 
                                      variant="ghost" 
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleToggleComplete(action.id, action.actionCompleted || false);
                                      }}
                                    >
                                      <Check className="h-4 w-4 mr-1" />
                                      Mark Complete
                                    </Button>
                                  </div>
                                )}
                                {isCoach && (
                                  <div>
                                    <Button 
                                      size="sm" 
                                      variant="ghost" 
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setSelectedAction(action);
                                        setIsEditingAction(true);
                                      }}
                                    >
                                      <PencilIcon className="h-4 w-4 mr-1" />
                                      Edit
                                    </Button>
                                  </div>
                                )}
                              </CardFooter>
                            </Card>
                          ))}
                        </div>
                      </>
                    )}
                    
                    {/* Completed Actions */}
                    {completedActions.length > 0 && (
                      <>
                        <h3 className="text-md font-medium text-muted-foreground">Completed</h3>
                        <div className="space-y-3">
                          {completedActions.map(action => (
                            <Card 
                              key={action.id} 
                              className="border-l-4 border-l-green-500 cursor-pointer hover:bg-gray-50 transition-colors"
                              onClick={() => {
                                setSelectedAction(action);
                                setIsEditingAction(false);
                              }}
                            >
                              <CardHeader className="pb-2">
                                <div className="flex justify-between items-start">
                                  <div className="flex items-center">
                                    <Avatar className="h-8 w-8 mr-2">
                                      <AvatarImage src={action.author?.profileImage || undefined} />
                                      <AvatarFallback>{getInitials(action.author?.displayName || 'User')}</AvatarFallback>
                                    </Avatar>
                                    <div>
                                      <div className="font-medium">{action.author?.displayName || 'User'}</div>
                                      <div className="text-xs text-muted-foreground">
                                        {new Date(action.timestamp).toLocaleDateString('en-US', {
                                          month: 'short',
                                          day: 'numeric',
                                          year: 'numeric',
                                          hour: 'numeric',
                                          minute: 'numeric',
                                          hour12: true
                                        })}
                                      </div>
                                    </div>
                                  </div>
                                  <div className="flex gap-2">
                                    <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                                      Completed
                                    </Badge>
                                  </div>
                                </div>
                              </CardHeader>
                              <CardContent className="pb-2">
                                <p className="mb-2">{action.content}</p>
                                {action.resourceLink && (
                                  <div className="flex items-center text-xs text-blue-600 mb-2">
                                    <LinkIcon className="h-3.5 w-3.5 mr-1" />
                                    <a href={action.resourceLink} target="_blank" rel="noopener noreferrer" className="hover:underline">
                                      {action.resourceLink}
                                    </a>
                                  </div>
                                )}
                              </CardContent>
                              <CardFooter className="pt-0 pb-2 flex justify-between">
                                <div className="text-xs text-muted-foreground flex items-center">
                                  <Link to={`/coaching-sessions/${action.sessionId}`} className="flex items-center hover:underline">
                                    <Video className="h-3.5 w-3.5 mr-1" />
                                    {action.session?.topic || `Session ${action.sessionId}`}
                                  </Link>
                                </div>
                                {!isCoach && (
                                  <div>
                                    <Button 
                                      size="sm" 
                                      variant="ghost"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleToggleComplete(action.id, action.actionCompleted || false);
                                      }}
                                    >
                                      <X className="h-4 w-4 mr-1" />
                                      Mark Incomplete
                                    </Button>
                                  </div>
                                )}
                                {isCoach && (
                                  <div>
                                    <Button 
                                      size="sm" 
                                      variant="ghost" 
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setSelectedAction(action);
                                        setIsEditingAction(true);
                                      }}
                                    >
                                      <PencilIcon className="h-4 w-4 mr-1" />
                                      Edit
                                    </Button>
                                  </div>
                                )}
                              </CardFooter>
                            </Card>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                )}
              </TabsContent>
              
              {/* Upcoming Sessions Tab */}
              <TabsContent value="upcoming" className="space-y-4">
                <h2 className="text-lg font-semibold mb-4">Upcoming Coaching Sessions</h2>
                
                {sessionsLoading ? (
                  <Card>
                    <CardContent className="py-6">
                      <div className="flex items-center justify-center">
                        <div className="animate-pulse flex flex-col gap-4 w-full">
                          <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                          <div className="h-20 bg-gray-200 rounded w-full"></div>
                          <div className="h-20 bg-gray-200 rounded w-full"></div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ) : upcomingSessions.length === 0 ? (
                  <Card>
                    <CardContent className="py-12 text-center">
                      <CalendarDays className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                      <h3 className="text-lg font-medium mb-2">No upcoming sessions</h3>
                      <p className="text-muted-foreground max-w-md mx-auto mb-6">
                        You don't have any upcoming coaching sessions scheduled.
                      </p>
                      <Button variant="outline" asChild>
                        <Link to="/coaching/sessions">Manage Sessions</Link>
                      </Button>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="space-y-3">
                    {upcomingSessions.map(session => (
                      <Card key={session.id} className="border-l-4 border-l-purple-500">
                        <CardHeader className="pb-2">
                          <div className="flex justify-between items-start">
                            <CardTitle className="text-lg">{session.topic || "Coaching Session"}</CardTitle>
                            <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">
                              {session.status || "Scheduled"}
                            </Badge>
                          </div>
                          <CardDescription>
                            {new Date(session.scheduledAt).toLocaleDateString('en-US', {
                              weekday: 'long',
                              month: 'long',
                              day: 'numeric',
                              year: 'numeric',
                              hour: 'numeric',
                              minute: 'numeric',
                              hour12: true
                            })}
                            <span className="ml-2">({session.duration} minutes)</span>
                          </CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="flex items-center">
                            <Avatar className="h-8 w-8 mr-2">
                              <AvatarFallback>{coachProfile?.name?.charAt(0) || "C"}</AvatarFallback>
                            </Avatar>
                            <div>
                              <div className="text-sm font-medium">You (Coach)</div>
                            </div>
                          </div>
                        </CardContent>
                        <CardFooter className="flex justify-end">
                          <Link to={`/coaching-sessions/${session.id}`}>
                            <Button size="sm">View Details</Button>
                          </Link>
                        </CardFooter>
                      </Card>
                    ))}
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </div>
          
          {/* Side Panel */}
          <div className="space-y-4">
            {/* Action Details Dialog */}
            {selectedAction && (
              <Dialog open={!!selectedAction} onOpenChange={(open) => {
                if (!open) {
                  setSelectedAction(null);
                  setIsEditingAction(false);
                }
              }}>
                <DialogContent className="sm:max-w-[600px]">
                  <DialogHeader>
                    <DialogTitle>
                      {isEditingAction ? "Edit Action Item" : "Action Item Details"}
                    </DialogTitle>
                  </DialogHeader>
                  
                  {isEditingAction ? (
                    <div className="space-y-4 py-4">
                      <div className="space-y-2">
                        <Label htmlFor="content">Description</Label>
                        <Textarea 
                          id="content" 
                          value={editedContent}
                          onChange={(e) => setEditedContent(e.target.value)}
                          className="min-h-[100px]"
                        />
                      </div>
                      
                      <div className="space-y-2">
                        <Label htmlFor="dueDate">Due Date</Label>
                        <Popover>
                          <PopoverTrigger asChild>
                            <Button
                              variant="outline"
                              className="w-full justify-start text-left font-normal"
                            >
                              <CalendarIcon className="mr-2 h-4 w-4" />
                              {editedDueDate ? format(editedDueDate, 'PPP') : <span>Pick a date</span>}
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-0">
                            <Calendar
                              mode="single"
                              selected={editedDueDate}
                              onSelect={setEditedDueDate}
                              initialFocus
                              disabled={(date) => date < today}
                            />
                          </PopoverContent>
                        </Popover>
                      </div>
                      
                      <div className="space-y-2">
                        <Label htmlFor="resourceLink">Resource Link</Label>
                        <div className="flex gap-2">
                          <Input 
                            id="resourceLink" 
                            value={selectedResource}
                            onChange={(e) => setSelectedResource(e.target.value)}
                            placeholder="Add link to relevant resource"
                          />
                          <Button variant="outline" type="button">Browse</Button>
                        </div>
                      </div>
                      
                      <DialogFooter>
                        <Button 
                          variant="outline" 
                          onClick={() => {
                            setIsEditingAction(false);
                            setEditedContent(selectedAction.content);
                            setEditedDueDate(selectedAction.actionDueDate ? new Date(selectedAction.actionDueDate) : undefined);
                            setSelectedResource(selectedAction.resourceLink || "");
                          }}
                        >
                          Cancel
                        </Button>
                        <Button type="submit" onClick={handleUpdateAction}>
                          Save Changes
                        </Button>
                      </DialogFooter>
                    </div>
                  ) : (
                    <>
                      <div className="py-4 space-y-4">
                        <div className="flex justify-between items-start">
                          <div className="flex items-center">
                            <Avatar className="h-10 w-10 mr-3">
                              <AvatarImage src={selectedAction.author?.profileImage || undefined} />
                              <AvatarFallback>{getInitials(selectedAction.author?.displayName || 'User')}</AvatarFallback>
                            </Avatar>
                            <div>
                              <div className="font-medium text-lg">{selectedAction.author?.displayName}</div>
                              <div className="text-sm text-muted-foreground">
                                {new Date(selectedAction.timestamp).toLocaleDateString('en-US', {
                                  weekday: 'long',
                                  month: 'long',
                                  day: 'numeric',
                                  year: 'numeric',
                                  hour: 'numeric',
                                  minute: 'numeric',
                                  hour12: true
                                })}
                              </div>
                            </div>
                          </div>
                          <Badge variant="outline" className={
                            selectedAction.actionCompleted
                              ? "bg-green-50 text-green-700 border-green-200"
                              : "bg-blue-50 text-blue-700 border-blue-200"
                          }>
                            {selectedAction.actionCompleted ? 'Completed' : 'Pending'}
                          </Badge>
                        </div>
                        
                        <div className="border-t border-b py-4 my-4">
                          <h3 className="font-medium mb-2">Description</h3>
                          <p className="whitespace-pre-wrap">{selectedAction.content}</p>
                        </div>
                        
                        {selectedAction.actionDueDate && (
                          <div className="flex items-center">
                            <Calendar className="h-5 w-5 mr-2 text-muted-foreground" />
                            <span>
                              Due: <span className="font-medium">{new Date(selectedAction.actionDueDate).toLocaleDateString('en-US', {
                                weekday: 'long',
                                month: 'long',
                                day: 'numeric',
                                year: 'numeric'
                              })}</span>
                            </span>
                          </div>
                        )}
                        
                        {selectedAction.resourceLink && (
                          <div className="flex items-center">
                            <LinkIcon className="h-5 w-5 mr-2 text-muted-foreground" />
                            <a 
                              href={selectedAction.resourceLink} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="text-blue-600 hover:underline"
                            >
                              {selectedAction.resourceLink}
                            </a>
                          </div>
                        )}
                        
                        <div className="flex items-center">
                          <Video className="h-5 w-5 mr-2 text-muted-foreground" />
                          <Link 
                            to={`/coaching-sessions/${selectedAction.sessionId}`}
                            className="hover:underline"
                          >
                            {selectedAction.session?.topic || `Session ${selectedAction.sessionId}`}
                          </Link>
                        </div>
                      </div>
                      
                      <DialogFooter>
                        {isCoach ? (
                          <Button onClick={() => setIsEditingAction(true)}>
                            <PencilIcon className="h-4 w-4 mr-2" />
                            Edit Action
                          </Button>
                        ) : (
                          !selectedAction.actionCompleted ? (
                            <Button 
                              onClick={() => {
                                handleToggleComplete(selectedAction.id, selectedAction.actionCompleted || false);
                                setSelectedAction(null);
                              }}
                            >
                              <Check className="h-4 w-4 mr-2" />
                              Mark Complete
                            </Button>
                          ) : (
                            <Button 
                              variant="outline"
                              onClick={() => {
                                handleToggleComplete(selectedAction.id, selectedAction.actionCompleted || false);
                                setSelectedAction(null);
                              }}
                            >
                              <X className="h-4 w-4 mr-2" />
                              Mark Incomplete
                            </Button>
                          )
                        )}
                      </DialogFooter>
                    </>
                  )}
                </DialogContent>
              </Dialog>
            )}
            
            {/* Summary Card */}
            <Card>
              <CardHeader>
                <CardTitle>Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Due soon actions */}
                <div className="flex justify-between items-center">
                  <div className="flex items-center">
                    <div className="bg-red-100 p-2 rounded-full mr-3">
                      <AlertTriangle className="h-5 w-5 text-red-600" />
                    </div>
                    <span>Due Soon</span>
                  </div>
                  <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">
                    {pendingActions.filter(a => 
                      a.actionDueDate && isDateSoon(new Date(a.actionDueDate))
                    ).length}
                  </Badge>
                </div>
                
                {/* Pending actions */}
                <div className="flex justify-between items-center">
                  <div className="flex items-center">
                    <div className="bg-blue-100 p-2 rounded-full mr-3">
                      <CircleDashed className="h-5 w-5 text-blue-600" />
                    </div>
                    <span>Pending Actions</span>
                  </div>
                  <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                    {pendingActions.length}
                  </Badge>
                </div>
                
                {/* Completed actions */}
                <div className="flex justify-between items-center">
                  <div className="flex items-center">
                    <div className="bg-green-100 p-2 rounded-full mr-3">
                      <CheckCircle2 className="h-5 w-5 text-green-600" />
                    </div>
                    <span>Completed Actions</span>
                  </div>
                  <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                    {completedActions.length}
                  </Badge>
                </div>
                
                {/* Upcoming sessions */}
                <div className="flex justify-between items-center">
                  <div className="flex items-center">
                    <div className="bg-purple-100 p-2 rounded-full mr-3">
                      <CalendarIcon className="h-5 w-5 text-purple-600" />
                    </div>
                    <span>Upcoming Sessions</span>
                  </div>
                  <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">
                    {upcomingSessions.length}
                  </Badge>
                </div>
                
                {/* Regular notes */}
                <div className="flex justify-between items-center">
                  <div className="flex items-center">
                    <div className="bg-gray-100 p-2 rounded-full mr-3">
                      <FileText className="h-5 w-5 text-gray-600" />
                    </div>
                    <span>Regular Notes</span>
                  </div>
                  <Badge variant="outline" className="bg-gray-50 text-gray-700 border-gray-200">
                    {regularNotes.length}
                  </Badge>
                </div>
              </CardContent>
            </Card>
            
            {/* Quick actions card */}
            <Card>
              <CardHeader>
                <CardTitle>Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <Button variant="outline" className="w-full justify-start" asChild>
                  <Link to="/coaching/sessions">
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    View All Sessions
                  </Link>
                </Button>
                <Button variant="outline" className="w-full justify-start" asChild>
                  <Link to="/coaching/sessions/new">
                    <Plus className="mr-2 h-4 w-4" />
                    Schedule New Session
                  </Link>
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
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
                
                <div className="flex justify-end">
                  <Button 
                    onClick={handleAddAvailabilitySlot}
                    disabled={!selectedDate || addAvailabilityMutation.isPending}
                  >
                    Add Time Slot
                  </Button>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Your Available Time Slots</CardTitle>
                <CardDescription>Manage your specific availability slots</CardDescription>
              </CardHeader>
              <CardContent>
                {coachProfile?.availability?.availabilitySlots && coachProfile.availability.availabilitySlots.length > 0 ? (
                  <div className="space-y-4">
                    {coachProfile.availability.availabilitySlots
                      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
                      .map((slot, index) => (
                        <div key={index} className={`flex justify-between items-center p-3 border rounded-md ${
                          slot.status === 'booked' 
                            ? 'bg-muted/50' 
                            : new Date(`${slot.date}T${slot.endTime}`) < new Date() 
                              ? 'bg-muted/30' 
                              : ''
                        }`}>
                          <div>
                            <p className="font-medium">{new Date(slot.date).toLocaleDateString()}</p>
                            <div className="text-sm">
                              <span className="text-muted-foreground">
                                {slot.startTime} - {slot.endTime}
                              </span>
                              <span className={`ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium 
                                ${slot.status === 'available' ? 'bg-green-100 text-green-800' : 
                                  slot.status === 'booked' ? 'bg-blue-100 text-blue-800' : 
                                  'bg-yellow-100 text-yellow-800'}`}
                              >
                                {slot.status.charAt(0).toUpperCase() + slot.status.slice(1)}
                              </span>
                            </div>
                          </div>
                          {slot.status !== 'booked' && (
                            <Button variant="outline" size="sm">
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      ))}
                  </div>
                ) : (
                  <div className="text-center p-6 border border-dashed rounded-md">
                    <p className="text-muted-foreground">You haven't added any specific time slots yet</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    );
  };

  return (
    <DashboardLayout navSections={coachNavSections}>
      <div className="space-y-8 pb-10">
        {/* Display content based on active tab */}
        {activeTab === 'dashboard' && (
          <>
            <h1 className="text-3xl font-semibold">Coach Dashboard</h1>
            <DashboardSummary />
            
            <div className="mt-8">
              <h2 className="text-2xl font-semibold mb-4">Upcoming Sessions</h2>
              {sessionsLoading ? (
                <div className="animate-pulse space-y-4">
                  {[1, 2, 3].map(i => (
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
                      {/* View All Sessions button removed */}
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
            </div>
            
            <div className="mt-8">
              <Button onClick={() => refetchProfile()}>Refresh Data</Button>
            </div>
          </>
        )}
        
        {activeTab === 'profile' && (
          <>
            <h1 className="text-3xl font-semibold mb-6">My Coach Profile</h1>
            <ProfileTab 
              coachProfile={coachProfile} 
              user={user} 
              showEditProfile={showEditProfile} 
              setShowEditProfile={setShowEditProfile}
              handleUpdateCoachProfile={handleUpdateCoachProfile}
            />
          </>
        )}
        
        {activeTab === 'sessions' && (
          <SessionsTab />
        )}
        
        {activeTab === 'notes' && (
          <NotesTab />
        )}
        
        {activeTab === 'availability' && (
          <AvailabilityTab />
        )}
      </div>
    </DashboardLayout>
  );
}