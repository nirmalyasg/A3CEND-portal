import { DashboardLayout } from "../components/dashboard-layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import AssignWebinarForm from "@/components/webinars/AssignWebinarForm";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { MultiSelect } from "@/components/ui/multi-select";
import { useToast } from "../hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest } from "../lib/queryClient";
import { Skill, Webinar, insertWebinarSchema } from "@shared/schema";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle,
  ChevronRight,
  Clock,
  Edit,
  Lightbulb,
  Loader2,
  Video,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useParams, useNavigate } from "react-router-dom";
import { z } from "zod";

const WEBINAR_FORMATS = ["live", "recorded", "hybrid"] as const;

const webinarUpdateSchema = insertWebinarSchema.extend({
  prerequisites: z.object({
    requiredSkills: z.array(z.number()),
    recommendedSkills: z.array(z.number()),
    requiredLevel: z.number(),
  }).optional(),
  materials: z.array(z.object({
    name: z.string(),
    type: z.string(),
    url: z.string()
  })).optional(),
  meetingType: z.enum(["teams", "zoom", "jitsi", "in_person", "other"]).optional(),
  meetingUrl: z.string().nullable().optional(),
  meetingId: z.string().nullable().optional(),
  meetingPassword: z.string().nullable().optional(),
  calendarEventId: z.string().nullable().optional(),
  attendees: z.array(z.number()).optional(),
  cohorts: z.array(z.number()).optional(),
  sendCalendarInvites: z.boolean().optional(),
  isActive: z.boolean().optional(),
  // Override date field to use string for scheduledAt
  scheduledAt: z.string(),
  registrationDeadline: z.string().nullable().optional(),
});

type WebinarUpdateInput = z.infer<typeof webinarUpdateSchema>;

export default function WebinarDetailsPage() {
  const navigate = useNavigate();
  const params = useParams();
  const { user } = useAuth();
  const { toast } = useToast();
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const webinarId = params.id ? parseInt(params.id) : 0;
  const queryClient = useQueryClient();

  const { data: webinar, isLoading: webinarLoading } = useQuery<Webinar>({
    queryKey: [`/api/webinars/${webinarId}`],
    enabled: !isNaN(webinarId),
  });

  const { data: skills, isLoading: skillsLoading } = useQuery<Skill[]>({
    queryKey: ['/api/skills'],
  });

  const { data: employees, isLoading: employeesLoading } = useQuery<any[]>({
    queryKey: ['/api/employees'],
  });

  const { data: cohorts, isLoading: cohortsLoading } = useQuery<any[]>({
    queryKey: ['/api/cohorts'],
  });

  const webinarSkills = skills?.filter(skill => webinar?.skillIds?.includes(skill.id)) || [];

  const form = useForm<WebinarUpdateInput>({
    resolver: zodResolver(webinarUpdateSchema),
    defaultValues: {
      title: "",
      description: "",
      format: "live" as typeof WEBINAR_FORMATS[number],
      duration: 60,
      scheduledAt: new Date().toISOString().slice(0, 16),
      maxParticipants: 100,
      skillIds: [],
      prerequisites: {
        requiredLevel: 1,
        requiredSkills: [],
        recommendedSkills: []
      },
      materials: [],
      attendees: [],
      cohorts: [],
      meetingType: undefined,
      isActive: true,
      sendCalendarInvites: false,
    },
  });

  useEffect(() => {
    if (webinar) {
      // Convert null values to undefined and handle prerequisites
      const formValues: WebinarUpdateInput = {
        title: webinar.title,
        description: webinar.description || "",
        format: webinar.format,
        duration: webinar.duration,
        scheduledAt: new Date(webinar.scheduledAt).toISOString().slice(0, 16),
        maxParticipants: webinar.maxParticipants || undefined,
        skillIds: webinar.skillIds || [],
        prerequisites: webinar.prerequisites || undefined,
        materials: webinar.materials || [],
        registrationDeadline: webinar.registrationDeadline 
          ? new Date(webinar.registrationDeadline).toISOString().slice(0, 16) 
          : undefined,
        meetingType: webinar.meetingType || undefined,
        meetingUrl: webinar.meetingUrl || undefined,
        meetingId: webinar.meetingId || undefined,
        meetingPassword: webinar.meetingPassword || undefined,
        calendarEventId: webinar.calendarEventId || undefined,
        presenterId: webinar.presenterId,
        attendees: webinar.attendees || [],
        cohorts: webinar.cohorts || [],
        isActive: webinar.isActive !== undefined ? webinar.isActive : true,
        sendCalendarInvites: false, // Default for form only, not stored in DB
      };
      form.reset(formValues);
    }
  }, [webinar, form]);

  const updateMutation = useMutation({
    mutationFn: async (data: WebinarUpdateInput) => {
      const response = await fetch(`/api/webinars/${webinarId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(data)
      });
      if (!response.ok) {
        throw new Error("Failed to update webinar");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/webinars/${webinarId}`] });
      setEditDialogOpen(false);
      toast({ title: "Webinar updated successfully" });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to update webinar",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: WebinarUpdateInput) => {
    updateMutation.mutate(data);
  };

  if (webinarLoading || skillsLoading) {
    return (
      <DashboardLayout>
        <div className="flex justify-center items-center min-h-[50vh]">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </DashboardLayout>
    );
  }

  if (!webinar) {
    return (
      <DashboardLayout>
        <div className="p-6">
          <Button
            variant="ghost"
            onClick={() => navigate("/webinars")}
            className="mb-4"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Webinars
          </Button>
          <div className="text-center py-8">
            <p className="text-muted-foreground">Webinar not found</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="p-6">
        {/* Breadcrumb Navigation */}
        <nav className="flex mb-6 text-sm" aria-label="Breadcrumb">
          <ol className="inline-flex items-center space-x-1 md:space-x-3">
            <li className="inline-flex items-center">
              <Button variant="link" className="p-0 h-auto text-gray-700 hover:text-primary" onClick={() => navigate("/dashboard")}>
                Dashboard
              </Button>
            </li>
            <li>
              <div className="flex items-center">
                <ChevronRight className="h-4 w-4 text-gray-400" />
                <Button variant="link" className="p-0 ml-1 h-auto text-gray-700 hover:text-primary" onClick={() => navigate("/webinars")}>
                  Webinars
                </Button>
              </div>
            </li>
            <li aria-current="page">
              <div className="flex items-center">
                <ChevronRight className="h-4 w-4 text-gray-400" />
                <span className="ml-1 text-gray-500 md:ml-2 font-medium">
                  {webinar.title}
                </span>
              </div>
            </li>
          </ol>
        </nav>

        {/* Webinar Header with Title and Info Cards */}
        <div className="bg-[#04aac4] text-white rounded-lg p-6 mb-6 shadow-sm">
          <div className="flex flex-col md:flex-row justify-between items-start">
            <div className="mb-4 md:mb-0">
              <h1 className="text-3xl font-bold">{webinar.title}</h1>
              <p className="text-white/90 mt-2">{webinar.description}</p>
              
              {/* Quick info badges in header */}
              <div className="flex flex-wrap gap-3 mt-4">
                <div className="flex items-center gap-2 px-3 py-1 bg-white/20 backdrop-blur-sm rounded-md">
                  <Calendar className="h-4 w-4" />
                  <span className="text-sm">{format(new Date(webinar.scheduledAt), 'MMM d, yyyy • h:mm a')}</span>
                </div>
                <div className="flex items-center gap-2 px-3 py-1 bg-white/20 backdrop-blur-sm rounded-md">
                  <Clock className="h-4 w-4" />
                  <span className="text-sm">{webinar.duration} minutes</span>
                </div>
                <div className="flex items-center gap-2 px-3 py-1 bg-white/20 backdrop-blur-sm rounded-md">
                  <Video className="h-4 w-4" />
                  <span className="text-sm capitalize">{webinar.format} format</span>
                </div>
                {webinar.isActive !== undefined && (
                  <div className="flex items-center gap-2 px-3 py-1 bg-white/20 backdrop-blur-sm rounded-md">
                    {webinar.isActive ? (
                      <>
                        <CheckCircle className="h-4 w-4" />
                        <span className="text-sm">Active</span>
                      </>
                    ) : (
                      <>
                        <AlertCircle className="h-4 w-4" />
                        <span className="text-sm">Inactive</span>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
            
            {/* Right side buttons */}
            {user?.isAdmin && (
              <div className="flex space-x-2">
                <AssignWebinarForm webinarId={webinar.id} />
              
                <Button 
                  variant="secondary"
                  onClick={async () => {
                    try {
                      // First check if we already have a meeting
                      if (webinar.meetingUrl) {
                        toast({
                          title: "Meeting already exists",
                          description: "This webinar already has a Teams meeting associated with it.",
                        });
                        return;
                      }
                      
                      toast({
                        title: "Creating Teams meeting",
                        description: "Please wait while we set up the meeting and send invites...",
                      });

                      const response = await fetch(`/api/calendar/webinar/${webinarId}/calendar-invite`, {
                        method: "POST",
                        headers: {
                          "Content-Type": "application/json"
                        }
                      });
                      
                      const result = await response.json();
                      
                      if (result.success) {
                        toast({
                          title: "Meeting created successfully",
                          description: "Teams meeting has been created and calendar invites have been sent to all participants",
                        });
                        queryClient.invalidateQueries({ queryKey: [`/api/webinars/${webinarId}`] });
                      } else {
                        if (result.error?.includes("Invalid client secret")) {
                          throw new Error("Microsoft Teams configuration error. Please update the client secret in environment variables.");
                        } else {
                          throw new Error(result.error || "Failed to create meeting");
                        }
                      }
                    } catch (error) {
                      console.error("Teams meeting creation error:", error);
                      const errorMessage = error instanceof Error ? error.message : "Unknown error";
                      
                      if (errorMessage.includes("Teams configuration")) {
                        toast({
                          title: "Microsoft Teams Configuration Error",
                          description: "The Microsoft Teams integration is not properly configured. Please check your environment variables.",
                          variant: "destructive",
                        });
                      } else {
                        toast({
                          title: "Failed to create meeting",
                          description: errorMessage,
                          variant: "destructive",
                        });
                      }
                    }
                  }}
                  disabled={!!webinar.meetingUrl}
                >
                  <Calendar className="mr-2 h-4 w-4" />
                  {webinar.meetingUrl ? "Meeting Created" : "Generate Teams Meeting"}
                </Button>
                
                <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
                  <DialogTrigger asChild>
                    <Button variant="secondary">
                      <Edit className="mr-2 h-4 w-4" />
                      Edit Webinar
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>Edit Webinar</DialogTitle>
                  </DialogHeader>
                  <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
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
                                    {format.charAt(0).toUpperCase() + format.slice(1)}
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
                          control={form.control}
                          name="duration"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Duration (minutes)</FormLabel>
                              <FormControl>
                                <Input
                                  type="number"
                                  {...field}
                                  onChange={(e) => field.onChange(parseInt(e.target.value))}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="maxParticipants"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Max Participants</FormLabel>
                              <FormControl>
                                <Input
                                  type="number"
                                  {...field}
                                  onChange={(e) => field.onChange(parseInt(e.target.value))}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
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
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="skillIds"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Skills</FormLabel>
                            <Select
                              onValueChange={(value) => field.onChange([...field.value, parseInt(value)])}
                              value={undefined}
                            >
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select skills" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {skills?.map((skill) => (
                                  <SelectItem key={skill.id} value={skill.id.toString()}>
                                    {skill.name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <div className="flex flex-wrap gap-2 mt-2">
                              {field.value.map((skillId) => {
                                const skill = skills?.find((s) => s.id === skillId);
                                return skill ? (
                                  <Badge
                                    key={skill.id}
                                    variant="secondary"
                                    className="cursor-pointer"
                                    onClick={() => field.onChange(field.value.filter((id) => id !== skillId))}
                                  >
                                    {skill.name} ×
                                  </Badge>
                                ) : null;
                              })}
                            </div>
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
                              value={field.value}
                            >
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select meeting type" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {["teams", "zoom", "jitsi", "in_person", "other"].map((type) => (
                                  <SelectItem key={type} value={type}>
                                    {type.charAt(0).toUpperCase() + type.slice(1).replace("_", " ")}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <div className="flex items-center gap-4">
                        <FormField
                          control={form.control}
                          name="sendCalendarInvites"
                          render={({ field }) => (
                            <FormItem className="flex flex-row items-center space-x-2 space-y-0">
                              <FormControl>
                                <Checkbox
                                  checked={field.value}
                                  onCheckedChange={field.onChange}
                                />
                              </FormControl>
                              <FormLabel className="text-sm font-normal">
                                Send Calendar Invites
                              </FormLabel>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="isActive"
                          render={({ field }) => (
                            <FormItem className="flex flex-row items-center space-x-2 space-y-0">
                              <FormControl>
                                <Checkbox
                                  checked={field.value}
                                  onCheckedChange={field.onChange}
                                />
                              </FormControl>
                              <FormLabel className="text-sm font-normal">
                                Active
                              </FormLabel>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <FormField
                        control={form.control}
                        name="attendees"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Attendees</FormLabel>
                            <div className="space-y-2">
                              <Select
                                onValueChange={(value) => {
                                  const attendeeId = parseInt(value);
                                  const currentAttendees = Array.isArray(field.value) ? field.value : [];
                                  if (!currentAttendees.includes(attendeeId)) {
                                    field.onChange([...currentAttendees, attendeeId]);
                                  }
                                }}
                                value={undefined}
                              >
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue placeholder="Select attendees" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  {employees?.map((employee) => (
                                    <SelectItem 
                                      key={employee.id} 
                                      value={employee.id.toString()}
                                    >
                                      {employee.firstName} {employee.lastName}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              <div className="flex flex-wrap gap-2 mt-2">
                                {Array.isArray(field.value) && field.value.map((attendeeId) => {
                                  const attendee = employees?.find((e) => e.id === attendeeId);
                                  return attendee ? (
                                    <Badge
                                      key={attendee.id}
                                      variant="secondary"
                                      className="cursor-pointer"
                                      onClick={() => {
                                        const currentAttendees = Array.isArray(field.value) ? field.value : [];
                                        field.onChange(currentAttendees.filter((id) => id !== attendeeId));
                                      }}
                                    >
                                      {attendee.firstName} {attendee.lastName} ×
                                    </Badge>
                                  ) : null;
                                })}
                              </div>
                            </div>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <div className="flex items-center gap-4">
                        <FormField
                          control={form.control}
                          name="sendCalendarInvites"
                          render={({ field }) => (
                            <FormItem className="flex flex-row items-center space-x-2 space-y-0">
                              <FormControl>
                                <Checkbox
                                  checked={field.value}
                                  onCheckedChange={field.onChange}
                                />
                              </FormControl>
                              <FormLabel className="text-sm font-normal">
                                Send Calendar Invites
                              </FormLabel>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="isActive"
                          render={({ field }) => (
                            <FormItem className="flex flex-row items-center space-x-2 space-y-0">
                              <FormControl>
                                <Checkbox
                                  checked={field.value}
                                  onCheckedChange={field.onChange}
                                />
                              </FormControl>
                              <FormLabel className="text-sm font-normal">
                                Active
                              </FormLabel>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <Button type="submit" disabled={updateMutation.isPending}>
                        {updateMutation.isPending && (
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        )}
                        Update Webinar
                      </Button>
                    </form>
                  </Form>
                </DialogContent>
              </Dialog>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div>
            <h1 className="text-3xl font-bold">{webinar.title}</h1>
            <p className="text-muted-foreground mt-2">{webinar.description}</p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            <Card>
              <CardHeader className="flex flex-row items-center space-y-0 pb-2">
                <Video className="mr-2 h-4 w-4" />
                <CardTitle className="text-sm font-medium">Format</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {webinar.format.charAt(0).toUpperCase() + webinar.format.slice(1)}
                </div>
              </CardContent>
            </Card>

            {webinar.meetingUrl && (
              <Card className="col-span-3 mt-4 border-blue-100 bg-blue-50/30">
                <CardHeader className="pb-2">
                  <div className="flex items-center">
                    <Video className="mr-2 h-5 w-5 text-blue-500" />
                    <CardTitle>Microsoft Teams Meeting</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
                    <div>
                      <div className="font-semibold text-lg mb-1">Join this webinar online</div>
                      <p className="text-sm text-muted-foreground">
                        Click the button to join the meeting directly in your browser or MS Teams app
                      </p>
                    </div>
                    <a 
                      href={webinar.meetingUrl} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="inline-flex h-10 items-center justify-center rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-700 disabled:pointer-events-none disabled:opacity-50"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                      </svg>
                      Join Meeting
                    </a>
                  </div>
                  
                  <details className="border-t border-blue-100 pt-4 group">
                    <summary className="flex cursor-pointer items-center justify-between font-medium list-none">
                      <span>Meeting Details</span>
                      <span className="transition-transform duration-200 group-open:rotate-180">
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          fill="none"
                          viewBox="0 0 24 24"
                          strokeWidth={1.5}
                          stroke="currentColor"
                          className="h-4 w-4"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M19.5 8.25l-7.5 7.5-7.5-7.5"
                          />
                        </svg>
                      </span>
                    </summary>
                    <div className="mt-4 space-y-4">
                      <div>
                        <div className="font-medium mb-1 text-sm">Meeting Link</div>
                        <div className="p-2 bg-white border border-blue-100 rounded-md break-all text-xs">
                          <a 
                            href={webinar.meetingUrl} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:underline"
                          >
                            {webinar.meetingUrl}
                          </a>
                        </div>
                      </div>
                      {webinar.meetingId && (
                        <div>
                          <div className="font-medium mb-1 text-sm">Meeting ID</div>
                          <div className="p-2 bg-white border border-blue-100 rounded-md font-mono text-xs">
                            {webinar.meetingId}
                          </div>
                        </div>
                      )}
                      {webinar.meetingPassword && (
                        <div>
                          <div className="font-medium mb-1 text-sm">Password</div>
                          <div className="p-2 bg-white border border-blue-100 rounded-md font-mono text-xs">
                            {webinar.meetingPassword}
                          </div>
                        </div>
                      )}
                      <div>
                        <div className="font-medium mb-1 text-sm">Time</div>
                        <div className="p-2 bg-white border border-blue-100 rounded-md text-xs">
                          {format(new Date(webinar.scheduledAt), 'PPP')} at {format(new Date(webinar.scheduledAt), 'p')} 
                          ({webinar.duration} minutes)
                        </div>
                      </div>
                    </div>
                  </details>
                </CardContent>
              </Card>
            )}

            <Card>
              <CardHeader className="flex flex-row items-center space-y-0 pb-2">
                <Calendar className="mr-2 h-4 w-4" />
                <CardTitle className="text-sm font-medium">Scheduled Date</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {format(new Date(webinar.scheduledAt), 'PPP')}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center space-y-0 pb-2">
                <Clock className="mr-2 h-4 w-4" />
                <CardTitle className="text-sm font-medium">Duration</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {webinar.duration} minutes
                </div>
              </CardContent>
            </Card>
          </div>

          {webinarSkills.length > 0 && (
            <Card>
              <CardHeader>
                <div className="flex items-center">
                  <Lightbulb className="mr-2 h-5 w-5" />
                  <CardTitle>Skills Covered</CardTitle>
                </div>
                <CardDescription>
                  Skills you'll develop in this webinar
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {webinarSkills.map((skill) => (
                    <Badge key={skill.id} variant="secondary" className="text-sm">
                      {skill.name}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {webinar.prerequisites && (
            <Card>
              <CardHeader>
                <CardTitle>Prerequisites</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <h3 className="font-medium mb-2">Required Level</h3>
                    <p>{webinar.prerequisites.requiredLevel}</p>
                  </div>

                  {webinar.prerequisites.requiredSkills && webinar.prerequisites.requiredSkills.length > 0 && (
                    <div>
                      <h3 className="font-medium mb-2">Required Skills</h3>
                      <div className="flex flex-wrap gap-2">
                        {webinar.prerequisites.requiredSkills.map((skillId) => {
                          const skill = skills?.find(s => s.id === skillId);
                          return (
                            <Badge key={skillId} variant="secondary">
                              {skill?.name || skillId}
                            </Badge>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {webinar.prerequisites.recommendedSkills && webinar.prerequisites.recommendedSkills.length > 0 && (
                    <div>
                      <h3 className="font-medium mb-2">Recommended Skills</h3>
                      <div className="flex flex-wrap gap-2">
                        {webinar.prerequisites.recommendedSkills.map((skillId) => {
                          const skill = skills?.find(s => s.id === skillId);
                          return (
                            <Badge key={skillId} variant="outline">
                              {skill?.name || skillId}
                            </Badge>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {webinar.materials && webinar.materials.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Materials</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="list-disc pl-5 space-y-2">
                  {webinar.materials.map((material, index) => (
                    <li key={index}>{material.name}</li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}