import { useQuery, useMutation } from "@tanstack/react-query";
import { Coach, CoachLearnerAssignment } from "@shared/schema";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import DashboardLayout from "@/components/layout/dashboard-layout";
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
} from "lucide-react";
import { useLocation, useParams } from "wouter";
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
  startTime: string;
  endTime: string;
  sessionType: string;
  notes: string;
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
  const [, setLocation] = useLocation();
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
      startTime: "",
      endTime: "",
      sessionType: "one_on_one",
      notes: "",
    },
  });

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
      const rawAvailabilityObj = coach.availability || {};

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
    if (!data.date || !data.startTime || !data.endTime) {
      toast({
        title: "Error",
        description: "Please select a date and time range for the session.",
        variant: "destructive",
      });
      return;
    }

    const formattedDate = format(data.date, "yyyy-MM-dd");

    const sessionData = {
      date: formattedDate,
      startTime: data.startTime,
      endTime: data.endTime,
      sessionType: data.sessionType,
      notes: data.notes,
      status: "scheduled",
      title: `Coaching Session with ${coach?.name}`,
    };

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
      status: "available",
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
            onClick={() => setLocation("/coaching")}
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
                <Button onClick={() => setLocation("/coaching")} className="mt-4">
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
          onClick={() => setLocation("/coaching")}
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
                    <AvatarImage
                      src={coach.profileImage || undefined}
                      alt={coach.name || "Coach"}
                    />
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
                    {coach?.name || "Coach"}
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
                        onClick={() => setIsScheduleDialogOpen(true)}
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
                  {coach.location && (
                    <div className="flex items-center text-muted-foreground text-sm">
                      <MapPin className="h-4 w-4 mr-2 flex-shrink-0 text-[#04aac4]" />
                      <span>{coach.location}</span>
                    </div>
                  )}

                  {coach.email &&
                    (user?.isAdmin || user?.id === coach?.userId) && (
                      <div className="flex items-center text-muted-foreground text-sm">
                        <Mail className="h-4 w-4 mr-2 flex-shrink-0 text-[#04aac4]" />
                        <span>{coach.email}</span>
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

                {coach.expertiseAreas && coach.expertiseAreas.length > 0 && (
                  <div className="mt-4">
                    <h3 className="text-sm font-medium text-[#04aac4] mb-1">
                      Areas of Expertise
                    </h3>
                    <div className="flex flex-wrap gap-1.5">
                      {coach.expertiseAreas.map((area, index) => (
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
                            Assign Learners
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                  <p className="text-sm text-gray-700 dark:text-gray-300">
                    {coach.bio || "No bio available"}
                  </p>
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
                  <div>
                    <h3 className="font-medium text-[#04aac4] mb-2">
                      Experience
                    </h3>
                    <p className="text-sm text-gray-700 dark:text-gray-300">
                      {coach.briefProfile ||
                        "No professional summary available."}
                    </p>
                  </div>

                  {/* Certifications */}
                  {coach.certifications && coach.certifications.length > 0 && (
                    <div>
                      <h3 className="font-medium text-[#04aac4] mb-2">
                        Certifications
                      </h3>
                      <ul className="list-disc list-inside text-sm text-gray-700 dark:text-gray-300 space-y-1">
                        {coach.certifications.map((cert, index) => (
                          <li key={index}>{cert}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Languages */}
                  {coach.languages && coach.languages.length > 0 && (
                    <div>
                      <h3 className="font-medium text-[#04aac4] mb-2">
                        Languages
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {coach.languages.map((language, index) => (
                          <Badge key={index} variant="outline">
                            {language}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Coaching Topics */}
                  {coachTopics && coachTopics.length > 0 && (
                    <div>
                      <h3 className="font-medium text-[#04aac4] mb-2">
                        Specialized Topics
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {coachTopics.map((topic) => (
                          <Badge
                            key={topic.id}
                            className="bg-primary/10 text-primary hover:bg-primary/20"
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
                      Available Slots
                    </h3>
                    {coach.availability?.availabilitySlots &&
                    coach.availability.availabilitySlots.length > 0 ? (
                      <div className="grid gap-2">
                        {coach.availability.availabilitySlots
                          .filter((slot) => slot.status === "available")
                          .sort(
                            (a, b) =>
                              a.date.localeCompare(b.date) ||
                              a.startTime.localeCompare(b.startTime),
                          )
                          .map((slot, index) => (
                            <div
                              key={index}
                              className="flex items-center justify-between p-2 border rounded-md bg-muted/30"
                            >
                              <div className="flex items-center">
                                <CalendarDays className="h-4 w-4 mr-2 text-[#04aac4]" />
                                <span>
                                  {slot.date}, {slot.startTime} - {slot.endTime}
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
                                    scheduleForm.setValue(
                                      "startTime",
                                      slot.startTime,
                                    );
                                    scheduleForm.setValue(
                                      "endTime",
                                      slot.endTime,
                                    );
                                    setIsScheduleDialogOpen(true);
                                  }}
                                >
                                  Schedule
                                </Button>
                              )}
                            </div>
                          ))}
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
                                {recurring.slots &&
                                recurring.slots.length > 0 ? (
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
                name="date"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Date</FormLabel>
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant={"outline"}
                            className={cn(
                              "w-full pl-3 text-left font-normal",
                              !field.value && "text-muted-foreground",
                            )}
                          >
                            {field.value ? (
                              format(field.value, "PPP")
                            ) : (
                              <span>Pick a date</span>
                            )}
                            <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={field.value}
                          onSelect={field.onChange}
                          disabled={(date) => date < new Date()}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={scheduleForm.control}
                  name="startTime"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Start Time</FormLabel>
                      <FormControl>
                        <Input
                          type="time"
                          placeholder="Start Time"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={scheduleForm.control}
                  name="endTime"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>End Time</FormLabel>
                      <FormControl>
                        <Input type="time" placeholder="End Time" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={scheduleForm.control}
                name="sessionType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Session Type</FormLabel>
                    <Select
                      defaultValue={field.value}
                      onValueChange={field.onChange}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a session type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="one_on_one">One-on-One</SelectItem>
                        <SelectItem value="group">Group Session</SelectItem>
                        <SelectItem value="check_in">Check-in</SelectItem>
                        <SelectItem value="follow_up">Follow-up</SelectItem>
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
    </DashboardLayout>
  );
}
