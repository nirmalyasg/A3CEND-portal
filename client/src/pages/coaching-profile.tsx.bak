import { useQuery, useMutation } from "@tanstack/react-query";
import { Coach } from "@shared/schema";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Loader2, ArrowLeft, Briefcase, MapPin, Clock, Edit, Save, X, Upload, CalendarDays, CalendarClock, Plus } from "lucide-react";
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
import { format } from "date-fns";
import { Label } from "@/components/ui/label";
import { SiLinkedin } from "react-icons/si";

const DAYS_OF_WEEK = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;

export default function CoachingProfilePage({ params }: { params?: { id: string } }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const routeParams = useParams();
  const coachId = routeParams?.id ? parseInt(routeParams.id as string) : params?.id ? parseInt(params.id) : NaN;
  
  console.log("CoachingProfilePage - Route params:", routeParams);
  console.log("CoachingProfilePage - Coach ID:", coachId);
  
  const [isEditing, setIsEditing] = useState(false);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: coach, isLoading } = useQuery<Coach>({
    queryKey: [`/api/coaches/${coachId}`],
    enabled: !isNaN(coachId),
  });

  const { data: coachTopics } = useQuery({
    queryKey: [`/api/coaches/${coachId}/topics`],
    enabled: !isNaN(coachId),
  });
  
  const form = useForm({
    defaultValues: {
      name: "",
      email: "",
      bio: "",
      briefProfile: "",
      linkedinProfile: "",
      certifications: [] as string[],
      location: "",
      expertiseAreas: [] as string[],
      languages: [] as string[],
      availability: {
        generalAvailability: "",
        timezone: "UTC",
        availabilitySlots: [] as any[],
        recurringAvailability: [] as any[]
      }
    }
  });
  
  // Update the form values when the coach data is loaded
  useEffect(() => {
    if (coach) {
      console.log("Coach data loaded:", coach);
      console.log("Coach availability:", coach.availability);
      console.log("Coach availability slots:", coach.availability?.availabilitySlots);
      
      form.reset({
        name: coach.name,
        email: coach.email,
        bio: coach.bio,
        briefProfile: coach.briefProfile || "",
        linkedinProfile: coach.linkedinProfile || "",
        certifications: coach.certifications || [],
        location: coach.location,
        expertiseAreas: coach.expertiseAreas || [],
        languages: coach.languages || [],
        availability: {
          generalAvailability: coach.availability?.generalAvailability || "",
          timezone: coach.availability?.timezone || "UTC",
          availabilitySlots: coach.availability?.availabilitySlots || [],
          recurringAvailability: coach.availability?.recurringAvailability || []
        }
      });
      
      // Check what was actually set in the form
      console.log("Form values after reset:", form.getValues());
      console.log("Form availability after reset:", form.getValues('availability'));
    }
  }, [coach, form]);
  
  const updateCoachMutation = useMutation({
    mutationFn: async (data: any) => {
      // The apiRequest function already handles error responses and JSON conversion
      return await apiRequest(`/api/coaches/${coachId}`, {
        method: "PUT",
        body: JSON.stringify(data),
        headers: {
          "Content-Type": "application/json"
        }
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/coaches/${coachId}`] });
      setIsEditing(false);
      toast({
        title: "Profile updated",
        description: "Your profile has been updated successfully."
      });
    },
    onError: (error: any) => {
      toast({
        title: "Update failed",
        description: error.message || "Failed to update profile",
        variant: "destructive"
      });
    }
  });
  
  const uploadImageMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      // The apiRequest function already handles error responses and JSON conversion
      return await apiRequest(`/api/coaches/${coachId}/profile-image`, {
        method: "POST",
        body: formData,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/coaches/${coachId}`] });
      setUploadModalOpen(false);
      toast({
        title: "Image uploaded",
        description: "Profile image has been updated successfully."
      });
    },
    onError: (error: any) => {
      toast({
        title: "Upload failed",
        description: error.message || "Failed to upload image",
        variant: "destructive"
      });
    }
  });
  
  const onSubmit = async (data: any) => {
    try {
      // Get current form values directly
      const currentFormValues = form.getValues();
      console.log("Current form values before submission:", currentFormValues);
      
      // Process availability data
      // Use form state for slots that were added in the UI session
      const formAvailabilitySlots = Array.isArray(currentFormValues.availability?.availabilitySlots) 
        ? currentFormValues.availability.availabilitySlots 
        : [];
      
      const formRecurringAvailability = Array.isArray(currentFormValues.availability?.recurringAvailability) 
        ? currentFormValues.availability.recurringAvailability 
        : [];
      
      // Use DB data for existing slots
      const dbAvailabilitySlots = coach?.availability?.availabilitySlots || [];
      const dbRecurringAvailability = coach?.availability?.recurringAvailability || [];
      
      console.log("Form availability slots:", formAvailabilitySlots);
      console.log("DB availability slots:", dbAvailabilitySlots);
      
      // Merge slots - prioritize form values over DB values
      // Combine both arrays then use a Map to deduplicate
      const allSlots = [...dbAvailabilitySlots, ...formAvailabilitySlots];
      const slotMap = new Map();
      
      // Process all slots to ensure we keep the most up-to-date version of each
      allSlots.forEach(slot => {
        const key = `${slot.date}-${slot.startTime}-${slot.endTime}`;
        slotMap.set(key, slot);
      });
      
      // Get the final merged array of slots
      const mergedSlots = Array.from(slotMap.values());
      
      // Same for recurring availability
      const allRecurring = [...dbRecurringAvailability, ...formRecurringAvailability];
      const recurringMap = new Map();
      
      allRecurring.forEach(item => {
        const key = item.day;
        recurringMap.set(key, item);
      });
      
      const mergedRecurring = Array.from(recurringMap.values());
      
      // Create the final formatted data with merged availability data
      const formattedData = {
        ...data,
        availability: {
          generalAvailability: data.availability?.generalAvailability || "",
          timezone: data.availability?.timezone || "UTC",
          availabilitySlots: mergedSlots,
          recurringAvailability: mergedRecurring
        }
      };
      
      // Log what we're actually sending to the API
      console.log("Submitting coach profile data:", {
        generalAvailability: formattedData.availability.generalAvailability,
        timezone: formattedData.availability.timezone,
        availabilitySlots: formattedData.availability.availabilitySlots.length,
        recurringAvailability: formattedData.availability.recurringAvailability.length,
        // Show a sample of the availability slots
        sampleSlots: formattedData.availability.availabilitySlots.slice(0, 2)
      });
      
      await updateCoachMutation.mutateAsync(formattedData);
      
      // After successful update, refresh coach data to ensure form shows the latest
      queryClient.invalidateQueries({ queryKey: [`/api/coaches/${coachId}`] });
      
      toast({
        title: "Profile updated",
        description: "Your coaching profile has been updated successfully."
      });
    } catch (error) {
      console.error("Error submitting coach profile:", error);
      toast({
        title: "Submission error",
        description: "There was an error saving your profile. Please try again.",
        variant: "destructive"
      });
    }
  };
  
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    const formData = new FormData();
    formData.append("file", file);
    uploadImageMutation.mutateAsync(formData);
  };
  
  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex justify-center items-center min-h-[50vh]">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </DashboardLayout>
    );
  }

  if (!coach) {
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
          <div className="text-center py-8">
            <p className="text-muted-foreground">Coach not found</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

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

        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="relative">
                <Avatar className="h-20 w-20">
                  <AvatarImage src={coach.profileImage || undefined} alt={coach.name} />
                  <AvatarFallback>{coach.name.split(' ').map(n => n[0]).join('')}</AvatarFallback>
                </Avatar>
                {(user?.isAdmin || user?.id === coach.userId) && (
                  <Button 
                    variant="outline" 
                    size="icon" 
                    className="absolute -bottom-2 -right-2 rounded-full" 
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
                <h1 className="text-3xl font-bold">{coach.name}</h1>
                <p className="text-muted-foreground">Coach</p>
                {user?.isAdmin && (
                  <p className="text-sm text-muted-foreground">{coach.email}</p>
                )}
              </div>
            </div>
            
            {(user?.isAdmin || user?.id === coach.userId) && (
              <Button 
                variant="outline"
                onClick={() => setIsEditing(true)}
                className="flex items-center"
              >
                <Edit className="h-4 w-4 mr-2" />
                Edit Profile
              </Button>
            )}
          </div>

          {isEditing ? (
            <Card>
              <CardHeader>
                <CardTitle>Edit Profile</CardTitle>
              </CardHeader>
              <CardContent>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Name</FormLabel>
                          <FormControl>
                            <Input {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    {user?.isAdmin && (
                      <FormField
                        control={form.control}
                        name="email"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Email</FormLabel>
                            <FormControl>
                              <Input {...field} type="email" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    )}
                    
                    <FormField
                      control={form.control}
                      name="bio"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Bio</FormLabel>
                          <FormControl>
                            <Textarea {...field} rows={5} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="briefProfile"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Brief Professional Summary</FormLabel>
                          <FormControl>
                            <Textarea 
                              {...field} 
                              rows={3} 
                              placeholder="A concise professional summary (will be displayed in coach listings)"
                            />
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
                            <Input
                              {...field}
                              placeholder="https://www.linkedin.com/in/yourprofile"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="certifications"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Certifications</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="E.g. PCC, CPCC, ORSCC (comma separated)"
                              value={field.value.join(", ")} 
                              onChange={(e) => field.onChange(
                                e.target.value.split(",").map(cert => cert.trim()).filter(Boolean)
                              )} 
                            />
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
                            <Input {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="expertiseAreas"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Expertise Areas</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="E.g. Leadership, Communication, Strategy (comma separated)"
                              value={field.value.join(", ")} 
                              onChange={(e) => field.onChange(
                                e.target.value.split(",").map(area => area.trim()).filter(Boolean)
                              )} 
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="languages"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Languages</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="E.g. English, Spanish, French (comma separated)"
                              value={field.value.join(", ")} 
                              onChange={(e) => field.onChange(
                                e.target.value.split(",").map(lang => lang.trim()).filter(Boolean)
                              )} 
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    {/* Availability Section */}
                    <div className="space-y-4">
                      <h3 className="text-lg font-medium">Availability</h3>
                      
                      <div className="space-y-4">
                        <FormField
                          control={form.control}
                          name="availability.generalAvailability"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>General Availability Description</FormLabel>
                              <FormControl>
                                <Textarea 
                                  placeholder="E.g. Available weekdays 9am-5pm EST, or by appointment"
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                      
                      <div className="space-y-4">
                        <FormField
                          control={form.control}
                          name="availability.timezone"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Timezone</FormLabel>
                              <Select
                                value={field.value || 'UTC'}
                                onValueChange={field.onChange}
                              >
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue placeholder="Select a timezone" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  <SelectGroup>
                                    <SelectLabel>Common Timezones</SelectLabel>
                                    <SelectItem value="UTC">UTC</SelectItem>
                                    <SelectItem value="America/New_York">Eastern Time (ET)</SelectItem>
                                    <SelectItem value="America/Chicago">Central Time (CT)</SelectItem>
                                    <SelectItem value="America/Denver">Mountain Time (MT)</SelectItem>
                                    <SelectItem value="America/Los_Angeles">Pacific Time (PT)</SelectItem>
                                    <SelectItem value="Europe/London">London (GMT)</SelectItem>
                                    <SelectItem value="Europe/Paris">Paris (CET)</SelectItem>
                                    <SelectItem value="Asia/Tokyo">Tokyo (JST)</SelectItem>
                                    <SelectItem value="Asia/Shanghai">Shanghai (CST)</SelectItem>
                                    <SelectItem value="Australia/Sydney">Sydney (AEST)</SelectItem>
                                  </SelectGroup>
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                      
                      {/* Calendar-based Availability Slots */}
                      <div className="space-y-4">
                        <FormField
                          control={form.control}
                          name="availability.availabilitySlots"
                          render={({ field }) => {
                            const availabilitySlots = field.value || [];
                            const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);
                            const [startTime, setStartTime] = useState<string>("09:00");
                            const [endTime, setEndTime] = useState<string>("17:00");
                            
                            return (
                              <FormItem>
                                <FormLabel>Calendar-Based Availability Slots</FormLabel>
                                <div className="space-y-3">
                                  {availabilitySlots.map((slot: any, index: number) => (
                                    <div key={index} className="flex items-center space-x-2 p-3 border rounded-md bg-card">
                                      <div className="flex-1">
                                        <p className="font-medium">{format(new Date(slot.date), "MMMM dd, yyyy")}</p>
                                        <div className="text-sm mt-1">
                                          <div className="flex items-center">
                                            <Clock className="h-3 w-3 mr-1" />
                                            <span>{slot.startTime} - {slot.endTime}</span>
                                          </div>
                                          <Badge className="mt-2" variant={slot.status === "available" ? "default" : "secondary"}>
                                            {slot.status === "available" ? "Available" : "Booked"}
                                          </Badge>
                                        </div>
                                      </div>
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        type="button"
                                        onClick={() => {
                                          const newValue = [...availabilitySlots];
                                          newValue.splice(index, 1);
                                          field.onChange(newValue);
                                        }}
                                      >
                                        <X className="h-4 w-4" />
                                      </Button>
                                    </div>
                                  ))}
                                </div>
                                
                                <div className="mt-6 p-4 border rounded-lg">
                                  <h4 className="font-medium mb-4 flex items-center">
                                    <CalendarDays className="h-4 w-4 mr-2" />
                                    Add New Availability
                                  </h4>
                                  
                                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    <div className="space-y-2">
                                      <Label>Select Date</Label>
                                      <Popover>
                                        <PopoverTrigger asChild>
                                          <Button
                                            variant="outline"
                                            className="w-full justify-start text-left"
                                          >
                                            {selectedDate ? (
                                              format(selectedDate, "MMMM dd, yyyy")
                                            ) : (
                                              <span className="text-muted-foreground">Select a date</span>
                                            )}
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
                                    
                                    <div className="space-y-2">
                                      <Label>Start Time</Label>
                                      <Select
                                        value={startTime}
                                        onValueChange={setStartTime}
                                      >
                                        <SelectTrigger>
                                          <SelectValue placeholder="Start Time" />
                                        </SelectTrigger>
                                        <SelectContent>
                                          {Array.from({ length: 24 }).map((_, hour) => (
                                            <SelectItem key={hour} value={`${hour.toString().padStart(2, '0')}:00`}>
                                              {`${hour.toString().padStart(2, '0')}:00`}
                                            </SelectItem>
                                          ))}
                                        </SelectContent>
                                      </Select>
                                    </div>
                                    
                                    <div className="space-y-2">
                                      <Label>End Time</Label>
                                      <Select
                                        value={endTime}
                                        onValueChange={setEndTime}
                                      >
                                        <SelectTrigger>
                                          <SelectValue placeholder="End Time" />
                                        </SelectTrigger>
                                        <SelectContent>
                                          {Array.from({ length: 24 }).map((_, hour) => (
                                            <SelectItem key={hour} value={`${hour.toString().padStart(2, '0')}:00`}>
                                              {`${hour.toString().padStart(2, '0')}:00`}
                                            </SelectItem>
                                          ))}
                                        </SelectContent>
                                      </Select>
                                    </div>
                                  </div>
                                  
                                  <Button
                                    type="button"
                                    variant="default"
                                    size="sm"
                                    className="mt-4 w-full"
                                    disabled={!selectedDate}
                                    onClick={() => {
                                      if (!selectedDate) return;
                                      
                                      const formattedDate = format(selectedDate, "yyyy-MM-dd");
                                      const newSlot = {
                                        date: formattedDate,
                                        startTime,
                                        endTime,
                                        status: "available"
                                      };
                                      
                                      // Check if there's already a slot for this date and time
                                      const existingSlotIndex = availabilitySlots.findIndex(
                                        (slot: any) => slot.date === formattedDate && 
                                               slot.startTime === startTime && 
                                               slot.endTime === endTime
                                      );
                                      
                                      if (existingSlotIndex >= 0) {
                                        toast({
                                          title: "Slot already exists",
                                          description: "This date and time slot already exists.",
                                          variant: "destructive"
                                        });
                                        return;
                                      }
                                      
                                      // Validate that end time is after start time
                                      if (startTime >= endTime) {
                                        toast({
                                          title: "Invalid time range",
                                          description: "End time must be after start time.",
                                          variant: "destructive"
                                        });
                                        return;
                                      }
                                      
                                      // Add the new slot to the form state
                                      let updatedSlots = [...availabilitySlots];
                                      
                                      // Properly handle the case when availabilitySlots might be null or undefined
                                      if (!Array.isArray(updatedSlots)) {
                                        updatedSlots = [];
                                      }
                                      
                                      // Add the new slot
                                      updatedSlots.push(newSlot);
                                      
                                      // Update the form with the new array
                                      field.onChange(updatedSlots);
                                      
                                      // Show success feedback
                                      toast({
                                        title: "Availability slot added",
                                        description: `Added ${format(selectedDate, "MMM d, yyyy")} from ${startTime} to ${endTime}`,
                                      });
                                      
                                      // Clear form after adding
                                      setSelectedDate(undefined);
                                      
                                      // Debug - log what's in the form state now
                                      console.log("Added new availability slot:", newSlot);
                                      console.log("Updated availability slots:", updatedSlots);
                                      console.log("Current form state:", form.getValues());
                                      
                                      // Debug form state
                                      const formState = form.getValues();
                                      console.log("Availability structure:", formState.availability);
                                      console.log("Availability slots count:", formState.availability?.availabilitySlots?.length || 0);
                                    }}
                                  >
                                    <Plus className="h-4 w-4 mr-2" />
                                    Add Availability Slot
                                  </Button>
                                </div>
                              </FormItem>
                            );
                          }}
                        />
                      </div>
                      
                      {/* Weekly Recurring Availability */}
                      <div className="space-y-4">
                        <FormField
                          control={form.control}
                          name="availability.recurringAvailability"
                          render={({ field }) => {
                            const recurringAvailability = field.value || [];
                            const [selectedDay, setSelectedDay] = useState<string>(DAYS_OF_WEEK[0]);
                            const [startTime, setStartTime] = useState<string>("09:00");
                            const [endTime, setEndTime] = useState<string>("17:00");
                            const [repeatWeekly, setRepeatWeekly] = useState<boolean>(true);
                            
                            return (
                              <FormItem>
                                <FormLabel>Weekly Recurring Availability</FormLabel>
                                <div className="space-y-3">
                                  {recurringAvailability.map((item: any, index: number) => (
                                    <div key={index} className="flex items-center space-x-2 p-3 border rounded-md bg-card">
                                      <div className="flex-1">
                                        <div className="flex items-center gap-2">
                                          <CalendarClock className="h-4 w-4 text-primary" />
                                          <p className="font-medium">{item.day}</p>
                                          {item.repeatWeekly && (
                                            <Badge variant="outline" className="ml-2">Weekly</Badge>
                                          )}
                                        </div>
                                        <div className="mt-2 space-y-1">
                                          {item.slots?.map((slot: any, slotIndex: number) => (
                                            <div key={slotIndex} className="flex items-center text-sm">
                                              <Clock className="h-3 w-3 mr-1" />
                                              <span>{slot.startTime} - {slot.endTime}</span>
                                            </div>
                                          ))}
                                        </div>
                                      </div>
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        type="button"
                                        onClick={() => {
                                          const newValue = [...recurringAvailability];
                                          newValue.splice(index, 1);
                                          field.onChange(newValue);
                                        }}
                                      >
                                        <X className="h-4 w-4" />
                                      </Button>
                                    </div>
                                  ))}
                                </div>
                                
                                <div className="mt-6 p-4 border rounded-lg">
                                  <h4 className="font-medium mb-4 flex items-center">
                                    <CalendarClock className="h-4 w-4 mr-2" />
                                    Add Weekly Recurring Availability
                                  </h4>
                                  
                                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    <div className="space-y-2">
                                      <Label>Day of Week</Label>
                                      <Select
                                        value={selectedDay}
                                        onValueChange={setSelectedDay}
                                      >
                                        <SelectTrigger>
                                          <SelectValue placeholder="Select Day" />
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
                                    
                                    <div className="space-y-2">
                                      <Label>Start Time</Label>
                                      <Select
                                        value={startTime}
                                        onValueChange={setStartTime}
                                      >
                                        <SelectTrigger>
                                          <SelectValue placeholder="Start Time" />
                                        </SelectTrigger>
                                        <SelectContent>
                                          {Array.from({ length: 24 }).map((_, hour) => (
                                            <SelectItem key={hour} value={`${hour.toString().padStart(2, '0')}:00`}>
                                              {`${hour.toString().padStart(2, '0')}:00`}
                                            </SelectItem>
                                          ))}
                                        </SelectContent>
                                      </Select>
                                    </div>
                                    
                                    <div className="space-y-2">
                                      <Label>End Time</Label>
                                      <Select
                                        value={endTime}
                                        onValueChange={setEndTime}
                                      >
                                        <SelectTrigger>
                                          <SelectValue placeholder="End Time" />
                                        </SelectTrigger>
                                        <SelectContent>
                                          {Array.from({ length: 24 }).map((_, hour) => (
                                            <SelectItem key={hour} value={`${hour.toString().padStart(2, '0')}:00`}>
                                              {`${hour.toString().padStart(2, '0')}:00`}
                                            </SelectItem>
                                          ))}
                                        </SelectContent>
                                      </Select>
                                    </div>
                                  </div>
                                  
                                  <div className="flex items-center space-x-2 mt-4">
                                    <input
                                      type="checkbox"
                                      id="repeatWeekly"
                                      checked={repeatWeekly}
                                      onChange={(e) => setRepeatWeekly(e.target.checked)}
                                      className="form-checkbox h-4 w-4"
                                    />
                                    <Label htmlFor="repeatWeekly" className="text-sm">Repeat Weekly</Label>
                                  </div>
                                  
                                  <Button
                                    type="button"
                                    variant="default"
                                    size="sm"
                                    className="mt-4 w-full"
                                    onClick={() => {
                                      // Validate that end time is after start time
                                      if (startTime >= endTime) {
                                        toast({
                                          title: "Invalid time range",
                                          description: "End time must be after start time.",
                                          variant: "destructive"
                                        });
                                        return;
                                      }
                                      
                                      // Check if there's already a slot for this day
                                      const existingDayIndex = recurringAvailability.findIndex(
                                        (item: any) => item.day === selectedDay
                                      );
                                      
                                      let updatedValue = [...recurringAvailability];
                                      
                                      if (existingDayIndex >= 0) {
                                        // Day already exists, add slot to it
                                        const dayItem = updatedValue[existingDayIndex];
                                        
                                        // Check if the same time slot already exists for this day
                                        const slotExists = dayItem.slots?.some(
                                          (slot: any) => slot.startTime === startTime && slot.endTime === endTime
                                        );
                                        
                                        if (slotExists) {
                                          toast({
                                            title: "Slot already exists",
                                            description: "This time slot already exists for the selected day.",
                                            variant: "destructive"
                                          });
                                          return;
                                        }
                                        
                                        dayItem.slots.push({
                                          startTime,
                                          endTime
                                        });
                                      } else {
                                        // Add new day with slot
                                        updatedValue = [
                                          ...recurringAvailability,
                                          {
                                            day: selectedDay,
                                            slots: [
                                              {
                                                startTime,
                                                endTime
                                              }
                                            ],
                                            repeatWeekly
                                          }
                                        ];
                                      }
                                      
                                      // Update the form
                                      field.onChange(updatedValue);
                                      
                                      // Show success feedback
                                      toast({
                                        title: "Weekly availability added",
                                        description: `Added ${selectedDay} from ${startTime} to ${endTime}`
                                      });
                                      
                                      // Debug - log what's in the form state now
                                      console.log("Added new recurring availability:", {
                                        day: selectedDay,
                                        startTime,
                                        endTime,
                                        repeatWeekly
                                      });
                                      console.log("Updated recurring availability:", updatedValue);
                                      console.log("Current form state:", form.getValues());
                                    }}
                                  >
                                    <Plus className="h-4 w-4 mr-2" />
                                    Add Weekly Availability
                                  </Button>
                                </div>
                              </FormItem>
                            );
                          }}
                        />
                      </div>
                    </div>
                    
                    <div className="flex justify-end space-x-2">
                      <Button 
                        variant="outline" 
                        type="button" 
                        onClick={() => setIsEditing(false)}
                      >
                        Cancel
                      </Button>
                      <Button 
                        type="submit" 
                        disabled={updateCoachMutation.isPending}
                      >
                        {updateCoachMutation.isPending && (
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        )}
                        Save Changes
                      </Button>
                    </div>
                  </form>
                </Form>
              </CardContent>
            </Card>
          ) : (
            <>
              <div className="grid gap-6 md:grid-cols-3">
                <Card>
                  <CardHeader className="flex flex-row items-center space-y-0 pb-2">
                    <MapPin className="mr-2 h-4 w-4" />
                    <CardTitle className="text-sm font-medium">Location</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-lg font-medium">
                      {coach.location}
                    </div>
                  </CardContent>
                </Card>
                
                <Card>
                  <CardHeader className="flex flex-row items-center space-y-0 pb-2">
                    <Clock className="mr-2 h-4 w-4" />
                    <CardTitle className="text-sm font-medium">Availability</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-lg font-medium">
                      {coach.availability?.generalAvailability || "Contact for availability"}
                    </div>
                    {coach.availability?.timezone && (
                      <div className="text-sm text-muted-foreground mt-1">
                        Timezone: {coach.availability.timezone}
                      </div>
                    )}
                    
                    {/* Display calendar-based availability slots */}
                    {coach.availability?.availabilitySlots && coach.availability.availabilitySlots.length > 0 && (
                      <div className="mt-4">
                        <h4 className="text-sm font-medium mb-2">Available Sessions:</h4>
                        <div className="space-y-2">
                          {coach.availability.availabilitySlots.map((slot: any, index: number) => (
                            <div key={index} className="p-2 border rounded-md text-sm">
                              <p className="font-medium">{format(new Date(slot.date), "MMMM dd, yyyy")}</p>
                              <div className="flex items-center mt-1">
                                <Clock className="h-3 w-3 mr-1" />
                                <span>{slot.startTime} - {slot.endTime}</span>
                              </div>
                              <Badge className="mt-1" variant={slot.status === "available" ? "default" : "secondary"}>
                                {slot.status === "available" ? "Available" : "Booked"}
                              </Badge>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    
                    {/* Display recurring availability */}
                    {coach.availability?.recurringAvailability && coach.availability.recurringAvailability.length > 0 && (
                      <div className="mt-4">
                        <h4 className="text-sm font-medium mb-2">Weekly Availability:</h4>
                        <div className="space-y-2">
                          {coach.availability.recurringAvailability.map((item: any, index: number) => (
                            <div key={index} className="p-2 border rounded-md text-sm">
                              <div className="flex items-center gap-2">
                                <p className="font-medium">{item.day}</p>
                                {item.repeatWeekly && (
                                  <Badge variant="outline" className="text-xs">Weekly</Badge>
                                )}
                              </div>
                              {item.slots && item.slots.map((slot: any, slotIndex: number) => (
                                <div key={slotIndex} className="flex items-center mt-1">
                                  <Clock className="h-3 w-3 mr-1" />
                                  <span>{slot.startTime} - {slot.endTime}</span>
                                </div>
                              ))}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
                
                <Card>
                  <CardHeader className="flex flex-row items-center space-y-0 pb-2">
                    <Briefcase className="mr-2 h-4 w-4" />
                    <CardTitle className="text-sm font-medium">Languages</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-lg font-medium">
                      {coach.languages?.join(", ") || "English"}
                    </div>
                  </CardContent>
                </Card>
              </div>
              
              {user?.isAdmin && (
                <Card>
                  <CardHeader>
                    <CardTitle>Admin Information</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div>
                        <p className="font-medium text-sm">Email Address:</p>
                        <p>{coach.email}</p>
                      </div>
                      <div>
                        <p className="font-medium text-sm">User ID:</p>
                        <p>{coach.userId}</p>
                      </div>
                      <div>
                        <p className="font-medium text-sm">Status:</p>
                        <Badge variant={coach.isActive ? "default" : "destructive"}>
                          {coach.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </div>
                      <div>
                        <p className="font-medium text-sm">Account Created:</p>
                        <p>{coach.createdAt ? new Date(coach.createdAt).toLocaleDateString() : "N/A"}</p>
                      </div>
                      {coach.availability?.timezone && (
                        <div>
                          <p className="font-medium text-sm">Timezone:</p>
                          <p>{coach.availability.timezone}</p>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )}

              <Card>
                <CardHeader>
                  <CardTitle>About</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="prose dark:prose-invert">
                    <p>{coach.bio}</p>
                  </div>
                </CardContent>
              </Card>

              {coachTopics && Array.isArray(coachTopics) && coachTopics.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle>Areas of Expertise</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      {coachTopics.map((topic: any) => (
                        <Badge key={topic.id} variant="secondary">
                          {topic.name}
                        </Badge>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
              
              {coach.briefProfile && (
                <Card>
                  <CardHeader>
                    <CardTitle>Professional Summary</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-base">
                      {coach.briefProfile}
                    </div>
                  </CardContent>
                </Card>
              )}
              
              {coach.certifications && coach.certifications.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle>Certifications</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      {coach.certifications.map((cert: string, index: number) => (
                        <Badge key={index} variant="outline">
                          {cert}
                        </Badge>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
              
              {coach.linkedinProfile && (
                <Card>
                  <CardHeader className="flex flex-row items-center space-y-0 pb-2">
                    <SiLinkedin className="mr-2 h-4 w-4" />
                    <CardTitle className="text-sm font-medium">LinkedIn</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <a 
                      href={coach.linkedinProfile}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-base text-blue-600 hover:underline"
                    >
                      View LinkedIn Profile
                    </a>
                  </CardContent>
                </Card>
              )}
              
              {coach.expertiseAreas && coach.expertiseAreas.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle>Additional Expertise</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      {coach.expertiseAreas.map((area: string, index: number) => (
                        <Badge key={index} variant="outline">
                          {area}
                        </Badge>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
