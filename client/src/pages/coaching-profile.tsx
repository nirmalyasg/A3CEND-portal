import { useQuery, useMutation } from "@tanstack/react-query";
import { Coach } from "@shared/schema";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter, CardDescription } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { 
  Loader2, ArrowLeft, Briefcase, MapPin, Clock, Edit, Save, X, Upload, 
  CalendarDays, CalendarClock, Plus, Mail, Globe2, Globe, Languages, Award,
  User, Info, Calendar as CalendarIcon, CalendarRange, Clock2, Clock3, 
  Clock4, ClockIcon, Building2, ClipboardList, ExternalLink, Tags, UserPlus
} from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { useState, useRef, useEffect } from "react";
import { useForm } from "react-hook-form";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, SelectGroup, SelectLabel } from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { format, parseISO } from "date-fns";
import { Label } from "@/components/ui/label";
import { SiLinkedin } from "react-icons/si";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import AssignLearnersDialog from "@/components/dialogs/assign-learners-dialog";
import AssignedCoacheesList from "@/components/coaching/assigned-coachees-list";

/**
 * Interface that matches the Coach schema from shared/schema.ts with
 * exact field structure for form submission
 */
interface CoachFormValues {
  id?: number;
  userId?: number;
  name: string;
  email: string;
  bio: string;
  briefProfile: string;
  linkedinProfile: string;
  certifications: string[];
  expertiseAreas: string[];
  languages: string[];
  location: string;
  profileImage?: string;
  topics?: number[]; // Special field for handling coach topic relationships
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
  currency?: string;
  isActive?: boolean;
}

/**
 * Interface for coaching topics data
 */
interface CoachingTopic {
  id: number;
  name: string;
  description?: string;
  skillIds?: number[];
}

const DAYS_OF_WEEK = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;

export default function CoachingProfilePage({ params }: { params?: { id: string } }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const routeParams = useParams<{ id: string }>();
  const coachId = params?.id || routeParams.id;
  
  const [isEditing, setIsEditing] = useState(false);
  const [isAddingSlot, setIsAddingSlot] = useState(false);
  const [isAddingRecurring, setIsAddingRecurring] = useState(false);
  const [isAssignLearnersDialogOpen, setIsAssignLearnersDialogOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date>();
  const [availabilityStartTime, setAvailabilityStartTime] = useState("");
  const [availabilityEndTime, setAvailabilityEndTime] = useState("");
  const [selectedDay, setSelectedDay] = useState<string>("");
  const [recurringStartTime, setRecurringStartTime] = useState("");
  const [recurringEndTime, setRecurringEndTime] = useState("");
  const [repeatWeekly, setRepeatWeekly] = useState(true);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const { data: coach, isLoading, isError } = useQuery<Coach>({
    queryKey: ['/api/coaches', coachId],
    queryFn: async () => {
      console.log(`Fetching coach with ID: ${coachId}`);
      const result = await fetch(`/api/coaches/${coachId}`);
      if (!result.ok) {
        console.error(`Error fetching coach: ${result.status}`);
        throw new Error('Failed to load coach profile');
      }
      const response = await result.json();
      console.log('Coach data received:', JSON.stringify(response, null, 2));
      
      // Check if the response includes a data property, which is common in our API structure
      if (response.data) {
        return response.data;
      }
      
      return response;
    },
    enabled: !!coachId,
    retryOnMount: true,
    retry: 1 // Only retry once to avoid excessive logging
  });
  
  const { data: topicData } = useQuery<CoachingTopic[]>({
    queryKey: ['/api/coaching-topics'],
    enabled: !isLoading && !isError
  });
  
  // Get coach topic IDs from the coach-topic associations
  // We need to handle this separately since 'topics' is not directly in the Coach schema
  // but accessed through a separate API call or relationship
  const [coachTopicIds, setCoachTopicIds] = useState<number[]>([]);
  
  // When coach data loads, fetch their topics if needed
  useEffect(() => {
    if (coach?.id) {
      // For now, if we have a topics array directly in the coach object, use it
      // This may be populated by the backend via a join or separate API call
      const topics = (coach as any).topics;
      if (Array.isArray(topics)) {
        setCoachTopicIds(topics);
      }
    }
  }, [coach]);
  
  // Filter topicData to only include topics relevant to this coach
  const coachTopics = topicData?.filter((topic) => {
    return coachTopicIds.includes(topic.id);
  });
  
  const form = useForm<CoachFormValues>({
    defaultValues: {
      name: "",
      email: "",
      bio: "",
      location: "",
      languages: [],
      topics: [],
      briefProfile: "",
      linkedinProfile: "",
      certifications: [],
      availability: {
        generalAvailability: "",
        timezone: "UTC",
        availabilitySlots: [],
        recurringAvailability: []
      },
      expertiseAreas: []
    }
  });
  
  const updateCoachMutation = useMutation({
    mutationFn: async (data: Partial<CoachFormValues>) => {
      return apiRequest(`/api/coaches/${coachId}`, {
        method: "PATCH",
        body: JSON.stringify(data)
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/coaches', coachId] });
      toast({
        title: "Success",
        description: "Coach profile updated successfully."
      });
      setIsEditing(false);
    },
    onError: (error) => {
      console.error("Error updating coach:", error);
      toast({
        title: "Error",
        description: "Failed to update coach profile. Please try again.",
        variant: "destructive"
      });
    }
  });
  
  const uploadProfileImageMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      return apiRequest(`/api/coaches/${coachId}/upload-profile-image`, {
        method: "POST",
        body: formData,
        headers: {
          // Don't set Content-Type here, it will be set automatically with FormData
        }
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/coaches', coachId] });
      toast({
        title: "Success",
        description: "Profile image uploaded successfully."
      });
    },
    onError: (error) => {
      console.error("Error uploading profile image:", error);
      toast({
        title: "Error",
        description: "Failed to upload profile image. Please try again.",
        variant: "destructive"
      });
    }
  });
  
  // Update form values when coach data is loaded
  useEffect(() => {
    if (coach) {
      console.log("Loading coach data into form:", JSON.stringify(coach, null, 2));
      
      // Ensure availability object has all required properties
      const rawAvailabilityObj = coach.availability || {};
      
      // Properly type the availability object
      const availabilityObj = {
        generalAvailability: typeof rawAvailabilityObj.generalAvailability === 'string' ? 
          rawAvailabilityObj.generalAvailability : '',
        timezone: typeof rawAvailabilityObj.timezone === 'string' ? 
          rawAvailabilityObj.timezone : 'UTC',
        availabilitySlots: Array.isArray(rawAvailabilityObj.availabilitySlots) ? 
          rawAvailabilityObj.availabilitySlots : [],
        recurringAvailability: Array.isArray(rawAvailabilityObj.recurringAvailability) ? 
          rawAvailabilityObj.recurringAvailability : []
      };
      
      // Safely handle email to prevent null errors
      const email = coach.email || "";
      
      // Use the coach topic IDs if they exist
      const topics = coachTopicIds || [];
      
      form.reset({
        name: coach.name || "",
        email: email,
        bio: coach.bio || "",
        location: coach.location || "",
        languages: Array.isArray(coach.languages) ? coach.languages : [],
        topics: topics,
        briefProfile: coach.briefProfile || "",
        linkedinProfile: coach.linkedinProfile || "",
        certifications: Array.isArray(coach.certifications) ? coach.certifications : [],
        availability: {
          generalAvailability: availabilityObj.generalAvailability || "",
          timezone: availabilityObj.timezone || "UTC",
          availabilitySlots: Array.isArray(availabilityObj.availabilitySlots) 
            ? availabilityObj.availabilitySlots 
            : [],
          recurringAvailability: Array.isArray(availabilityObj.recurringAvailability) 
            ? availabilityObj.recurringAvailability 
            : []
        },
        expertiseAreas: Array.isArray(coach.expertiseAreas) ? coach.expertiseAreas : []
      });
    }
  }, [coach, form, coachTopicIds]);
  
  const onSubmit = (data: CoachFormValues) => {
    // Create a safe copy of the data to manipulate
    const submissionData = { ...data };
    
    // Ensure empty arrays are properly initialized
    if (!submissionData.languages) submissionData.languages = [];
    if (!submissionData.topics) submissionData.topics = [];
    if (!submissionData.certifications) submissionData.certifications = [];
    if (!submissionData.expertiseAreas) submissionData.expertiseAreas = [];
    
    // Ensure availability structure is correct
    if (!submissionData.availability) {
      submissionData.availability = {
        generalAvailability: "",
        timezone: "UTC",
        availabilitySlots: [],
        recurringAvailability: []
      };
    } else {
      if (!submissionData.availability.availabilitySlots) submissionData.availability.availabilitySlots = [];
      if (!submissionData.availability.recurringAvailability) submissionData.availability.recurringAvailability = [];
    }
    
    // Remove any undefined or null values
    Object.keys(submissionData).forEach(key => {
      if (submissionData[key as keyof CoachFormValues] === undefined || 
          submissionData[key as keyof CoachFormValues] === null) {
        delete submissionData[key as keyof CoachFormValues];
      }
    });
    
    updateCoachMutation.mutate(submissionData);
  };

  const handleUploadClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };
  
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    // Check file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "Error",
        description: "File size must be less than 5MB.",
        variant: "destructive"
      });
      return;
    }
    
    // Check file type (only images)
    if (!file.type.startsWith('image/')) {
      toast({
        title: "Error",
        description: "Only image files are allowed.",
        variant: "destructive"
      });
      return;
    }
    
    const formData = new FormData();
    formData.append('profileImage', file);
    
    uploadProfileImageMutation.mutate(formData);
  };
  
  const handleAddAvailabilitySlot = () => {
    if (!selectedDate || !availabilityStartTime || !availabilityEndTime) {
      toast({
        title: "Error",
        description: "Please select a date and time range.",
        variant: "destructive"
      });
      return;
    }
    
    // Validate that end time is after start time
    const startTimeMinutes = getMinutesFromTimeString(availabilityStartTime);
    const endTimeMinutes = getMinutesFromTimeString(availabilityEndTime);
    
    if (endTimeMinutes <= startTimeMinutes) {
      toast({
        title: "Error",
        description: "End time must be after start time.",
        variant: "destructive"
      });
      return;
    }
    
    const formattedDate = format(selectedDate, "yyyy-MM-dd");
    
    const currentSlots = form.getValues("availability.availabilitySlots") || [];
    const newSlot = {
      date: formattedDate,
      startTime: availabilityStartTime,
      endTime: availabilityEndTime,
      status: 'available' as 'available' | 'booked' | 'tentative'
    };
    
    const updatedSlots = [...currentSlots, newSlot];
    form.setValue("availability.availabilitySlots", updatedSlots);
    
    // Reset fields
    setSelectedDate(undefined);
    setAvailabilityStartTime("");
    setAvailabilityEndTime("");
    setIsAddingSlot(false);
    
    toast({
      title: "Success",
      description: "Availability slot added."
    });
  };
  
  const handleAddRecurringAvailability = () => {
    if (!selectedDay || !recurringStartTime || !recurringEndTime) {
      toast({
        title: "Error",
        description: "Please select a day and time range.",
        variant: "destructive"
      });
      return;
    }
    
    // Validate that end time is after start time
    const startTimeMinutes = getMinutesFromTimeString(recurringStartTime);
    const endTimeMinutes = getMinutesFromTimeString(recurringEndTime);
    
    if (endTimeMinutes <= startTimeMinutes) {
      toast({
        title: "Error",
        description: "End time must be after start time.",
        variant: "destructive"
      });
      return;
    }
    
    const currentRecurring = form.getValues("availability.recurringAvailability") || [];
    let updatedRecurring;
    
    // Check if the day already exists in the recurring availability
    const existingDayIndex = currentRecurring.findIndex(item => item.day === selectedDay);
    
    if (existingDayIndex !== -1) {
      // Add slot to existing day
      const dayItem = currentRecurring[existingDayIndex];
      const slots = dayItem.slots || [];
      const updatedSlots = [
        ...slots,
        {
          startTime: recurringStartTime,
          endTime: recurringEndTime
        }
      ];
      
      const updatedDayItem = {
        ...dayItem,
        repeatWeekly,
        slots: updatedSlots
      };
      
      updatedRecurring = [
        ...currentRecurring.slice(0, existingDayIndex),
        updatedDayItem,
        ...currentRecurring.slice(existingDayIndex + 1)
      ];
    } else {
      // Create new day item
      const newDayItem = {
        day: selectedDay,
        repeatWeekly,
        slots: [
          {
            startTime: recurringStartTime,
            endTime: recurringEndTime
          }
        ]
      };
      
      updatedRecurring = [...currentRecurring, newDayItem];
    }
    
    form.setValue("availability.recurringAvailability", updatedRecurring);
    
    // Reset fields
    setSelectedDay("");
    setRecurringStartTime("");
    setRecurringEndTime("");
    setRepeatWeekly(true);
    setIsAddingRecurring(false);
    
    toast({
      title: "Success",
      description: "Recurring availability added."
    });
  };
  
  const getMinutesFromTimeString = (timeString: string) => {
    const [hours, minutes] = timeString.split(":").map(Number);
    return hours * 60 + minutes;
  };
  
  const removeAvailabilitySlot = (index: number) => {
    const currentSlots = form.getValues("availability.availabilitySlots") || [];
    const updatedSlots = currentSlots.filter((_, i) => i !== index);
    form.setValue("availability.availabilitySlots", updatedSlots);
  };
  
  const removeRecurringSlot = (dayIndex: number, slotIndex: number) => {
    const currentRecurring = form.getValues("availability.recurringAvailability") || [];
    const dayItem = currentRecurring[dayIndex];
    
    if (!dayItem || !dayItem.slots) return;
    
    const updatedSlots = dayItem.slots.filter((_, i) => i !== slotIndex);
    
    let updatedRecurring;
    
    if (updatedSlots.length === 0) {
      // If no slots remain, remove the entire day
      updatedRecurring = currentRecurring.filter((_, i) => i !== dayIndex);
    } else {
      // Update slots for the day
      const updatedDayItem = {
        ...dayItem,
        slots: updatedSlots
      };
      
      updatedRecurring = [
        ...currentRecurring.slice(0, dayIndex),
        updatedDayItem,
        ...currentRecurring.slice(dayIndex + 1)
      ];
    }
    
    form.setValue("availability.recurringAvailability", updatedRecurring);
  };

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="p-6 flex justify-center items-center min-h-[calc(100vh-120px)]">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </DashboardLayout>
    );
  }
  
  if (isError || !coach) {
    return (
      <DashboardLayout>
        <div className="p-6">
          <Button
            variant="ghost"
            onClick={() => navigate("/coaching")}
            className="mb-4"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Coaching
          </Button>
          
          <Card>
            <CardContent className="py-12">
              <div className="text-center">
                <h2 className="text-xl font-bold mb-2">Coach Not Found</h2>
                <p className="text-muted-foreground">The coach profile you're looking for doesn't exist or you don't have permission to view it.</p>
                <Button 
                  onClick={() => navigate("/coaching")} 
                  className="mt-4"
                >
                  Go Back to Coaching
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="container py-8 max-w-6xl mx-auto px-4 sm:px-6">
        {/* Back button with improved styling and animation */}
        <Button
          variant="ghost"
          onClick={() => navigate("/coaching")}
          className="mb-8 group hover:bg-primary/5 transition-all duration-200 border border-transparent hover:border-primary/10 shadow-sm"
          size="sm"
        >
          <ArrowLeft className="mr-2 h-4 w-4 text-primary transition-transform duration-200 group-hover:-translate-x-1" />
          <span className="font-medium">Back to Coaching</span>
        </Button>

        <div className="space-y-8">
          {/* Profile header with improved layout and styling */}
          <div className="bg-gradient-to-br from-white to-primary/5 dark:from-gray-800 dark:to-gray-900 rounded-xl p-8 shadow-md border border-primary/10 transition-all duration-300 hover:shadow-lg">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-8">
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
                <div className="relative group">
                  <div className="absolute -inset-0.5 bg-gradient-to-r from-primary/30 to-primary/10 rounded-full blur opacity-50 group-hover:opacity-75 transition duration-1000"></div>
                  <Avatar className="h-28 w-28 border-2 border-white dark:border-gray-700 shadow-md relative">
                    <AvatarImage 
                      src={coach.profileImage || undefined} 
                      alt={coach.name || 'Coach'} 
                      className="object-cover"
                    />
                    <AvatarFallback className="bg-primary/10 text-xl font-semibold">
                      {coach.name ? coach.name.split(' ').map(n => n[0]).join('').toUpperCase() : 'C'}
                    </AvatarFallback>
                  </Avatar>
                  {(user?.isAdmin || (user?.id && coach?.userId && user.id === coach.userId)) && (
                    <Button 
                      variant="outline" 
                      size="icon" 
                      className="absolute -bottom-2 -right-2 rounded-full shadow-sm hover:shadow-md hover:scale-110 bg-background transition-all duration-200 ease-in-out" 
                      onClick={handleUploadClick}
                    >
                      <Upload className="h-4 w-4 text-primary" />
                    </Button>
                  )}
                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    accept="image/*" 
                    onChange={handleFileChange} 
                    className="hidden" 
                  />
                </div>
                
                <div>
                  <h1 className="text-2xl md:text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-gray-900 to-primary dark:from-gray-100 dark:to-primary/80">
                    {coach?.name || 'Coach'}
                  </h1>
                  <div className="flex flex-wrap items-center gap-2 mt-2">
                    <Badge variant="secondary" className="text-primary font-medium shadow-sm">Coach</Badge>
                    {coach.isActive ? (
                      <Badge variant="outline" className="bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 border-green-100 dark:border-green-900/30 shadow-sm">
                        <span className="flex items-center gap-1">
                          <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></div>
                          Active
                        </span>
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="bg-gray-50 dark:bg-gray-900/20 text-gray-600 dark:text-gray-400 shadow-sm">
                        <span className="flex items-center gap-1">
                          <div className="w-1.5 h-1.5 rounded-full bg-gray-400"></div>
                          Inactive
                        </span>
                      </Badge>
                    )}
                  </div>
                  
                  <div className="flex flex-col gap-1.5 mt-3">
                    {coach.location && (
                      <div className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors">
                        <MapPin className="h-3.5 w-3.5 text-primary/70" />
                        <span>{coach.location}</span>
                      </div>
                    )}
                    
                    {user?.isAdmin && coach?.email && (
                      <div className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors">
                        <Mail className="h-3.5 w-3.5 text-primary/70" />
                        <span className="truncate max-w-[250px]" title={coach.email}>{coach.email}</span>
                      </div>
                    )}
                    
                    {coach?.linkedinProfile && (
                      <div className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors">
                        <SiLinkedin className="h-3.5 w-3.5 text-[#0072b1]" />
                        <a 
                          href={coach.linkedinProfile} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="hover:underline truncate max-w-[250px]"
                          title={coach.linkedinProfile}
                        >
                          LinkedIn Profile
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              </div>
              
              {(user?.isAdmin || (user?.id && coach?.userId && user.id === coach.userId)) && (
                <div className="flex flex-wrap gap-3">
                {user?.isAdmin && (
                  <Button 
                    variant="outline"
                    onClick={() => setIsAssignLearnersDialogOpen(true)}
                    className="flex items-center bg-white hover:bg-primary/10 border-primary/20 text-primary transition-all duration-200 shadow-sm hover:shadow"
                  >
                    <UserPlus className="h-4 w-4 mr-2" />
                    <span>Assign Learners</span>
                  </Button>
                )}
                <Button 
                  variant="outline"
                  onClick={() => setIsEditing(true)}
                  className="flex items-center bg-white hover:bg-primary/10 border-primary/20 text-primary transition-all duration-200 shadow-sm hover:shadow"
                >
                  <Edit className="h-4 w-4 mr-2" />
                  <span>Edit Profile</span>
                </Button>
              </div>
            )}
          </div>
          </div>

          {isEditing ? (
            <Card>
              <CardHeader>
                <CardTitle>Edit Profile</CardTitle>
              </CardHeader>
              <CardContent>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                    {/* Form fields - these are already well structured */}
                    {/* ... existing form fields ... */}
                    <div className="flex justify-end space-x-2 mt-6">
                      <Button 
                        type="button" 
                        variant="outline" 
                        onClick={() => setIsEditing(false)}
                      >
                        Cancel
                      </Button>
                      <Button 
                        type="submit" 
                        disabled={updateCoachMutation.isPending}
                      >
                        {updateCoachMutation.isPending ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Saving...
                          </>
                        ) : (
                          'Save Changes'
                        )}
                      </Button>
                    </div>
                  </form>
                </Form>
              </CardContent>
            </Card>
          ) : (
            <>
              {/* Admin Information Panel - Only visible to admins */}
              {user?.isAdmin && (
                <Card className="mb-6 border-primary/20 shadow-sm">
                  <CardHeader className="bg-primary/5 border-b border-primary/10 pb-3">
                    <CardTitle className="flex items-center text-primary text-lg">
                      <Info className="mr-2 h-5 w-5 text-primary/80" />
                      Admin Information
                    </CardTitle>
                    <CardDescription>
                      Detailed information only available to administrators
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="pt-5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-5">
                      <div className="bg-slate-50 dark:bg-slate-900/40 p-3 rounded-md">
                        <p className="font-medium text-xs uppercase tracking-wider text-muted-foreground mb-1">User ID</p>
                        <p className="font-mono text-sm truncate">{coach.userId}</p>
                      </div>
                      <div className="bg-slate-50 dark:bg-slate-900/40 p-3 rounded-md">
                        <p className="font-medium text-xs uppercase tracking-wider text-muted-foreground mb-1">Email</p>
                        <p className="font-mono text-sm truncate" title={coach.email || ''}>
                          {coach.email || 'Not set'}
                        </p>
                      </div>
                      <div className="bg-slate-50 dark:bg-slate-900/40 p-3 rounded-md">
                        <p className="font-medium text-xs uppercase tracking-wider text-muted-foreground mb-1">Status</p>
                        <div className="mt-1">
                          {coach.isActive ? (
                            <Badge variant="outline" className="bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 border-green-100 dark:border-green-900/30">
                              Active
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400">
                              Inactive
                            </Badge>
                          )}
                        </div>
                      </div>
                      <div className="bg-slate-50 dark:bg-slate-900/40 p-3 rounded-md">
                        <p className="font-medium text-xs uppercase tracking-wider text-muted-foreground mb-1">Created On</p>
                        <p className="font-mono text-sm truncate">
                          {coach.createdAt ? new Date(coach.createdAt).toLocaleDateString() : "N/A"}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Main Profile Content - Two Column Layout */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left Column - 2/3 width on large screens */}
                <div className="space-y-6 lg:col-span-2">
                  {/* About section with professional summary */}
                  <Card className="overflow-hidden shadow-sm hover:shadow-md transition-all duration-300">
                    <CardHeader className="bg-gradient-to-r from-background to-primary/5 border-b pb-4">
                      <CardTitle className="flex items-center text-xl">
                        <User className="h-5 w-5 mr-2 text-primary" />
                        About {coach?.name ? coach.name.split(' ')[0] : 'Coach'}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-6">
                      {coach?.briefProfile && (
                        <div className="mb-6 p-5 bg-muted/30 rounded-lg border-l-4 border-primary/70 italic relative">
                          <div className="absolute -top-3 -left-3 text-primary/20 text-5xl opacity-30">"</div>
                          <div className="relative z-10">"{coach.briefProfile}"</div>
                          <div className="absolute -bottom-3 -right-3 text-primary/20 text-5xl opacity-30">"</div>
                        </div>
                      )}
                      <div className="prose dark:prose-invert max-w-none">
                        <p className="leading-relaxed text-gray-700 dark:text-gray-300">{coach?.bio || "No bio available for this coach."}</p>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Areas of Expertise */}
                  {coachTopics && Array.isArray(coachTopics) && coachTopics.length > 0 && (
                    <Card className="shadow-sm hover:shadow-md transition-all duration-300">
                      <CardHeader className="pb-3 bg-gradient-to-r from-background to-primary/5 border-b">
                        <CardTitle className="flex items-center">
                          <div className="p-1.5 rounded-full bg-primary/10 mr-2">
                            <Briefcase className="h-5 w-5 text-primary" />
                          </div>
                          Areas of Expertise
                        </CardTitle>
                        <CardDescription>
                          Specialized coaching topics and skills
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="pt-5">
                        <div className="flex flex-wrap gap-2.5">
                          {coachTopics.map((topic: any) => (
                            <Badge 
                              key={topic.id} 
                              variant="secondary" 
                              className="text-sm py-1.5 px-3.5 bg-primary/10 text-primary hover:bg-primary/20 transition-colors border border-primary/10 shadow-sm"
                            >
                              <Tags className="h-3.5 w-3.5 mr-1.5" />
                              {topic.name}
                            </Badge>
                          ))}
                        </div>
                        {coachTopics.length > 5 && (
                          <p className="text-xs text-muted-foreground mt-4 italic">
                            {coach?.name || 'This coach'} specializes in {coachTopics.length} different areas of expertise.
                          </p>
                        )}
                      </CardContent>
                    </Card>
                  )}
                  
                  {/* Availability Section */}
                  <Card className="shadow-sm hover:shadow-md transition-all duration-300">
                    <CardHeader className="flex flex-row items-start pb-3 bg-gradient-to-r from-background to-primary/5 border-b">
                      <div className="flex-1">
                        <CardTitle className="flex items-center">
                          <CalendarDays className="h-5 w-5 mr-2 text-primary" />
                          Availability
                        </CardTitle>
                        {coach?.availability?.timezone && (
                          <div className="flex items-center mt-2 text-sm text-muted-foreground">
                            <Globe className="h-4 w-4 mr-1.5 text-primary/70" />
                            <p className="bg-muted/30 px-2 py-0.5 rounded text-xs font-medium">
                              Timezone: {coach.availability.timezone}
                            </p>
                          </div>
                        )}
                      </div>
                    </CardHeader>
                    <CardContent className="pt-5">
                      <div className="text-base mb-5 p-3 bg-primary/5 rounded-md">
                        <p className="italic text-gray-700 dark:text-gray-300">
                          {coach?.availability?.generalAvailability || "Contact for availability"}
                        </p>
                      </div>
                      
                      {/* Weekly Recurring Availability */}
                      {coach?.availability?.recurringAvailability && 
                       Array.isArray(coach.availability.recurringAvailability) && 
                       coach.availability.recurringAvailability.length > 0 && (
                        <div className="mb-6">
                          <h4 className="text-sm font-medium mb-4 flex items-center pb-2 border-b">
                            <CalendarClock className="h-4 w-4 mr-2 text-primary" />
                            <span>Weekly Schedule</span>
                          </h4>
                          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                            {coach.availability.recurringAvailability.map((item: any, index: number) => (
                              <div 
                                key={index} 
                                className="p-4 border rounded-md text-sm bg-white dark:bg-gray-800 hover:bg-primary/5 transition-colors shadow-sm hover:shadow"
                              >
                                <div className="flex items-center justify-between gap-2 pb-2 border-b border-primary/10 mb-2">
                                  <p className="font-medium text-primary">{item?.day || "Unknown Day"}</p>
                                  {item?.repeatWeekly && (
                                    <Badge variant="outline" className="text-xs py-0 bg-primary/10 border-primary/20">
                                      <CalendarRange className="h-3 w-3 mr-1" />
                                      Weekly
                                    </Badge>
                                  )}
                                </div>
                                <div className="mt-2 space-y-2">
                                  {item?.slots && Array.isArray(item.slots) && item.slots.map((slot: any, slotIndex: number) => (
                                    <div key={slotIndex} className="flex items-center text-sm bg-muted/30 p-1.5 px-2 rounded">
                                      <Clock className="h-3.5 w-3.5 mr-1.5 text-primary/80" />
                                      <span className="font-medium">{slot?.startTime || "00:00"}</span>
                                      <span className="mx-1 text-muted-foreground">–</span>
                                      <span className="font-medium">{slot?.endTime || "00:00"}</span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
                
                {/* Right Column - 1/3 width on large screens */}
                <div className="space-y-6">
                  {/* Assigned Learners Card (only visible for coach and admin) */}
                  {(user?.isAdmin || (user?.id && coach?.userId && user.id === coach.userId)) && (
                    <Card className="overflow-hidden shadow-sm hover:shadow-md transition-all duration-300 border-primary/10">
                      <CardHeader className="bg-gradient-to-r from-primary/5 to-background pb-3 border-b">
                        <CardTitle className="flex items-center text-lg">
                          <div className="p-1.5 rounded-full bg-primary/10 mr-2">
                            <UserPlus className="h-5 w-5 text-primary" />
                          </div>
                          Assigned Learners
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="pt-5">
                        {coach?.id && (
                          <AssignedCoacheesList coachId={coach.id} />
                        )}
                      </CardContent>
                    </Card>
                  )}
                  
                  {/* Certifications Card */}
                  {coach?.certifications && Array.isArray(coach.certifications) && coach.certifications.length > 0 && (
                    <Card className="overflow-hidden shadow-sm hover:shadow-md transition-all duration-300 border-primary/10">
                      <CardHeader className="bg-gradient-to-r from-primary/5 to-background pb-3 border-b">
                        <CardTitle className="flex items-center text-lg">
                          <div className="p-1.5 rounded-full bg-primary/10 mr-2">
                            <Award className="h-5 w-5 text-primary" />
                          </div>
                          Certifications
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="pt-5">
                        <div className="space-y-3">
                          {coach.certifications.map((cert: string, index: number) => (
                            <div 
                              key={index} 
                              className="flex items-start p-2 rounded-md hover:bg-muted/30 transition-colors"
                            >
                              <div className="w-2 h-2 rounded-full bg-primary mr-3 mt-2 shadow-sm"></div>
                              <span className="text-gray-700 dark:text-gray-300">{cert}</span>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  )}
                  
                  {/* LinkedIn Profile Card */}
                  {coach?.linkedinProfile && (
                    <Card className="overflow-hidden shadow-sm hover:shadow-md transition-all duration-300 border-[#0072b1]/20">
                      <CardHeader className="bg-gradient-to-r from-[#0072b1]/10 to-background pb-3 border-b">
                        <CardTitle className="flex items-center text-lg text-[#0072b1]">
                          <div className="p-1.5 rounded-full bg-[#0072b1]/10 mr-2">
                            <SiLinkedin className="h-5 w-5 text-[#0072b1]" />
                          </div>
                          LinkedIn Profile
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="pt-5">
                        <p className="text-sm mb-4 break-words bg-muted/20 p-3 rounded-md italic">
                          {coach.linkedinProfile}
                        </p>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="w-full border-[#0072b1] text-[#0072b1] hover:bg-[#0072b1] hover:text-white transition-colors duration-300 shadow-sm hover:shadow group"
                          onClick={() => coach.linkedinProfile ? window.open(coach.linkedinProfile, '_blank') : null}
                        >
                          <SiLinkedin className="mr-2 h-4 w-4 group-hover:scale-110 transition-transform duration-200" />
                          View on LinkedIn
                          <ExternalLink className="ml-2 h-3.5 w-3.5 opacity-70" />
                        </Button>
                      </CardContent>
                    </Card>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
      
      {/* Assign Learners Dialog */}
      {coach?.id && (
        <AssignLearnersDialog
          open={isAssignLearnersDialogOpen}
          onOpenChange={setIsAssignLearnersDialogOpen}
          coach={coach}
        />
      )}
    </DashboardLayout>
  );
}