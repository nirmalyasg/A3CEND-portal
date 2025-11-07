import { useState, useMemo, useEffect } from "react";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Webinar, insertWebinarSchema, type Skill } from "@shared/schema";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormDescription,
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
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Loader2,
  Plus,
  Calendar,
  Clock,
  Users,
  Lightbulb,
  Filter,
  Trash2,
  Edit,
  Video,
} from "lucide-react";
import { format } from "date-fns";
import { z } from "zod";
import { useNavigate } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { MultiSelect, type Option } from "@/components/ui/multi-select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  formatDateForDateTimeInput,
  parseDateFromDateTimeInput,
  formatISTDateTime,
  convertToIST,
} from "@shared/timezone";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const WEBINAR_FORMATS = ["live", "recorded", "hybrid"] as const;
const MEETING_TYPES = ["teams"] as const;

interface LearningPathComponents {
  courses: any[];
  assessments: any[];
  webinars: Webinar[];
  coachingTopics: any[];
}

interface EmployeeOption {
  value: string;
  label: string;
}

interface CohortOption {
  value: string;
  label: string;
}

// Define the webinar format and meeting type as constant types
type WebinarFormat = (typeof WEBINAR_FORMATS)[number];
type MeetingType = (typeof MEETING_TYPES)[number];

// Create the extended schema with proper typing
const createWebinarSchema = insertWebinarSchema.extend({
  format: z.enum(WEBINAR_FORMATS),
  meetingType: z.enum(MEETING_TYPES).default("teams"),
  scheduledAt: z.string().min(1, "Scheduled date and time is required"),
  attendees: z.array(z.string()).default([]),
  cohorts: z.array(z.string()).default([]),
  sendCalendarInvites: z.boolean().default(true),
  // Meeting details fields
  meetingUrl: z.string().nullable().optional(),
  meetingId: z.string().nullable().optional(),
  meetingPassword: z.string().nullable().optional(),
  calendarEventId: z.string().nullable().optional(),
  registrationDeadline: z.string().nullable().optional(),
});

export default function WebinarsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);

  const [activeTab, setActiveTab] = useState<"all" | "upcoming" | "completed">(
    "all",
  );
  const [deletingWebinarId, setDeletingWebinarId] = useState<number | null>(
    null,
  );
  const [isAlertDialogOpen, setIsAlertDialogOpen] = useState(false);
  const [editingWebinar, setEditingWebinar] = useState<Webinar | null>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);

  // Query for all webinars (admin only)
  const { data: webinarsResponse, isLoading: isLoadingAllWebinars } = useQuery<{
    success: boolean;
    data: Webinar[];
  }>({
    queryKey: ["/api/webinars"],
    enabled: user?.isAdmin,
  });

  // Extract the webinars array from the response
  const allWebinars = useMemo(() => {
    if (!webinarsResponse) return [];
    // Handle both formats: direct array or { success: true, data: [] }
    return Array.isArray(webinarsResponse)
      ? webinarsResponse
      : webinarsResponse.success && webinarsResponse.data
        ? webinarsResponse.data
        : [];
  }, [webinarsResponse]);

  // For regular users, get webinars from their learning paths
  const {
    data: learningPathComponents,
    isLoading: isLoadingComponents,
    error: componentsError,
  } = useQuery<LearningPathComponents>({
    queryKey: [`/api/learning-paths/components/${user?.id}`],
    enabled: !user?.isAdmin && !!user?.id,
  });

  // Debug learning path components
  useEffect(() => {
    console.log("Learning path components data:", learningPathComponents);
    if (componentsError) {
      console.error(
        "Error fetching learning path components:",
        componentsError,
      );
    }

    // Direct fetch for debugging
    if (!user?.isAdmin && user?.id) {
      fetch(`/api/learning-paths/components/${user?.id}`)
        .then((res) => {
          console.log("Learning path components fetch status:", res.status);
          if (!res.ok) {
            console.error(
              "Learning path components fetch failed:",
              res.statusText,
            );
            return res.text().then((text) => {
              try {
                return JSON.parse(text);
              } catch (e) {
                return text;
              }
            });
          }
          return res.json();
        })
        .then((data) =>
          console.log("Learning path components fetch result:", data),
        )
        .catch((err) =>
          console.error("Learning path components fetch error:", err),
        );
    }
  }, [learningPathComponents, componentsError, user]);

  // Get direct webinar enrollments (for non-admin users)
  const {
    data: enrollments,
    isLoading: isLoadingEnrollments,
    error: enrollmentsError,
  } = useQuery<any[]>({
    queryKey: ["/api/enrollments"],
    enabled: !user?.isAdmin && !!user?.id,
  });

  // Debug enrollments data
  useEffect(() => {
    console.log("Enrollments data:", enrollments);
    if (enrollmentsError) {
      console.error("Error fetching enrollments:", enrollmentsError);
    }

    // Direct fetch for debugging
    if (!user?.isAdmin && user?.id) {
      fetch("/api/enrollments")
        .then((res) => {
          console.log("Enrollments fetch status:", res.status);
          if (!res.ok) {
            console.error("Enrollments fetch failed:", res.statusText);
            return res.text().then((text) => {
              try {
                return JSON.parse(text);
              } catch (e) {
                return text;
              }
            });
          }
          return res.json();
        })
        .then((data) => console.log("Enrollments fetch result:", data))
        .catch((err) => console.error("Enrollments fetch error:", err));
    }
  }, [enrollments, enrollmentsError, user]);

  // Query for skills and categories
  const { data: skills } = useQuery<Skill[]>({
    queryKey: ["/api/skill-framework/skills"],
  });

  // Query for employees
  const { data: employees } = useQuery<any[]>({
    queryKey: ["/api/employees"],
    enabled: user?.isAdmin,
  });

  // Query for cohorts
  const { data: cohorts } = useQuery<any[]>({
    queryKey: ["/api/coach-cohorts"],
    enabled: user?.isAdmin,
  });

  // Format employees for multi-select
  const employeeOptions: EmployeeOption[] = useMemo(() => {
    if (!employees) return [];
    return employees.map((employee) => ({
      value: employee.id.toString(),
      label: `${employee.firstName} ${employee.lastName} (${employee.jobTitle})`,
    }));
  }, [employees]);

  // Format cohorts for multi-select
  const cohortOptions: CohortOption[] = useMemo(() => {
    if (!cohorts) return [];
    return cohorts.map((cohort) => ({
      value: cohort.id.toString(),
      label: cohort.name,
    }));
  }, [cohorts]);

  // Get unique categories and competency areas from skills
  const categories = Array.from(
    new Set(
      skills
        ?.map((skill) => skill.category || "")
        .filter((category) => category !== "") || [],
    ),
  );
  // Since competencyArea doesn't exist directly on the skill object, we create a placeholder
  const competencyAreas = ["Management", "Technical", "Leadership", "Business"];

  // Process webinar enrollments if available
  const [enrollmentWebinarDetails, setEnrollmentWebinarDetails] = useState<
    any[]
  >([]);

  useEffect(() => {
    if (!enrollments || !enrollments.length) return;

    // Filter to get only webinar enrollments
    const webinarEnrollments = enrollments.filter(
      (enrollment) => enrollment.type === "webinar",
    );
    console.log("Webinar enrollments found:", webinarEnrollments);

    // Fetch details for each enrolled webinar
    const fetchWebinarDetails = async () => {
      const webinarPromises = webinarEnrollments.map(async (enrollment) => {
        console.log("Processing enrollment:", enrollment);

        // If webinar data is already included in the enrollment, use it
        if (enrollment.webinar && enrollment.webinar.title) {
          return enrollment.webinar;
        }

        // Otherwise fetch the webinar data from the API
        try {
          const response = await fetch(`/api/webinars/${enrollment.webinarId}`);
          if (!response.ok) {
            console.error(
              `Failed to fetch webinar ${enrollment.webinarId}:`,
              response.statusText,
            );
            return {
              id: enrollment.webinarId,
              title: `Webinar #${enrollment.webinarId}`, // Fallback title
              description: "Unable to load webinar details",
              scheduledAt: enrollment.assignedAt || new Date().toISOString(),
              format: "live",
              status: "upcoming",
              duration: 60,
              enrollmentId: enrollment.id,
            };
          }

          const webinarData = await response.json();
          console.log(`Fetched webinar ${enrollment.webinarId}:`, webinarData);

          // Determine webinar status based on scheduled date
          const now = new Date();
          const scheduledAt = new Date(webinarData.scheduledAt);
          const webinarEndTime = new Date(
            scheduledAt.getTime() + (webinarData.duration || 60) * 60 * 1000,
          );

          let status = "upcoming";
          if (scheduledAt <= now && now <= webinarEndTime) {
            status = "in-progress";
          } else if (now > webinarEndTime) {
            status = "completed";
          }

          // Add the enrollment ID and status to the webinar data
          return {
            ...webinarData,
            enrollmentId: enrollment.id,
            status,
          };
        } catch (error) {
          console.error(
            `Error fetching webinar ${enrollment.webinarId}:`,
            error,
          );
          return {
            id: enrollment.webinarId,
            title: `Webinar #${enrollment.webinarId}`, // Fallback title
            description: "Error loading webinar details",
            scheduledAt: enrollment.assignedAt || new Date().toISOString(),
            format: "live",
            status: "upcoming",
            duration: 60,
            enrollmentId: enrollment.id,
          };
        }
      });

      const fetchedWebinars = await Promise.all(webinarPromises);
      setEnrollmentWebinarDetails(fetchedWebinars.filter(Boolean));
    };

    fetchWebinarDetails();
  }, [enrollments]);

  // Use the appropriate webinars based on user type, combining both sources for regular users
  const webinars = user?.isAdmin
    ? allWebinars
    : [
        ...(learningPathComponents?.webinars || []),
        ...enrollmentWebinarDetails,
      ];

  // Make sure we have a unique set of webinars by ID
  const uniqueWebinars = useMemo(() => {
    if (!webinars || !webinars.length) return [];

    // Use a Map to deduplicate by ID
    const webinarMap = new Map();
    webinars.forEach((webinar) => {
      if (webinar && webinar.id) {
        webinarMap.set(webinar.id, webinar);
      }
    });

    return Array.from(webinarMap.values());
  }, [webinars]);

  const isLoading = user?.isAdmin
    ? isLoadingAllWebinars
    : isLoadingComponents || isLoadingEnrollments;

  // Apply tab filter to webinars, using the uniqueWebinars set
  const filteredWebinars = uniqueWebinars.filter((webinar) => {
    // Filter by tab selection based on scheduled date
    const webinarDate = new Date(webinar.scheduledAt);
    const now = new Date();

    if (activeTab === "upcoming" && webinarDate < now) {
      return false;
    }
    if (activeTab === "completed" && webinarDate >= now) {
      return false;
    }

    return true;
  });

  type WebinarFormData = z.infer<typeof createWebinarSchema>;

  const form = useForm<WebinarFormData>({
    resolver: zodResolver(createWebinarSchema),
    defaultValues: {
      title: "",
      description: "",
      format: "live" as const,
      meetingType: "teams" as const,
      presenterId: user?.id || 0,
      skillIds: [9], // Adding a default skill ID to meet validation requirements
      duration: 60,

      // Use IST timezone for default date (India Standard Time UTC+5:30)
      scheduledAt: formatDateForDateTimeInput(new Date()),
      attendees: [],
      cohorts: [],
      sendCalendarInvites: true,
      prerequisites: {
        requiredSkills: [],
        recommendedSkills: [],
        requiredLevel: 1,
      },
      materials: [],
      isActive: true,
    },
  });

  // Log form errors for debugging
  console.log("Form errors:", form.formState.errors);

  const createMutation = useMutation({
    mutationFn: async (data: WebinarFormData) => {
      // Convert string IDs to numbers for the API
      const attendeeIds = data.attendees.map((id) => parseInt(id));
      const cohortIds = data.cohorts.map((id) => parseInt(id));

      // Parse the date from input and convert from IST to UTC for storage
      const parsedDate = parseDateFromDateTimeInput(data.scheduledAt, true);
      console.log("Creating webinar with IST date:", data.scheduledAt);
      console.log("Parsed and converted to UTC:", parsedDate);
      console.log("ISO string for API:", parsedDate.toISOString());

      const postData = {
        ...data,
        attendees: attendeeIds,
        cohorts: cohortIds,
        scheduledAt: parsedDate.toISOString(),
      };

      console.log("Full webinar creation payload:", postData);

      const response = await fetch("/api/webinars", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(postData),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to create webinar");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/webinars"] });
      setOpen(false);
      form.reset();
      toast({ title: "Live session created successfully" });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to create live session",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: WebinarFormData) => {
    console.log("Form submitted with data:", data);
    if (user?.isAdmin) {
      console.log("Admin user confirmed, sending to API");
      createMutation.mutate(data);
    } else {
      console.log("User is not admin, cannot create webinar");
    }
  };

  // Handle clicking the delete button
  const handleDeleteClick = (e: React.MouseEvent, webinarId: number) => {
    e.stopPropagation(); // Prevent navigation to webinar details
    setDeletingWebinarId(webinarId);
    setIsAlertDialogOpen(true);
  };

  // Delete webinar mutation
  const deleteMutation = useMutation({
    mutationFn: async (webinarId: number) => {
      const response = await fetch(`/api/webinars/${webinarId}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to delete webinar");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/webinars"] });
      toast({ title: "Live session deleted successfully" });
      setIsAlertDialogOpen(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to delete live session",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Confirm deletion
  const confirmDelete = () => {
    if (deletingWebinarId) {
      deleteMutation.mutate(deletingWebinarId);
    }
  };

  return (
    <ModernDashboardLayout>
      <div className="p-6">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold">Live Sessions</h1>
            <p className="text-muted-foreground">
              {user?.isAdmin
                ? "Schedule and manage live learning sessions"
                : "All live sessions assigned to you from learning paths and direct assignments"}
            </p>
          </div>
          <div className="flex gap-2">
            {!user?.isAdmin && (
              <Tabs
                value={activeTab}
                onValueChange={(value) =>
                  setActiveTab(value as "all" | "upcoming" | "completed")
                }
                className="mr-4"
              >
                <TabsList>
                  <TabsTrigger value="all">All</TabsTrigger>
                  <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
                  <TabsTrigger value="completed">Completed</TabsTrigger>
                </TabsList>
              </Tabs>
            )}

            {user?.isAdmin && (
              <Dialog open={open} onOpenChange={setOpen}>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="mr-2 h-4 w-4" />
                    Create Live Session
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>Schedule New Live Session</DialogTitle>
                  </DialogHeader>
                  <Form {...form}>
                    <form
                      onSubmit={(e) => {
                        console.log("Form submit event triggered");
                        form.handleSubmit((data) => {
                          console.log(
                            "Form validation passed, calling onSubmit with data:",
                            data,
                          );
                          onSubmit(data);
                        })(e);
                      }}
                      className="space-y-4"
                    >
                      <FormField
                        control={form.control}
                        name="title"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Title</FormLabel>
                            <FormControl>
                              <Input {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="description"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Description</FormLabel>
                            <FormControl>
                              <Textarea {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="format"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Format</FormLabel>
                            <Select
                              onValueChange={field.onChange}
                              defaultValue={field.value}
                            >
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select format" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {WEBINAR_FORMATS.map((format) => (
                                  <SelectItem key={format} value={format}>
                                    {format.charAt(0).toUpperCase() +
                                      format.slice(1)}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="scheduledAt"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Scheduled Date and Time</FormLabel>
                            <FormControl>
                              <Input
                                type="datetime-local"
                                {...field}
                                value={
                                  field.value
                                    ? formatDateForDateTimeInput(
                                        new Date(field.value),
                                      )
                                    : ""
                                }
                                onChange={(e) => {
                                  console.log(
                                    "Selected datetime (IST):",
                                    e.target.value,
                                  );
                                  field.onChange(e.target.value);
                                }}
                              />
                            </FormControl>
                            <FormDescription>
                              Select the date and time when the webinar will
                              occur
                            </FormDescription>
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
                            <FormControl>
                              <Input
                                type="number"
                                {...field}
                                onChange={(e) =>
                                  field.onChange(parseInt(e.target.value))
                                }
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
                            <FormLabel>Meeting Platform</FormLabel>
                            <Select
                              onValueChange={field.onChange}
                              defaultValue={field.value}
                            >
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select meeting platform" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {MEETING_TYPES.map((type) => (
                                  <SelectItem key={type} value={type}>
                                    Microsoft Teams
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="skillIds"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Skills (Required)</FormLabel>
                            <FormControl>
                              <Select
                                onValueChange={(value) => {
                                  // Convert the value to a number and set it as an array
                                  field.onChange([parseInt(value)]);
                                }}
                                value={
                                  field.value?.length
                                    ? field.value[0].toString()
                                    : "9"
                                }
                              >
                                <SelectTrigger>
                                  <SelectValue placeholder="Select skill" />
                                </SelectTrigger>
                                <SelectContent>
                                  {skills?.map((skill) => (
                                    <SelectItem
                                      key={skill.id}
                                      value={skill.id.toString()}
                                    >
                                      {skill.name}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </FormControl>
                            <FormDescription>
                              Select at least one skill this live session covers
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <div className="space-y-2">
                        <FormLabel>Participants</FormLabel>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <FormField
                            control={form.control}
                            name="attendees"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Individual Employees</FormLabel>
                                <FormControl>
                                  <MultiSelect
                                    options={employeeOptions}
                                    selected={employeeOptions.filter((option) =>
                                      field.value?.includes(option.value),
                                    )}
                                    onChange={(selected) => {
                                      field.onChange(
                                        selected.map((option) => option.value),
                                      );
                                    }}
                                    placeholder="Select employees..."
                                    className="min-h-10"
                                  />
                                </FormControl>
                                <FormDescription>
                                  Select specific employees to attend
                                </FormDescription>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={form.control}
                            name="cohorts"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Cohorts</FormLabel>
                                <FormControl>
                                  <MultiSelect
                                    options={cohortOptions}
                                    selected={cohortOptions.filter((option) =>
                                      field.value?.includes(option.value),
                                    )}
                                    onChange={(selected) => {
                                      field.onChange(
                                        selected.map((option) => option.value),
                                      );
                                    }}
                                    placeholder="Select cohorts..."
                                    className="min-h-10"
                                  />
                                </FormControl>
                                <FormDescription>
                                  Select cohorts to include all members
                                </FormDescription>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                      </div>

                      <FormField
                        control={form.control}
                        name="sendCalendarInvites"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                            <FormControl>
                              <Checkbox
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                            <div className="space-y-1 leading-none">
                              <FormLabel>Send calendar invitations</FormLabel>
                              <FormDescription>
                                Automatically send calendar invites with meeting
                                link to all participants
                              </FormDescription>
                            </div>
                          </FormItem>
                        )}
                      />

                      <Button type="submit" disabled={createMutation.isPending}>
                        {createMutation.isPending && (
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        )}
                        Schedule Live Session
                      </Button>
                    </form>
                  </Form>
                </DialogContent>
              </Dialog>
            )}
          </div>
        </div>

        {isLoading ? (
          <div className="flex justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : !filteredWebinars || filteredWebinars.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-muted-foreground">
              {user?.isAdmin
                ? "No live sessions have been created yet"
                : "You don't have any live sessions assigned to you"}
            </p>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {filteredWebinars.map((webinar) => {
              const webinarSkills =
                skills?.filter((skill) =>
                  webinar.skillIds?.includes(skill.id),
                ) || [];

              return (
                <Card
                  key={webinar.id}
                  className="flex flex-col cursor-pointer hover:shadow-lg transition-shadow overflow-hidden"
                  onClick={() => navigate(`/webinars/${webinar.id}`)}
                >
                  <div className="bg-[#04aac4] p-4 mb-2">
                    <h3
                      className="text-lg font-semibold text-white truncate"
                      title={webinar.title}
                    >
                      {webinar.title}
                    </h3>
                    <Badge
                      variant="outline"
                      className="whitespace-nowrap max-w-[140px] truncate mt-2 bg-white text-[#04aac4] border-white"
                    >
                      {webinar.format
                        ? webinar.format.charAt(0).toUpperCase() +
                          webinar.format.slice(1)
                        : "Live Session"}
                    </Badge>
                  </div>
                  <CardHeader className="pt-2">
                    <div className="flex justify-between items-start">
                      <CardTitle className="sr-only">{webinar.title}</CardTitle>
                      <div className="flex items-center gap-2">
                        {webinar.scheduledAt && (
                          <div
                            className={`px-2 py-1 rounded-full text-xs font-medium ${
                              new Date(webinar.scheduledAt) < new Date()
                                ? "bg-green-100 text-green-800"
                                : "bg-blue-100 text-blue-800"
                            }`}
                          >
                            {new Date(webinar.scheduledAt) < new Date()
                              ? "Completed"
                              : "Upcoming"}
                          </div>
                        )}
                        {user?.isAdmin && (
                          <div className="flex items-center space-x-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingWebinar(webinar);
                                setEditDialogOpen(true);
                              }}
                            >
                              <Edit className="h-4 w-4 text-blue-500" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={(e) => handleDeleteClick(e, webinar.id)}
                            >
                              <Trash2 className="h-4 w-4 text-red-500" />
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                    <CardDescription>{webinar.description}</CardDescription>
                  </CardHeader>
                  <CardContent className="flex-1">
                    <div className="space-y-4">
                      <div className="flex items-center gap-4">
                        <div className="flex items-center text-sm">
                          <Calendar className="h-4 w-4 mr-2" />
                          {format(
                            convertToIST(new Date(webinar.scheduledAt)),
                            "PPP",
                          )}
                        </div>
                        <div className="flex items-center text-sm">
                          <Clock className="h-4 w-4 mr-2" />
                          {format(
                            convertToIST(new Date(webinar.scheduledAt)),
                            "p",
                          )}{" "}
                          IST
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="flex items-center text-sm">
                          <Clock className="h-4 w-4 mr-2" />
                          {webinar.duration} minutes
                        </div>
                      </div>
                      <div className="text-sm">
                        Format:{" "}
                        {webinar.format.charAt(0).toUpperCase() +
                          webinar.format.slice(1)}
                      </div>

                      {/* Join Meeting Button */}
                      {webinar.meetingUrl &&
                        webinar.meetingUrl.trim() !== "" && (
                          <Button
                            size="sm"
                            className="w-full bg-green-600 hover:bg-green-700 mt-2"
                            onClick={(e) => {
                              e.stopPropagation(); // Prevent navigation to webinar details
                              window.open(webinar.meetingUrl, "_blank");
                            }}
                          >
                            <Video className="h-4 w-4 mr-2" />
                            Join Meeting
                          </Button>
                        )}
                      {webinarSkills.length > 0 && (
                        <div>
                          <div className="flex items-center text-sm mb-2">
                            <Lightbulb className="h-4 w-4 mr-2" />
                            Skills covered:
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {webinarSkills.map((skill) => (
                              <Badge key={skill.id} variant="secondary">
                                {skill.name}
                                {skill.category && (
                                  <span className="ml-1 text-xs text-muted-foreground">
                                    ({skill.category})
                                  </span>
                                )}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
      {/* Delete Confirmation Dialog */}
      <AlertDialog open={isAlertDialogOpen} onOpenChange={setIsAlertDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Live Session</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this live session? This action cannot
              be undone and will remove all enrollments and associated data.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={confirmDelete}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Edit Webinar Dialog */}
      {editingWebinar && (
        <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Edit Live Session</DialogTitle>
            </DialogHeader>
            <EditWebinarForm
              webinar={editingWebinar}
              skills={skills || []}
              employeeOptions={employeeOptions}
              cohortOptions={cohortOptions}
              onSuccess={() => {
                setEditDialogOpen(false);
                queryClient.invalidateQueries({ queryKey: ["/api/webinars"] });
                toast({ title: "Live session updated successfully" });
              }}
            />
          </DialogContent>
        </Dialog>
      )}
    </ModernDashboardLayout>
  );
}

// Edit Webinar Form Component
function EditWebinarForm({
  webinar,
  skills,
  employeeOptions,
  cohortOptions,
  onSuccess,
}: {
  webinar: Webinar;
  skills: Skill[];
  employeeOptions: EmployeeOption[];
  cohortOptions: CohortOption[];
  onSuccess: () => void;
}) {
  const { toast } = useToast();

  // Create webinar update schema based on create schema
  const webinarUpdateSchema = createWebinarSchema.extend({
    prerequisites: z
      .object({
        requiredSkills: z.array(z.number()),
        recommendedSkills: z.array(z.number()),
        requiredLevel: z.number(),
      })
      .optional(),
  });

  type WebinarUpdateInput = z.infer<typeof webinarUpdateSchema>;

  // Format scheduled date for the form in IST with improved logging
  console.log("Original scheduledAt:", webinar.scheduledAt);
  const scheduledDate = new Date(webinar.scheduledAt);
  console.log("Parsed scheduledAt as Date:", scheduledDate);
  // Format the date for IST timezone
  const formattedScheduledDate = formatDateForDateTimeInput(scheduledDate);
  console.log("Formatted for input field (IST):", formattedScheduledDate);

  // Format attendees and cohorts for the form
  const attendeeIds =
    webinar.attendees?.map((attendee) => attendee.toString()) || [];
  const cohortIds = webinar.cohorts?.map((cohort) => cohort.toString()) || [];

  const form = useForm<WebinarUpdateInput>({
    resolver: zodResolver(webinarUpdateSchema),
    defaultValues: {
      title: webinar.title,
      description: webinar.description,
      format: webinar.format as "live" | "recorded" | "hybrid",
      meetingType: "teams" as const,
      presenterId: webinar.presenterId,
      skillIds: webinar.skillIds || [9],
      duration: webinar.duration,

      scheduledAt: formattedScheduledDate,
      attendees: attendeeIds,
      cohorts: cohortIds,
      sendCalendarInvites: true,
      prerequisites: webinar.prerequisites || {
        requiredSkills: [],
        recommendedSkills: [],
        requiredLevel: 1,
      },
      materials: webinar.materials || [],
      isActive: webinar.isActive !== false, // default to true if not set
    },
  });

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: async (data: WebinarUpdateInput) => {
      // Convert string IDs to numbers for the API
      const attendeeIds = data.attendees.map((id) => parseInt(id));
      const cohortIds = data.cohorts.map((id) => parseInt(id));

      // Log what we're sending to the API
      console.log("Sending data to API:", {
        webinarId: webinar.id,
        skillIds: data.skillIds,
        attendees: attendeeIds,
        cohorts: cohortIds,
      });

      // Parse the date from input and convert from IST to UTC for storage
      const parsedDate = parseDateFromDateTimeInput(data.scheduledAt, true);
      console.log(
        "Edit form - Original scheduledAt string (IST):",
        data.scheduledAt,
      );
      console.log("Edit form - Parsed and converted to UTC:", parsedDate);
      console.log(
        "Edit form - ISO string for update:",
        parsedDate.toISOString(),
      );

      const requestBody = {
        ...data,
        attendees: attendeeIds,
        cohorts: cohortIds,
        scheduledAt: parsedDate.toISOString(),
      };

      console.log("Full request body for update:", requestBody);

      const response = await fetch(`/api/webinars/${webinar.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to update webinar");
      }
      return response.json();
    },
    onSuccess: () => {
      onSuccess();
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to update live session",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: WebinarUpdateInput) => {
    // Add detailed logging to debug form submission
    console.log("Submitting webinar update with data:", {
      ...data,
      title: data.title,
      skillIds: data.skillIds,
      attendees: data.attendees,
      cohorts: data.cohorts,
    });

    updateMutation.mutate(data);
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Title</FormLabel>
                  <FormControl>
                    <Input placeholder="Live session title" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="col-span-2">
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Describe what this live session covers"
                      className="min-h-[100px]"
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
            name="format"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Format</FormLabel>
                <Select
                  onValueChange={field.onChange}
                  defaultValue={field.value}
                >
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select format" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {WEBINAR_FORMATS.map((format) => (
                      <SelectItem key={format} value={format}>
                        {format.charAt(0).toUpperCase() + format.slice(1)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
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
                  onValueChange={field.onChange}
                  defaultValue={field.value}
                >
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select meeting type" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {MEETING_TYPES.map((type) => (
                      <SelectItem key={type} value={type}>
                        Microsoft Teams
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="scheduledAt"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Date & Time</FormLabel>
                <FormControl>
                  <Input
                    type="datetime-local"
                    {...field}
                    value={
                      field.value
                        ? formatDateForDateTimeInput(new Date(field.value))
                        : ""
                    }
                    onChange={(e) => {
                      console.log(
                        "Edit form - Selected datetime (IST):",
                        e.target.value,
                      );
                      field.onChange(e.target.value);
                    }}
                  />
                </FormControl>
                <FormDescription>
                  Select the date and time when the webinar will occur
                </FormDescription>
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
                <FormControl>
                  <Input
                    type="number"
                    min={15}
                    step={15}
                    {...field}
                    onChange={(e) => field.onChange(parseInt(e.target.value))}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="col-span-2">
            <FormField
              control={form.control}
              name="skillIds"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Skills Covered</FormLabel>
                  <FormControl>
                    <MultiSelect
                      options={
                        skills?.map((skill) => ({
                          value: skill.id.toString(),
                          label: skill.name,
                        })) || []
                      }
                      selected={field.value.map((id) => {
                        const skill = skills?.find((s) => s.id === id);
                        return {
                          value: id.toString(),
                          label: skill?.name || id.toString(),
                        };
                      })}
                      onChange={(values) => {
                        field.onChange(values.map((v) => parseInt(v.value)));
                      }}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="col-span-2">
            <FormField
              control={form.control}
              name="attendees"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Attendees</FormLabel>
                  <FormControl>
                    <MultiSelect
                      options={employeeOptions}
                      selected={field.value.map((id) => {
                        const employee = employeeOptions.find(
                          (emp) => emp.value === id,
                        );
                        return {
                          value: id,
                          label: employee?.label || id,
                        };
                      })}
                      onChange={(selectedOptions) => {
                        field.onChange(
                          selectedOptions.map((option) => option.value),
                        );
                      }}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="col-span-2">
            <FormField
              control={form.control}
              name="cohorts"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Cohorts</FormLabel>
                  <FormControl>
                    <MultiSelect
                      options={cohortOptions}
                      selected={field.value.map((id) => {
                        const cohort = cohortOptions.find(
                          (c) => c.value === id,
                        );
                        return {
                          value: id,
                          label: cohort?.label || id,
                        };
                      })}
                      onChange={(selectedOptions) => {
                        field.onChange(
                          selectedOptions.map((option) => option.value),
                        );
                      }}
                    />
                  </FormControl>
                  <FormDescription>
                    Select cohorts to include all members
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="col-span-2">
            <FormField
              control={form.control}
              name="sendCalendarInvites"
              render={({ field }) => (
                <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                  <div className="space-y-1 leading-none">
                    <FormLabel>Send Calendar Invites</FormLabel>
                    <FormDescription>
                      Send calendar invites to all attendees
                    </FormDescription>
                  </div>
                </FormItem>
              )}
            />
          </div>

          <div className="col-span-2">
            <FormField
              control={form.control}
              name="isActive"
              render={({ field }) => (
                <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                  <div className="space-y-1 leading-none">
                    <FormLabel>Active</FormLabel>
                    <FormDescription>
                      Make this live session visible to users
                    </FormDescription>
                  </div>
                </FormItem>
              )}
            />
          </div>
        </div>

        <div className="flex justify-end">
          <Button type="submit" disabled={updateMutation.isPending}>
            {updateMutation.isPending && (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            )}
            Update Live Session
          </Button>
        </div>
      </form>
    </Form>
  );
}
