import React, { useEffect, useState, useRef } from 'react';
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
import { Progress } from '@/components/ui/progress';
import { format } from 'date-fns';
import { Separator } from "@/components/ui/separator";
import { 
  UserIcon, 
  CalendarIcon, 
  ClipboardListIcon, 
  Clock, 
  CalendarDays, 
  PencilIcon,
  Plus,
  CheckCircle,
  ArrowRight,
  CheckSquare,
  AlertCircle,
  Home,
  Menu,
  Trash2,
  Video,
  Upload,
  ChevronRight,
  FileText,
  BarChart,
  MessageSquare,
  Users,
  Headphones,
  BookOpen,
  GraduationCap,
  Award
} from 'lucide-react';
import DashboardLayout from '@/components/layout/dashboard-layout';
import { cn } from '@/lib/utils';
import { getEmbedUrl, isVideoUrl } from "@/lib/video-utils";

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
  learner?: {
    displayName: string;
    profileImage?: string;
  };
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
  handleUploadClick: () => void;
  fileInputRef: React.RefObject<HTMLInputElement>;
  uploadProfileImage: (formData: FormData) => void;
}

// Tab Components
const ProfileTab: React.FC<ProfileTabProps> = ({ 
  coachProfile, 
  user, 
  showEditProfile, 
  setShowEditProfile, 
  handleUpdateCoachProfile,
  handleUploadClick,
  fileInputRef,
  uploadProfileImage
}) => {
  // Handle file change for profile image
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    const formData = new FormData();
    formData.append("file", file);
    
    // Use the mutation to handle the upload
    uploadProfileImage(formData);
  };
  
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold tracking-tight">My Profile</h1>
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
      
      <Card className="overflow-hidden bg-white">
        <CardHeader className="pb-4 pt-6 px-6 flex flex-row gap-4 items-start border-b">
          <div className="relative">
            <Avatar className="h-20 w-20 border-2 border-primary/10">
              <AvatarImage src={coachProfile?.profileImage || ''} alt={coachProfile?.name} />
              <AvatarFallback className="text-2xl bg-primary/5 text-primary">{coachProfile?.name?.charAt(0) || user?.username?.charAt(0)}</AvatarFallback>
            </Avatar>
            <Button 
              variant="outline" 
              size="icon" 
              className="absolute -bottom-2 -right-2 rounded-full h-8 w-8 shadow-sm bg-white border-2" 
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
                <CardTitle className="text-2xl text-gray-900">{coachProfile?.name}</CardTitle>
                <CardDescription className="text-lg mt-1">{coachProfile?.email}</CardDescription>
                <div className="text-sm text-muted-foreground mt-1 flex items-center">
                  <Users className="h-3.5 w-3.5 mr-1 text-primary/70" />
                  {coachProfile?.location}
                </div>
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4 p-6">
          {showEditProfile ? (
            <div className="space-y-4">
              <div>
                <Label htmlFor="bio" className="text-sm font-medium">Bio</Label>
                <Textarea 
                  id="bio" 
                  className="mt-1" 
                  defaultValue={coachProfile?.bio}
                  rows={5}
                />
              </div>
              <div>
                <Label htmlFor="expertiseAreas" className="text-sm font-medium">Areas of Expertise (comma separated)</Label>
                <Input 
                  id="expertiseAreas" 
                  className="mt-1" 
                  defaultValue={coachProfile?.expertiseAreas?.join(', ')}
                />
              </div>
              <div>
                <Label htmlFor="languages" className="text-sm font-medium">Languages (comma separated)</Label>
                <Input 
                  id="languages" 
                  className="mt-1" 
                  defaultValue={coachProfile?.languages?.join(', ')}
                />
              </div>
              <div className="flex justify-end">
                <Button onClick={handleUpdateCoachProfile} className="bg-primary hover:bg-primary/90">
                  Save Changes
                </Button>
              </div>
            </div>
          ) : (
            <>
              <div>
                <h3 className="font-medium text-lg text-primary">Bio</h3>
                <p className="mt-1 text-gray-700">{coachProfile?.bio}</p>
              </div>
              
              {coachProfile?.expertiseAreas && coachProfile.expertiseAreas.length > 0 && (
                <div>
                  <h3 className="font-medium text-lg text-primary">Areas of Expertise</h3>
                  <div className="flex flex-wrap gap-2 mt-1">
                    {coachProfile.expertiseAreas.map((area: string, index: number) => (
                      <span key={index} className="px-3 py-1 bg-primary/10 text-primary rounded-full text-sm">
                        {area}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              
              {coachProfile?.languages && coachProfile.languages.length > 0 && (
                <div>
                  <h3 className="font-medium text-lg text-primary">Languages</h3>
                  <div className="flex flex-wrap gap-2 mt-1">
                    {coachProfile.languages.map((language: string, index: number) => (
                      <span key={index} className="px-3 py-1 bg-primary/5 text-primary/90 rounded-full text-sm">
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
    </div>
  );
};

export default function CoachDashboard() {
  const { user, isLoading } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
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
      console.error('Error updating action item status:', error);
      toast({
        title: "Error",
        description: "Failed to update action item status. Please try again.",
        variant: "destructive",
      });
    },
  });
  
  // Set up mutation for uploading profile image
  const uploadProfileImageMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      const response = await fetch('/api/coach/profile/image', {
        method: 'POST',
        body: formData,
      });
      
      if (!response.ok) {
        throw new Error('Failed to upload profile image');
      }
      
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: 'Success',
        description: 'Your profile image has been updated',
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
    mutationFn: async (data: { availability: any }) => {
      const response = await fetch(`/api/coaches/${coachProfile?.id}/availability`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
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
      setSelectedDate(undefined);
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
  
  // Handle updating coach profile
  const handleUpdateCoachProfile = () => {
    // Get updated values from the form
    const bioElement = document.getElementById('bio') as HTMLTextAreaElement;
    const expertiseAreasElement = document.getElementById('expertiseAreas') as HTMLInputElement;
    const languagesElement = document.getElementById('languages') as HTMLInputElement;
    
    // Extract actual values
    const bio = bioElement?.value;
    const expertiseAreas = expertiseAreasElement?.value.split(',').map(item => item.trim()).filter(item => item !== '');
    const languages = languagesElement?.value.split(',').map(item => item.trim()).filter(item => item !== '');
    
    // Update coach profile
    updateCoachMutation.mutate({
      bio,
      expertiseAreas,
      languages
    });
  };
  
  // Handle clicking the upload button - trigger the hidden file input
  const handleUploadClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };
  
  // Toggle action item completion
  const toggleActionItemCompletion = (id: number, currentStatus: boolean) => {
    toggleActionCompleteMutation.mutate({
      id,
      completed: !currentStatus
    });
  };
  
  // Organize sessions by status
  const upcomingSessions = coachSessions ? 
    coachSessions
      .filter(session => new Date(session.scheduledAt) > new Date() && session.status !== 'cancelled')
      .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime()) : 
    [];
  
  const pastSessions = coachSessions ? 
    coachSessions
      .filter(session => new Date(session.scheduledAt) <= new Date() || session.status === 'completed')
      .sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime()) : 
    [];
    
  // Organize notes by type
  const actionItems = sessionNotes ? 
    sessionNotes
      .filter(note => note.isAction || note.noteType === 'action_item')
      .sort((a, b) => {
        if (a.actionCompleted === b.actionCompleted) {
          return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
        }
        return a.actionCompleted ? 1 : -1;
      }) : 
    [];
  
  const regularNotes = sessionNotes ? 
    sessionNotes
      .filter(note => !note.isAction && note.noteType !== 'action_item')
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()) : 
    [];

  // Dashboard summary component
  const DashboardSummary = () => {
    const metrics = [
      {
        title: "Upcoming Sessions",
        value: upcomingSessions.length,
        icon: CalendarIcon,
        color: "bg-blue-100",
        iconColor: "text-blue-600"
      },
      {
        title: "Completed Sessions",
        value: pastSessions.filter(s => s.status === 'completed').length,
        icon: CheckCircle,
        color: "bg-green-100",
        iconColor: "text-green-600"
      },
      {
        title: "Action Items",
        value: actionItems.length,
        icon: ClipboardListIcon,
        color: "bg-amber-100",
        iconColor: "text-amber-600"
      },
      {
        title: "Available Slots",
        value: coachProfile?.availability?.availabilitySlots?.filter(slot => 
          new Date(slot.date) > new Date() && slot.status === 'available'
        ).length || 0,
        icon: Clock,
        color: "bg-purple-100", 
        iconColor: "text-purple-600"
      }
    ];

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {metrics.map((metric, index) => (
          <Card key={index} className="overflow-hidden bg-white">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg font-medium flex items-center gap-2">
                <div className={cn("p-2 rounded-md", metric.color)}>
                  <metric.icon className={cn("h-5 w-5", metric.iconColor)} />
                </div>
                {metric.title}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{metric.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  };

  // Sessions Tab Component
  const SessionsTab = () => {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold tracking-tight">Coaching Sessions</h1>
        </div>
        
        <Tabs defaultValue="upcoming" className="space-y-4">
          <TabsList>
            <TabsTrigger value="upcoming">Upcoming ({upcomingSessions.length})</TabsTrigger>
            <TabsTrigger value="past">Past ({pastSessions.length})</TabsTrigger>
          </TabsList>
          
          <TabsContent value="upcoming" className="space-y-4">
            {upcomingSessions.length === 0 ? (
              <Card className="bg-white">
                <CardContent className="p-6 text-center">
                  <div className="mx-auto w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                    <CalendarIcon className="h-8 w-8 text-primary" />
                  </div>
                  <h3 className="text-lg font-medium mb-2">No upcoming sessions</h3>
                  <p className="text-muted-foreground">You don't have any upcoming coaching sessions scheduled.</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {upcomingSessions.map((session) => (
                  <Card key={session.id} className="overflow-hidden bg-white">
                    <div className="border-l-4 border-primary">
                      <CardHeader className="p-4">
                        <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-2">
                          <div>
                            <CardTitle className="text-lg">{session.topic}</CardTitle>
                            <CardDescription className="flex items-center gap-1 mt-1">
                              <CalendarIcon className="h-3.5 w-3.5 text-primary" /> 
                              {format(new Date(session.scheduledAt), 'EEEE, MMMM d, yyyy')} at {format(new Date(session.scheduledAt), 'h:mm a')}
                            </CardDescription>
                          </div>
                          <Badge className="w-fit">{session.status}</Badge>
                        </div>
                      </CardHeader>
                      <CardContent className="p-4 pt-0">
                        <div className="flex items-center gap-2 text-sm text-muted-foreground mb-3">
                          <Avatar className="h-6 w-6">
                            <AvatarImage src={session.learner?.profileImage} />
                            <AvatarFallback className="text-xs">{session.learner?.displayName?.[0] || '?'}</AvatarFallback>
                          </Avatar>
                          <span>Session with {session.learner?.displayName || 'Learner'}</span>
                        </div>
                        
                        {session.description && (
                          <p className="text-sm text-muted-foreground line-clamp-2">{session.description}</p>
                        )}
                      </CardContent>
                      <CardFooter className="p-4 pt-0 flex justify-end gap-2">
                        <Button variant="outline" size="sm" asChild>
                          <Link to={`/coaching/sessions/${session.id}`}>
                            View Details
                          </Link>
                        </Button>
                        {new Date(session.scheduledAt) < new Date(Date.now() + 15 * 60 * 1000) && (
                          <Button size="sm" asChild>
                            <Link to={`/coaching/sessions/${session.id}/meeting`}>
                              <Video className="h-4 w-4 mr-1" />
                              Join Meeting
                            </Link>
                          </Button>
                        )}
                      </CardFooter>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="past" className="space-y-4">
            {pastSessions.length === 0 ? (
              <Card className="bg-white">
                <CardContent className="p-6 text-center">
                  <p className="text-muted-foreground">You don't have any past coaching sessions.</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {pastSessions.map((session) => (
                  <Card key={session.id} className="overflow-hidden bg-white">
                    <CardHeader className="p-4">
                      <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-2">
                        <div>
                          <CardTitle className="text-lg">{session.topic}</CardTitle>
                          <CardDescription className="flex items-center gap-1 mt-1">
                            <CalendarIcon className="h-3.5 w-3.5 text-muted-foreground" /> 
                            {format(new Date(session.scheduledAt), 'EEEE, MMMM d, yyyy')} at {format(new Date(session.scheduledAt), 'h:mm a')}
                          </CardDescription>
                        </div>
                        <Badge variant={session.status === 'completed' ? 'default' : 'secondary'} className="w-fit">
                          {session.status}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="p-4 pt-0">
                      {session.description && (
                        <p className="text-sm text-muted-foreground line-clamp-2">{session.description}</p>
                      )}
                    </CardContent>
                    <CardFooter className="p-4 pt-0 flex justify-end">
                      <Button variant="outline" size="sm" asChild>
                        <Link to={`/coaching/sessions/${session.id}`}>
                          View Details
                        </Link>
                      </Button>
                    </CardFooter>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    );
  };

  // Notes Tab Component
  const NotesTab = () => {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold tracking-tight">Notes & Action Items</h1>
          <Button asChild>
            <Link to="/coaching/sessions">
              <Plus className="h-4 w-4 mr-2" />
              Add New Note
            </Link>
          </Button>
        </div>
        
        <Tabs defaultValue="action-items" className="space-y-4">
          <TabsList>
            <TabsTrigger value="action-items">Action Items ({actionItems.length})</TabsTrigger>
            <TabsTrigger value="notes">General Notes ({regularNotes.length})</TabsTrigger>
          </TabsList>
          
          <TabsContent value="action-items" className="space-y-4">
            {actionItems.length === 0 ? (
              <Card className="bg-white">
                <CardContent className="p-6 text-center">
                  <div className="mx-auto w-16 h-16 rounded-full bg-amber-100 flex items-center justify-center mb-4">
                    <CheckSquare className="h-8 w-8 text-amber-600" />
                  </div>
                  <h3 className="text-lg font-medium mb-2">No action items</h3>
                  <p className="text-muted-foreground">You don't have any action items from your coaching sessions.</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {actionItems.map((item) => (
                  <Card key={item.id} className={cn("overflow-hidden bg-white", 
                    item.actionCompleted ? "border-green-200 bg-green-50/30" : "")}>
                    <CardHeader className="p-4">
                      <div className="flex justify-between items-start">
                        <div className="flex items-start gap-2">
                          <div>
                            <Checkbox 
                              checked={item.actionCompleted} 
                              onCheckedChange={() => toggleActionItemCompletion(item.id, !!item.actionCompleted)}
                              className={cn("mt-1", item.actionCompleted ? "bg-green-600 border-green-600" : "")}
                            />
                          </div>
                          <div>
                            <CardTitle className={cn("text-base", item.actionCompleted ? "line-through text-muted-foreground" : "")}>
                              {item.content}
                            </CardTitle>
                            <CardDescription className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                              {item.session && (
                                <Link to={`/coaching/sessions/${item.session.id}`} className="text-xs flex items-center">
                                  <MessageSquare className="h-3 w-3 mr-1 text-primary/70" />
                                  <span>{item.session.topic || 'Coaching Session'}</span>
                                </Link>
                              )}
                              {item.actionDueDate && (
                                <span className={cn("text-xs flex items-center", 
                                  new Date(item.actionDueDate) < new Date() && !item.actionCompleted 
                                    ? "text-red-500" 
                                    : "text-muted-foreground")}>
                                  <CalendarDays className="h-3 w-3 mr-1" />
                                  Due: {format(new Date(item.actionDueDate), 'MMM d, yyyy')}
                                </span>
                              )}
                            </CardDescription>
                          </div>
                        </div>
                        
                        <Badge variant={item.actionCompleted ? 'outline' : 'default'} className="ml-2">
                          {item.actionCompleted ? 'Completed' : 'Active'}
                        </Badge>
                      </div>
                    </CardHeader>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="notes" className="space-y-4">
            {regularNotes.length === 0 ? (
              <Card className="bg-white">
                <CardContent className="p-6 text-center">
                  <p className="text-muted-foreground">You don't have any notes from your coaching sessions.</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {regularNotes.map((note) => (
                  <Card key={note.id} className="overflow-hidden bg-white">
                    <CardHeader className="pb-2">
                      <div className="flex justify-between">
                        <CardTitle className="text-base">
                          {note.noteType && (
                            <Badge variant="outline" className="mr-2">
                              {note.noteType.replace('_', ' ')}
                            </Badge>
                          )}
                          {note.session?.topic || 'Session Note'}
                        </CardTitle>
                        <span className="text-xs text-muted-foreground">
                          {format(new Date(note.timestamp), 'MMM d, yyyy')}
                        </span>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm">{note.content}</p>
                    </CardContent>
                    {note.session && (
                      <CardFooter className="pt-0 flex justify-end">
                        <Button variant="ghost" size="sm" asChild className="text-primary">
                          <Link to={`/coaching/sessions/${note.session.id}`}>
                            <ChevronRight className="h-4 w-4 ml-1" />
                            View Session
                          </Link>
                        </Button>
                      </CardFooter>
                    )}
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    );
  };

  // Availability Tab Component
  const AvailabilityTab = () => {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold tracking-tight">Manage Availability</h1>
        </div>
        
        <Card className="bg-white">
          <CardHeader>
            <CardTitle className="text-lg">Add New Availability Slot</CardTitle>
            <CardDescription>Set your availability for coaching sessions</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <Label htmlFor="date" className="text-sm font-medium">Date</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className="w-full justify-start text-left font-normal mt-1"
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {selectedDate ? format(selectedDate, "PPP") : "Select a date"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <Calendar
                        mode="single"
                        selected={selectedDate}
                        onSelect={setSelectedDate}
                        initialFocus
                        disabled={date => date < new Date()}
                      />
                    </PopoverContent>
                  </Popover>
                </div>
                
                <div>
                  <Label htmlFor="timezone" className="text-sm font-medium">Timezone</Label>
                  <Select
                    value={timezone}
                    onValueChange={setTimezone}
                  >
                    <SelectTrigger id="timezone" className="mt-1">
                      <SelectValue placeholder="Select timezone" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="UTC">UTC</SelectItem>
                      <SelectItem value="America/New_York">Eastern Time (ET)</SelectItem>
                      <SelectItem value="America/Chicago">Central Time (CT)</SelectItem>
                      <SelectItem value="America/Denver">Mountain Time (MT)</SelectItem>
                      <SelectItem value="America/Los_Angeles">Pacific Time (PT)</SelectItem>
                      <SelectItem value="Europe/London">London (GMT)</SelectItem>
                      <SelectItem value="Asia/Kolkata">India (IST)</SelectItem>
                      <SelectItem value="Asia/Singapore">Singapore (SGT)</SelectItem>
                      <SelectItem value="Australia/Sydney">Sydney (AEST)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="space-y-4">
                <div>
                  <Label htmlFor="startTime" className="text-sm font-medium">Start Time</Label>
                  <Select value={startTime} onValueChange={setStartTime}>
                    <SelectTrigger id="startTime" className="mt-1">
                      <SelectValue placeholder="Select start time" />
                    </SelectTrigger>
                    <SelectContent>
                      {Array.from({ length: 24 }).map((_, hour) => 
                        [0, 30].map(minute => {
                          const formattedHour = hour.toString().padStart(2, '0');
                          const formattedMinute = minute.toString().padStart(2, '0');
                          const time = `${formattedHour}:${formattedMinute}`;
                          
                          return (
                            <SelectItem key={time} value={time}>
                              {new Date(`2000-01-01T${time}`).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </SelectItem>
                          );
                        })
                      )}
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label htmlFor="endTime" className="text-sm font-medium">End Time</Label>
                  <Select value={endTime} onValueChange={setEndTime}>
                    <SelectTrigger id="endTime" className="mt-1">
                      <SelectValue placeholder="Select end time" />
                    </SelectTrigger>
                    <SelectContent>
                      {Array.from({ length: 24 }).map((_, hour) => 
                        [0, 30].map(minute => {
                          const formattedHour = hour.toString().padStart(2, '0');
                          const formattedMinute = minute.toString().padStart(2, '0');
                          const time = `${formattedHour}:${formattedMinute}`;
                          
                          return (
                            <SelectItem key={time} value={time}>
                              {new Date(`2000-01-01T${time}`).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </SelectItem>
                          );
                        })
                      )}
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="pt-4 flex justify-end">
                  <Button 
                    onClick={handleAddAvailabilitySlot} 
                    disabled={!selectedDate || addAvailabilityMutation.isPending}
                    className="mt-2"
                  >
                    {addAvailabilityMutation.isPending ? (
                      <>
                        <CalendarDays className="h-4 w-4 mr-2 animate-spin" />
                        Adding...
                      </>
                    ) : (
                      <>
                        <Plus className="h-4 w-4 mr-2" />
                        Add Availability Slot
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-white">
          <CardHeader>
            <CardTitle className="text-lg">Your Availability Slots</CardTitle>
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
                      className={cn(
                        "flex justify-between items-center p-3 border rounded-md", 
                        slot.status === 'booked' ? 'bg-muted' : '',
                        new Date(`${slot.date}T${slot.endTime}`) < new Date() ? 'opacity-50' : ''
                      )}
                    >
                      <div>
                        <p className="font-medium">
                          {format(new Date(slot.date), 'EEEE, MMMM d, yyyy')}
                        </p>
                        <div className="flex items-center text-sm text-muted-foreground mt-1">
                          <Clock className="h-3 w-3 mr-1 text-primary/70" />
                          <span>{slot.startTime} - {slot.endTime}</span>
                        </div>
                        <Badge className="mt-2" variant={slot.status === 'booked' ? 'default' : 'outline'}>
                          {slot.status.charAt(0).toUpperCase() + slot.status.slice(1)}
                        </Badge>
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
      </div>
    );
  };

  return (
    <DashboardLayout navSections={coachNavSections}>
      <div className="p-6 space-y-8 pb-10">
        {/* Display content based on active tab */}
        {activeTab === 'dashboard' && (
          <>
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Coach Dashboard</h1>
              <p className="text-muted-foreground mt-2">Manage your coaching sessions and profile</p>
            </div>
            <DashboardSummary />
            
            <div className="mt-8">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-2xl font-semibold">Upcoming Sessions</h2>
                <Button variant="outline" size="sm" asChild>
                  <Link to="#" onClick={() => setActiveTab('sessions')}>
                    View All
                    <ChevronRight className="h-4 w-4 ml-1" />
                  </Link>
                </Button>
              </div>
              
              {sessionsLoading ? (
                <div className="animate-pulse space-y-4">
                  {[1, 2, 3].map(i => (
                    <div key={i} className="h-16 bg-muted rounded"></div>
                  ))}
                </div>
              ) : upcomingSessions && upcomingSessions.length > 0 ? (
                <div className="space-y-4">
                  {upcomingSessions.slice(0, 3).map((session) => (
                    <Card key={session.id} className="overflow-hidden bg-white">
                      <div className="border-l-4 border-primary">
                        <CardHeader className="p-4">
                          <div className="flex justify-between">
                            <CardTitle className="text-lg">{session.topic}</CardTitle>
                            <Badge>{session.status}</Badge>
                          </div>
                          <CardDescription className="flex items-center gap-1 mt-1">
                            <CalendarIcon className="h-3.5 w-3.5 text-primary/70" /> 
                            {format(new Date(session.scheduledAt), 'EEEE, MMMM d, yyyy')} at {format(new Date(session.scheduledAt), 'h:mm a')}
                          </CardDescription>
                        </CardHeader>
                        <CardFooter className="p-4 pt-0 flex justify-end gap-2">
                          <Button variant="outline" size="sm" asChild>
                            <Link to={`/coaching/sessions/${session.id}`}>
                              View Details
                            </Link>
                          </Button>
                          {new Date(session.scheduledAt) < new Date(Date.now() + 15 * 60 * 1000) && (
                            <Button size="sm" asChild>
                              <Link to={`/coaching/sessions/${session.id}/meeting`}>
                                <Video className="h-4 w-4 mr-1" />
                                Join Meeting
                              </Link>
                            </Button>
                          )}
                        </CardFooter>
                      </div>
                    </Card>
                  ))}
                </div>
              ) : (
                <Card className="bg-white">
                  <CardContent className="p-6 text-center">
                    <p className="text-muted-foreground">You don't have any upcoming coaching sessions scheduled.</p>
                  </CardContent>
                </Card>
              )}
            </div>
            
            <div className="mt-8">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-2xl font-semibold">Recent Action Items</h2>
                <Button variant="outline" size="sm" asChild>
                  <Link to="#" onClick={() => setActiveTab('notes')}>
                    View All
                    <ChevronRight className="h-4 w-4 ml-1" />
                  </Link>
                </Button>
              </div>
              
              {notesLoading ? (
                <div className="animate-pulse space-y-4">
                  {[1, 2].map(i => (
                    <div key={i} className="h-16 bg-muted rounded"></div>
                  ))}
                </div>
              ) : actionItems && actionItems.length > 0 ? (
                <div className="space-y-4">
                  {actionItems.slice(0, 3).map((item) => (
                    <Card key={item.id} className={cn("overflow-hidden bg-white", 
                      item.actionCompleted ? "border-green-200 bg-green-50/30" : "")}>
                      <CardHeader className="p-4">
                        <div className="flex justify-between items-start">
                          <div className="flex items-start gap-2">
                            <div>
                              <Checkbox 
                                checked={item.actionCompleted} 
                                onCheckedChange={() => toggleActionItemCompletion(item.id, !!item.actionCompleted)}
                                className={cn("mt-1", item.actionCompleted ? "bg-green-600 border-green-600" : "")}
                              />
                            </div>
                            <div>
                              <CardTitle className={cn("text-base", item.actionCompleted ? "line-through text-muted-foreground" : "")}>
                                {item.content}
                              </CardTitle>
                              <CardDescription className="mt-1">
                                {item.actionDueDate && (
                                  <span className={cn("text-xs flex items-center", 
                                    new Date(item.actionDueDate) < new Date() && !item.actionCompleted 
                                      ? "text-red-500" 
                                      : "text-muted-foreground")}>
                                    <CalendarDays className="h-3 w-3 mr-1" />
                                    Due: {format(new Date(item.actionDueDate), 'MMM d, yyyy')}
                                  </span>
                                )}
                              </CardDescription>
                            </div>
                          </div>
                          
                          <Badge variant={item.actionCompleted ? 'outline' : 'default'} className="ml-2">
                            {item.actionCompleted ? 'Completed' : 'Active'}
                          </Badge>
                        </div>
                      </CardHeader>
                    </Card>
                  ))}
                </div>
              ) : (
                <Card className="bg-white">
                  <CardContent className="p-6 text-center">
                    <p className="text-muted-foreground">You don't have any action items.</p>
                  </CardContent>
                </Card>
              )}
            </div>
          </>
        )}
        
        {activeTab === 'profile' && (
          <ProfileTab 
            coachProfile={coachProfile} 
            user={user} 
            showEditProfile={showEditProfile} 
            setShowEditProfile={setShowEditProfile}
            handleUpdateCoachProfile={handleUpdateCoachProfile}
            handleUploadClick={handleUploadClick}
            fileInputRef={fileInputRef}
            uploadProfileImage={uploadProfileImageMutation.mutate}
          />
        )}
        
        {activeTab === 'sessions' && <SessionsTab />}
        
        {activeTab === 'notes' && <NotesTab />}
        
        {activeTab === 'availability' && <AvailabilityTab />}
      </div>
    </DashboardLayout>
  );
}