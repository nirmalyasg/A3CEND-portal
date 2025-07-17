import { useQuery, useMutation } from "@tanstack/react-query";
import { Coach, CoachLearnerAssignment } from "@shared/schema";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardFooter,
  CardDescription,
} from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Loader2,
  ArrowLeft,
  Briefcase,
  MapPin,
  Clock,
  Edit,
  Save,
  X,
  Upload,
  CalendarDays,
  CalendarClock,
  Plus,
  Mail,
  Globe2,
  Globe,
  Languages,
  Award,
  User,
  Info,
  Calendar as CalendarIcon,
  CalendarRange,
  Clock2,
  Clock3,
  Clock4,
  ClockIcon,
  Building2,
  ClipboardList,
  ExternalLink,
  Tags,
  UserPlus,
  AlertCircle,
} from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { useState, useRef, useEffect } from "react";
import { useForm } from "react-hook-form";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  SelectGroup,
  SelectLabel,
} from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { format, parseISO } from "date-fns";
import { Label } from "@/components/ui/label";
import { SiLinkedin } from "react-icons/si";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import AssignLearnersDialog from "@/components/dialogs/assign-learners-dialog";
import AssignedCoacheesList from "@/components/coaching/assigned-coachees-list";
import { useCoachCheck } from "@/components/coaching/coach-check";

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
  education?: string[];
  specializations?: string[];
  availability: {
    availabilitySlots: {
      date: string;
      startTime: string;
      endTime: string;
      status: "available" | "booked" | "tentative";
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

// Schedule session form interface
interface ScheduleSessionFormValues {
  date: Date;
  timeSlot: string; // New field for selecting available time slot
  duration: number;
  topic: string;
  notes: string;
  meetingType: "jitsi" | "teams";
}

// Interface for available time slots
interface AvailabilitySlot {
  date: string;
  startTime: string;
  endTime: string;
  status: "available" | "booked" | "tentative";
  sessionId?: number;
}

const DAYS_OF_WEEK = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

export default function CoachingProfilePage({
  params,
}: {
  params?: { id: string };
}) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const routeParams = useParams<{ id: string }>();
  const coachId = params?.id || routeParams.id;

  const [isEditing, setIsEditing] = useState(false);
  const [isAddingSlot, setIsAddingSlot] = useState(false);
  const [isAddingRecurring, setIsAddingRecurring] = useState(false);
  const [isAssignLearnersDialogOpen, setIsAssignLearnersDialogOpen] =
    useState(false);
  const [isScheduleDialogOpen, setIsScheduleDialogOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date>();
  const [availabilityStartTime, setAvailabilityStartTime] = useState("");
  const [availabilityEndTime, setAvailabilityEndTime] = useState("");
  const [selectedDay, setSelectedDay] = useState<string>("");
  const [recurringStartTime, setRecurringStartTime] = useState("");
  const [recurringEndTime, setRecurringEndTime] = useState("");
  const [repeatWeekly, setRepeatWeekly] = useState(true);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Check if user has assigned coaches
  const {
    hasAssignedCoach,
    assignedCoaches,
    isLoading: loadingCoachCheck,
  } = useCoachCheck();

  const {
    data: coach,
    isLoading,
    isError,
  } = useQuery<Coach>({
    queryKey: ["/api/coaches", coachId],
    queryFn: async () => {
      const result = await fetch(`/api/coaches/${coachId}`);
      if (!result.ok) {
        throw new Error("Failed to load coach profile");
      }
      const response = await result.json();
      if (response.data) {
        return response.data;
      }
      return response;
    },
    enabled: !!coachId,
  });

  const { data: topicData } = useQuery<CoachingTopic[]>({
    queryKey: ["/api/coaching-topics"],
    enabled: !isLoading && !isError,
  });

  // Get coach topic IDs from the coach-topic associations
  const [coachTopicIds, setCoachTopicIds] = useState<number[]>([]);

  // When coach data loads, fetch their topics if needed
  useEffect(() => {
    if (coach?.id) {
      // For now, if we have a topics array directly in the coach object, use it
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

  // Determine if the user can schedule sessions with this coach
  // They can if:
  // 1. The user is the coach themselves (coach's own profile)
  // 2. The user is an admin
  // 3. The user is a learner and this coach is assigned to them
  const isAssignedCoach = assignedCoaches?.some(
    (assignment) => assignment.coachId === Number(coachId),
  );
  const canScheduleSessions =
    user?.isAdmin || user?.id === coach?.userId || isAssignedCoach;

  const createSessionMutation = useMutation({
    mutationFn: async (data: any) => {
      return apiRequest("/api/coaching-sessions", {
        method: "POST",
        body: JSON.stringify({
          ...data,
          coachId: Number(coachId),
          userId: user?.id,
        }),
      });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Coaching session scheduled successfully.",
      });
      setIsScheduleDialogOpen(false);
      queryClient.invalidateQueries({ queryKey: ["/api/coaching-sessions"] });
    },
    onError: (error) => {
      console.error("Error scheduling session:", error);
      toast({
        title: "Error",
        description: "Failed to schedule coaching session. Please try again.",
        variant: "destructive",
      });
    },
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
        recurringAvailability: [],
      },
      expertiseAreas: [],
    },
  });

  const scheduleForm = useForm<ScheduleSessionFormValues>({
    defaultValues: {
      date: new Date(),
      timeSlot: "",
      duration: 60,
      topic: "",
      notes: "",
      meetingType: "teams",
    },
  });

  // Get available slots from coach's availability
  const [availableSlots, setAvailableSlots] = useState<AvailabilitySlot[]>([]);

  // Extract all slots from coach data for display purposes
  useEffect(() => {
    if (coach?.availability?.availabilitySlots) {
      console.log(
        "[SLOT DEBUG] Processing all slots:",
        JSON.stringify(coach.availability.availabilitySlots),
      );
      const today = new Date();
      today.setHours(0, 0, 0, 0); // Set to beginning of current day for proper comparison

      // Include both available AND booked slots in the list - we'll filter by status when needed
      // This makes ALL slots visible in the UI while still preventing booking of already booked slots
      const slots = coach.availability.availabilitySlots
        .filter((slot) => {
          console.log(
            `[SLOT DEBUG] Checking slot: ${slot.date} ${slot.startTime}-${slot.endTime}, status: ${slot.status}, sessionId: ${slot.sessionId || "none"}`,
          );

          // For the dropdown that allows booking, we'll separately filter to only show available slots
          // Here we're keeping ALL slots for display purposes, both available and booked

          // Filter by date (only show current day or future dates)
          const slotDate = new Date(slot.date);
          slotDate.setHours(0, 0, 0, 0); // Set to beginning of day for comparison

          // For today's slots, also filter by time to avoid showing past slots
          const now = new Date();
          if (slotDate.getTime() === today.getTime()) {
            // Check if the slot start time is in the past
            const [hours, minutes] = slot.startTime.split(":").map(Number);
            if (
              hours < now.getHours() ||
              (hours === now.getHours() && minutes < now.getMinutes())
            ) {
              console.log(
                `[SLOT DEBUG] Rejecting past time slot: ${slot.startTime}`,
              );
              return false;
            }
          }

          // Check if the date is in the past
          if (slotDate < today) {
            console.log(`[SLOT DEBUG] Rejecting past date: ${slot.date}`);
            return false;
          }

          console.log(
            `[SLOT DEBUG] Accepting available slot: ${slot.date} ${slot.startTime}`,
          );
          return true;
        })
        .map((slot) => ({
          date: slot.date,
          startTime: slot.startTime,
          endTime: slot.endTime,
          status: slot.status as "available" | "booked" | "tentative",
          sessionId: slot.sessionId,
        }))
        // Sort by date and then by start time
        .sort((a, b) => {
          // First compare dates
          const dateA = new Date(a.date);
          const dateB = new Date(b.date);
          if (dateA.getTime() !== dateB.getTime()) {
            return dateA.getTime() - dateB.getTime();
          }

          // If dates are equal, compare times
          const [hoursA, minutesA] = a.startTime.split(":").map(Number);
          const [hoursB, minutesB] = b.startTime.split(":").map(Number);
          const timeA = hoursA * 60 + minutesA;
          const timeB = hoursB * 60 + minutesB;
          return timeA - timeB;
        });

      setAvailableSlots(slots);
    }
  }, [coach]);

  const updateCoachMutation = useMutation({
    mutationFn: async (data: Partial<CoachFormValues>) => {
      // Extract topics from the data for separate update
      const { topics, ...profileData } = data;

      // First update the coach profile
      const response = await apiRequest(`/api/coaches/${coachId}`, {
        method: "PATCH",
        body: JSON.stringify(profileData),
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
            body: JSON.stringify({ topics }),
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
      queryClient.invalidateQueries({ queryKey: ["/api/coaches", coachId] });
      queryClient.invalidateQueries({ queryKey: ["/api/coaching-topics"] });
      toast({
        title: "Success",
        description: "Coach profile updated successfully.",
      });
      setIsEditing(false);
    },
    onError: (error) => {
      console.error("Error updating coach:", error);
      toast({
        title: "Error",
        description: "Failed to update coach profile. Please try again.",
        variant: "destructive",
      });
    },
  });

  const uploadProfileImageMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      return apiRequest(`/api/coaches/${coachId}/upload-profile-image`, {
        method: "POST",
        body: formData,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/coaches", coachId] });
      toast({
        title: "Success",
        description: "Profile image uploaded successfully.",
      });
    },
    onError: (error) => {
      console.error("Error uploading profile image:", error);
      toast({
        title: "Error",
        description: "Failed to upload profile image. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Update form values when coach data is loaded
  useEffect(() => {
    if (coach) {
      // Ensure availability object has all required properties
      const rawAvailabilityObj = coach.availability || {
        generalAvailability: "",
        timezone: "UTC",
        availabilitySlots: [],
        recurringAvailability: [],
      };

      // Properly type the availability object
      const availabilityObj = {
        generalAvailability:
          typeof rawAvailabilityObj.generalAvailability === "string"
            ? rawAvailabilityObj.generalAvailability
            : "",
        timezone:
          typeof rawAvailabilityObj.timezone === "string"
            ? rawAvailabilityObj.timezone
            : "UTC",
        availabilitySlots: Array.isArray(rawAvailabilityObj.availabilitySlots)
          ? rawAvailabilityObj.availabilitySlots
          : [],
        recurringAvailability: Array.isArray(
          rawAvailabilityObj.recurringAvailability,
        )
          ? rawAvailabilityObj.recurringAvailability
          : [],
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
        certifications: Array.isArray(coach.certifications)
          ? coach.certifications
          : [],
        education: Array.isArray(coach.education) ? coach.education : [],
        specializations: Array.isArray(coach.specializations)
          ? coach.specializations
          : [],
        availability: {
          generalAvailability: availabilityObj.generalAvailability || "",
          timezone: availabilityObj.timezone || "UTC",
          availabilitySlots: Array.isArray(availabilityObj.availabilitySlots)
            ? availabilityObj.availabilitySlots
            : [],
          recurringAvailability: Array.isArray(
            availabilityObj.recurringAvailability,
          )
            ? availabilityObj.recurringAvailability
            : [],
        },
        expertiseAreas: Array.isArray(coach.expertiseAreas)
          ? coach.expertiseAreas
          : [],
        currency: coach.currency || "",
        isActive: coach.isActive !== undefined ? coach.isActive : true,
      });
    }
  }, [coach, form, coachTopicIds]);

  const onSubmit = (data: CoachFormValues) => {
    // Create a safe copy of the data to manipulate
    const submissionData = { ...data };

    // Ensure all arrays are properly initialized, and validated
    if (!Array.isArray(submissionData.languages)) {
      submissionData.languages = Array.isArray(submissionData.languages)
        ? submissionData.languages
        : [];
    }

    if (!Array.isArray(submissionData.topics)) {
      submissionData.topics = Array.isArray(submissionData.topics)
        ? submissionData.topics
        : [];
    }

    // Ensure certifications is a proper array of strings
    if (!Array.isArray(submissionData.certifications)) {
      submissionData.certifications = [];
    } else {
      // Ensure each item in certifications is a string
      submissionData.certifications = submissionData.certifications
        .filter((cert) => cert !== null && cert !== undefined)
        .map((cert) => String(cert)); // Convert all items to strings
    }

    // Ensure expertiseAreas is a proper array
    if (!Array.isArray(submissionData.expertiseAreas)) {
      submissionData.expertiseAreas = [];
    } else {
      // Ensure each item in expertiseAreas is a string
      submissionData.expertiseAreas = submissionData.expertiseAreas
        .filter((area) => area !== null && area !== undefined)
        .map((area) => String(area)); // Convert all items to strings
    }

    // Ensure education is a proper array
    if (!Array.isArray(submissionData.education)) {
      submissionData.education = [];
    } else {
      // Ensure each item in education is a string
      submissionData.education = submissionData.education
        .filter((item) => item !== null && item !== undefined)
        .map((item) => String(item)); // Convert all items to strings
    }

    // Ensure specializations is a proper array
    if (!Array.isArray(submissionData.specializations)) {
      submissionData.specializations = [];
    } else {
      // Ensure each item in specializations is a string
      submissionData.specializations = submissionData.specializations
        .filter((item) => item !== null && item !== undefined)
        .map((item) => String(item)); // Convert all items to strings
    }

    // Ensure availability structure is correct
    if (!submissionData.availability) {
      submissionData.availability = {
        generalAvailability: "",
        timezone: "UTC",
        availabilitySlots: [],
        recurringAvailability: [],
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
      if (typeof submissionData.availability.timezone !== "string") {
        submissionData.availability.timezone = "UTC";
      }

      // Ensure generalAvailability is a string
      if (typeof submissionData.availability.generalAvailability !== "string") {
        submissionData.availability.generalAvailability = "";
      }
    }

    // Remove any undefined or null values
    Object.keys(submissionData).forEach((key) => {
      if (
        submissionData[key as keyof CoachFormValues] === undefined ||
        submissionData[key as keyof CoachFormValues] === null
      ) {
        delete submissionData[key as keyof CoachFormValues];
      }
    });

    updateCoachMutation.mutate(submissionData);
  };

  const onScheduleSubmit = (data: ScheduleSessionFormValues) => {
    if (!data.date || !data.topic || !data.duration || !data.timeSlot) {
      toast({
        title: "Error",
        description: "Please fill in all required fields.",
        variant: "destructive",
      });
      return;
    }

    // Find the selected time slot to get start and end times
    const selectedSlot = availableSlots.find(
      (slot) =>
        `${slot.date} ${slot.startTime}-${slot.endTime}` === data.timeSlot,
    );

    if (!selectedSlot) {
      toast({
        title: "Error",
        description: "Please select a valid time slot.",
        variant: "destructive",
      });
      return;
    }

    // Parse date and time from the selected slot
    const [year, month, day] = selectedSlot.date.split("-").map(Number);
    const [startHour, startMinute] = selectedSlot.startTime
      .split(":")
      .map(Number);

    // Create a date object with the correct time
    const scheduledAt = new Date(year, month - 1, day, startHour, startMinute);

    // Create the session data object using the correct field names from the database schema
    const sessionData = {
      scheduledAt: scheduledAt.toISOString(), // ISO format for the database with correct time
      duration: data.duration,
      topic: data.topic,
      notes: data.notes || "",
      meetingType: data.meetingType,
      status: "scheduled",
      // These will be added by the createSessionMutation
      // coachId: Number(coachId),
      // userId: user?.id
    };

    console.log("[Schedule Session] Submitting session data:", sessionData);
    createSessionMutation.mutate(sessionData);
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
        variant: "destructive",
      });
      return;
    }

    // Check file type (only images)
    if (!file.type.startsWith("image/")) {
      toast({
        title: "Error",
        description: "Only image files are allowed.",
        variant: "destructive",
      });
      return;
    }

    const formData = new FormData();
    formData.append("profileImage", file);

    uploadProfileImageMutation.mutate(formData);
  };

  const getMinutesFromTimeString = (timeString: string) => {
    const [hours, minutes] = timeString.split(":").map(Number);
    return hours * 60 + minutes;
  };

  const handleAddAvailabilitySlot = () => {
    if (!selectedDate || !availabilityStartTime || !availabilityEndTime) {
      toast({
        title: "Error",
        description: "Please select a date and time range.",
        variant: "destructive",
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
        variant: "destructive",
      });
      return;
    }

    const formattedDate = format(selectedDate, "yyyy-MM-dd");

    const currentSlots = form.getValues("availability.availabilitySlots") || [];
    const newSlot = {
      date: formattedDate,
      startTime: availabilityStartTime,
      endTime: availabilityEndTime,
      status: "available" as const,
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
      description: "Availability slot added.",
    });
  };

  const removeAvailabilitySlot = (index: number) => {
    const currentSlots = form.getValues("availability.availabilitySlots") || [];
    const updatedSlots = currentSlots.filter((_, i) => i !== index);
    form.setValue("availability.availabilitySlots", updatedSlots);
  };

  if (isLoading || loadingCoachCheck) {
    return (
      <ModernDashboardLayout initialActiveSection="coaching">
        <div className="p-6 flex justify-center items-center min-h-[calc(100vh-120px)]">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </ModernDashboardLayout>
    );
  }

  if (isError || !coach) {
    return (
      <ModernDashboardLayout initialActiveSection="coaching">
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
                <p className="text-muted-foreground">
                  The coach profile you're looking for doesn't exist or you
                  don't have permission to view it.
                </p>
                <Button onClick={() => navigate("/coaching")} className="mt-4">
                  Go Back to Coaching
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </ModernDashboardLayout>
    );
  }

  return (
    <ModernDashboardLayout initialActiveSection="coaching">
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
            <div className="flex flex-col md:flex-row items-center gap-8">
              <div className="flex flex-col items-center text-center md:basis-1/3">
                <div className="relative">
                  <Avatar className="h-28 w-28 border-3 border-[#04aac4] mb-3">
                    {coach.profileImage && coach.profileImage.trim() !== "" && (
                      <AvatarImage
                        src={coach.profileImage}
                        alt={coach.name || "Coach"}
                        onError={(e) => {
                          // Hide the image if it fails to load
                          (e.currentTarget as HTMLImageElement).style.display =
                            "none";
                        }}
                      />
                    )}
                    <AvatarFallback className="bg-[#04aac4] text-white text-xl">
                      {coach.name
                        ? coach.name
                            .split(" ")
                            .map((n) => n[0])
                            .join("")
                            .toUpperCase()
                        : "C"}
                    </AvatarFallback>
                  </Avatar>
                  {(user?.isAdmin ||
                    (user?.id &&
                      coach?.userId &&
                      user.id === coach.userId)) && (
                    <Button
                      variant="outline"
                      size="icon"
                      className="absolute -bottom-1 -right-1 rounded-full shadow-sm hover:shadow bg-background"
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
                  <h1 className="text-2xl font-bold">
                    {coach?.name || "No name provided"}
                  </h1>
                  <div className="flex items-center gap-2 mt-1 justify-center">
                    <Badge variant="secondary" className="text-[#04aac4]">
                      Coach
                    </Badge>
                    {coach.isActive ? (
                      <Badge
                        variant="outline"
                        className="bg-green-50 text-green-600 border-green-100"
                      >
                        Active
                      </Badge>
                    ) : (
                      <Badge
                        variant="outline"
                        className="bg-gray-50 text-gray-600"
                      >
                        Inactive
                      </Badge>
                    )}
                  </div>

                  {/* Schedule Button (prominently displayed) */}
                  {user?.userType !== "coach" && user?.id !== coach.userId && (
                    <div className="mt-4">
                      <Button
                        className="w-full bg-[#fa6793] hover:bg-[#fa6793]/90 text-white"
                        disabled={!canScheduleSessions}
                        onClick={() => navigate("/coaching/sessions")}
                      >
                        <CalendarDays className="mr-2 h-4 w-4" />
                        Schedule Session
                      </Button>
                      {!canScheduleSessions && !hasAssignedCoach && (
                        <p className="text-xs text-muted-foreground mt-1">
                          You need to be assigned to a coach to schedule
                          sessions
                        </p>
                      )}
                      {!canScheduleSessions &&
                        hasAssignedCoach &&
                        !isAssignedCoach && (
                          <p className="text-xs text-muted-foreground mt-1">
                            You can only schedule sessions with your assigned
                            coach
                          </p>
                        )}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex-1 md:basis-2/3">
                <div className="grid md:grid-cols-2 gap-4">
                  {coach?.location && (
                    <div className="flex items-center text-muted-foreground text-sm">
                      <MapPin className="h-4 w-4 mr-2 flex-shrink-0 text-[#04aac4]" />
                      <span>{coach?.location || "Location not specified"}</span>
                    </div>
                  )}

                  {coach?.email ? (
                    <div className="flex items-center text-muted-foreground text-sm">
                      <Mail className="h-4 w-4 mr-2 flex-shrink-0 text-[#04aac4]" />
                      <span>{coach.email}</span>
                    </div>
                  ) : (
                    <div className="flex items-center text-muted-foreground text-sm">
                      <Mail className="h-4 w-4 mr-2 flex-shrink-0 text-[#04aac4]" />
                      <span className="text-gray-400">No email provided</span>
                    </div>
                  )}

                  {coach.linkedinProfile && (
                    <div className="flex items-center text-muted-foreground text-sm">
                      <SiLinkedin className="h-4 w-4 mr-2 flex-shrink-0 text-[#0A66C2]" />
                      <a
                        href={
                          coach.linkedinProfile.startsWith("http")
                            ? coach.linkedinProfile
                            : `https://${coach.linkedinProfile}`
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:underline text-blue-600 dark:text-blue-400 flex items-center"
                      >
                        LinkedIn Profile
                        <ExternalLink className="h-3 w-3 ml-1" />
                      </a>
                    </div>
                  )}
                </div>

                {(coach.expertiseAreas ?? []).length > 0 && (
                  <div className="mt-4">
                    <h3 className="text-sm font-medium text-[#04aac4] mb-1">
                      Areas of Expertise
                    </h3>
                    <div className="flex flex-wrap gap-1.5">
                      {(coach.expertiseAreas ?? []).map((area, index) => (
                        <Badge
                          key={index}
                          variant="secondary"
                          className="bg-[#04aac4]/10 text-[#04aac4] hover:bg-[#04aac4]/20"
                        >
                          {area}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mt-4">
                  <div className="flex justify-between">
                    <h3 className="text-sm font-medium text-[#04aac4] mb-1">
                      Bio
                    </h3>
                    <div className="flex flex-wrap gap-2 justify-end">
                      {user?.isAdmin && (
                        <>
                          <Button
                            variant="outline"
                            size="sm"
                            className="group"
                            onClick={() => setIsEditing(true)}
                          >
                            <Edit className="h-3.5 w-3.5 mr-1.5 group-hover:animate-pulse" />
                            Edit Profile
                          </Button>

                          <Button
                            variant="outline"
                            size="sm"
                            className="group"
                            onClick={() => setIsAssignLearnersDialogOpen(true)}
                          >
                            <UserPlus className="h-3.5 w-3.5 mr-1.5 group-hover:animate-pulse" />
                            Assign Learner
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                  <p className="text-sm text-gray-700 dark:text-gray-300">
                    {coach?.bio || "No bio available"}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Coach Details Tabs */}
        <Tabs defaultValue="profile" className="w-full">
          <TabsList className="mb-4 w-full justify-start border-b pb-0">
            <TabsTrigger
              value="profile"
              className="rounded-b-none data-[state=active]:border-b-2 data-[state=active]:border-primary"
            >
              <User className="h-4 w-4 mr-2" />
              Profile
            </TabsTrigger>
            <TabsTrigger
              value="availability"
              className="rounded-b-none data-[state=active]:border-b-2 data-[state=active]:border-primary"
            >
              <Clock className="h-4 w-4 mr-2" />
              Availability
            </TabsTrigger>
            {(user?.isAdmin || user?.id === coach.userId) && (
              <TabsTrigger
                value="learners"
                className="rounded-b-none data-[state=active]:border-b-2 data-[state=active]:border-primary"
              >
                <User className="h-4 w-4 mr-2" />
                Assigned Learners
              </TabsTrigger>
            )}
          </TabsList>

          <TabsContent value="profile" className="space-y-6 mt-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center">
                  <Info className="h-5 w-5 mr-2 text-[#04aac4]" />
                  Professional Profile
                </CardTitle>
              </CardHeader>
              <CardContent className="grid gap-6">
                {/* Experience */}
                <div className="bg-blue-50 dark:bg-blue-950/30 p-4 rounded-lg">
                  <h3 className="font-medium text-[#04aac4] mb-2 flex items-center">
                    <Briefcase className="h-4 w-4 mr-2" />
                    Experience
                  </h3>
                  <p className="text-sm text-gray-700 dark:text-gray-300">
                    {coach?.briefProfile ||
                      "No professional summary available."}
                  </p>
                </div>

                {/* Expertise Areas */}
                {(coach.expertiseAreas ?? []).length > 0 && (
                  <div className="bg-cyan-50 dark:bg-cyan-950/30 p-4 rounded-lg">
                    <h3 className="font-medium text-[#04aac4] mb-2 flex items-center">
                      <Tags className="h-4 w-4 mr-2" />
                      Areas of Expertise
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {(coach?.expertiseAreas || ["No expertise listed"]).map(
                        (area, index) => (
                          <Badge
                            key={index}
                            variant="secondary"
                            className="bg-[#04aac4]/10 text-[#04aac4] hover:bg-[#04aac4]/20"
                          >
                            {area}
                          </Badge>
                        ),
                      )}
                    </div>
                  </div>
                )}

                {/* Education */}
                {(coach.education ?? []).length > 0 && (
                  <div className="bg-indigo-50 dark:bg-indigo-950/30 p-4 rounded-lg">
                    <h3 className="font-medium text-[#04aac4] mb-2 flex items-center">
                      <Building2 className="h-4 w-4 mr-2" />
                      Education
                    </h3>
                    <ul className="list-disc list-inside text-sm text-gray-700 dark:text-gray-300 space-y-1">
                      {(
                        coach?.education || [
                          {
                            institution: "Not specified",
                            degree: "",
                            field: "",
                            year: "",
                          },
                        ]
                      ).map((edu, index) => (
                        <li key={index}>
                          {[
                            edu.institution,
                            edu.degree && `${edu.degree}`,
                            edu.field && `in ${edu.field}`,
                            edu.year && `(${edu.year})`,
                          ]
                            .filter(Boolean)
                            .join(" ")}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Specializations */}
                {(coach.specializations ?? []).length > 0 && (
                  <div className="bg-purple-50 dark:bg-purple-950/30 p-4 rounded-lg">
                    <h3 className="font-medium text-[#04aac4] mb-2 flex items-center">
                      <Award className="h-4 w-4 mr-2" />
                      Specializations
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {(coach?.specializations || ["No specializations"]).map(
                        (spec, index) => (
                          <Badge key={index}>
                            {typeof spec === "string"
                              ? spec
                              : spec?.name || "Specialization"}
                          </Badge>
                        ),
                      )}
                    </div>
                  </div>
                )}

                {/* Certifications */}
                {(coach.certifications ?? []).length > 0 && (
                  <div className="bg-green-50 dark:bg-green-950/30 p-4 rounded-lg">
                    <h3 className="font-medium text-[#04aac4] mb-2 flex items-center">
                      <Award className="h-4 w-4 mr-2" />
                      Certifications
                    </h3>
                    <ul className="list-disc list-inside text-sm text-gray-700 dark:text-gray-300 space-y-1">
                      {(coach?.certifications || ["No certifications"]).map(
                        (cert, index) => (
                          <li key={index}>
                            {typeof cert === "string"
                              ? cert
                              : cert?.name || "Certification"}
                            {typeof cert === "object" && cert?.issuer && (
                              <span className="text-xs text-gray-500 dark:text-gray-400 ml-2">
                                ({cert.issuer}
                                {cert?.year ? `, ${cert.year}` : ""})
                              </span>
                            )}
                          </li>
                        ),
                      )}
                    </ul>
                  </div>
                )}

                {/* Languages */}
                {(coach.languages ?? []).length > 0 && (
                  <div className="bg-yellow-50 dark:bg-yellow-950/30 p-4 rounded-lg">
                    <h3 className="font-medium text-[#04aac4] mb-2 flex items-center">
                      <Languages className="h-4 w-4 mr-2" />
                      Languages
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {(coach?.languages || ["Languages not specified"]).map(
                        (lang, index) => (
                          <Badge key={index}>
                            {typeof lang === "string"
                              ? lang
                              : lang?.name || lang?.code || "Language"}
                          </Badge>
                        ),
                      )}
                    </div>
                  </div>
                )}

                {/* Coaching Topics */}
                {coachTopics && coachTopics.length > 0 && (
                  <div className="bg-orange-50 dark:bg-orange-950/30 p-4 rounded-lg">
                    <h3 className="font-medium text-[#04aac4] mb-2 flex items-center">
                      <ClipboardList className="h-4 w-4 mr-2" />
                      Specialized Topics
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {coachTopics.map((topic) => (
                        <Badge
                          key={topic.id}
                          className="bg-orange-100 text-orange-700 hover:bg-orange-200 dark:bg-orange-900 dark:text-orange-100"
                        >
                          {topic.name}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="availability" className="space-y-6 mt-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center">
                  <CalendarClock className="h-5 w-5 mr-2 text-[#04aac4]" />
                  Availability
                </CardTitle>
                <CardDescription>
                  Schedule based on available times or recurring weekly slots.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div>
                  <h3 className="font-medium text-[#04aac4] mb-2">
                    General Availability
                  </h3>
                  <p className="text-sm text-gray-700 dark:text-gray-300">
                    {coach.availability?.generalAvailability ||
                      "No general availability information provided."}
                  </p>
                  {coach.availability?.timezone && (
                    <p className="text-sm text-muted-foreground mt-1">
                      Timezone: {coach.availability.timezone}
                    </p>
                  )}
                </div>

                {/* Specific availability slots */}
                <div>
                  <h3 className="font-medium text-[#04aac4] mb-2">
                    Coach's Schedule
                  </h3>
                  {coach.availability?.availabilitySlots &&
                  coach.availability.availabilitySlots.length > 0 ? (
                    <div className="grid gap-2">
                      {/* Summary indicator for slots by status */}
                      <div className="p-3 bg-slate-50 mb-3 rounded-md border">
                        <h4 className="text-sm font-medium mb-2">
                          Schedule Summary
                        </h4>
                        <div className="grid grid-cols-3 gap-2">
                          <div className="bg-white p-2 rounded border text-center">
                            <div className="text-lg font-bold">
                              {coach.availability.availabilitySlots.length}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              Total Slots
                            </div>
                          </div>
                          <div className="bg-green-50 p-2 rounded border border-green-200 text-center">
                            <div className="text-lg font-bold text-green-700">
                              {
                                coach.availability.availabilitySlots.filter(
                                  (s) => s.status === "available",
                                ).length
                              }
                            </div>
                            <div className="text-xs text-green-700 font-medium">
                              Available
                            </div>
                          </div>
                          <div className="bg-blue-50 p-2 rounded border border-blue-200 text-center">
                            <div className="text-lg font-bold text-blue-700">
                              {
                                coach.availability.availabilitySlots.filter(
                                  (s) => s.status === "booked",
                                ).length
                              }
                            </div>
                            <div className="text-xs text-blue-700 font-medium">
                              Booked
                            </div>
                          </div>
                        </div>

                        {coach.availability.availabilitySlots.filter(
                          (s) => s.status === "booked",
                        ).length > 0 && (
                          <div className="mt-2 p-2 bg-blue-100 border border-blue-300 rounded-md text-xs text-blue-800">
                            <span className="font-medium">Note:</span> Booked
                            slots are not available for selection.
                          </div>
                        )}
                      </div>

                      {/* Available Slots Section */}
                      <h4 className="text-sm font-medium">
                        Available Booking Slots
                      </h4>
                      {coach.availability.availabilitySlots
                        .filter((slot) => slot.status === "available")
                        .filter((slot) => {
                          // Filter by date (only show current day or future dates)
                          const now = new Date();
                          const today = new Date(
                            now.getFullYear(),
                            now.getMonth(),
                            now.getDate(),
                          );
                          const slotDate = new Date(slot.date);

                          // For today's slots, also check the time to prevent showing slots that have already passed
                          if (
                            slotDate.getFullYear() === today.getFullYear() &&
                            slotDate.getMonth() === today.getMonth() &&
                            slotDate.getDate() === today.getDate()
                          ) {
                            // Parse time from the slot
                            const [hours, minutes] = slot.startTime
                              .split(":")
                              .map(Number);

                            // Check if slot start time is in the past
                            if (
                              hours < now.getHours() ||
                              (hours === now.getHours() &&
                                minutes <= now.getMinutes())
                            ) {
                              return false; // Skip slots that have already started/passed
                            }
                          }

                          // Only include future dates (today or later)
                          return slotDate >= today;
                        })
                        .sort(
                          (a, b) =>
                            a.date.localeCompare(b.date) ||
                            a.startTime.localeCompare(b.startTime),
                        )
                        .map((slot, index) => (
                          <div
                            key={`available-${index}`}
                            className="flex items-center justify-between p-2 border border-green-200 rounded-md bg-green-50"
                          >
                            <div className="flex items-center">
                              <CalendarDays className="h-4 w-4 mr-2 text-green-600" />
                              <span>
                                {new Date(slot.date).toLocaleDateString(
                                  "en-US",
                                  {
                                    weekday: "short",
                                    month: "short",
                                    day: "numeric",
                                  },
                                )}
                                , {slot.startTime} - {slot.endTime}
                              </span>
                              <span className="ml-2 inline-flex items-center px-1.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                Available
                              </span>
                            </div>
                            {canScheduleSessions && (
                              <Button
                                size="sm"
                                onClick={() => {
                                  // Set the form values for this slot and open modal
                                  scheduleForm.setValue(
                                    "date",
                                    new Date(slot.date),
                                  );

                                  // Calculate duration in minutes from start and end time
                                  const startParts = slot.startTime
                                    .split(":")
                                    .map(Number);
                                  const endParts = slot.endTime
                                    .split(":")
                                    .map(Number);
                                  const startMinutes =
                                    startParts[0] * 60 + startParts[1];
                                  const endMinutes =
                                    endParts[0] * 60 + endParts[1];
                                  const durationMinutes =
                                    endMinutes - startMinutes;

                                  // Set closest standard duration (30, 45, 60, or 90 minutes)
                                  let standardDuration = 60; // Default to 60 minutes
                                  if (durationMinutes <= 30)
                                    standardDuration = 30;
                                  else if (durationMinutes <= 45)
                                    standardDuration = 45;
                                  else if (durationMinutes <= 60)
                                    standardDuration = 60;
                                  else standardDuration = 90;

                                  scheduleForm.setValue(
                                    "duration",
                                    standardDuration,
                                  );
                                  scheduleForm.setValue(
                                    "topic",
                                    `Coaching Session with ${coach.name}`,
                                  );
                                  scheduleForm.setValue(
                                    "meetingType",
                                    "teams" as const,
                                  ); // Default to Teams
                                  setIsScheduleDialogOpen(true);
                                }}
                              >
                                Schedule
                              </Button>
                            )}
                          </div>
                        ))}

                      {/* Booked Slots Section (only visible to coaches and admins) */}
                      {(user?.isAdmin || user?.id === coach.userId) &&
                        coach.availability.availabilitySlots.filter(
                          (s) => s.status === "booked",
                        ).length > 0 && (
                          <>
                            <h4 className="text-sm font-medium mt-6 border-t pt-4">
                              Booked Slots
                            </h4>
                            <div className="text-xs text-muted-foreground mb-2">
                              These slots are booked and not visible to other
                              learners
                            </div>
                            {coach.availability.availabilitySlots
                              .filter((slot) => slot.status === "booked")
                              .sort(
                                (a, b) =>
                                  a.date.localeCompare(b.date) ||
                                  a.startTime.localeCompare(b.startTime),
                              )
                              .map((slot, index) => (
                                <div
                                  key={`booked-${index}`}
                                  className="flex items-center justify-between p-2 border border-blue-200 rounded-md bg-blue-50"
                                >
                                  <div className="flex items-center">
                                    <CalendarDays className="h-4 w-4 mr-2 text-blue-600" />
                                    <span>
                                      {new Date(slot.date).toLocaleDateString(
                                        "en-US",
                                        {
                                          weekday: "short",
                                          month: "short",
                                          day: "numeric",
                                        },
                                      )}
                                      , {slot.startTime} - {slot.endTime}
                                    </span>
                                    <div className="flex items-center ml-2">
                                      <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                                        Booked
                                      </span>
                                      {slot.sessionId && (
                                        <span className="ml-1 text-xs text-blue-700">
                                          Session #{slot.sessionId}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              ))}
                          </>
                        )}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      No specific availability slots listed.
                    </p>
                  )}
                </div>

                {/* Recurring availability */}
                <div>
                  <h3 className="font-medium text-[#04aac4] mb-2">
                    Recurring Availability
                  </h3>
                  {coach.availability?.recurringAvailability &&
                  coach.availability.recurringAvailability.length > 0 ? (
                    <div className="grid gap-2">
                      {coach.availability.recurringAvailability
                        .sort(
                          (a, b) =>
                            DAYS_OF_WEEK.indexOf(a.day as any) -
                            DAYS_OF_WEEK.indexOf(b.day as any),
                        )
                        .map((recurring, dayIndex) => (
                          <div
                            key={dayIndex}
                            className="border rounded-md p-2 bg-muted/30"
                          >
                            <div className="flex items-center justify-between mb-1">
                              <div className="font-medium flex items-center">
                                <CalendarRange className="h-4 w-4 mr-2 text-[#04aac4]" />
                                {recurring.day}{" "}
                                {recurring.repeatWeekly ? "(Weekly)" : ""}
                              </div>
                            </div>
                            <div className="ml-6 space-y-1">
                              {recurring.slots && recurring.slots.length > 0 ? (
                                recurring.slots.map((slot, slotIndex) => (
                                  <div
                                    key={slotIndex}
                                    className="flex items-center justify-between py-1"
                                  >
                                    <span className="text-sm">
                                      {slot.startTime} - {slot.endTime}
                                    </span>
                                  </div>
                                ))
                              ) : (
                                <span className="text-sm text-muted-foreground">
                                  No time slots specified.
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      No recurring availability patterns listed.
                    </p>
                  )}
                </div>
              </CardContent>
              <CardFooter className="border-t px-6 py-4">
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => setIsScheduleDialogOpen(true)}
                  disabled={!canScheduleSessions}
                >
                  <CalendarClock className="mr-2 h-4 w-4" />
                  Schedule a Custom Session
                </Button>
              </CardFooter>
            </Card>
          </TabsContent>

          {(user?.isAdmin || user?.id === coach.userId) && (
            <TabsContent value="learners" className="space-y-6 mt-2">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center">
                    <User className="h-5 w-5 mr-2 text-[#04aac4]" />
                    Assigned Learners
                  </CardTitle>
                  <CardDescription>
                    Learners currently assigned to this coach.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <AssignedCoacheesList coachId={Number(coachId)} />
                </CardContent>
                {user?.isAdmin && (
                  <CardFooter className="border-t px-6 py-4">
                    <Button
                      variant="outline"
                      className="w-full"
                      onClick={() => setIsAssignLearnersDialogOpen(true)}
                    >
                      <UserPlus className="mr-2 h-4 w-4" />
                      Assign New Learners
                    </Button>
                  </CardFooter>
                )}
              </Card>
            </TabsContent>
          )}
        </Tabs>
      </div>

      {/* Dialog for scheduling a session */}
      <Dialog
        open={isScheduleDialogOpen}
        onOpenChange={setIsScheduleDialogOpen}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Schedule Coaching Session</DialogTitle>
            <DialogDescription>
              Schedule a coaching session with {coach.name}.
            </DialogDescription>
          </DialogHeader>

          <Form {...scheduleForm}>
            <form
              onSubmit={scheduleForm.handleSubmit(onScheduleSubmit)}
              className="space-y-4"
            >
              <FormField
                control={scheduleForm.control}
                name="timeSlot"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Available Time Slots</FormLabel>
                    <Select
                      value={field.value}
                      onValueChange={(value) => {
                        field.onChange(value);
                        // When a time slot is selected, set the date value accordingly
                        if (value) {
                          const selectedSlot = availableSlots.find(
                            (slot) =>
                              `${slot.date} ${slot.startTime}-${slot.endTime}` ===
                              value,
                          );
                          if (selectedSlot) {
                            // Parse the date from the slot
                            const [year, month, day] = selectedSlot.date
                              .split("-")
                              .map(Number);
                            const date = new Date(year, month - 1, day);
                            scheduleForm.setValue("date", date);

                            // Set a standard duration based on the time slot
                            const startParts = selectedSlot.startTime
                              .split(":")
                              .map(Number);
                            const endParts = selectedSlot.endTime
                              .split(":")
                              .map(Number);
                            const startMinutes =
                              startParts[0] * 60 + startParts[1];
                            const endMinutes = endParts[0] * 60 + endParts[1];
                            const durationMinutes = endMinutes - startMinutes;

                            scheduleForm.setValue("duration", durationMinutes);
                            scheduleForm.setValue(
                              "topic",
                              `Coaching Session with ${coach.name}`,
                            );
                            scheduleForm.setValue(
                              "meetingType",
                              "teams" as const,
                            ); // Default to Teams
                          }
                        }
                      }}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select an available time slot" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {console.log(
                          "[DROPDOWN DEBUG] Available slots for dropdown:",
                          availableSlots,
                        )}

                        {/* Slot counts summary */}
                        <div className="p-2 mb-2 bg-slate-50 border-b rounded-t">
                          <div className="flex justify-between text-xs font-medium text-slate-600 mb-1">
                            <span>Slot Status</span>
                            <span>Count</span>
                          </div>
                          <div className="grid grid-cols-2 gap-1">
                            <div className="flex items-center">
                              <div className="w-3 h-3 rounded-full bg-green-500 mr-1.5"></div>
                              <span className="text-xs">Available</span>
                            </div>
                            <div className="text-xs text-right font-medium">
                              {
                                availableSlots.filter(
                                  (s) => s.status === "available",
                                ).length
                              }
                            </div>
                            <div className="flex items-center">
                              <div className="w-3 h-3 rounded-full bg-blue-500 mr-1.5"></div>
                              <span className="text-xs">Booked</span>
                            </div>
                            <div className="text-xs text-right font-medium">
                              {
                                availableSlots.filter(
                                  (s) => s.status === "booked",
                                ).length
                              }
                            </div>
                          </div>
                          {availableSlots.filter((s) => s.status === "booked")
                            .length > 0 && (
                            <div className="mt-1.5 text-xs text-blue-700 bg-blue-50 p-1 rounded border border-blue-100">
                              Note: Booked slots are not shown in the dropdown.
                            </div>
                          )}
                        </div>

                        {availableSlots.length > 0 &&
                        availableSlots.filter(
                          (slot) => slot.status === "available",
                        ).length > 0 ? (
                          // Make sure we only display slots with status='available'
                          availableSlots
                            .filter((slot) => {
                              const isAvailable = slot.status === "available";
                              console.log(
                                `[DROPDOWN DEBUG] Slot ${slot.date} ${slot.startTime}-${slot.endTime} status: ${slot.status}, isAvailable: ${isAvailable}, sessionId: ${slot.sessionId || "none"}`,
                              );
                              return isAvailable;
                            })
                            .map((slot, index) => (
                              <SelectItem
                                key={`slot-${slot.date}-${slot.startTime}-${index}`}
                                value={`${slot.date} ${slot.startTime}-${slot.endTime}`}
                              >
                                {format(new Date(slot.date), "EEE, MMM d")} •{" "}
                                {slot.startTime}-{slot.endTime}
                              </SelectItem>
                            ))
                        ) : (
                          <div className="py-4 px-3 text-center">
                            <div className="mb-2 text-yellow-600">
                              <AlertCircle className="h-5 w-5 mx-auto mb-1" />
                              <p className="font-medium text-sm">
                                No Available Time Slots
                              </p>
                            </div>
                            <p className="text-xs text-muted-foreground">
                              The coach has no available slots at this time.
                            </p>
                          </div>
                        )}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Hidden date field that's still required by the form but not shown to user */}
              <input type="hidden" {...scheduleForm.register("date")} />

              <FormField
                control={scheduleForm.control}
                name="duration"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Duration (minutes)</FormLabel>
                    <Select
                      value={field.value.toString()}
                      onValueChange={(value) => field.onChange(parseInt(value))}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select duration" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="30">30 minutes</SelectItem>
                        <SelectItem value="45">45 minutes</SelectItem>
                        <SelectItem value="60">60 minutes</SelectItem>
                        <SelectItem value="90">90 minutes</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={scheduleForm.control}
                name="topic"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Topic</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter session topic" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={scheduleForm.control}
                name="meetingType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Meeting Platform</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select meeting platform" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="jitsi">In-App Meeting</SelectItem>
                        <SelectItem value="teams">Microsoft Teams</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={scheduleForm.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Session Notes</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Add any notes or topics you'd like to cover..."
                        className="min-h-[80px]"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <DialogFooter>
                <Button
                  type="submit"
                  disabled={createSessionMutation.isPending}
                >
                  {createSessionMutation.isPending && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  Schedule Session
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Assign Learners Dialog */}
      <AssignLearnersDialog
        open={isAssignLearnersDialogOpen}
        onOpenChange={setIsAssignLearnersDialogOpen}
        coachId={Number(coachId)}
      />

      {/* Dialog for editing coach profile */}
      <Dialog open={isEditing} onOpenChange={setIsEditing}>
        <DialogContent className="max-w-5xl max-h-screen overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Coach Profile</DialogTitle>
            <DialogDescription>
              Update the details for {coach?.name}'s profile.
            </DialogDescription>
          </DialogHeader>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Name</FormLabel>
                      <FormControl>
                        <Input placeholder="Coach name" {...field} />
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
                        <Input
                          type="email"
                          placeholder="coach@example.com"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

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

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="briefProfile"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Brief Profile</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Enter a brief professional summary"
                          className="min-h-[80px]"
                          {...field}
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
                          placeholder="https://linkedin.com/in/profile"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="bio"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Bio</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Enter coach bio"
                        className="min-h-[120px]"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <FormField
                  control={form.control}
                  name="certifications"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Certifications</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Enter certifications (one per line)"
                          className="min-h-[80px]"
                          value={
                            Array.isArray(field.value)
                              ? field.value.join("\n")
                              : ""
                          }
                          onChange={(e) => {
                            const value = e.target.value;
                            const certifications = value
                              .split("\n")
                              .filter((cert) => cert.trim() !== "");
                            field.onChange(certifications);
                          }}
                        />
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
                      <FormLabel>Areas of Expertise</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Enter expertise areas (one per line)"
                          className="min-h-[80px]"
                          value={
                            Array.isArray(field.value)
                              ? field.value.join("\n")
                              : ""
                          }
                          onChange={(e) => {
                            const value = e.target.value;
                            const areas = value
                              .split("\n")
                              .filter((area) => area.trim() !== "");
                            field.onChange(areas);
                          }}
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
                        <Textarea
                          placeholder="Enter languages (one per line)"
                          className="min-h-[80px]"
                          value={
                            Array.isArray(field.value)
                              ? field.value.join("\n")
                              : ""
                          }
                          onChange={(e) => {
                            const value = e.target.value;
                            const languages = value
                              .split("\n")
                              .filter((lang) => lang.trim() !== "");
                            field.onChange(languages);
                          }}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="education"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Education</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Enter education details (one per line)"
                          className="min-h-[80px]"
                          value={
                            Array.isArray(field.value)
                              ? field.value.join("\n")
                              : ""
                          }
                          onChange={(e) => {
                            const value = e.target.value;
                            const education = value
                              .split("\n")
                              .filter((item) => item.trim() !== "");
                            field.onChange(education);
                          }}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="specializations"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Specializations</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Enter specializations (one per line)"
                          className="min-h-[80px]"
                          value={
                            Array.isArray(field.value)
                              ? field.value.join("\n")
                              : ""
                          }
                          onChange={(e) => {
                            const value = e.target.value;
                            const specializations = value
                              .split("\n")
                              .filter((item) => item.trim() !== "");
                            field.onChange(specializations);
                          }}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="space-y-4">
                <h3 className="text-lg font-medium">Availability Settings</h3>

                <FormField
                  control={form.control}
                  name="availability.generalAvailability"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>General Availability</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Available weekdays 9-5 EST"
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
                    <FormItem>
                      <FormLabel>Timezone</FormLabel>
                      <FormControl>
                        <Input placeholder="UTC" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="flex justify-end space-x-2 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsEditing(false)}
                >
                  Cancel
                </Button>
                <Button type="submit">
                  {form.formState.isSubmitting && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  Save Changes
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </ModernDashboardLayout>
  );
}
