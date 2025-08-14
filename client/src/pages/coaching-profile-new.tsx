import { useQuery, useMutation } from "@tanstack/react-query";
import { Coach } from "@shared/schema";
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
import { format } from "date-fns";
import { Label } from "@/components/ui/label";
import { SiLinkedin } from "react-icons/si";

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
  const [selectedDate, setSelectedDate] = useState<Date>();
  const [availabilityStartTime, setAvailabilityStartTime] = useState("");
  const [availabilityEndTime, setAvailabilityEndTime] = useState("");
  const [selectedDay, setSelectedDay] = useState<string>("");
  const [recurringStartTime, setRecurringStartTime] = useState("");
  const [recurringEndTime, setRecurringEndTime] = useState("");
  const [repeatWeekly, setRepeatWeekly] = useState(true);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
    data: coach,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["/api/coaches", coachId],
    enabled: !!coachId,
    retryOnMount: true,
  });

  const { data: topicData } = useQuery({
    queryKey: ["/api/coaching-topics"],
    enabled: !isLoading && !isError,
  });

  const coachTopics = topicData?.filter((topic: any) => {
    return coach?.topics?.includes(topic.id);
  });

  const form = useForm({
    defaultValues: {
      name: "",
      bio: "",
      location: "",
      languages: [],
      topics: [],
      briefProfile: "",
      linkedinProfile: "",
      certifications: [],
      availability: {
        generalAvailability: "",
        timezone: "",
        availabilitySlots: [],
        recurringAvailability: [],
      },
      expertiseAreas: [],
    },
  });

  const updateCoachMutation = useMutation({
    mutationFn: async (data: any) => {
      return apiRequest(`/api/coaches/${coachId}`, {
        method: "PATCH",
        body: JSON.stringify(data),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/coaches", coachId] });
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
        headers: {
          // Don't set Content-Type here, it will be set automatically with FormData
        },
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
      form.reset({
        name: coach.name || "",
        bio: coach.bio || "",
        location: coach.location || "",
        languages: coach.languages || [],
        topics: coach.topics || [],
        briefProfile: coach.briefProfile || "",
        linkedinProfile: coach.linkedinProfile || "",
        certifications: coach.certifications || [],
        availability: {
          generalAvailability: coach.availability?.generalAvailability || "",
          timezone: coach.availability?.timezone || "",
          availabilitySlots: coach.availability?.availabilitySlots || [],
          recurringAvailability:
            coach.availability?.recurringAvailability || [],
        },
        expertiseAreas: coach.expertiseAreas || [],
      });
    }
  }, [coach, form]);

  const onSubmit = (data: any) => {
    // Ensure empty arrays are properly initialized
    if (!data.languages) data.languages = [];
    if (!data.topics) data.topics = [];
    if (!data.certifications) data.certifications = [];
    if (!data.expertiseAreas) data.expertiseAreas = [];

    // Ensure availability structure is correct
    if (!data.availability) {
      data.availability = {
        generalAvailability: "",
        timezone: "",
        availabilitySlots: [],
        recurringAvailability: [],
      };
    } else {
      if (!data.availability.availabilitySlots)
        data.availability.availabilitySlots = [];
      if (!data.availability.recurringAvailability)
        data.availability.recurringAvailability = [];
    }

    // Remove any undefined or null values
    Object.keys(data).forEach((key) => {
      if (data[key] === undefined || data[key] === null) {
        delete data[key];
      }
    });

    updateCoachMutation.mutate(data);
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

  const handleAddRecurringAvailability = () => {
    if (!selectedDay || !recurringStartTime || !recurringEndTime) {
      toast({
        title: "Error",
        description: "Please select a day and time range.",
        variant: "destructive",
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
        variant: "destructive",
      });
      return;
    }

    const currentRecurring =
      form.getValues("availability.recurringAvailability") || [];
    let updatedRecurring;

    // Check if the day already exists in the recurring availability
    const existingDayIndex = currentRecurring.findIndex(
      (item) => item.day === selectedDay,
    );

    if (existingDayIndex !== -1) {
      // Add slot to existing day
      const dayItem = currentRecurring[existingDayIndex];
      const slots = dayItem.slots || [];
      const updatedSlots = [
        ...slots,
        {
          startTime: recurringStartTime,
          endTime: recurringEndTime,
        },
      ];

      const updatedDayItem = {
        ...dayItem,
        repeatWeekly,
        slots: updatedSlots,
      };

      updatedRecurring = [
        ...currentRecurring.slice(0, existingDayIndex),
        updatedDayItem,
        ...currentRecurring.slice(existingDayIndex + 1),
      ];
    } else {
      // Create new day item
      const newDayItem = {
        day: selectedDay,
        repeatWeekly,
        slots: [
          {
            startTime: recurringStartTime,
            endTime: recurringEndTime,
          },
        ],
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
      description: "Recurring availability added.",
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
    const currentRecurring =
      form.getValues("availability.recurringAvailability") || [];

    if (!currentRecurring[dayIndex]) return;

    const dayItem = currentRecurring[dayIndex];
    const slots = dayItem.slots || [];

    if (slots.length === 1) {
      // If it's the last slot for this day, remove the entire day
      const updatedRecurring = currentRecurring.filter(
        (_, i) => i !== dayIndex,
      );
      form.setValue("availability.recurringAvailability", updatedRecurring);
    } else {
      // Otherwise, just remove the specified slot
      const updatedSlots = slots.filter((_, i) => i !== slotIndex);
      const updatedDayItem = {
        ...dayItem,
        slots: updatedSlots,
      };

      const updatedRecurring = [
        ...currentRecurring.slice(0, dayIndex),
        updatedDayItem,
        ...currentRecurring.slice(dayIndex + 1),
      ];

      form.setValue("availability.recurringAvailability", updatedRecurring);
    }
  };

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("profileImage", file);

    uploadProfileImageMutation.mutate(formData);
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
      <div className="p-6">
        <Button
          variant="ghost"
          onClick={() => setLocation("/coaching")}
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
                  <AvatarImage
                    src={coach.profileImage || undefined}
                    alt={coach.name}
                  />
                  <AvatarFallback>
                    {coach.name
                      .split(" ")
                      .map((n) => n[0])
                      .join("")}
                  </AvatarFallback>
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
                  <form
                    onSubmit={form.handleSubmit(onSubmit)}
                    className="space-y-4"
                  >
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Name</FormLabel>
                          <FormControl>
                            <Input placeholder="Enter coach name" {...field} />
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
                              placeholder="Enter email address"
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
                        <FormItem>
                          <FormLabel>Bio</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="Enter coach bio"
                              className="min-h-[150px]"
                              {...field}
                            />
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
                          <FormLabel>Professional Summary</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="Brief professional summary or tagline"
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
                              placeholder="https://linkedin.com/in/your-profile"
                              {...field}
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
                            <Input placeholder="Enter location" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div>
                      <Label className="mb-2 block">Languages</Label>
                      <div className="flex flex-wrap gap-2 mb-2">
                        {form
                          .watch("languages")
                          ?.map((language: string, index: number) => (
                            <Badge
                              key={index}
                              variant="secondary"
                              className="flex items-center gap-1"
                            >
                              {language}
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-4 w-4 rounded-full"
                                onClick={() => {
                                  const currentLanguages =
                                    form.getValues("languages") || [];
                                  form.setValue(
                                    "languages",
                                    currentLanguages.filter(
                                      (_, i) => i !== index,
                                    ),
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
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              const input = e.currentTarget;
                              const value = input.value.trim();
                              if (value) {
                                const currentLanguages =
                                  form.getValues("languages") || [];
                                if (!currentLanguages.includes(value)) {
                                  form.setValue("languages", [
                                    ...currentLanguages,
                                    value,
                                  ]);
                                  input.value = "";
                                }
                              }
                            }
                          }}
                        />
                        <Button
                          type="button"
                          onClick={() => {
                            const input = document.getElementById(
                              "add-language",
                            ) as HTMLInputElement;
                            const value = input.value.trim();
                            if (value) {
                              const currentLanguages =
                                form.getValues("languages") || [];
                              if (!currentLanguages.includes(value)) {
                                form.setValue("languages", [
                                  ...currentLanguages,
                                  value,
                                ]);
                                input.value = "";
                              }
                            }
                          }}
                        >
                          Add
                        </Button>
                      </div>
                    </div>

                    <div>
                      <Label className="mb-2 block">Certifications</Label>
                      <div className="flex flex-wrap gap-2 mb-2">
                        {form
                          .watch("certifications")
                          ?.map((cert: string, index: number) => (
                            <Badge
                              key={index}
                              variant="secondary"
                              className="flex items-center gap-1"
                            >
                              {cert}
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-4 w-4 rounded-full"
                                onClick={() => {
                                  const currentCerts =
                                    form.getValues("certifications") || [];
                                  form.setValue(
                                    "certifications",
                                    currentCerts.filter((_, i) => i !== index),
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
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              const input = e.currentTarget;
                              const value = input.value.trim();
                              if (value) {
                                const currentCerts =
                                  form.getValues("certifications") || [];
                                form.setValue("certifications", [
                                  ...currentCerts,
                                  value,
                                ]);
                                input.value = "";
                              }
                            }
                          }}
                        />
                        <Button
                          type="button"
                          onClick={() => {
                            const input = document.getElementById(
                              "add-certification",
                            ) as HTMLInputElement;
                            const value = input.value.trim();
                            if (value) {
                              const currentCerts =
                                form.getValues("certifications") || [];
                              form.setValue("certifications", [
                                ...currentCerts,
                                value,
                              ]);
                              input.value = "";
                            }
                          }}
                        >
                          Add
                        </Button>
                      </div>
                    </div>

                    {topicData && (
                      <div>
                        <Label className="mb-2 block">Coaching Topics</Label>
                        <div className="flex flex-wrap gap-2">
                          {topicData.map((topic: any) => {
                            const isSelected = form
                              .watch("topics")
                              ?.includes(topic.id);
                            return (
                              <Badge
                                key={topic.id}
                                variant={isSelected ? "default" : "outline"}
                                className="cursor-pointer"
                                onClick={() => {
                                  const currentTopics =
                                    form.getValues("topics") || [];
                                  if (isSelected) {
                                    form.setValue(
                                      "topics",
                                      currentTopics.filter(
                                        (id) => id !== topic.id,
                                      ),
                                    );
                                  } else {
                                    form.setValue("topics", [
                                      ...currentTopics,
                                      topic.id,
                                    ]);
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

                    <fieldset className="border p-4 rounded-md">
                      <legend className="text-sm font-semibold px-2">
                        Availability
                      </legend>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                        <FormField
                          control={form.control}
                          name="availability.generalAvailability"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>General Availability</FormLabel>
                              <FormControl>
                                <Textarea
                                  placeholder="E.g., Available weekdays 9 AM - 5 PM"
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
                                <Input
                                  placeholder="E.g., GMT+1, EST, Pacific Time"
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      {/* Specific availability slots */}
                      <div className="mb-4">
                        <div className="flex items-center justify-between mb-2">
                          <Label>Available Sessions</Label>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setIsAddingSlot(true)}
                          >
                            <Plus className="h-4 w-4 mr-1" />
                            Add Slot
                          </Button>
                        </div>

                        {isAddingSlot && (
                          <Card className="p-4 mb-4 bg-muted/50">
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
                              <div>
                                <Label className="mb-2 block">Date</Label>
                                <Popover>
                                  <PopoverTrigger asChild>
                                    <Button
                                      variant="outline"
                                      className="w-full justify-start text-left font-normal"
                                    >
                                      {selectedDate ? (
                                        format(selectedDate, "PPP")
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

                              <div>
                                <Label className="mb-2 block">Start Time</Label>
                                <Input
                                  type="time"
                                  value={availabilityStartTime}
                                  onChange={(e) =>
                                    setAvailabilityStartTime(e.target.value)
                                  }
                                />
                              </div>

                              <div>
                                <Label className="mb-2 block">End Time</Label>
                                <Input
                                  type="time"
                                  value={availabilityEndTime}
                                  onChange={(e) =>
                                    setAvailabilityEndTime(e.target.value)
                                  }
                                />
                              </div>
                            </div>

                            <div className="flex justify-end gap-2">
                              <Button
                                type="button"
                                variant="ghost"
                                onClick={() => {
                                  setIsAddingSlot(false);
                                  setSelectedDate(undefined);
                                  setAvailabilityStartTime("");
                                  setAvailabilityEndTime("");
                                }}
                              >
                                Cancel
                              </Button>
                              <Button
                                type="button"
                                onClick={handleAddAvailabilitySlot}
                              >
                                Add
                              </Button>
                            </div>
                          </Card>
                        )}

                        <div className="space-y-2">
                          {form
                            .watch("availability.availabilitySlots")
                            ?.map((slot: any, index: number) => (
                              <div
                                key={index}
                                className="flex justify-between items-center p-2 border rounded-md"
                              >
                                <div>
                                  <p className="font-medium">
                                    {format(new Date(slot.date), "PPP")}
                                  </p>
                                  <div className="flex items-center text-sm">
                                    <Clock className="h-3 w-3 mr-1" />
                                    <span>
                                      {slot.startTime} - {slot.endTime}
                                    </span>
                                  </div>
                                </div>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => removeAvailabilitySlot(index)}
                                >
                                  <X className="h-4 w-4" />
                                </Button>
                              </div>
                            ))}
                        </div>
                      </div>

                      {/* Recurring availability */}
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <Label>Weekly Recurring Availability</Label>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setIsAddingRecurring(true)}
                          >
                            <Plus className="h-4 w-4 mr-1" />
                            Add Recurring
                          </Button>
                        </div>

                        {isAddingRecurring && (
                          <Card className="p-4 mb-4 bg-muted/50">
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
                              <div>
                                <Label className="mb-2 block">Day</Label>
                                <Select
                                  value={selectedDay}
                                  onValueChange={setSelectedDay}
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

                              <div>
                                <Label className="mb-2 block">Start Time</Label>
                                <Input
                                  type="time"
                                  value={recurringStartTime}
                                  onChange={(e) =>
                                    setRecurringStartTime(e.target.value)
                                  }
                                />
                              </div>

                              <div>
                                <Label className="mb-2 block">End Time</Label>
                                <Input
                                  type="time"
                                  value={recurringEndTime}
                                  onChange={(e) =>
                                    setRecurringEndTime(e.target.value)
                                  }
                                />
                              </div>
                            </div>

                            <div className="flex items-center mb-4">
                              <input
                                type="checkbox"
                                id="repeat-weekly"
                                checked={repeatWeekly}
                                onChange={(e) =>
                                  setRepeatWeekly(e.target.checked)
                                }
                                className="mr-2"
                              />
                              <Label htmlFor="repeat-weekly">
                                Repeat Weekly
                              </Label>
                            </div>

                            <div className="flex justify-end gap-2">
                              <Button
                                type="button"
                                variant="ghost"
                                onClick={() => {
                                  setIsAddingRecurring(false);
                                  setSelectedDay("");
                                  setRecurringStartTime("");
                                  setRecurringEndTime("");
                                  setRepeatWeekly(true);
                                }}
                              >
                                Cancel
                              </Button>
                              <Button
                                type="button"
                                onClick={handleAddRecurringAvailability}
                              >
                                Add
                              </Button>
                            </div>
                          </Card>
                        )}

                        <div className="space-y-2">
                          {form
                            .watch("availability.recurringAvailability")
                            ?.map((item: any, dayIndex: number) => (
                              <div
                                key={dayIndex}
                                className="p-3 border rounded-md"
                              >
                                <div className="flex items-center justify-between mb-2">
                                  <div className="flex items-center gap-2">
                                    <span className="font-medium">
                                      {item.day}
                                    </span>
                                    {item.repeatWeekly && (
                                      <Badge
                                        variant="outline"
                                        className="text-xs"
                                      >
                                        Weekly
                                      </Badge>
                                    )}
                                  </div>
                                </div>

                                <div className="space-y-1">
                                  {item.slots?.map(
                                    (slot: any, slotIndex: number) => (
                                      <div
                                        key={slotIndex}
                                        className="flex justify-between items-center"
                                      >
                                        <div className="flex items-center text-sm">
                                          <Clock className="h-3 w-3 mr-1" />
                                          <span>
                                            {slot.startTime} - {slot.endTime}
                                          </span>
                                        </div>
                                        <Button
                                          type="button"
                                          variant="ghost"
                                          size="icon"
                                          className="h-6 w-6"
                                          onClick={() =>
                                            removeRecurringSlot(
                                              dayIndex,
                                              slotIndex,
                                            )
                                          }
                                        >
                                          <X className="h-3 w-3" />
                                        </Button>
                                      </div>
                                    ),
                                  )}
                                </div>
                              </div>
                            ))}
                        </div>
                      </div>
                    </fieldset>

                    <div className="flex justify-end gap-2 pt-4">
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
              {/* Admin Information Panel - Only visible to admins */}
              {user?.isAdmin && (
                <Card className="mb-6 border-primary/20">
                  <CardHeader className="bg-primary/5">
                    <CardTitle className="flex items-center text-primary">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="mr-2"
                      >
                        <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Z" />
                        <path d="M12 16v-4" />
                        <path d="M12 8h.01" />
                      </svg>
                      Admin Information
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                      <div>
                        <p className="font-medium text-sm text-muted-foreground">
                          User ID
                        </p>
                        <p className="font-mono">{coach.userId}</p>
                      </div>
                      <div>
                        <p className="font-medium text-sm text-muted-foreground">
                          Email
                        </p>
                        <p className="font-mono truncate max-w-[180px]">
                          {coach.email}
                        </p>
                      </div>
                      <div>
                        <p className="font-medium text-sm text-muted-foreground">
                          Status
                        </p>
                        <Badge
                          variant={coach.isActive ? "default" : "destructive"}
                          className="mt-1"
                        >
                          {coach.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </div>
                      <div>
                        <p className="font-medium text-sm text-muted-foreground">
                          Created On
                        </p>
                        <p>
                          {coach.createdAt
                            ? new Date(coach.createdAt).toLocaleDateString()
                            : "N/A"}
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
                        About {coach.name.split(" ")[0]}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-6">
                      {coach.briefProfile && (
                        <div className="mb-6 p-4 bg-muted/50 rounded-md border-l-4 border-primary italic">
                          "{coach.briefProfile}"
                        </div>
                      )}
                      <div className="prose dark:prose-invert max-w-none">
                        <p>{coach.bio}</p>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Expertise Areas */}
                  {coachTopics &&
                    Array.isArray(coachTopics) &&
                    coachTopics.length > 0 && (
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
                              <Badge
                                key={topic.id}
                                variant="secondary"
                                className="text-sm py-1 px-3"
                              >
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
                        {coach.availability?.timezone && (
                          <p className="text-sm text-muted-foreground mt-1">
                            Timezone: {coach.availability.timezone}
                          </p>
                        )}
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="text-base mb-4">
                        {coach.availability?.generalAvailability ||
                          "Contact for availability"}
                      </div>

                      {/* Weekly Recurring Availability */}
                      {coach.availability?.recurringAvailability &&
                        coach.availability.recurringAvailability.length > 0 && (
                          <div className="mb-6">
                            <h4 className="text-sm font-medium mb-3 flex items-center">
                              <CalendarClock className="h-4 w-4 mr-2 text-primary" />
                              Weekly Schedule
                            </h4>
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                              {coach.availability.recurringAvailability.map(
                                (item: any, index: number) => (
                                  <div
                                    key={index}
                                    className="p-3 border rounded-md text-sm bg-background hover:bg-muted/50 transition-colors"
                                  >
                                    <div className="flex items-center gap-2">
                                      <p className="font-medium text-primary">
                                        {item.day}
                                      </p>
                                      {item.repeatWeekly && (
                                        <Badge
                                          variant="outline"
                                          className="text-xs"
                                        >
                                          Weekly
                                        </Badge>
                                      )}
                                    </div>
                                    <div className="mt-2 space-y-1">
                                      {item.slots?.map(
                                        (slot: any, slotIndex: number) => (
                                          <div
                                            key={slotIndex}
                                            className="flex items-center text-sm"
                                          >
                                            <Clock className="h-3 w-3 mr-1 text-primary/70" />
                                            <span>
                                              {slot.startTime} - {slot.endTime}
                                            </span>
                                          </div>
                                        ),
                                      )}
                                    </div>
                                  </div>
                                ),
                              )}
                            </div>
                          </div>
                        )}

                      {/* Calendar-based Availability Slots */}
                      {coach.availability?.availabilitySlots &&
                        coach.availability.availabilitySlots.length > 0 && (
                          <div>
                            <h4 className="text-sm font-medium mb-3 flex items-center">
                              <CalendarDays className="h-4 w-4 mr-2 text-primary" />
                              Upcoming Available Sessions
                            </h4>
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                              {coach.availability.availabilitySlots
                                .filter(
                                  (slot: any) => slot.status === "available",
                                )
                                .sort(
                                  (a: any, b: any) =>
                                    new Date(a.date).getTime() -
                                    new Date(b.date).getTime(),
                                )
                                .slice(0, 6) // Limit to first 6 available slots
                                .map((slot: any, index: number) => (
                                  <div
                                    key={index}
                                    className="p-3 border rounded-md text-sm hover:bg-muted/50 transition-colors"
                                  >
                                    <p className="font-medium text-primary">
                                      {format(
                                        new Date(slot.date),
                                        "EEE, MMM d, yyyy",
                                      )}
                                    </p>
                                    <div className="flex items-center mt-2">
                                      <Clock className="h-3 w-3 mr-1 text-primary/70" />
                                      <span>
                                        {slot.startTime} - {slot.endTime}
                                      </span>
                                    </div>
                                    <Badge className="mt-2" variant="default">
                                      Available
                                    </Badge>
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
                  {/* Contact Information Card */}
                  <Card className="overflow-hidden">
                    <CardHeader className="bg-muted/30 pb-3">
                      <CardTitle className="flex items-center text-lg">
                        <MapPin className="h-5 w-5 mr-2 text-primary" />
                        Contact Info
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-4 space-y-3">
                      <div>
                        <p className="text-sm text-muted-foreground">
                          Location
                        </p>
                        <p className="font-medium">{coach.location}</p>
                      </div>

                      {user?.isAdmin && (
                        <div>
                          <p className="text-sm text-muted-foreground">Email</p>
                          <p className="font-medium">{coach.email}</p>
                        </div>
                      )}

                      {coach.languages && coach.languages.length > 0 && (
                        <div>
                          <p className="text-sm text-muted-foreground">
                            Languages
                          </p>
                          <div className="flex flex-wrap gap-2 mt-1">
                            {coach.languages.map(
                              (language: string, index: number) => (
                                <Badge key={index} variant="outline">
                                  {language}
                                </Badge>
                              ),
                            )}
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* Certifications Card */}
                  {coach.certifications && coach.certifications.length > 0 && (
                    <Card className="overflow-hidden">
                      <CardHeader className="bg-primary/5 pb-3">
                        <CardTitle className="flex items-center text-lg">
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            width="20"
                            height="20"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="mr-2 text-primary"
                          >
                            <path d="M8.21 13.89 7 23l5-3 5 3-1.21-9.11" />
                            <path d="M15 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z" />
                          </svg>
                          Certifications
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="pt-4">
                        <ul className="space-y-2">
                          {coach.certifications.map(
                            (cert: string, index: number) => (
                              <li key={index} className="flex items-center">
                                <div className="w-2 h-2 rounded-full bg-primary mr-2"></div>
                                <span>{cert}</span>
                              </li>
                            ),
                          )}
                        </ul>
                      </CardContent>
                    </Card>
                  )}

                  {/* LinkedIn Profile Card */}
                  {coach.linkedinProfile && (
                    <Card className="overflow-hidden">
                      <CardHeader className="bg-[#0072b1]/10 pb-3">
                        <CardTitle className="flex items-center text-lg">
                          <SiLinkedin className="mr-2 h-5 w-5 text-[#0072b1]" />
                          LinkedIn Profile
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="pt-4">
                        <a
                          href={coach.linkedinProfile}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#0072b1] hover:underline block truncate"
                        >
                          {coach.linkedinProfile.replace(
                            /^https?:\/\/(www\.)?linkedin\.com\//,
                            "",
                          )}
                        </a>
                        <Button
                          variant="outline"
                          size="sm"
                          className="mt-3 w-full border-[#0072b1] text-[#0072b1] hover:bg-[#0072b1] hover:text-white"
                          onClick={() =>
                            window.open(coach.linkedinProfile, "_blank")
                          }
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
    </DashboardLayout>
  );
}
