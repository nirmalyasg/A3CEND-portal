import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import { useQuery, useMutation } from "@tanstack/react-query";
import {
  Coach,
  CoachCohort,
  insertCoachSchema,
  insertCoachCohortSchema,
} from "@shared/schema";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useFieldArray, Controller } from "react-hook-form";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter,
} from "@/components/ui/card";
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
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import {
  Loader2,
  Plus,
  UserPlus,
  X,
  CalendarClock,
  CalendarDays,
  Timer,
  Clock,
  Info,
} from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { format, parse, addDays } from "date-fns";
import { Label } from "@/components/ui/label";
import AssignLearnersDialog from "@/components/dialogs/assign-learners-dialog";

const LANGUAGES = [
  "English",
  "Spanish",
  "French",
  "German",
  "Chinese",
  "Japanese",
] as const;
const EXPERTISE_AREAS = [
  "Leadership",
  "Communication",
  "Technical Skills",
  "Project Management",
  "Soft Skills",
] as const;
const LOCATION_PREFERENCES = ["remote", "in-person", "hybrid"] as const;
const DAYS_OF_WEEK = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;
const TIMEZONES = [
  "UTC",
  "GMT",
  "EST",
  "CST",
  "MST",
  "PST",
  "Asia/Kolkata",
  "Asia/Tokyo",
  "Asia/Shanghai",
  "Asia/Singapore",
  "Europe/London",
  "Europe/Paris",
  "Europe/Berlin",
  "Australia/Sydney",
  "Pacific/Auckland",
] as const;

type Timezone = (typeof TIMEZONES)[number];

type Language = (typeof LANGUAGES)[number];
type ExpertiseArea = (typeof EXPERTISE_AREAS)[number];
type LocationPreference = (typeof LOCATION_PREFERENCES)[number];

export default function CoachingAdmin() {
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();
  const [addCoachOpen, setAddCoachOpen] = useState(false);
  const [addCohortOpen, setAddCohortOpen] = useState(false);
  const [assignCoachDialogOpen, setAssignCoachDialogOpen] = useState(false);
  const [assignLearnersDialogOpen, setAssignLearnersDialogOpen] =
    useState(false);
  const [selectedCohortId, setSelectedCohortId] = useState<number | null>(null);
  const [selectedCoaches, setSelectedCoaches] = useState<number[]>([]);
  const [selectedCoach, setSelectedCoach] = useState<Coach | null>(null);

  // Queries
  const { data: coaches, isLoading: loadingCoaches } = useQuery<Coach[]>({
    queryKey: ["/api/coaches"],
  });

  const { data: cohorts, isLoading: loadingCohorts } = useQuery<CoachCohort[]>({
    queryKey: ["/api/coach-cohorts"],
  });

  const { data: cohortCoaches } = useQuery<
    { cohortId: number; coaches: Coach[] }[]
  >({
    queryKey: ["/api/coach-cohorts/coaches"],
    enabled: !!cohorts?.length,
  });

  // Coach Form
  const coachForm = useForm({
    resolver: zodResolver(insertCoachSchema),
    defaultValues: {
      userId: user?.id,
      name: user?.displayName || "",
      email: user?.email || "",
      bio: "",
      location: "",
      languages: [],
      expertiseAreas: [],
      currency: "USD",
      isActive: true,
      availability: {
        availabilitySlots: [],
        recurringAvailability: [],
        generalAvailability: "",
        timezone: "UTC",
      },
    },
  });

  // Cohort Form
  const cohortForm = useForm({
    resolver: zodResolver(insertCoachCohortSchema),
    defaultValues: {
      name: "",
      description: "",
      competencyAreas: [],
      locationPreference: "remote",
      costRange: {
        min: 0,
        max: 0,
        currency: "USD",
      },
      isActive: true,
    },
  });

  // Mutations
  const createCoachMutation = useMutation({
    mutationFn: async (data: any) => {
      try {
        if (!user?.id) {
          throw new Error("User not authenticated");
        }

        const coachData = {
          userId: user.id,
          name: data.name,
          email: data.email || user.email || "",
          bio: data.bio,
          location: data.location,
          languages: data.languages || [],
          expertiseAreas: data.expertiseAreas || [],
          currency: "USD",
          isActive: true,
          availability: {
            availabilitySlots: data.availability?.availabilitySlots || [],
            recurringAvailability:
              data.availability?.recurringAvailability || [],
            generalAvailability: data.availability?.generalAvailability || "",
            timezone: data.availability?.timezone || "UTC",
          },
        };

        const response = await apiRequest("/api/coaches", {
          method: "POST",
          body: JSON.stringify(coachData),
          headers: {
            "Content-Type": "application/json",
          },
        });
        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(errorText || "Failed to create coach profile");
        }

        return await response.json();
      } catch (error: any) {
        console.error("Coach creation error:", error);
        throw new Error(error.message || "Failed to create coach profile");
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/coaches"] });
      setAddCoachOpen(false);
      coachForm.reset();
      toast({ title: "Coach profile created successfully" });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to create coach profile",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const createCohortMutation = useMutation({
    mutationFn: async (data: any) => {
      try {
        const cohortData = {
          ...data,
          competencyAreas: data.competencyAreas || [],
          isActive: true,
        };

        const response = await apiRequest("/api/coach-cohorts", {
          method: "POST",
          body: JSON.stringify(cohortData),
          headers: {
            "Content-Type": "application/json",
          },
        });
        console.log("Response:", response);
        if (!response.ok) {
          const res = await response.json();
          const errorText = res?.message ||res?.error;
          console.log("Error response:", res)
          throw new Error(errorText || "Failed to create cohort");
        }

        return await response.json();
      } catch (error: any) {
        console.error("Cohort creation error:", error);
        throw new Error(error.message || "Failed to create cohort");
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/coach-cohorts"] });
      setAddCohortOpen(false);
      cohortForm.reset();
      toast({ title: "Cohort created successfully" });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to create cohort",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const assignCoachMutation = useMutation({
    mutationFn: async (data: { cohortId: number; coachIds: number[] }) => {
      try {
        const response = await apiRequest(
          `/api/coach-cohorts/${data.cohortId}/coaches`,
          {
            method: "POST",
            body: JSON.stringify({ coachIds: data.coachIds }),
            headers: {
              "Content-Type": "application/json",
            },
          },
        );
        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(errorText || "Failed to assign coaches to cohort");
        }
        return await response.json();
      } catch (error: any) {
        console.error("Coach assignment error:", error);
        throw new Error(error.message || "Failed to assign coaches to cohort");
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/coach-cohorts"] });
      queryClient.invalidateQueries({
        queryKey: ["/api/coach-cohorts/coaches"],
      });
      setAssignCoachDialogOpen(false);
      setSelectedCoaches([]);
      toast({ title: "Coaches assigned to cohort successfully" });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to assign coaches",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const onSubmitCoach = async (data: any) => {
    try {
      await createCoachMutation.mutateAsync(data);
    } catch (error) {
      console.error("Form submission error:", error);
    }
  };

  const onSubmitCohort = async (data: any) => {
    try {
      await createCohortMutation.mutateAsync(data);
    } catch (error) {
      console.error("Form submission error:", error);
    }
  };

  const handleCoachSelection = (coachId: string) => {
    if (!coachId?.trim()) return;
    const id = parseInt(coachId);
    if (isNaN(id)) return;
    setSelectedCoaches((prev) => {
      if (prev.includes(id)) {
        return prev.filter((c) => c !== id);
      }
      return [...prev, id];
    });
  };

  const onAssignCoaches = async () => {
    if (!selectedCohortId || !selectedCoaches.length) return;
    try {
      await assignCoachMutation.mutateAsync({
        cohortId: selectedCohortId,
        coachIds: selectedCoaches,
      });
    } catch (error) {
      console.error("Coach assignment error:", error);
    }
  };

  const openAssignCoachDialog = (cohortId: number) => {
    setSelectedCohortId(cohortId);
    setSelectedCoaches([]);
    setAssignCoachDialogOpen(true);
  };

  const getCoachesForCohort = (cohortId: number) => {
    return cohortCoaches?.find((cc) => cc.cohortId === cohortId)?.coaches || [];
  };

  const handleCohortClick = (cohort: CoachCohort) => {
    setLocation(`/coaching/cohorts/${cohort.id}`);
  };

  const handleCoachClick = (coach: Coach) => {
    setLocation(`/coaching/profile/${coach.id}`);
    console.log("Navigating to coach profile:", coach.id);
  };

  if (!user?.isAdmin) {
    return (
      <ModernDashboardLayout>
        <div className="container mx-auto py-6">
          <Card>
            <CardHeader>
              <CardTitle>Unauthorized Access</CardTitle>
              <CardDescription>
                You do not have permission to access this page.
              </CardDescription>
            </CardHeader>
          </Card>
        </div>
      </ModernDashboardLayout>
    );
  }

  if (loadingCoaches || loadingCohorts) {
    return (
      <ModernDashboardLayout>
        <div className="flex justify-center items-center min-h-screen">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </ModernDashboardLayout>
    );
  }

  return (
    <ModernDashboardLayout>
      <div className="p-6">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold">Coaching Administration</h1>
            <p className="text-muted-foreground">
              Manage coaches, cohorts and their profiles
            </p>
          </div>
          <div className="space-x-2">
            <Dialog open={addCoachOpen} onOpenChange={setAddCoachOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  Add Coach
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Add New Coach</DialogTitle>
                </DialogHeader>
                <Form {...coachForm}>
                  <form
                    onSubmit={coachForm.handleSubmit(onSubmitCoach)}
                    className="space-y-4"
                  >
                    <FormField
                      control={coachForm.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Coach Name</FormLabel>
                          <FormControl>
                            <Input
                              {...field}
                              placeholder="Enter coach's name"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={coachForm.control}
                      name="bio"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Bio</FormLabel>
                          <FormControl>
                            <Textarea
                              {...field}
                              placeholder="Coach's professional background..."
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={coachForm.control}
                      name="location"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Location</FormLabel>
                          <FormControl>
                            <Input
                              {...field}
                              placeholder="City, State, Country"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={coachForm.control}
                      name="languages"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Languages</FormLabel>
                          <Select
                            onValueChange={(value: Language) => {
                              const currentValues =
                                (field.value as Language[]) || [];
                              if (!currentValues.includes(value)) {
                                field.onChange([...currentValues, value]);
                              }
                            }}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select languages" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {LANGUAGES.map((lang) => (
                                <SelectItem key={lang} value={lang}>
                                  {lang}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          {field.value &&
                            Array.isArray(field.value) &&
                            field.value.length > 0 && (
                              <div className="flex flex-wrap gap-2 mt-2">
                                {field.value.map((lang) => (
                                  <div
                                    key={lang}
                                    className="bg-secondary rounded-full px-3 py-1 text-sm"
                                  >
                                    {lang}
                                    <button
                                      type="button"
                                      className="ml-2"
                                      onClick={() => {
                                        field.onChange(
                                          field.value.filter((l) => l !== lang),
                                        );
                                      }}
                                    >
                                      ×
                                    </button>
                                  </div>
                                ))}
                              </div>
                            )}
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={coachForm.control}
                      name="expertiseAreas"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Areas of Expertise</FormLabel>
                          <Select
                            onValueChange={(value: ExpertiseArea) => {
                              const currentValues =
                                (field.value as ExpertiseArea[]) || [];
                              if (!currentValues.includes(value)) {
                                field.onChange([...currentValues, value]);
                              }
                            }}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select expertise" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {EXPERTISE_AREAS.map((area) => (
                                <SelectItem key={area} value={area}>
                                  {area}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          {field.value &&
                            Array.isArray(field.value) &&
                            field.value.length > 0 && (
                              <div className="flex flex-wrap gap-2 mt-2">
                                {field.value.map((area) => (
                                  <div
                                    key={area}
                                    className="bg-secondary rounded-full px-3 py-1 text-sm"
                                  >
                                    {area}
                                    <button
                                      type="button"
                                      className="ml-2"
                                      onClick={() => {
                                        field.onChange(
                                          field.value.filter((a) => a !== area),
                                        );
                                      }}
                                    >
                                      ×
                                    </button>
                                  </div>
                                ))}
                              </div>
                            )}
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={coachForm.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Email</FormLabel>
                          <FormControl>
                            <Input
                              type="email"
                              {...field}
                              placeholder="coach@example.com"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="space-y-2">
                      <h3 className="text-lg font-medium">Availability</h3>
                      <div className="grid grid-cols-1 gap-4 p-4 border rounded-md">
                        <FormField
                          control={coachForm.control}
                          name="availability.availabilitySlots"
                          render={({ field }) => {
                            const availabilitySlots = field.value || [];
                            const [selectedDate, setSelectedDate] = useState<
                              Date | undefined
                            >(undefined);
                            const [startTime, setStartTime] =
                              useState<string>("09:00");
                            const [endTime, setEndTime] =
                              useState<string>("17:00");

                            return (
                              <FormItem>
                                <FormLabel>
                                  Calendar-Based Availability Slots
                                </FormLabel>
                                <div className="space-y-3">
                                  {availabilitySlots.map((slot, index) => (
                                    <div
                                      key={index}
                                      className="flex items-center space-x-2 p-3 border rounded-md bg-card"
                                    >
                                      <div className="flex-1">
                                        <p className="font-medium">
                                          {format(
                                            new Date(slot.date),
                                            "MMMM dd, yyyy",
                                          )}
                                        </p>
                                        <div className="text-sm mt-1">
                                          <div className="flex items-center">
                                            <Clock className="h-3 w-3 mr-1" />
                                            <span>
                                              {slot.startTime} - {slot.endTime}
                                            </span>
                                          </div>
                                          <Badge
                                            className="mt-2"
                                            variant={
                                              slot.status === "available"
                                                ? "default"
                                                : "secondary"
                                            }
                                          >
                                            {slot.status === "available"
                                              ? "Available"
                                              : "Booked"}
                                          </Badge>
                                        </div>
                                      </div>
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        type="button"
                                        onClick={() => {
                                          const newValue = [
                                            ...availabilitySlots,
                                          ];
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
                                              format(
                                                selectedDate,
                                                "MMMM dd, yyyy",
                                              )
                                            ) : (
                                              <span className="text-muted-foreground">
                                                Select a date
                                              </span>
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
                                          {Array.from({ length: 24 }).map(
                                            (_, hour) => (
                                              <SelectItem
                                                key={hour}
                                                value={`${hour.toString().padStart(2, "0")}:00`}
                                              >
                                                {`${hour.toString().padStart(2, "0")}:00`}
                                              </SelectItem>
                                            ),
                                          )}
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
                                          {Array.from({ length: 24 }).map(
                                            (_, hour) => (
                                              <SelectItem
                                                key={hour}
                                                value={`${hour.toString().padStart(2, "0")}:00`}
                                              >
                                                {`${hour.toString().padStart(2, "0")}:00`}
                                              </SelectItem>
                                            ),
                                          )}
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

                                      const formattedDate = format(
                                        selectedDate,
                                        "yyyy-MM-dd",
                                      );
                                      const newSlot = {
                                        date: formattedDate,
                                        startTime,
                                        endTime,
                                        status: "available",
                                      };

                                      // Check if there's already a slot for this date and time
                                      const existingSlotIndex =
                                        availabilitySlots.findIndex(
                                          (slot) =>
                                            slot.date === formattedDate &&
                                            slot.startTime === startTime &&
                                            slot.endTime === endTime,
                                        );

                                      if (existingSlotIndex >= 0) {
                                        toast({
                                          title: "Slot already exists",
                                          description:
                                            "This date and time slot already exists.",
                                          variant: "destructive",
                                        });
                                        return;
                                      }

                                      // Validate that end time is after start time
                                      if (startTime >= endTime) {
                                        toast({
                                          title: "Invalid time range",
                                          description:
                                            "End time must be after start time.",
                                          variant: "destructive",
                                        });
                                        return;
                                      }

                                      const newValue = [
                                        ...availabilitySlots,
                                        newSlot,
                                      ];
                                      field.onChange(newValue);

                                      // Reset the form after adding
                                      setSelectedDate(undefined);
                                      setStartTime("09:00");
                                      setEndTime("17:00");

                                      toast({
                                        title: "Availability slot added",
                                        description: `Added ${format(selectedDate, "MMMM dd")} from ${startTime} to ${endTime}`,
                                      });
                                    }}
                                  >
                                    <Plus className="mr-1 h-4 w-4" />
                                    Add Availability Slot
                                  </Button>
                                </div>
                                <FormMessage />
                              </FormItem>
                            );
                          }}
                        />
                        <FormField
                          control={coachForm.control}
                          name="availability.generalAvailability"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>General Availability</FormLabel>
                              <FormControl>
                                <Textarea
                                  {...field}
                                  placeholder="Available most weekdays between 9 AM and 5 PM"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={coachForm.control}
                          name="availability.recurringAvailability"
                          render={({ field }) => {
                            const recurringAvailability = field.value || [];
                            const [selectedDay, setSelectedDay] =
                              useState<string>(DAYS_OF_WEEK[0]);
                            const [startTime, setStartTime] =
                              useState<string>("09:00");
                            const [endTime, setEndTime] =
                              useState<string>("17:00");
                            const [repeatWeekly, setRepeatWeekly] =
                              useState<boolean>(true);

                            return (
                              <FormItem>
                                <FormLabel>
                                  Weekly Recurring Availability
                                </FormLabel>
                                <div className="space-y-3">
                                  {recurringAvailability.map((item, index) => (
                                    <div
                                      key={index}
                                      className="flex items-center space-x-2 p-3 border rounded-md bg-card"
                                    >
                                      <div className="flex-1">
                                        <div className="flex items-center gap-2">
                                          <CalendarClock className="h-4 w-4 text-primary" />
                                          <p className="font-medium">
                                            {item.day}
                                          </p>
                                          {item.repeatWeekly && (
                                            <Badge
                                              variant="outline"
                                              className="ml-2"
                                            >
                                              Weekly
                                            </Badge>
                                          )}
                                        </div>
                                        <div className="text-sm mt-2">
                                          {item.slots.map((slot, slotIndex) => (
                                            <div
                                              key={slotIndex}
                                              className="flex items-center mt-1 text-muted-foreground"
                                            >
                                              <Clock className="h-3 w-3 mr-1" />
                                              <span>
                                                {slot.startTime} -{" "}
                                                {slot.endTime}
                                              </span>
                                            </div>
                                          ))}
                                        </div>
                                      </div>
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => {
                                          const newValue = [
                                            ...recurringAvailability,
                                          ];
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
                                    Add Weekly Availability
                                  </h4>

                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                      <Label>Day of Week</Label>
                                      <Select
                                        value={selectedDay}
                                        onValueChange={setSelectedDay}
                                      >
                                        <SelectTrigger>
                                          <SelectValue placeholder="Select day" />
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

                                    <div className="flex items-center space-x-4">
                                      <div className="flex items-center space-x-2">
                                        <input
                                          type="checkbox"
                                          id="repeatWeekly"
                                          checked={repeatWeekly}
                                          onChange={(e) =>
                                            setRepeatWeekly(e.target.checked)
                                          }
                                          className="h-4 w-4"
                                        />
                                        <Label
                                          htmlFor="repeatWeekly"
                                          className="cursor-pointer"
                                        >
                                          Repeat Weekly
                                        </Label>
                                      </div>
                                    </div>
                                  </div>

                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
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
                                          {Array.from({ length: 24 }).map(
                                            (_, hour) => (
                                              <SelectItem
                                                key={hour}
                                                value={`${hour.toString().padStart(2, "0")}:00`}
                                              >
                                                {`${hour.toString().padStart(2, "0")}:00`}
                                              </SelectItem>
                                            ),
                                          )}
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
                                          {Array.from({ length: 24 }).map(
                                            (_, hour) => (
                                              <SelectItem
                                                key={hour}
                                                value={`${hour.toString().padStart(2, "0")}:00`}
                                              >
                                                {`${hour.toString().padStart(2, "0")}:00`}
                                              </SelectItem>
                                            ),
                                          )}
                                        </SelectContent>
                                      </Select>
                                    </div>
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
                                          description:
                                            "End time must be after start time.",
                                          variant: "destructive",
                                        });
                                        return;
                                      }

                                      // Check if there's already a slot for this day
                                      const existingDayIndex =
                                        recurringAvailability.findIndex(
                                          (item) => item.day === selectedDay,
                                        );

                                      if (existingDayIndex >= 0) {
                                        // Update existing day's slots
                                        const updatedValue = [
                                          ...recurringAvailability,
                                        ];
                                        const dayItem =
                                          updatedValue[existingDayIndex];

                                        // Check if this time slot already exists
                                        const slotExists = dayItem.slots.some(
                                          (slot) =>
                                            slot.startTime === startTime &&
                                            slot.endTime === endTime,
                                        );

                                        if (slotExists) {
                                          toast({
                                            title: "Slot already exists",
                                            description:
                                              "This time slot already exists for the selected day.",
                                            variant: "destructive",
                                          });
                                          return;
                                        }

                                        dayItem.slots.push({
                                          startTime,
                                          endTime,
                                        });

                                        field.onChange(updatedValue);

                                        toast({
                                          title: "Time slot added",
                                          description: `Added ${startTime} - ${endTime} to ${selectedDay}`,
                                        });
                                      } else {
                                        // Add new day with this slot
                                        const newValue = [
                                          ...recurringAvailability,
                                        ];
                                        newValue.push({
                                          day: selectedDay,
                                          slots: [{ startTime, endTime }],
                                          repeatWeekly,
                                        });
                                        field.onChange(newValue);

                                        toast({
                                          title: "Recurring availability added",
                                          description: `Added ${selectedDay} from ${startTime} to ${endTime}`,
                                        });
                                      }

                                      // Reset defaults
                                      setStartTime("09:00");
                                      setEndTime("17:00");
                                    }}
                                  >
                                    <Plus className="mr-1 h-4 w-4" />
                                    Add Recurring Slot
                                  </Button>
                                </div>
                                <FormMessage />
                              </FormItem>
                            );
                          }}
                        />

                        <FormField
                          control={coachForm.control}
                          name="availability.timezone"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Timezone</FormLabel>
                              <Select
                                value={field.value}
                                onValueChange={(value: Timezone) =>
                                  field.onChange(value)
                                }
                              >
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue placeholder="Select timezone" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  {TIMEZONES.map((timezone) => (
                                    <SelectItem key={timezone} value={timezone}>
                                      {timezone}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </div>
                    <Button
                      type="submit"
                      disabled={createCoachMutation.isPending}
                    >
                      {createCoachMutation.isPending && (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      )}
                      Create Coach Profile
                    </Button>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>

            <Dialog open={addCohortOpen} onOpenChange={setAddCohortOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  Add Cohort
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Add New Cohort</DialogTitle>
                </DialogHeader>
                <Form {...cohortForm}>
                  <form
                    onSubmit={cohortForm.handleSubmit(onSubmitCohort)}
                    className="space-y-4"
                  >
                    <FormField
                      control={cohortForm.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Cohort Name</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="Enter cohort name" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={cohortForm.control}
                      name="description"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Description</FormLabel>
                          <FormControl>
                            <Textarea
                              {...field}
                              placeholder="Describe the cohort's focus and objectives..."
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={cohortForm.control}
                      name="locationPreference"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Location Preference</FormLabel>
                          <Select
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select location preference" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {LOCATION_PREFERENCES.map((pref) => (
                                <SelectItem key={pref} value={pref}>
                                  {pref.charAt(0).toUpperCase() + pref.slice(1)}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={cohortForm.control}
                        name="costRange.min"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Minimum Cost (USD)</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                {...field}
                                onChange={(e) =>
                                  field.onChange(Number(e.target.value))
                                }
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={cohortForm.control}
                        name="costRange.max"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Maximum Cost (USD)</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                {...field}
                                onChange={(e) =>
                                  field.onChange(Number(e.target.value))
                                }
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    <Button
                      type="submit"
                      disabled={createCohortMutation.isPending}
                    >
                      {createCohortMutation.isPending && (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      )}
                      Create Cohort
                    </Button>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>

            <Dialog
              open={assignCoachDialogOpen}
              onOpenChange={setAssignCoachDialogOpen}
            >
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Assign Coaches to Cohort</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label>Select Coaches</Label>
                    <Select onValueChange={handleCoachSelection}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select coaches" />
                      </SelectTrigger>
                      <SelectContent>
                        {coaches?.map(
                          (coach) =>
                            coach.id && (
                              <SelectItem
                                key={coach.id}
                                value={String(coach.id)}
                              >
                                {coach.name}
                              </SelectItem>
                            ),
                        )}
                      </SelectContent>
                    </Select>
                  </div>

                  {selectedCoaches.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {selectedCoaches.map((coachId) => {
                        const coach = coaches?.find((c) => c.id === coachId);
                        return (
                          <Badge
                            key={coachId}
                            variant="secondary"
                            className="flex items-center gap-1"
                          >
                            {coach?.name}
                            <button
                              type="button"
                              onClick={() =>
                                handleCoachSelection(coachId.toString())
                              }
                              className="ml-1 hover:text-destructive"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </Badge>
                        );
                      })}
                    </div>
                  )}

                  <Button
                    onClick={onAssignCoaches}
                    disabled={
                      assignCoachMutation.isPending || !selectedCoaches.length
                    }
                  >
                    {assignCoachMutation.isPending && (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    )}
                    Assign Selected Coaches
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        <Tabs defaultValue="coaches" className="space-y-4">
          <TabsList>
            <TabsTrigger value="coaches">Coaches</TabsTrigger>
            <TabsTrigger value="cohorts">Cohorts</TabsTrigger>
          </TabsList>

          <TabsContent value="coaches">
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-2">
              {coaches?.map((coach) => (
                <Card
                  key={coach.id}
                  className="hover:shadow-lg transition-shadow flex flex-col" // <-- flex container column
                >
                  <CardHeader
                    className="cursor-pointer flex flex-col items-center"
                    onClick={() => handleCoachClick(coach)}
                  >
                    {coach.profileImage ? (
                      <img
                        src={coach.profileImage}
                        alt={`${coach.name}'s profile`}
                        className="w-20 h-20 rounded-full object-cover mb-2 border"
                      />
                    ) : (
                      <div
                        className="w-20 h-20 rounded-full text-white flex items-center justify-center text-xl font-semibold mb-2 border"
                        style={{ backgroundColor: "rgb(4 170 196)" }}
                      >
                        {coach.name
                          ?.split(" ")
                          .map((part) => part[0])
                          .join("")
                          .toUpperCase()
                          .slice(0, 2)}
                      </div>
                    )}

                    <CardTitle>{coach.name}</CardTitle>
                    <CardDescription className="line-clamp-3">
                      {coach.bio}
                    </CardDescription>
                  </CardHeader>

                  <CardContent className="flex-grow">
                    {" "}
                    {/* <-- flex-grow to fill available space */}
                    <div className="space-y-2">
                      <p className="text-sm">
                        <span className="font-medium">Email:</span>{" "}
                        {coach.email}
                      </p>
                      <p className="text-sm">
                        <span className="font-medium">Location:</span>{" "}
                        {coach.location}
                      </p>
                      <p className="text-sm">
                        <span className="font-medium">Languages:</span>{" "}
                        {coach.languages?.join(", ") || "Not specified"}
                      </p>
                      <p className="text-sm line-clamp-3">
                        <span className="font-medium">Expertise:</span>{" "}
                        {coach.expertiseAreas?.join(", ") || "Not specified"}
                      </p>
                      <p className="text-sm">
                        <span className="font-medium">Availability:</span>{" "}
                        {coach.availability?.generalAvailability ||
                          "Not specified"}
                      </p>
                      <p className="text-sm">
                        <span className="font-medium">Timezone:</span>{" "}
                        {coach.availability?.timezone || "UTC"}
                      </p>
                    </div>
                  </CardContent>

                  <CardFooter className="flex flex-col gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full"
                      onClick={() => handleCoachClick(coach)}
                    >
                      <Info className="mr-2 h-4 w-4" />
                      See more
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full"
                      onClick={(e) => {
                        e.stopPropagation();
                        console.log(
                          "Assigning learners to coach:",
                          JSON.stringify(coach),
                        );

                        // VERY explicit check and debug for each object property
                        console.log("Coach object properties:");
                        console.log(
                          "- id:",
                          coach?.id,
                          "type:",
                          typeof coach?.id,
                        );
                        console.log(
                          "- name:",
                          coach?.name,
                          "type:",
                          typeof coach?.name,
                        );
                        console.log(
                          "- email:",
                          coach?.email,
                          "type:",
                          typeof coach?.email,
                        );

                        // Create a completely new coach object with guaranteed numeric ID
                        if (
                          coach &&
                          coach.id !== undefined &&
                          coach.id !== null
                        ) {
                          const numericId = Number(coach.id);
                          if (!isNaN(numericId) && numericId > 0) {
                            // Create a minimalist coach object with only the essential fields
                            // This avoids type mismatches with optional fields
                            const validCoach = {
                              id: numericId,
                              name: coach.name || "Unknown Coach",
                              email: coach.email || "",
                              bio: coach.bio || "",
                              languages: coach.languages || [],
                              location: coach.location || "",
                              profileImage: coach.profileImage || null,
                              userId: Number(coach.userId) || 0,
                              isActive: true,
                              createdAt: new Date(),
                              // Safe defaults for optional fields
                              briefProfile: coach.briefProfile || null,
                              linkedinProfile: coach.linkedinProfile || null,
                              certifications: coach.certifications || [],
                              expertiseAreas: coach.expertiseAreas || [],
                              education: coach.education || [],
                              specializations: coach.specializations || [],
                              availability: coach.availability || {
                                availabilitySlots: [],
                                recurringAvailability: [],
                                generalAvailability: "",
                                timezone: "",
                              },
                              currency: coach.currency || "USD",
                            };

                            console.log(
                              "Setting coach with valid numeric ID:",
                              numericId,
                              "Full object:",
                              validCoach,
                            );
                            setSelectedCoach(validCoach);
                            setAssignLearnersDialogOpen(true);
                          } else {
                            console.error(
                              "Coach ID is not a valid number:",
                              coach.id,
                            );
                            toast({
                              title: "Error",
                              description:
                                "Invalid coach ID. Please try again with a different coach.",
                              variant: "destructive",
                            });
                          }
                        } else {
                          console.error("Invalid coach object:", coach);
                          toast({
                            title: "Error",
                            description:
                              "Could not get coach information. Please try again.",
                            variant: "destructive",
                          });
                        }
                      }}
                    >
                      <UserPlus className="mr-2 h-4 w-4" />
                      Assign Learners
                    </Button>
                  </CardFooter>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="cohorts">
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {cohorts?.map((cohort) => {
                const assignedCoaches = getCoachesForCohort(cohort.id);
                return (
                  <Card
                    key={cohort.id}
                    className="cursor-pointer hover:bg-muted/50 transition-colors"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleCohortClick(cohort);
                    }}
                  >
                    <CardHeader>
                      <CardTitle>{cohort.name}</CardTitle>
                      <CardDescription>{cohort.description}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        <p className="text-sm">
                          <span className="font-medium">
                            Location Preference:
                          </span>{" "}
                          {cohort.locationPreference
                            ? cohort.locationPreference
                                .charAt(0)
                                .toUpperCase() +
                              cohort.locationPreference.slice(1)
                            : "Not specified"}
                        </p>
                        {cohort.costRange && (
                          <p className="text-sm">
                            <span className="font-medium">Cost Range:</span>{" "}
                            {cohort.costRange.min} - {cohort.costRange.max}{" "}
                            {cohort.costRange.currency}
                          </p>
                        )}
                        {assignedCoaches.length > 0 && (
                          <div>
                            <span className="text-sm font-medium">
                              Assigned Coaches:
                            </span>
                            <div className="flex flex-wrap gap-2 mt-1">
                              {assignedCoaches.map((coach) => (
                                <Badge key={coach.id} variant="secondary">
                                  {coach.name}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </CardContent>
                    <CardFooter>
                      <Button
                        variant="outline"
                        className="w-full"
                        onClick={(e) => {
                          e.stopPropagation();
                          openAssignCoachDialog(cohort.id);
                        }}
                      >
                        <UserPlus className="mr-2 h-4 w-4" />
                        Assign Coaches
                      </Button>
                    </CardFooter>
                  </Card>
                );
              })}
            </div>
          </TabsContent>
        </Tabs>

        {/* Assign Learners Dialog */}
        {selectedCoach && (
          <>
            {console.log(
              "Selected coach for dialog:",
              JSON.stringify(selectedCoach),
            )}
            <AssignLearnersDialog
              open={assignLearnersDialogOpen}
              onOpenChange={setAssignLearnersDialogOpen}
              coach={selectedCoach}
            />
          </>
        )}
      </div>
    </ModernDashboardLayout>
  );
}
