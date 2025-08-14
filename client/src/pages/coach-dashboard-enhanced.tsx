import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useLocation, useRoute } from 'wouter';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/use-auth';
import DashboardLayout from '@/layouts/dashboard-layout';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Loader2, CalendarDays, Calendar, CalendarClock, User, ArrowLeft, Plus, X, Check, AlertCircle, Clock, Upload, Save } from 'lucide-react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { format, parse, addHours } from 'date-fns';
import CoacheeSessionsList from '@/components/coaching/coachee-sessions-list';
import AssignedCoacheesList from '@/components/coaching/assigned-coachees-list';
import SessionNotesList from '@/components/coaching/session-notes-list';
import { DAYS_OF_WEEK } from '@/lib/constants';

// Types
interface CoachProfile {
  id: number;
  userId: number;
  name: string;
  email: string;
  bio: string | null;
  briefProfile: string | null;
  linkedinProfile: string | null;
  expertiseAreas: string[] | null;
  languages: string[] | null;
  location: string | null;
  profileImage: string | null;
  availability: {
    availabilitySlots: {
      date: string;
      startTime: string;
      endTime: string;
      status: 'available' | 'booked' | 'tentative';
      sessionId?: number;
    }[];
    recurringAvailability: {
      day: string;
      slots: { startTime: string; endTime: string }[];
      repeatWeekly: boolean;
    }[];
    generalAvailability: string;
    timezone: string;
  };
  isActive: boolean;
}

interface CoachSession {
  id: number;
  coachId: number;
  learnerId: number;
  status: string;
  scheduledAt: string;
  duration: number;
  topic: string;
  learnerName?: string;
  learnerEmail?: string;
  learnerProfileImage?: string;
  notes?: string;
  meetingType?: 'jitsi' | 'teams';
  meetingUrl?: string;
}

interface SessionNote {
  id: number;
  sessionId: number;
  content: string;
  createdAt: string;
  updatedAt: string;
  createdBy: number;
  noteType?: 'general' | 'action' | 'goal' | 'summary';
  actionDueDate?: string;
  actionAssignee?: string;
}

interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

const createCoachNavSections = (activeTab: string, onTabChange: (tab: string) => void) => [
  {
    id: 'overview',
    label: 'Overview',
    isActive: activeTab === 'overview',
    onClick: () => onTabChange('overview'),
  },
  {
    id: 'availability',
    label: 'Availability',
    isActive: activeTab === 'availability',
    onClick: () => onTabChange('availability'),
  },
  {
    id: 'sessions',
    label: 'Sessions',
    isActive: activeTab === 'sessions',
    onClick: () => onTabChange('sessions'),
  },
  {
    id: 'learners',
    label: 'Learners',
    isActive: activeTab === 'learners',
    onClick: () => onTabChange('learners'),
  },
  {
    id: 'notes',
    label: 'Session Notes',
    isActive: activeTab === 'notes',
    onClick: () => onTabChange('notes'),
  },
  {
    id: 'profile',
    label: 'Edit Profile',
    isActive: activeTab === 'profile',
    onClick: () => onTabChange('profile'),
  },
];

// Coach Dashboard
export default function CoachDashboard() {
  const { user, isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();
  const [location] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Extract the active tab from the URL parameters or default to "overview"
  const searchParams = new URLSearchParams(location.search);
  const defaultTab = searchParams.get('tab') || 'overview';
  
  // State
  const [activeTab, setActiveTab] = useState(defaultTab);
  const [isAddSlotDialogOpen, setIsAddSlotDialogOpen] = useState(false);
  const [isAddRecurringDialogOpen, setIsAddRecurringDialogOpen] = useState(false);
  const [generalAvailability, setGeneralAvailability] = useState('');
  const [timezone, setTimezone] = useState('UTC');

  // Forms
  const addSlotForm = useForm({
    defaultValues: {
      date: '',
      startTime: '',
      endTime: '',
    },
  });

  const addRecurringForm = useForm({
    defaultValues: {
      day: 'Monday',
      startTime: '',
      endTime: '',
      repeatWeekly: true,
    },
  });
  
  // Fetch the coach's profile
  const {
    data: coachProfileResponse,
    isLoading: profileLoading,
    error: profileError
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
  const coachSessions = coachSessionsResponse?.success ? coachSessionsResponse.data : [];
  const sessionNotes = coachNotesResponse?.success ? coachNotesResponse.data : [];
  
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
    },
    onError: (error) => {
      console.error("Error updating availability:", error);
      toast({
        title: 'Error',
        description: 'Failed to update availability. Please try again.',
        variant: 'destructive',
      });
    },
  });

  // Set up mutation for uploading profile image
  const uploadProfileImageMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      const response = await fetch(`/api/coaches/${coachProfile?.id}/profile-image`, {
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
      console.error("Error uploading profile image:", error);
      toast({
        title: 'Error',
        description: `Failed to upload image: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: 'destructive',
      });
    },
  });

  // Set up mutation for deleting availability slot
  const deleteAvailabilitySlotMutation = useMutation({
    mutationFn: async ({ index }: { index: number }) => {
      if (!coachProfile || !coachProfile.availability.availabilitySlots) {
        throw new Error('Coach profile or availability slots not found');
      }
      
      // Create a copy of the availability slots without the one being deleted
      const updatedSlots = [...coachProfile.availability.availabilitySlots];
      updatedSlots.splice(index, 1);
      
      const response = await fetch(`/api/coaches/${coachProfile.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          availability: {
            ...coachProfile.availability,
            availabilitySlots: updatedSlots,
          },
        }),
      });
      
      if (!response.ok) {
        throw new Error('Failed to delete availability slot');
      }
      
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: 'Success',
        description: 'Availability slot deleted successfully',
      });
      queryClient.invalidateQueries({ queryKey: ['/api/coach/profile'] });
    },
    onError: (error) => {
      console.error("Error deleting availability slot:", error);
      toast({
        title: 'Error',
        description: 'Failed to delete availability slot. Please try again.',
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

  // Function to handle tab changes and update URL
  const handleTabChange = (tab: string) => {
    // Update the active tab state
    setActiveTab(tab);
    
    // Update the URL with the new tab parameter
    const newSearchParams = new URLSearchParams(location.search);
    newSearchParams.set('tab', tab);
    setLocation({ search: newSearchParams.toString() });
  };
  
  // Create the coach navigation sections with activeTab and our tab change handler
  const coachNavSections = createCoachNavSections(activeTab, handleTabChange);
  
  // When a top menu item is clicked, select that section and update all UI components accordingly
  const handleTopMenuClick = (tab: string) => {
    console.log(`Top menu clicked: ${tab}`);
    
    // Use our new handleTabChange function to update both state and URL
    handleTabChange(tab);
  };
  
  // Handle submitting the add slot form
  const onAddSlotSubmit = (data: any) => {
    console.log("Adding availability slot with data:", data);
    
    // Ensure coach profile exists
    if (!coachProfile) {
      toast({
        title: 'Error',
        description: 'Coach profile not found.',
        variant: 'destructive',
      });
      return;
    }
    
    // Create a copy of the current slots or initialize if undefined
    const currentSlots = coachProfile.availability?.availabilitySlots || [];
    
    // Create the new slot
    const newSlot = {
      date: data.date,
      startTime: data.startTime,
      endTime: data.endTime,
      status: 'available' as const, // Add this with the correct typing
    };
    
    // Add the new slot
    const updatedSlots = [...currentSlots, newSlot];
    
    // Update the coach's availability
    addAvailabilityMutation.mutate({
      availability: {
        ...coachProfile.availability,
        availabilitySlots: updatedSlots,
      },
    });
    
    // Close the dialog and reset the form
    setIsAddSlotDialogOpen(false);
    addSlotForm.reset();
  };
  
  // Handle submitting the add recurring availability form
  const onAddRecurringSubmit = (data: any) => {
    console.log("Adding recurring availability with data:", data);
    
    // Ensure coach profile exists
    if (!coachProfile) {
      toast({
        title: 'Error',
        description: 'Coach profile not found.',
        variant: 'destructive',
      });
      return;
    }
    
    // Create a copy of the current recurring availability or initialize if undefined
    const currentRecurring = coachProfile.availability?.recurringAvailability || [];
    
    // Find if there's already an entry for this day
    const existingDayIndex = currentRecurring.findIndex(r => r.day === data.day);
    
    let updatedRecurring;
    
    if (existingDayIndex >= 0) {
      // Update the existing day's slots
      updatedRecurring = [...currentRecurring];
      const currentSlots = updatedRecurring[existingDayIndex].slots || [];
      updatedRecurring[existingDayIndex] = {
        ...updatedRecurring[existingDayIndex],
        slots: [...currentSlots, { startTime: data.startTime, endTime: data.endTime }],
        repeatWeekly: data.repeatWeekly,
      };
    } else {
      // Add a new day entry
      const newRecurring = {
        day: data.day,
        slots: [{ startTime: data.startTime, endTime: data.endTime }],
        repeatWeekly: data.repeatWeekly,
      };
      
      updatedRecurring = [...currentRecurring, newRecurring];
    }
    
    // Update the coach's availability
    addAvailabilityMutation.mutate({
      availability: {
        ...coachProfile.availability,
        recurringAvailability: updatedRecurring,
      },
    });
    
    // Close the dialog and reset the form
    setIsAddRecurringDialogOpen(false);
    addRecurringForm.reset();
  };
  
  // Handle deleting an availability slot
  const handleDeleteSlot = (index: number) => {
    console.log(`Deleting slot at index ${index}`);
    
    // Ensure the coach profile exists
    if (!coachProfile) {
      toast({
        title: 'Error',
        description: 'Coach profile not found.',
        variant: 'destructive',
      });
      return;
    }
    
    // Confirm deletion
    if (window.confirm('Are you sure you want to delete this availability slot?')) {
      deleteAvailabilitySlotMutation.mutate({ index });
    }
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
  
  // Set up form for updating coach profile
  const updateCoachMutation = useMutation({
    mutationFn: async (updateData: Partial<CoachProfile>) => {
      const response = await fetch(`/api/coaches/${coachProfile?.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updateData),
      });
      
      if (!response.ok) {
        throw new Error('Failed to update coach profile');
      }
      
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: 'Success',
        description: 'Profile updated successfully',
      });
      queryClient.invalidateQueries({ queryKey: ['/api/coach/profile'] });
    },
    onError: (error) => {
      console.error("Error updating profile:", error);
      toast({
        title: 'Error',
        description: 'Failed to update profile. Please try again.',
        variant: 'destructive',
      });
    },
  });
  
  const handleProfileImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    const formData = new FormData();
    formData.append('profileImage', file);
    
    uploadProfileImageMutation.mutate(formData);
  };
  
  // If data is loading, show a loading spinner
  if (profileLoading) {
    return (
      <DashboardLayout initialActiveSection="coaching">
        <div className="p-6 flex justify-center items-center min-h-[calc(100vh-120px)]">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </DashboardLayout>
    );
  }
  
  // If there's an error, show an error message
  if (profileError) {
    return (
      <DashboardLayout initialActiveSection="coaching">
        <div className="p-6 flex flex-col items-center justify-center min-h-[calc(100vh-120px)]">
          <AlertCircle className="h-12 w-12 text-destructive mb-4" />
          <h2 className="text-xl font-bold mb-2">Error Loading Profile</h2>
          <p className="text-muted-foreground mb-4 text-center max-w-md">
            We encountered an error while loading your coach profile. Please try again later.
          </p>
          <Button onClick={() => queryClient.invalidateQueries({ queryKey: ['/api/coach/profile'] })}>
            Retry
          </Button>
        </div>
      </DashboardLayout>
    );
  }
  
  // If the user isn't a coach and not an admin, redirect to the coaching landing page
  if (!user?.isAdmin && user?.userType !== 'coach') {
    setLocation('/coaching');
    return null;
  }
  
  return (
    <DashboardLayout initialActiveSection="coaching">
      <div className="container py-6">
        {/* Back button */}
        <Button
          variant="ghost"
          onClick={() => setLocation('/coaching')}
          className="mb-4"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Coaching
        </Button>
        
        {/* Header */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-6">
          <div className="flex items-center mb-4 md:mb-0">
            <div className="mr-4 relative group">
              <div className="h-20 w-20 rounded-full bg-muted flex items-center justify-center overflow-hidden">
                {coachProfile?.profileImage ? (
                  <img 
                    src={coachProfile.profileImage} 
                    alt={`${coachProfile.name}'s profile`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <User className="h-10 w-10 text-muted-foreground" />
                )}
              </div>
              <div className="absolute inset-0 bg-black/40 rounded-full opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                <label htmlFor="profile-image-upload" className="cursor-pointer w-full h-full flex items-center justify-center">
                  <Upload className="h-6 w-6 text-white" />
                  <input
                    id="profile-image-upload"
                    type="file"
                    className="hidden"
                    accept="image/*"
                    onChange={handleProfileImageChange}
                  />
                </label>
              </div>
            </div>
            <div>
              <h1 className="text-2xl font-bold">{coachProfile?.name || 'Coach Profile'}</h1>
              <p className="text-muted-foreground">{coachProfile?.email}</p>
            </div>
          </div>
          
          <div className="flex space-x-2">
            <Button variant="outline" onClick={() => setLocation(`/coaching/profile/${coachProfile?.id}`)}>
              View Public Profile
            </Button>
          </div>
        </div>
        
        {/* Navigation Tabs */}
        <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-4">
          <TabsList className="grid grid-cols-2 md:grid-cols-6 gap-2">
            {coachNavSections.map((section) => (
              <TabsTrigger
                key={section.id}
                value={section.id}
                className={section.isActive ? 'bg-primary/5' : ''}
              >
                {section.label}
              </TabsTrigger>
            ))}
          </TabsList>
          
          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Upcoming Sessions</CardTitle>
                  <CardDescription>Your scheduled coaching sessions</CardDescription>
                </CardHeader>
                <CardContent>
                  {coachSessions && coachSessions.length > 0 ? (
                    <div className="space-y-4">
                      {coachSessions
                        .filter(s => new Date(s.scheduledAt) >= new Date())
                        .slice(0, 3)
                        .map((session) => (
                          <div key={session.id} className="flex items-center justify-between p-3 border rounded-lg">
                            <div>
                              <h3 className="font-medium">{session.topic}</h3>
                              <div className="text-sm text-muted-foreground flex items-center">
                                <CalendarDays className="mr-1 h-3 w-3" />
                                {new Date(session.scheduledAt).toLocaleDateString()} at {new Date(session.scheduledAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </div>
                              <div className="text-sm">
                                with {session.learnerName}
                              </div>
                            </div>
                            <Badge variant={session.status === 'scheduled' ? 'outline' : session.status === 'completed' ? 'secondary' : 'default'}>
                              {session.status}
                            </Badge>
                          </div>
                        ))}
                    </div>
                  ) : (
                    <div className="text-center py-6">
                      <CalendarClock className="mx-auto h-10 w-10 text-muted-foreground mb-2" />
                      <h3 className="text-lg font-medium">No Upcoming Sessions</h3>
                      <p className="text-muted-foreground mb-4">You don't have any upcoming coaching sessions scheduled.</p>
                    </div>
                  )}
                </CardContent>
                <CardFooter className="border-t px-6 py-4">
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => handleTabChange('sessions')}
                  >
                    View All Sessions
                  </Button>
                </CardFooter>
              </Card>
              
              <Card>
                <CardHeader>
                  <CardTitle>Assigned Learners</CardTitle>
                  <CardDescription>Learners assigned to you for coaching</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-[300px] overflow-y-auto">
                    <AssignedCoacheesList coachId={coachProfile?.id || 0} preview={true} />
                  </div>
                </CardContent>
                <CardFooter className="border-t px-6 py-4">
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => handleTabChange('learners')}
                  >
                    View All Learners
                  </Button>
                </CardFooter>
              </Card>
            </div>
          </TabsContent>
          
          {/* Availability Tab */}
          <TabsContent value="availability" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>General Availability</CardTitle>
                <CardDescription>Describe your general coaching availability</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="general-availability">General Availability Description</Label>
                  <Textarea
                    id="general-availability"
                    placeholder="E.g. 'Available on weekdays from 9 AM to 5 PM Eastern Time.'"
                    value={generalAvailability}
                    onChange={(e) => setGeneralAvailability(e.target.value)}
                    className="min-h-[100px]"
                  />
                  <p className="text-sm text-muted-foreground">
                    This description will be visible to learners on your profile page.
                  </p>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="timezone">Timezone</Label>
                  <Select value={timezone} onValueChange={setTimezone}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select timezone" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="UTC">UTC</SelectItem>
                      <SelectItem value="America/New_York">Eastern Time (ET)</SelectItem>
                      <SelectItem value="America/Chicago">Central Time (CT)</SelectItem>
                      <SelectItem value="America/Denver">Mountain Time (MT)</SelectItem>
                      <SelectItem value="America/Los_Angeles">Pacific Time (PT)</SelectItem>
                      <SelectItem value="Europe/London">London (GMT)</SelectItem>
                      <SelectItem value="Europe/Paris">Central European Time</SelectItem>
                      <SelectItem value="Asia/Kolkata">India (IST)</SelectItem>
                      <SelectItem value="Asia/Singapore">Singapore/Malaysia</SelectItem>
                      <SelectItem value="Asia/Tokyo">Japan</SelectItem>
                      <SelectItem value="Australia/Sydney">Sydney</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
              <CardFooter className="border-t px-6 py-4">
                <Button
                  onClick={handleUpdateGeneralAvailability}
                  disabled={updateCoachMutation.isPending}
                  className="w-full"
                >
                  {updateCoachMutation.isPending && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  Save General Availability
                </Button>
              </CardFooter>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Add Specific Availability Slots</CardTitle>
                <CardDescription>Set specific dates and times when you're available for coaching sessions</CardDescription>
              </CardHeader>
              <CardContent>
                <Button 
                  onClick={() => setIsAddSlotDialogOpen(true)}
                  className="w-full"
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Add Availability Slot
                </Button>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Your Availability Slots</CardTitle>
                <CardDescription>Manage your specific availability time slots</CardDescription>
              </CardHeader>
              <CardContent>
                {console.log("[DASHBOARD DEBUG] Showing coach availability slots:", coachProfile?.availability?.availabilitySlots)}
                
                {coachProfile?.availability?.availabilitySlots && coachProfile.availability.availabilitySlots.length > 0 ? (
                  <div className="space-y-4">
                    {/* Status Filter Buttons */}
                    <div className="mb-4">
                      <h4 className="text-sm font-medium mb-2">Filter by status:</h4>
                      <div className="flex flex-wrap gap-2">
                        <Badge variant="outline" className="cursor-pointer bg-slate-50">
                          All ({coachProfile.availability.availabilitySlots.length})
                        </Badge>
                        <Badge variant="outline" className="cursor-pointer bg-green-50 border-green-200 text-green-700">
                          Available ({coachProfile.availability.availabilitySlots.filter(s => s.status === 'available').length})
                        </Badge>
                        <Badge variant="outline" className="cursor-pointer bg-blue-50 border-blue-200 text-blue-700">
                          Booked ({coachProfile.availability.availabilitySlots.filter(s => s.status === 'booked').length})
                        </Badge>
                      </div>
                    </div>

                    {/* Slot List */}
                    {coachProfile.availability.availabilitySlots
                      // Important: Sort by date+time for clear presentation
                      .sort((a, b) => {
                        // Sort by date first
                        const dateA = new Date(a.date);
                        const dateB = new Date(b.date);
                        if (dateA.getTime() !== dateB.getTime()) {
                          return dateA.getTime() - dateB.getTime();
                        }
                        
                        // Then by start time
                        const [hoursA, minutesA] = a.startTime.split(':').map(Number);
                        const [hoursB, minutesB] = b.startTime.split(':').map(Number);
                        const timeA = hoursA * 60 + minutesA;
                        const timeB = hoursB * 60 + minutesB;
                        return timeA - timeB;
                      })
                      .map((slot, index) => {
                        // Define how the slot should look based on its status
                        let slotClasses = "flex items-center justify-between p-3 border rounded-lg ";
                        let statusBadge;
                        
                        // Set styling and badge based on slot status
                        if (slot.status === 'booked') {
                          slotClasses += "bg-blue-50 border-blue-200";
                          statusBadge = (
                            <div className="flex items-center space-x-2">
                              <Badge variant="outline" className="bg-blue-100 text-blue-800 border-blue-200">
                                Booked
                              </Badge>
                              {slot.sessionId && (
                                <span className="text-xs text-blue-700">
                                  Session #{slot.sessionId}
                                </span>
                              )}
                            </div>
                          );
                        } else if (slot.status === 'tentative') {
                          slotClasses += "bg-yellow-50 border-yellow-200";
                          statusBadge = (
                            <Badge variant="outline" className="bg-yellow-100 text-yellow-800 border-yellow-200">
                              Tentative
                            </Badge>
                          );
                        } else {
                          // Default 'available' status
                          slotClasses += "bg-green-50 border-green-200";
                          statusBadge = (
                            <Badge variant="outline" className="bg-green-100 text-green-800 border-green-200">
                              Available
                            </Badge>
                          );
                        }
                        
                        return (
                          <div key={index} className={slotClasses}>
                            <div>
                              <div className="flex items-center">
                                <CalendarDays className="mr-2 h-4 w-4 text-muted-foreground" />
                                <span className="font-medium">
                                  {new Date(slot.date).toLocaleDateString('en-US', {
                                    weekday: 'short',
                                    month: 'short',
                                    day: 'numeric',
                                  })}
                                </span>
                              </div>
                              <div className="flex items-center mt-1 ml-6">
                                <Clock className="mr-2 h-3 w-3 text-muted-foreground" />
                                <span className="text-sm text-muted-foreground">
                                  {slot.startTime} - {slot.endTime}
                                </span>
                              </div>
                            </div>
                            
                            <div className="flex items-center space-x-2">
                              {statusBadge}
                              
                              {/* Only show delete button for available slots */}
                              {slot.status === 'available' && (
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => handleDeleteSlot(index)}
                                  className="h-8 w-8 text-destructive"
                                >
                                  <X className="h-4 w-4" />
                                </Button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                  </div>
                ) : (
                  <div className="text-center py-6">
                    <Calendar className="mx-auto h-10 w-10 text-muted-foreground mb-2" />
                    <h3 className="text-lg font-medium">No Availability Slots</h3>
                    <p className="text-muted-foreground mb-4">
                      You haven't added any specific availability slots yet.
                    </p>
                    <Button onClick={() => setIsAddSlotDialogOpen(true)}>
                      <Plus className="mr-2 h-4 w-4" />
                      Add Your First Slot
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Recurring Availability</CardTitle>
                <CardDescription>
                  Set regular weekly patterns for your coaching availability
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button
                  onClick={() => setIsAddRecurringDialogOpen(true)}
                  className="w-full mb-4"
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Add Recurring Availability
                </Button>
                
                {coachProfile?.availability?.recurringAvailability && coachProfile.availability.recurringAvailability.length > 0 ? (
                  <div className="space-y-4">
                    {coachProfile.availability.recurringAvailability
                      .sort((a, b) => DAYS_OF_WEEK.indexOf(a.day as any) - DAYS_OF_WEEK.indexOf(b.day as any))
                      .map((recurring, dayIndex) => (
                        <div key={dayIndex} className="border rounded-lg p-3">
                          <div className="flex items-center justify-between mb-2">
                            <h3 className="font-medium flex items-center">
                              <Calendar className="mr-2 h-4 w-4 text-primary" />
                              {recurring.day} {recurring.repeatWeekly ? '(Weekly)' : ''}
                            </h3>
                          </div>
                          <div className="space-y-2 ml-6">
                            {recurring.slots && recurring.slots.length > 0 ? (
                              recurring.slots.map((slot, slotIndex) => (
                                <div key={slotIndex} className="flex items-center justify-between">
                                  <div className="flex items-center">
                                    <Clock className="mr-2 h-3 w-3 text-muted-foreground" />
                                    <span className="text-sm">
                                      {slot.startTime} - {slot.endTime}
                                    </span>
                                  </div>
                                </div>
                              ))
                            ) : (
                              <p className="text-sm text-muted-foreground">No time slots specified for this day.</p>
                            )}
                          </div>
                        </div>
                      ))}
                  </div>
                ) : (
                  <div className="text-center py-4">
                    <p className="text-muted-foreground">
                      You haven't set up any recurring availability patterns yet.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
          
          {/* Sessions Tab */}
          <TabsContent value="sessions" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Your Coaching Sessions</CardTitle>
                <CardDescription>View and manage all your coaching sessions</CardDescription>
              </CardHeader>
              <CardContent>
                <CoacheeSessionsList coachId={coachProfile?.id || 0} />
              </CardContent>
            </Card>
          </TabsContent>
          
          {/* Learners Tab */}
          <TabsContent value="learners" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Your Assigned Learners</CardTitle>
                <CardDescription>Learners who are assigned to you for coaching</CardDescription>
              </CardHeader>
              <CardContent>
                <AssignedCoacheesList coachId={coachProfile?.id || 0} />
              </CardContent>
            </Card>
          </TabsContent>
          
          {/* Session Notes Tab */}
          <TabsContent value="notes" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Session Notes</CardTitle>
                <CardDescription>Notes from your coaching sessions</CardDescription>
              </CardHeader>
              <CardContent>
                <SessionNotesList />
              </CardContent>
            </Card>
          </TabsContent>
          
          {/* Profile Tab */}
          <TabsContent value="profile" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Edit Your Profile</CardTitle>
                <CardDescription>Update your coaching profile information</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {/* Basic profile form would go here */}
                  <p className="text-center text-muted-foreground">
                    Profile editing feature coming soon.
                    For now, please contact an administrator to update your profile details.
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
      
      {/* Dialog for adding specific availability slot */}
      <Dialog open={isAddSlotDialogOpen} onOpenChange={setIsAddSlotDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Add Availability Slot</DialogTitle>
            <DialogDescription>
              Add a specific date and time when you're available for coaching.
            </DialogDescription>
          </DialogHeader>
          
          <form onSubmit={addSlotForm.handleSubmit(onAddSlotSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="date">Date</Label>
              <Input
                id="date"
                type="date"
                min={new Date().toISOString().split('T')[0]}
                {...addSlotForm.register('date', { required: true })}
              />
              {addSlotForm.formState.errors.date && (
                <p className="text-sm text-destructive">Date is required</p>
              )}
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="startTime">Start Time</Label>
                <Input
                  id="startTime"
                  type="time"
                  {...addSlotForm.register('startTime', { required: true })}
                />
                {addSlotForm.formState.errors.startTime && (
                  <p className="text-sm text-destructive">Start time is required</p>
                )}
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="endTime">End Time</Label>
                <Input
                  id="endTime"
                  type="time"
                  {...addSlotForm.register('endTime', { required: true })}
                />
                {addSlotForm.formState.errors.endTime && (
                  <p className="text-sm text-destructive">End time is required</p>
                )}
              </div>
            </div>
            
            <DialogFooter>
              <Button type="submit" disabled={addAvailabilityMutation.isPending}>
                {addAvailabilityMutation.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Add Slot
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      
      {/* Dialog for adding recurring availability */}
      <Dialog open={isAddRecurringDialogOpen} onOpenChange={setIsAddRecurringDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Add Recurring Availability</DialogTitle>
            <DialogDescription>
              Set a recurring weekly availability pattern.
            </DialogDescription>
          </DialogHeader>
          
          <form onSubmit={addRecurringForm.handleSubmit(onAddRecurringSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="day">Day of Week</Label>
              <Select
                defaultValue={addRecurringForm.getValues('day')}
                onValueChange={(value) => addRecurringForm.setValue('day', value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a day" />
                </SelectTrigger>
                <SelectContent>
                  {DAYS_OF_WEEK.map((day) => (
                    <SelectItem key={day} value={day}>
                      {day}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="rec-startTime">Start Time</Label>
                <Input
                  id="rec-startTime"
                  type="time"
                  {...addRecurringForm.register('startTime', { required: true })}
                />
                {addRecurringForm.formState.errors.startTime && (
                  <p className="text-sm text-destructive">Start time is required</p>
                )}
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="rec-endTime">End Time</Label>
                <Input
                  id="rec-endTime"
                  type="time"
                  {...addRecurringForm.register('endTime', { required: true })}
                />
                {addRecurringForm.formState.errors.endTime && (
                  <p className="text-sm text-destructive">End time is required</p>
                )}
              </div>
            </div>
            
            <div className="flex items-center space-x-2">
              <Switch
                id="repeatWeekly"
                checked={addRecurringForm.getValues('repeatWeekly')}
                onCheckedChange={(checked) => addRecurringForm.setValue('repeatWeekly', checked)}
              />
              <Label htmlFor="repeatWeekly">Repeat Weekly</Label>
            </div>
            
            <DialogFooter>
              <Button type="submit" disabled={addAvailabilityMutation.isPending}>
                {addAvailabilityMutation.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Add Recurring Slot
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}