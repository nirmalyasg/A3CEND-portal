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
      // Extract topics from the data for separate update
      const { topics, ...profileData } = data;
      
      // First update the coach profile
      const response = await apiRequest(`/api/coaches/${coachId}`, {
        method: "PATCH",
        body: JSON.stringify(profileData)
      });
      
      // If the profile update was successful and we have topics to update, update them
      if (response.ok && Array.isArray(topics)) {
        try {
          // Update coach topics separately
          await apiRequest(`/api/coach/${coachId}/topics`, {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ topics })
          });
          console.log("Successfully updated coach topics");
        } catch (topicsError) {
          console.error("Error updating coach topics:", topicsError);
          // Continue even if topics update fails - just log the error
        }
      }
      
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/coaches', coachId] });
      queryClient.invalidateQueries({ queryKey: ['/api/coaching-topics'] });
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
    
    // Ensure all arrays are properly initialized, and validated
    if (!Array.isArray(submissionData.languages)) {
      submissionData.languages = Array.isArray(submissionData.languages) ? submissionData.languages : [];
    }
    
    if (!Array.isArray(submissionData.topics)) {
      submissionData.topics = Array.isArray(submissionData.topics) ? submissionData.topics : [];
    }
    
    // Ensure certifications is a proper array of strings
    if (!Array.isArray(submissionData.certifications)) {
      submissionData.certifications = [];
    } else {
      // Ensure each item in certifications is a string
      submissionData.certifications = submissionData.certifications
        .filter(cert => cert !== null && cert !== undefined)
        .map(cert => String(cert)); // Convert all items to strings
    }
    
    // Ensure expertiseAreas is a proper array
    if (!Array.isArray(submissionData.expertiseAreas)) {
      submissionData.expertiseAreas = [];
    } else {
      // Ensure each item in expertiseAreas is a string
      submissionData.expertiseAreas = submissionData.expertiseAreas
        .filter(area => area !== null && area !== undefined)
        .map(area => String(area)); // Convert all items to strings
    }
    
    // Ensure availability structure is correct
    if (!submissionData.availability) {
      submissionData.availability = {
        generalAvailability: "",
        timezone: "UTC",
        availabilitySlots: [],
        recurringAvailability: []
      };
    } else {
      // Ensure availabilitySlots is an array
      if (!Array.isArray(submissionData.availability.availabilitySlots)) {
        submissionData.availability.availabilitySlots = [];
      }
      
      // Ensure recurringAvailability is an array
      if (!Array.isArray(submissionData.availability.recurringAvailability)) {
        submissionData.availability.recurringAvailability = [];
      }
      
      // Ensure timezone is a string
      if (typeof submissionData.availability.timezone !== 'string') {
        submissionData.availability.timezone = "UTC";
      }
      
      // Ensure generalAvailability is a string
      if (typeof submissionData.availability.generalAvailability !== 'string') {
        submissionData.availability.generalAvailability = "";
      }
    }
    
    // Remove any undefined or null values
    Object.keys(submissionData).forEach(key => {
      if (submissionData[key as keyof CoachFormValues] === undefined || 
          submissionData[key as keyof CoachFormValues] === null) {
        delete submissionData[key as keyof CoachFormValues];
      }
    });
    
    console.log('Submitting coach data:', JSON.stringify(submissionData, null, 2));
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
      <div className="container py-6">
        {/* Back button with improved spacing */}
        <Button
          variant="ghost"
          onClick={() => navigate("/coaching")}
          className="mb-6 group"
          size="sm"
        >
          <ArrowLeft className="mr-2 h-4 w-4 transition-transform group-hover:-translate-x-1" />
          Back to Coaching
        </Button>

        <div className="space-y-8">
          {/* Profile header with improved layout and styling */}
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-border/40">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                <div className="relative">
                  <Avatar className="h-24 w-24 border-2 border-primary/20 shadow-sm">
                    <AvatarImage 
                      src={coach.profileImage || undefined} 
                      alt={coach.name || 'Coach'} 
                    />
                    <AvatarFallback className="bg-primary/10 text-lg">
                      {coach.name ? coach.name.split(' ').map(n => n[0]).join('').toUpperCase() : 'C'}
                    </AvatarFallback>
                  </Avatar>
                  {(user?.isAdmin || (user?.id && coach?.userId && user.id === coach.userId)) && (
                    <Button 
                      variant="outline" 
                      size="icon" 
                      className="absolute -bottom-2 -right-2 rounded-full shadow-sm hover:shadow bg-background" 
                      onClick={handleUploadClick}
                    >
                      <Upload className="h-4 w-4" />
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
                  <h1 className="text-2xl md:text-3xl font-bold">{coach?.name || 'Coach'}</h1>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge variant="secondary" className="text-primary/80">Coach</Badge>
                    {coach.isActive ? (
                      <Badge variant="outline" className="bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 border-green-100 dark:border-green-900/30">
                        Active
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="bg-gray-50 dark:bg-gray-900/20 text-gray-600 dark:text-gray-400">
                        Inactive
                      </Badge>
                    )}
                  </div>
                  
                  {coach.location && (
                    <div className="flex items-center gap-1 mt-2 text-sm text-muted-foreground">
                      <MapPin className="h-3.5 w-3.5" />
                      <span>{coach.location}</span>
                    </div>
                  )}
                  
                  {user?.isAdmin && coach?.email && (
                    <div className="flex items-center gap-1 mt-1 text-sm text-muted-foreground">
                      <Mail className="h-3.5 w-3.5" />
                      <span>{coach.email}</span>
                    </div>
                  )}
                </div>
              </div>
              
              {(user?.isAdmin || (user?.id && coach?.userId && user.id === coach.userId)) && (
                <div className="flex space-x-2">
                {user?.isAdmin && (
                  <Button 
                    variant="outline"
                    onClick={() => setIsAssignLearnersDialogOpen(true)}
                    className="flex items-center"
                  >
                    <UserPlus className="h-4 w-4 mr-2" />
                    Assign Learners
                  </Button>
                )}
                <Button 
                  variant="outline"
                  onClick={() => setIsEditing(true)}
                  className="flex items-center"
                >
                  <Edit className="h-4 w-4 mr-2" />
                  Edit Profile
                </Button>
              </div>
            )}
          </div>
          </div>

          {isEditing ? (
            <Card>
              <CardHeader>
                <CardTitle>Edit Profile</CardTitle>
                <CardDescription>Update your coaching profile information</CardDescription>
              </CardHeader>
              <CardContent>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                    {/* Basic Information Section */}
                    <div className="bg-muted/30 p-4 rounded-lg mb-6">
                      <h3 className="text-lg font-medium mb-4">Basic Information</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="name"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Name</FormLabel>
                              <FormControl>
                                <Input placeholder="Full name" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        
                        <FormField
                          control={form.control}
                          name="email"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Email</FormLabel>
                              <FormControl>
                                <Input type="email" placeholder="Email address" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        
                        <FormField
                          control={form.control}
                          name="location"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Location</FormLabel>
                              <FormControl>
                                <Input placeholder="City, Country" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        
                        <FormField
                          control={form.control}
                          name="linkedinProfile"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>LinkedIn Profile URL</FormLabel>
                              <FormControl>
                                <Input placeholder="https://linkedin.com/in/your-profile" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </div>
                    
                    {/* Professional Information Section */}
                    <div className="bg-muted/30 p-4 rounded-lg mb-6">
                      <h3 className="text-lg font-medium mb-4">Professional Information</h3>
                      
                      <FormField
                        control={form.control}
                        name="briefProfile"
                        render={({ field }) => (
                          <FormItem className="mb-4">
                            <FormLabel>Professional Summary</FormLabel>
                            <FormControl>
                              <Textarea 
                                placeholder="A brief professional summary or tagline" 
                                className="min-h-20" 
                                {...field} 
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="bio"
                        render={({ field }) => (
                          <FormItem className="mb-4">
                            <FormLabel>Biography</FormLabel>
                            <FormControl>
                              <Textarea 
                                placeholder="Detailed biography, including professional experience and coaching approach" 
                                className="min-h-32" 
                                {...field} 
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    
                    {/* Expertise and Qualifications Section */}
                    <div className="bg-muted/30 p-4 rounded-lg mb-6">
                      <h3 className="text-lg font-medium mb-4">Expertise & Qualifications</h3>
                      
                      {/* Languages */}
                      <div className="mb-6">
                        <Label className="block mb-2">Languages</Label>
                        <div className="flex flex-wrap gap-2 mb-3">
                          {form.watch("languages")?.map((language: string, index: number) => (
                            <Badge key={index} variant="secondary" className="flex items-center gap-1 px-3 py-1.5">
                              {language}
                              <Button 
                                type="button" 
                                variant="ghost" 
                                size="icon" 
                                className="h-5 w-5 rounded-full ml-1 hover:bg-destructive/20"
                                onClick={() => {
                                  const currentLanguages = form.getValues("languages") || [];
                                  form.setValue(
                                    "languages",
                                    currentLanguages.filter((_, i) => i !== index)
                                  );
                                }}
                              >
                                <X className="h-3 w-3" />
                              </Button>
                            </Badge>
                          ))}
                        </div>
                        <div className="flex gap-2">
                          <Input 
                            id="add-language" 
                            placeholder="Add a language"
                            className="flex-1"
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                const input = e.currentTarget;
                                const value = input.value.trim();
                                if (value) {
                                  const currentLanguages = form.getValues("languages") || [];
                                  if (!currentLanguages.includes(value)) {
                                    form.setValue("languages", [...currentLanguages, value]);
                                    input.value = "";
                                  }
                                }
                              }
                            }}
                          />
                          <Button 
                            type="button"
                            onClick={() => {
                              const input = document.getElementById("add-language") as HTMLInputElement;
                              const value = input.value.trim();
                              if (value) {
                                const currentLanguages = form.getValues("languages") || [];
                                if (!currentLanguages.includes(value)) {
                                  form.setValue("languages", [...currentLanguages, value]);
                                  input.value = "";
                                }
                              }
                            }}
                          >
                            Add
                          </Button>
                        </div>
                      </div>
                      
                      {/* Certifications */}
                      <div className="mb-6">
                        <Label className="block mb-2">Certifications</Label>
                        <div className="flex flex-wrap gap-2 mb-3">
                          {form.watch("certifications")?.map((cert: string, index: number) => (
                            <Badge key={index} variant="outline" className="flex items-center gap-1 px-3 py-1.5 bg-primary/5">
                              {cert}
                              <Button 
                                type="button" 
                                variant="ghost" 
                                size="icon" 
                                className="h-5 w-5 rounded-full ml-1 hover:bg-destructive/20"
                                onClick={() => {
                                  const currentCerts = form.getValues("certifications") || [];
                                  form.setValue(
                                    "certifications",
                                    currentCerts.filter((_, i) => i !== index)
                                  );
                                }}
                              >
                                <X className="h-3 w-3" />
                              </Button>
                            </Badge>
                          ))}
                        </div>
                        <div className="flex gap-2">
                          <Input 
                            id="add-certification" 
                            placeholder="Add a certification"
                            className="flex-1"
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                const input = e.currentTarget;
                                const value = input.value.trim();
                                if (value) {
                                  const currentCerts = form.getValues("certifications") || [];
                                  form.setValue("certifications", [...currentCerts, value]);
                                  input.value = "";
                                }
                              }
                            }}
                          />
                          <Button 
                            type="button"
                            onClick={() => {
                              const input = document.getElementById("add-certification") as HTMLInputElement;
                              const value = input.value.trim();
                              if (value) {
                                const currentCerts = form.getValues("certifications") || [];
                                form.setValue("certifications", [...currentCerts, value]);
                                input.value = "";
                              }
                            }}
                          >
                            Add
                          </Button>
                        </div>
                      </div>
                      
                      {/* Coaching Topics */}
                      {topicData && (
                        <div>
                          <Label className="block mb-2">Coaching Topics</Label>
                          <div className="flex flex-wrap gap-2 p-3 border rounded-md bg-background">
                            {topicData.map((topic: any) => {
                              const isSelected = form.watch("topics")?.includes(topic.id);
                              return (
                                <Badge 
                                  key={topic.id} 
                                  variant={isSelected ? "default" : "outline"}
                                  className="cursor-pointer px-3 py-1.5"
                                  onClick={() => {
                                    const currentTopics = form.getValues("topics") || [];
                                    if (isSelected) {
                                      form.setValue(
                                        "topics",
                                        currentTopics.filter(id => id !== topic.id)
                                      );
                                    } else {
                                      form.setValue("topics", [...currentTopics, topic.id]);
                                    }
                                  }}
                                >
                                  {topic.name}
                                </Badge>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                    
                    {/* Availability Section */}
                    <div className="bg-muted/30 p-4 rounded-lg mb-6">
                      <h3 className="text-lg font-medium mb-4">Availability</h3>
                      
                      <FormField
                        control={form.control}
                        name="availability.generalAvailability"
                        render={({ field }) => (
                          <FormItem className="mb-4">
                            <FormLabel>General Availability</FormLabel>
                            <FormControl>
                              <Textarea 
                                placeholder="Describe your general availability for coaching sessions" 
                                className="min-h-20" 
                                {...field} 
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="availability.timezone"
                        render={({ field }) => (
                          <FormItem className="mb-4">
                            <FormLabel>Timezone</FormLabel>
                            <Select 
                              value={field.value} 
                              onValueChange={field.onChange}
                            >
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select your timezone" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="UTC">UTC</SelectItem>
                                <SelectItem value="America/New_York">Eastern Time (ET)</SelectItem>
                                <SelectItem value="America/Chicago">Central Time (CT)</SelectItem>
                                <SelectItem value="America/Denver">Mountain Time (MT)</SelectItem>
                                <SelectItem value="America/Los_Angeles">Pacific Time (PT)</SelectItem>
                                <SelectItem value="Europe/London">London (GMT)</SelectItem>
                                <SelectItem value="Europe/Berlin">Central European Time (CET)</SelectItem>
                                <SelectItem value="Asia/Kolkata">India (IST)</SelectItem>
                                <SelectItem value="Asia/Singapore">Singapore</SelectItem>
                                <SelectItem value="Asia/Tokyo">Japan (JST)</SelectItem>
                                <SelectItem value="Australia/Sydney">Sydney (AEST)</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    
                    <div className="flex justify-end space-x-3 pt-4 border-t">
                      <Button 
                        type="button" 
                        variant="outline" 
                        onClick={() => setIsEditing(false)}
                      >
                        <X className="mr-2 h-4 w-4" />
                        Cancel
                      </Button>
                      <Button 
                        type="submit" 
                        disabled={updateCoachMutation.isPending}
                        className="px-6"
                      >
                        {updateCoachMutation.isPending ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Saving Changes...
                          </>
                        ) : (
                          <>
                            <Save className="mr-2 h-4 w-4" />
                            Save Changes
                          </>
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
                  <Card className="overflow-hidden">
                    <CardHeader className="bg-background border-b">
                      <CardTitle className="flex items-center text-xl">
                        About {coach?.name ? coach.name.split(' ')[0] : 'Coach'}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-6">
                      {coach?.briefProfile && (
                        <div className="mb-6 p-4 bg-muted/50 rounded-md border-l-4 border-primary italic">
                          "{coach.briefProfile}"
                        </div>
                      )}
                      <div className="prose dark:prose-invert max-w-none">
                        <p>{coach?.bio || "No bio available for this coach."}</p>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Areas of Expertise */}
                  {coachTopics && Array.isArray(coachTopics) && coachTopics.length > 0 && (
                    <Card>
                      <CardHeader className="pb-3">
                        <CardTitle className="flex items-center">
                          <Briefcase className="h-5 w-5 mr-2 text-primary" />
                          Areas of Expertise
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="flex flex-wrap gap-2">
                          {coachTopics.map((topic: any) => (
                            <Badge key={topic.id} variant="secondary" className="text-sm py-1 px-3">
                              {topic.name}
                            </Badge>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  )}
                  
                  {/* Availability Section */}
                  <Card>
                    <CardHeader className="flex flex-row items-start pb-3">
                      <div className="flex-1">
                        <CardTitle className="flex items-center">
                          <CalendarDays className="h-5 w-5 mr-2 text-primary" />
                          Availability
                        </CardTitle>
                        {coach?.availability?.timezone && (
                          <p className="text-sm text-muted-foreground mt-1">
                            Timezone: {coach.availability.timezone}
                          </p>
                        )}
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="text-base mb-4">
                        {coach?.availability?.generalAvailability || "Contact for availability"}
                      </div>
                      
                      {/* Weekly Recurring Availability */}
                      {coach?.availability?.recurringAvailability && 
                       Array.isArray(coach.availability.recurringAvailability) && 
                       coach.availability.recurringAvailability.length > 0 && (
                        <div className="mb-6">
                          <h4 className="text-sm font-medium mb-3 flex items-center">
                            <CalendarClock className="h-4 w-4 mr-2 text-primary" />
                            Weekly Schedule
                          </h4>
                          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                            {coach.availability.recurringAvailability.map((item: any, index: number) => (
                              <div key={index} className="p-3 border rounded-md text-sm bg-background hover:bg-muted/50 transition-colors">
                                <div className="flex items-center gap-2">
                                  <p className="font-medium text-primary">{item?.day || "Unknown Day"}</p>
                                  {item?.repeatWeekly && (
                                    <Badge variant="outline" className="text-xs">Weekly</Badge>
                                  )}
                                </div>
                                <div className="mt-2 space-y-1">
                                  {item?.slots && Array.isArray(item.slots) && item.slots.map((slot: any, slotIndex: number) => (
                                    <div key={slotIndex} className="flex items-center text-sm">
                                      <Clock className="h-3 w-3 mr-1 text-primary/70" />
                                      <span>{slot?.startTime || "00:00"} - {slot?.endTime || "00:00"}</span>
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
                    <Card className="overflow-hidden">
                      <CardHeader className="bg-muted/30 pb-3">
                        <CardTitle className="flex items-center text-lg">
                          <UserPlus className="mr-2 h-5 w-5 text-primary" />
                          Assigned Learners
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="pt-4">
                        {coach?.id && (
                          <AssignedCoacheesList coachId={coach.id} />
                        )}
                      </CardContent>
                    </Card>
                  )}
                  
                  {/* Certifications Card */}
                  {coach?.certifications && Array.isArray(coach.certifications) && coach.certifications.length > 0 && (
                    <Card className="overflow-hidden">
                      <CardHeader className="bg-primary/5 pb-3">
                        <CardTitle className="flex items-center text-lg">
                          <Award className="mr-2 h-5 w-5 text-primary" />
                          Certifications
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="pt-4">
                        <div className="space-y-2">
                          {coach.certifications.map((cert: string, index: number) => (
                            <div key={index} className="flex items-start">
                              <div className="w-2 h-2 rounded-full bg-primary mr-2 mt-2"></div>
                              <span>{cert}</span>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  )}
                  
                  {/* LinkedIn Profile Card */}
                  {coach?.linkedinProfile && (
                    <Card className="overflow-hidden">
                      <CardHeader className="bg-[#0072b1]/10 pb-3">
                        <CardTitle className="flex items-center text-lg text-[#0072b1]">
                          <SiLinkedin className="mr-2 h-5 w-5" />
                          LinkedIn
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="pt-4">
                        <p className="text-sm mb-3 break-words">
                          {coach.linkedinProfile}
                        </p>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="mt-3 w-full border-[#0072b1] text-[#0072b1] hover:bg-[#0072b1] hover:text-white"
                          onClick={() => coach.linkedinProfile ? window.open(coach.linkedinProfile, '_blank') : null}
                        >
                          <SiLinkedin className="mr-2 h-4 w-4" />
                          View on LinkedIn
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