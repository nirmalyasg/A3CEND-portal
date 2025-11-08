import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Coach, CoachLearnerAssignment } from "@shared/schema";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter,
} from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Loader2,
  Calendar,
  Eye,
  CalendarDays,
  Clock,
  CalendarIcon,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { apiRequest, queryClient } from "@/lib/queryClient";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useAuth } from "@/hooks/use-auth";

// Interface for scheduling form values
interface ScheduleSessionFormValues {
  timeSlot: string;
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

interface MyCoachProps {
  userId: number;
}

export default function MyCoach({ userId }: MyCoachProps) {
  const { toast } = useToast();
  const { user } = useAuth();
  const [isScheduleDialogOpen, setIsScheduleDialogOpen] = useState(false);
  const [selectedCoach, setSelectedCoach] = useState<Coach | null>(null);

  // Fetch coach-learner assignments for this learner
  const { data: assignmentsResponse, isLoading: loadingAssignments } =
    useQuery<{ success: boolean; data: CoachLearnerAssignment[] }>({
      queryKey: ["/api/coach-learner-assignments/my-coaches"],
      enabled: !!userId,
    });

  // Get the assignments data
  const assignments = assignmentsResponse?.success
    ? assignmentsResponse.data
    : [];
  const coaches =
    assignments.length && assignments?.map((assignment) => assignment.coach);
  // // Get detailed info for the assigned coach(es)
  // const { data: coaches, isLoading: loadingCoaches } = useQuery<Coach[]>({
  //   queryKey: ["/api/coaches"],
  //   enabled: assignments && assignments.length > 0
  // });

  // Form validation schema
  const FormSchema = z.object({
    timeSlot: z.string().min(1, "Please select an available time slot"),
    duration: z.number().int().min(30, "Duration must be at least 30 minutes"),
    topic: z
      .string()
      .min(1, "Please provide a topic for this coaching session"),
    notes: z.string().optional().default(""),
    meetingType: z.enum(["jitsi", "teams"], {
      required_error: "Please select a meeting type",
    }),
  });

  // Create form for scheduling session
  const form = useForm<ScheduleSessionFormValues>({
    resolver: zodResolver(FormSchema),
    defaultValues: {
      timeSlot: "",
      duration: 30,
      topic: "",
      notes: "",
      meetingType: "jitsi", // Default to In-App Meeting for convenience
    },
    mode: "onTouched", // Enable validation on field touch
    shouldFocusError: true, // Automatically focus on the first error field
  });

  // Get coach's availability slots
  const { data: availabilityResponse, isLoading: loadingAvailability } =
    useQuery<{
      success: boolean;
      data: { availabilitySlots: AvailabilitySlot[] };
    }>({
      queryKey: ["/api/coaches", selectedCoach?.id, "availability"],
      queryFn: async () => {
        if (!selectedCoach?.id)
          return { success: false, data: { availabilitySlots: [] } };
        const response = await fetch(
          `/api/coaches/${selectedCoach.id}/availability`,
        );
        if (!response.ok) {
          throw new Error("Failed to fetch coach availability");
        }
        return response.json();
      },
      enabled: !!selectedCoach?.id && isScheduleDialogOpen,
    });

  // Extract availability slots from the response
  const availabilityData = availabilityResponse?.success
    ? availabilityResponse.data.availabilitySlots
    : [];

  // Filter availability to show only current and future dates
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const availableSlots =
    availabilityData?.filter((slot) => {
      const slotDate = new Date(slot.date);
      return slotDate >= today && slot.status === "available";
    }) || [];

  // Create session mutation
  const createSessionMutation = useMutation({
    mutationFn: async (sessionData: any) => {
      console.log("[Create Session] Sending request with data:", sessionData);

      try {
        // Make the API request
        const response = await apiRequest("/api/coaching-sessions", {
          method: "POST",
          body: JSON.stringify(sessionData),
          headers: {
            "Content-Type": "application/json",
          },
        });

        console.log("[Create Session] Received response:", response);

        // Check if the response indicates an error
        if (!response.success) {
          throw new Error(response.message || "Failed to schedule session");
        }

        return response;
      } catch (error: any) {
        console.error("[Create Session] API request error:", error);
        // Re-throw the error to be handled by onError
        throw new Error(error.message || "Failed to schedule session");
      }
    },
    onSuccess: (data) => {
      console.log("[Create Session] Success response:", data);
      toast({
        title: "Session scheduled",
        description: "Your coaching session has been successfully scheduled.",
      });
      setIsScheduleDialogOpen(false);
      form.reset(); // Reset the form after successful submission
      queryClient.invalidateQueries({ queryKey: ["/api/coaching-sessions"] });
    },
    onError: (error: any) => {
      console.error("[Create Session] Error scheduling session:", error);
      toast({
        title: "Scheduling Error",
        description:
          error.message ||
          "There was a problem scheduling your session. Please try again.",
        variant: "destructive",
      });
    },
  });

  const onScheduleSubmit = (values: ScheduleSessionFormValues) => {
    console.log("[Schedule Session] Form submitted with values:", values);
    console.log("[Schedule Session] Selected coach:", selectedCoach);
    console.log("[Schedule Session] User:", user);

    // Check if form values are valid - this should be caught by the form schema,
    // but we do an extra check here to provide better error messages
    if (!values.timeSlot || !values.topic || !values.meetingType) {
      console.error("[Schedule Session] Missing required form values:", {
        hasTimeSlot: !!values.timeSlot,
        hasTopic: !!values.topic,
        hasMeetingType: !!values.meetingType,
      });

      let errorMessage = "Please fill in all required fields. ";
      if (!values.timeSlot) errorMessage += "Time slot is required. ";
      if (!values.topic) errorMessage += "Topic is required. ";
      if (!values.meetingType) errorMessage += "Meeting type is required. ";

      toast({
        title: "Incomplete Form",
        description: errorMessage,
        variant: "destructive",
      });
      return;
    }

    // Additional validation for required data not handled by the form schema
    if (!selectedCoach || !user?.id) {
      console.error("[Schedule Session] Missing required data:", {
        hasCoach: !!selectedCoach,
        hasUserId: !!user?.id,
        selectedCoach,
      });

      let errorMessage = "Missing required information. ";
      if (!selectedCoach) errorMessage += "Coach data is missing. ";
      if (!user?.id) errorMessage += "User data is missing. ";

      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
      return;
    }

    // Validate coach ID and user ID are valid numbers
    const coachId = Number(selectedCoach.id);
    const userId = Number(user.id);

    if (isNaN(coachId) || isNaN(userId)) {
      console.error("[Schedule Session] Invalid IDs:", { coachId, userId });
      toast({
        title: "Error",
        description: "Invalid coach or user information. Please try again.",
        variant: "destructive",
      });
      return;
    }

    try {
      // Split the timeSlot value which should be in format "YYYY-MM-DD:HH:MM-HH:MM"
      const [date, ...timeRange] = values.timeSlot.split(":");
      if (!date || !timeRange) {
        console.log(
          "[Schedule Session] Invalid time slot format:",
          values.timeSlot,
          date,
          timeRange,
        );
        toast({
          title: "Invalid Format",
          description:
            "The selected time slot has an invalid format. Please select again.",
          variant: "destructive",
        });
        return;
      }

      const [startTime, endTime] = timeRange.join(":").split("-");
      if (!startTime || !endTime) {
        console.log(
          "[Schedule Session] Invalid time range format:",
          values.timeSlot,
          timeRange,
          startTime,
          endTime,
        );
        toast({
          title: "Invalid Format",
          description:
            "The selected time range has an invalid format. Please select again.",
          variant: "destructive",
        });
        return;
      }

      // Validate coachId and userId are numbers
      const coachId = Number(selectedCoach.id);
      const userId = Number(user.id);

      if (isNaN(coachId) || isNaN(userId)) {
        console.error("[Schedule Session] Invalid ID values:", {
          coachId,
          userId,
        });
        toast({
          title: "Error",
          description:
            "Invalid coach or user information. Please refresh the page and try again.",
          variant: "destructive",
        });
        return;
      }

      // Format the date properly for the server while maintaining IST timezone
      // The server expects a Date object that can be parsed from an ISO string
      try {
        // Create a date object assuming input is in IST timezone
        // Since the date and time are already in IST format (from coach's availability),
        // we don't need to do any timezone conversion
        // const scheduledDate = new Date(`${date}T${startTime}`);
        const scheduledDate = `${date}T${startTime}`;
        console.log("[Schedule Session] Parsed IST date:", scheduledDate);

        // Use the date directly in ISO format without timezone conversion
        // This preserves the IST time without any automatic browser timezone adjustments
        // const isoDate = scheduledDate.toISOString();
        // console.log("[Schedule Session] ISO date (raw):", isoDate);

        // Create the session data with properly validated types
        const sessionData = {
          coachId,
          userId,
          scheduledAt: scheduledDate, // Use ISO format for consistent parsing
          duration: Number(values.duration),
          topic: values.topic?.trim() || "Coaching Session",
          notes: values.notes?.trim() || "",
          meetingType: values.meetingType,
          status: "scheduled",
        };

        console.log("[Schedule Session] Submitting session data:", sessionData);
         
        createSessionMutation.mutate(sessionData);
      } catch (dateError) {
        console.error("[Schedule Session] Error parsing date:", dateError);
        toast({
          title: "Date Error",
          description:
            "There was a problem with the selected date. Please try again with a different time slot.",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("[Schedule Session] Error processing form data:", error);
      toast({
        title: "Error",
        description:
          "There was a problem processing your request. Please try again.",
        variant: "destructive",
      });
    }
  };

  const isLoading = loadingAssignments;

  if (isLoading) {
    return (
      <div className="flex justify-center py-8">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  // No assigned coaches
  if (!assignments || assignments.length === 0) {
    return (
      <div className="text-center py-8">
        <p className="text-muted-foreground">
          You don't have any assigned coaches yet.
        </p>
      </div>
    );
  }

  // Filter and match coaches with assignments
  const assignedCoaches = assignments
    .map((assignment) => {
      const coach = coaches?.find((c) => c.id === assignment.coachId);
      return coach ? { assignment, coach } : null;
    })
    .filter(Boolean) as { assignment: CoachLearnerAssignment; coach: Coach }[];

  const navigate = useNavigate();
  return (
    <div className="grid gap-6 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-2 2xl:grid-cols-3">
      {assignedCoaches.map(({ coach }) => (
        <Card
          key={coach.id}
          className="group hover:shadow-xl transition-all duration-300 border border-gray-200 hover:border-[#04aac4]/30 overflow-hidden bg-gradient-to-br from-white to-gray-50/30 flex flex-col h-[580px]"
          data-testid={`coach-card-${coach.id}`}
        >
          {/* Header Section */}
          <div className="bg-gradient-to-r from-[#04aac4]/5 to-cyan-50/50 p-5 border-b border-gray-100 flex-shrink-0">
            <div className="flex flex-col items-center text-center space-y-3">
              <div className="relative">
                <Avatar className="h-20 w-20 ring-4 ring-[#04aac4]/20 shadow-lg">
                  <AvatarImage
                    src={coach.profileImage || undefined}
                    alt={coach.name}
                    className="object-cover"
                  />
                  <AvatarFallback className="bg-gradient-to-br from-[#04aac4] to-cyan-600 text-white text-lg font-semibold">
                    {(coach.name || "Coach")
                      .split(" ")
                      .map((n) => n[0])
                      .join("")
                      .slice(0, 2)}
                  </AvatarFallback>
                </Avatar>
                <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-green-500 rounded-full border-2 border-white flex items-center justify-center">
                  <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                </div>
              </div>

              <div className="space-y-1.5 w-full">
                <h3 className="text-xl font-bold text-gray-800 line-clamp-1">
                  {coach.name || `Coach ${coach.userId}`}
                </h3>
                <p className="text-[#04aac4] font-medium text-sm">Professional Coach</p>

                {coach.expertiseAreas && coach.expertiseAreas.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 justify-center mt-2">
                    {coach.expertiseAreas.slice(0, 2).map((area, index) => (
                      <span
                        key={index}
                        className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs bg-[#04aac4]/10 text-[#04aac4] font-medium border border-[#04aac4]/20 line-clamp-1"
                      >
                        {area.length > 20 ? area.substring(0, 20) + '...' : area}
                      </span>
                    ))}
                    {coach.expertiseAreas.length > 2 && (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs bg-gray-100 text-gray-600 font-medium border border-gray-200">
                        +{coach.expertiseAreas.length - 2}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Details Section - Scrollable */}
          <div className="p-5 bg-white flex-1 overflow-y-auto min-h-0">
            {coach.bio && (
              <p className="text-gray-600 text-sm leading-relaxed mb-4 line-clamp-3">
                {coach.bio}
              </p>
            )}

            {/* Professional Details */}
            <div className="space-y-2.5">
              <h4 className="font-semibold text-gray-800 text-sm border-b border-gray-200 pb-1.5">
                Professional Details
              </h4>

              <div className="grid grid-cols-1 gap-2.5 text-xs">
                {coach.languages && coach.languages.length > 0 && (
                  <div className="flex items-start gap-2">
                    <div className="w-1.5 h-1.5 bg-[#04aac4] rounded-full flex-shrink-0 mt-1.5"></div>
                    <div className="min-w-0 flex-1">
                      <span className="font-medium text-gray-700">Languages: </span>
                      <span className="text-gray-600 line-clamp-1">
                        {coach.languages.slice(0, 3).join(", ")}
                        {coach.languages.length > 3 && ` +${coach.languages.length - 3} more`}
                      </span>
                    </div>
                  </div>
                )}

                {coach.certifications && (
                  <div className="flex items-start gap-2">
                    <div className="w-1.5 h-1.5 bg-[#04aac4] rounded-full flex-shrink-0 mt-1.5"></div>
                    <div className="min-w-0 flex-1">
                      <span className="font-medium text-gray-700">Certifications: </span>
                      <span className="text-gray-600 line-clamp-2">
                        {Array.isArray(coach.certifications)
                          ? coach.certifications
                              .map((cert) => {
                                if (typeof cert === "string") return cert;
                                if (
                                  cert &&
                                  typeof cert === "object" &&
                                  "name" in cert
                                ) {
                                  return cert.name || "Unknown Certification";
                                }
                                return "";
                              })
                              .filter(Boolean)
                              .join(", ")
                          : "ICF Certified Coach"}
                      </span>
                    </div>
                  </div>
                )}

                {coach.briefProfile && (
                  <div className="flex items-start gap-2">
                    <div className="w-1.5 h-1.5 bg-[#04aac4] rounded-full flex-shrink-0 mt-1.5"></div>
                    <div className="min-w-0 flex-1">
                      <span className="font-medium text-gray-700">Experience: </span>
                      <span className="text-gray-600 line-clamp-2">
                        {coach.briefProfile}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Action Buttons - Fixed at bottom */}
          <div className="p-5 pt-3 bg-white border-t border-gray-100 flex-shrink-0">
            <div className="grid grid-cols-1 gap-2.5">
              <Button
                className="w-full justify-center h-10 bg-gradient-to-r from-[#04aac4] to-cyan-600 hover:from-[#036a79] hover:to-cyan-700 text-white transition-all duration-200 shadow-md text-sm"
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedCoach(coach);
                  setIsScheduleDialogOpen(true);
                }}
                data-testid={`button-schedule-${coach.id}`}
              >
                <CalendarDays className="mr-2 h-4 w-4" />
                Schedule Session
              </Button>

              <div className="grid grid-cols-2 gap-2.5">
                <Button
                  variant="outline"
                  className="justify-center h-9 border-[#04aac4]/30 text-[#04aac4] hover:bg-[#04aac4]/10 hover:border-[#04aac4] transition-all duration-200 text-sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate(`/coaching/profile/${coach.id}`);
                  }}
                  data-testid={`button-profile-${coach.id}`}
                >
                  <Eye className="mr-1.5 h-3.5 w-3.5" />
                  Profile
                </Button>

                <Button
                  variant="outline"
                  className="justify-center h-9 border-gray-300 text-gray-700 hover:bg-gray-50 transition-all duration-200 text-sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate(`/coaching/sessions`);
                  }}
                  data-testid={`button-sessions-${coach.id}`}
                >
                  <Clock className="mr-1.5 h-3.5 w-3.5" />
                  Sessions
                </Button>
              </div>
            </div>
          </div>
        </Card>
      ))}

      {/* Schedule Session Dialog */}
      <Dialog
        open={isScheduleDialogOpen}
        onOpenChange={setIsScheduleDialogOpen}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-2xl font-semibold text-gray-800">
              Schedule Coaching Session
            </DialogTitle>
            <DialogDescription className="text-gray-600">
              {selectedCoach &&
                `Schedule a coaching session with ${selectedCoach.name}.`}
            </DialogDescription>
          </DialogHeader>

          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(onScheduleSubmit)}
              className="space-y-4"
            >
              <FormField
                control={form.control}
                name="timeSlot"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Available Slots</FormLabel>
                    <Select
                      onValueChange={(value) => {
                        console.log("[Timeslot Selected]", value);
                        field.onChange(value);
                        form.setValue("timeSlot", value, {
                          shouldValidate: true,
                        });
                      }}
                      value={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a time slot" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {loadingAvailability ? (
                          <div className="flex items-center justify-center p-4">
                            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                          </div>
                        ) : availableSlots.length === 0 ? (
                          <div className="p-2 text-center text-sm text-muted-foreground">
                            No available slots found
                          </div>
                        ) : (
                          availableSlots.map((slot) => {
                            // Format date for display (e.g., "Mon, Jan 1")
                            const dateObj = new Date(slot.date);
                            const formattedDate = format(dateObj, "EEE, MMM d");

                            // Format slot value for form submission
                            const slotValue = `${slot.date}:${slot.startTime}-${slot.endTime}`;
                            const date = `${slot.date}T${slot.startTime}`;

                            return (
                              <SelectItem key={slotValue} value={slotValue}>
                                {formattedDate} - {slot.startTime} to{" "}
                                {slot.endTime}
                              </SelectItem>
                            );
                          })
                        )}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="duration"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Duration (minutes)</FormLabel>
                    <Select
                      onValueChange={(value) => {
                        console.log("[Duration Selected]", value);
                        const numValue = parseInt(value);
                        field.onChange(numValue);
                        form.setValue("duration", numValue, {
                          shouldValidate: true,
                        });
                      }}
                      value={field.value.toString()}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select duration" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="30">30 minutes</SelectItem>
                        <SelectItem value="45">45 minutes</SelectItem>
                        <SelectItem value="60">60 minutes (1 hour)</SelectItem>
                        <SelectItem value="90">
                          90 minutes (1.5 hours)
                        </SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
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
                control={form.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Notes</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Add any notes or questions for the coach"
                        className="min-h-[100px]"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="meetingType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Meeting Type</FormLabel>
                    <Select
                      onValueChange={(value) => {
                        console.log("[Meeting Type Selected]", value);
                        // Ensure the value is one of the allowed meeting types
                        const validValue = value as "jitsi" | "teams";
                        field.onChange(validValue);
                        form.setValue("meetingType", validValue, {
                          shouldValidate: true,
                        });
                      }}
                      value={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select meeting type" />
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

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsScheduleDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={createSessionMutation.isPending}
                >
                  {createSessionMutation.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Scheduling...
                    </>
                  ) : (
                    "Schedule Session"
                  )}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
