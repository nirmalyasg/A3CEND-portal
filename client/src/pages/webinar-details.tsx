import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import { AssignWebinarForm } from "@/components/dialogs/assign-webinar-form";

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
  ExternalLink,
  Lightbulb,
  Loader2,
  Users,
  Video,
  Home,
  Mail,
  UserPlus,
  Briefcase,
  Settings,
  ClipboardList,
  CreditCard,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useParams, useNavigate } from "react-router-dom";
import { z } from "zod";

const WEBINAR_FORMATS = ["live", "recorded", "hybrid"] as const;

const webinarUpdateSchema = z.object({
  // Core fields that are required
  id: z.number().optional(), // For PATCH operations
  title: z.string().min(1, "Title is required"),
  description: z.string().min(1, "Description is required"),
  // Match schema exactly - all array fields must be number arrays for the DB
  skillIds: z.array(z.number()).min(1, "At least one skill must be selected"),
  presenterId: z.number(),
  duration: z.number().min(15, "Duration must be at least 15 minutes"),
  format: z.enum(["live", "recorded", "hybrid"]),
  
  // Array fields must be number arrays to match DB schema
  attendees: z.array(z.number()).default([]),
  cohorts: z.array(z.number()).default([]),
  
  // Optional fields
  maxParticipants: z.number().optional(),
  prerequisites: z.object({
    requiredSkills: z.array(z.number()).default([]),
    recommendedSkills: z.array(z.number()).default([]),
    requiredLevel: z.number().default(0),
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
  sendCalendarInvites: z.boolean().optional(),
  isActive: z.boolean().optional(),
  
  // Override date fields to use string in the form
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
        // Ensure skill IDs are properly formatted as numbers with default empty array
        skillIds: Array.isArray(webinar.skillIds) ? 
          webinar.skillIds.map(id => typeof id === 'string' ? parseInt(id) : Number(id)) : 
          [],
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
        // Ensure attendees and cohorts are properly formatted as numbers with default empty arrays
        attendees: Array.isArray(webinar.attendees) ? 
          webinar.attendees.map(id => typeof id === 'string' ? parseInt(id) : Number(id)) : 
          [],
        cohorts: Array.isArray(webinar.cohorts) ? 
          webinar.cohorts.map(id => typeof id === 'string' ? parseInt(id) : Number(id)) : 
          [],
        isActive: webinar.isActive !== undefined ? webinar.isActive : true,
        sendCalendarInvites: false, // Default for form only, not stored in DB
      };
      
      console.log('Setting form values:', formValues);
      form.reset(formValues);
    }
  }, [webinar, form]);

  const updateMutation = useMutation({
    mutationFn: async (data: WebinarUpdateInput) => {
      // Our form now directly works with number arrays, but add a safeguard anyway
      // to ensure all values are numbers before sending to API
      const attendeeIds = Array.isArray(data.attendees) 
        ? data.attendees.map(id => typeof id === 'number' ? id : Number(id))
        : [];
      const cohortIds = Array.isArray(data.cohorts)
        ? data.cohorts.map(id => typeof id === 'number' ? id : Number(id))
        : [];
      
      console.log('Sending to API with attendees:', attendeeIds);
      console.log('Sending to API with cohorts:', cohortIds);
      
      // Flag to track if we need to regenerate calendar invites
      let shouldRegenerateInvites = data.sendCalendarInvites;
      
      // Check if webinar has an existing meeting - we should ALWAYS cancel
      // previous calendar invites before sending new ones, regardless of what changed
      if (webinar && (webinar.meetingId || webinar.meetingUrl || webinar.calendarEventId)) {
        // Always cancel calendar invites if the user has checked the sendCalendarInvites box
        // or if important details have changed
        const timeChanged = new Date(data.scheduledAt).getTime() !== new Date(webinar.scheduledAt).getTime();
        const durationChanged = data.duration !== webinar.duration;
        const detailsChanged = 
          data.title !== webinar.title || 
          data.description !== webinar.description ||
          (data.meetingType && data.meetingType !== webinar.meetingType);
        
        // User explicitly asked to send invites, or important details changed
        if (data.sendCalendarInvites || timeChanged || durationChanged || detailsChanged) {
          console.log('Webinar details changed or calendar invites requested. Cancelling existing calendar invite first...');
          shouldRegenerateInvites = true;
          
          try {
            // Always display a message to inform the user of the cancellation process
            toast({
              title: "Processing",
              description: "Step 1/2: Cancelling previous calendar invites...",
            });
            
            // Call the cancel-calendar-invite endpoint before regenerating
            const cancelResponse = await fetch(`/api/calendar/webinar/${webinarId}/cancel-calendar-invite`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json"
              }
            });
            
            if (!cancelResponse.ok) {
              throw new Error(`Cancellation API returned status: ${cancelResponse.status}`);
            }
            
            const cancelResult = await cancelResponse.json();
            
            if (cancelResult.success) {
              console.log('Successfully cancelled existing calendar invite');
              toast({
                title: "Success",
                description: "Step 1/2 complete: Previous calendar invites cancelled.",
              });
              
              // Wait 2 seconds to ensure Microsoft Graph API has processed the cancellation
              // and make it clear to the user we're doing a two-step process
              await new Promise(resolve => setTimeout(resolve, 2000));
              
            } else {
              console.error('Failed to cancel calendar invite:', cancelResult.error);
              toast({
                title: "Notice",
                description: "Previous calendar invite could not be cancelled: " + (cancelResult.error || "Unknown error"),
                variant: "destructive",
              });
              
              // Still wait to give any background processes time to complete
              await new Promise(resolve => setTimeout(resolve, 2000));
            }
          } catch (cancelError) {
            console.error('Error cancelling calendar invite:', cancelError);
            toast({
              title: "Notice",
              description: "Error during invite cancellation: " + (cancelError instanceof Error ? cancelError.message : "Unknown error"),
              variant: "destructive",
            });
            
            // Still wait to give any background processes time to complete
            await new Promise(resolve => setTimeout(resolve, 2000));
          }
        }
      }
      
      // First update the webinar details
      const response = await fetch(`/api/webinars/${webinarId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          ...data,
          attendees: attendeeIds,
          cohorts: cohortIds,
          scheduledAt: new Date(data.scheduledAt).toISOString(),
          registrationDeadline: data.registrationDeadline ? new Date(data.registrationDeadline).toISOString() : null,
        })
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to update webinar");
      }
      
      const updatedWebinar = await response.json();
      
      // Check if we need to regenerate calendar invites
      if (shouldRegenerateInvites) {
        try {
          console.log('Regenerating calendar invites after update...');
          
          // Show a progress toast for step 2
          toast({
            title: "Processing",
            description: "Step 2/2: Creating new calendar invites and sending to participants..."
          });
          
          // Create or update Teams meeting and send invites
          const calendarResponse = await fetch(`/api/calendar/webinar/${webinarId}/calendar-invite`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json"
            }
          });
          
          if (!calendarResponse.ok) {
            throw new Error(`Calendar invite API returned status: ${calendarResponse.status}`);
          }
          
          const calendarResult = await calendarResponse.json();
          
          if (calendarResult.success) {
            console.log('Successfully sent new calendar invites');
            toast({
              title: "Success",
              description: "Step 2/2 complete: New calendar invites have been created and sent to all participants.",
            });
          } else {
            console.error('Failed to send calendar invites:', calendarResult.error);
            toast({
              title: "Notice",
              description: "Webinar updated but calendar invites could not be sent: " + (calendarResult.error || "Unknown error"),
              variant: "destructive",
            });
          }
        } catch (calendarError) {
          console.error('Error sending calendar invites:', calendarError);
          toast({
            title: "Notice",
            description: "Webinar updated but there was an error sending calendar invites: " + 
              (calendarError instanceof Error ? calendarError.message : "Unknown error"),
            variant: "destructive",
          });
        }
      }
      
      return updatedWebinar;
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
    // Log all form data to help debug
    console.log('Form submission data:', data);
    
    // Log specific fields of interest
    console.log('Skills:', data.skillIds);
    console.log('Attendees:', data.attendees);
    console.log('Cohorts:', data.cohorts);
    
    updateMutation.mutate(data);
  };

  const isCoach = user?.userType === "coach";
  const isCoachingCompany = user?.userType === "coaching_company";

  // Create full navigation for coaching companies
  const createCoachingCompanyNav = () => [
    {
      id: "overview",
      label: "Company Dashboard", 
      icon: Home,
      items: [
        {
          to: "/coaching-company/dashboard?tab=overview",
          onClick: () => navigate("/coaching-company/dashboard?tab=overview"),
          label: "Company Overview",
          icon: Home,
          active: false,
        },
      ],
    },
    {
      id: "coaches",
      label: "Coach Management",
      icon: Users,
      items: [
        {
          to: "/coaching-company/dashboard?tab=coaches",
          onClick: () => navigate("/coaching-company/dashboard?tab=coaches"),
          label: "My Coaches",
          icon: Users,
          active: false,
        },
        {
          to: "/coaching-company/dashboard?tab=invitations",
          onClick: () => navigate("/coaching-company/dashboard?tab=invitations"),
          label: "Invitations",
          icon: Mail,
          active: false,
        },
        {
          to: "/coaching-company/dashboard?tab=coachees",
          onClick: () => navigate("/coaching-company/dashboard?tab=coachees"),
          label: "My Coachees",
          icon: UserPlus,
          active: false,
        },
      ],
    },
    {
      id: "engagements",
      label: "Business Center",
      icon: Briefcase,
      items: [
        {
          to: "/coaching-company/dashboard?tab=engagements",
          onClick: () => navigate("/coaching-company/dashboard?tab=engagements"),
          label: "Engagements",
          icon: Briefcase,
          active: false,
        },
        {
          to: "/coaching-company/dashboard?tab=clients",
          onClick: () => navigate("/coaching-company/dashboard?tab=clients"),
          label: "Clients",
          icon: Users,
          active: false,
        },
        {
          to: "/coaching-company/dashboard?tab=invoices",
          onClick: () => navigate("/coaching-company/dashboard?tab=invoices"),
          label: "Invoices",
          icon: Settings,
          active: false,
        },
      ],
    },
    {
      id: "financial",
      label: "Financial Management",
      icon: CreditCard,
      items: [
        {
          to: "/coaching-company/dashboard?tab=payment-gateways",
          label: "Payments",
          icon: CreditCard,
        },
        {
          to: "/coaching-company/dashboard?tab=invoices",
          label: "Invoices",
          icon: FileText,
        },
      ],
    },
    {
      id: "learning",
      label: "Learning Management",
      icon: BookOpen,
      active: true,
      items: [
        {
          to: "/coaching-company/dashboard?tab=learning-paths",
          onClick: () => navigate("/coaching-company/dashboard?tab=learning-paths"),
          label: "Learning Paths",
          icon: BookOpen,
          active: false,
        },
        {
          to: "/coaching-company/dashboard?tab=content",
          onClick: () => navigate("/coaching-company/dashboard?tab=content"),
          label: "Content Library",
          icon: Video,
          active: true,
        },
        {
          to: "/coaching-company/dashboard?tab=assessments",
          onClick: () => navigate("/coaching-company/dashboard?tab=assessments"),
          label: "Assessments",
          icon: ClipboardList,
          active: false,
        },
      ],
    },
  ];

  const navSections = isCoachingCompany ? createCoachingCompanyNav() : undefined;

  if (webinarLoading || skillsLoading) {
    return (
      <ModernDashboardLayout 
        navSections={navSections}
        initialActiveSection={isCoachingCompany ? "learning" : undefined}
      >
        <div className="flex justify-center items-center min-h-[50vh]">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </ModernDashboardLayout>
    );
  }

  if (!webinar) {
    return (
      <ModernDashboardLayout 
        navSections={navSections}
        initialActiveSection={isCoachingCompany ? "learning" : undefined}
      >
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
      </ModernDashboardLayout>
    );
  }

  return (
    <ModernDashboardLayout 
      navSections={navSections}
      initialActiveSection={isCoachingCompany ? "learning" : undefined}
    >
      <div className="min-h-screen bg-gray-50">
        {/* Hero Section */}
        <div className="bg-gradient-to-r from-[#04aac4] to-[#038a9e] text-white">
          <div className="max-w-6xl mx-auto px-6 py-12">
            {/* Back Button */}
            <Button
              variant="ghost"
              onClick={() => navigate("/webinars")}
              className="mb-6 text-white hover:bg-white/20"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Live Sessions
            </Button>

            <div className="flex flex-col md:flex-row justify-between items-start gap-6">
              <div className="flex-1">
                <h1 className="text-4xl font-bold mb-4">{webinar.title}</h1>
                <p className="text-lg text-white/90 mb-6">{webinar.description}</p>
                
                {/* Info Badges */}
                <div className="flex flex-wrap gap-3 mb-6">
                  {webinar.audience && (
                    <div className="flex items-center gap-2 px-4 py-2 bg-white/20 backdrop-blur-sm rounded-md">
                      <Users className="h-4 w-4" />
                      <span className="text-sm font-medium">{webinar.audience}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2 px-4 py-2 bg-white/20 backdrop-blur-sm rounded-md">
                    <Video className="h-4 w-4" />
                    <span className="text-sm font-medium capitalize">{webinar.format}</span>
                  </div>
                  <div className="flex items-center gap-2 px-4 py-2 bg-white/20 backdrop-blur-sm rounded-md">
                    <Clock className="h-4 w-4" />
                    <span className="text-sm font-medium">Interactive Session</span>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap gap-3">
                  <Button
                    size="lg"
                    className="bg-white text-[#04aac4] hover:bg-gray-100 font-semibold"
                    data-testid="register-now-button"
                  >
                    Register Now
                  </Button>
                  {webinar.meetingUrl && (
                    <Button
                      size="lg"
                      variant="outline"
                      className="border-white text-white hover:bg-white/20"
                      onClick={() => window.open(webinar.meetingUrl, "_blank")}
                    >
                      <Video className="mr-2 h-4 w-4" />
                      Join Meeting
                    </Button>
                  )}
                </div>
              </div>

              {/* Admin Actions - Right Side */}
              {user?.isAdmin && (
                <div className="flex flex-col gap-2">
                  <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
                    <DialogTrigger asChild>
                      <Button variant="secondary" size="sm">
                        <Edit className="mr-2 h-4 w-4" />
                        Edit
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                      <DialogHeader>
                        <DialogTitle>Edit Live Session</DialogTitle>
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
                          
                          <FormField
                <Button 
                  variant="secondary"
                  onClick={() => {
                    // Open form to assign webinar 
                    toast({
                      title: "Assignment functionality",
                      description: "Please use the main webinars page to assign webinars to learners",
                    });
                  }}
                >
                  <Users className="mr-2 h-4 w-4" />
                  Assign Webinar
                </Button>
              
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
                        {/* Form fields would go here */}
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
                        
                        <FormField
                          control={form.control}
                          name="duration"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Duration (minutes)</FormLabel>
                              <FormControl>
                                <Input type="number" {...field} onChange={e => field.onChange(parseInt(e.target.value))} />
                              </FormControl>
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
                                <Input type="datetime-local" {...field} />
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
                                <Input type="number" {...field} onChange={e => field.onChange(parseInt(e.target.value))} />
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
                        
                        <FormField
                          control={form.control}
                          name="cohorts"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Cohorts</FormLabel>
                              <div className="space-y-2">
                                <Select
                                  onValueChange={(value) => {
                                    const cohortId = parseInt(value);
                                    const currentCohorts = Array.isArray(field.value) ? field.value : [];
                                    if (!currentCohorts.includes(cohortId)) {
                                      field.onChange([...currentCohorts, cohortId]);
                                    }
                                  }}
                                  value={undefined}
                                >
                                  <FormControl>
                                    <SelectTrigger>
                                      <SelectValue placeholder="Select cohorts" />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                    {cohorts?.map((cohort) => (
                                      <SelectItem 
                                        key={cohort.id} 
                                        value={cohort.id.toString()}
                                      >
                                        {cohort.name}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                                <div className="flex flex-wrap gap-2 mt-2">
                                  {Array.isArray(field.value) && field.value.map((cohortId) => {
                                    const cohort = cohorts?.find((c) => c.id === cohortId);
                                    return cohort ? (
                                      <Badge
                                        key={cohort.id}
                                        variant="secondary"
                                        className="cursor-pointer"
                                        onClick={() => {
                                          const currentCohorts = Array.isArray(field.value) ? field.value : [];
                                          field.onChange(currentCohorts.filter((id) => id !== cohortId));
                                        }}
                                      >
                                        {cohort.name} ×
                                      </Badge>
                                    ) : null;
                                  })}
                                </div>
                              </div>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        
                        <FormField
                          control={form.control}
                          name="sendCalendarInvites"
                          render={({ field }) => (
                            <FormItem className="flex flex-row items-center space-x-3 space-y-0 rounded-md border p-4 my-4">
                              <FormControl>
                                <Checkbox
                                  checked={field.value}
                                  onCheckedChange={field.onChange}
                                />
                              </FormControl>
                              <div className="space-y-1 leading-none">
                                <FormLabel>Send new calendar invites</FormLabel>
                                <FormDescription>
                                  Check this to regenerate calendar invites with updated information even if not needed
                                </FormDescription>
                              </div>
                            </FormItem>
                          )}
                        />
                        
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
        </div>

        <div className="space-y-6">
          {/* Skills Section */}
          {webinarSkills.length > 0 && (
            <Card>
              <CardHeader className="flex flex-row items-center">
                <Lightbulb className="h-5 w-5 text-primary mr-2" />
                <CardTitle>Skills</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {webinarSkills.map((skill) => (
                    <Badge key={skill.id} variant="secondary">
                      {skill.name}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Meeting Information */}
          {webinar.meetingUrl && (
            <Card>
              <CardHeader>
                <CardTitle>Meeting Information</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-6 border rounded-lg p-4 bg-blue-50/50">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-semibold text-blue-700">Connection Details</h3>
                      <p className="text-sm text-gray-500">Use these details to join the meeting</p>
                    </div>
                    {webinar.meetingUrl && webinar.meetingUrl.trim() !== '' && (
                      <Button 
                        className="bg-green-600 hover:bg-green-700 text-white"
                        onClick={() => webinar.meetingUrl && window.open(webinar.meetingUrl, '_blank')}
                      >
                        <Video className="mr-2 h-4 w-4" />
                        Join Meeting
                      </Button>
                    )}
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-2">
                    <div className="space-y-2">
                      <div>
                        <h4 className="text-sm font-medium text-gray-500">Organizer</h4>
                        <p className="font-medium">A3cend Learning</p>
                      </div>
                      
                      <div>
                        <h4 className="text-sm font-medium text-gray-500">Platform</h4>
                        <p className="font-medium capitalize">{webinar.meetingType || "Virtual Meeting"}</p>
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <div>
                        <h4 className="text-sm font-medium text-gray-500">Duration</h4>
                        <p className="font-medium">{webinar.duration} minutes</p>
                      </div>
                      
                      <div>
                        <h4 className="text-sm font-medium text-gray-500">Format</h4>
                        <p className="font-medium capitalize">{webinar.format}</p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="space-y-3">
                    <div>
                      <h4 className="text-sm font-medium text-gray-500">Meeting Link</h4>
                      <div className="flex items-center mt-1">
                        <div className="flex-1 bg-white border rounded px-3 py-2 overflow-x-auto font-mono text-sm">
                          {webinar.meetingUrl && (
                            <a
                              href={webinar.meetingUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-primary hover:underline flex items-center"
                            >
                              {webinar.meetingUrl} <ExternalLink className="ml-2 h-4 w-4 inline flex-shrink-0" />
                            </a>
                          )}
                        </div>
                        <Button 
                          variant="outline"
                          size="sm"
                          className="ml-2 whitespace-nowrap"
                          onClick={() => {
                            if (webinar.meetingUrl) {
                              navigator.clipboard.writeText(webinar.meetingUrl);
                              toast({
                                title: "Link copied to clipboard",
                              });
                            }
                          }}
                        >
                          Copy Link
                        </Button>
                      </div>
                    </div>
                    
                    {webinar.meetingId && (
                      <div>
                        <h4 className="text-sm font-medium text-gray-500">Meeting ID</h4>
                        <div className="flex items-center mt-1">
                          <div className="flex-1 bg-white border rounded px-3 py-2 overflow-x-auto font-mono text-sm">
                            {webinar.meetingId}
                          </div>
                          <Button 
                            variant="outline"
                            size="sm"
                            className="ml-2"
                            onClick={() => {
                              navigator.clipboard.writeText(webinar.meetingId || "");
                              toast({
                                title: "Meeting ID copied",
                              });
                            }}
                          >
                            Copy
                          </Button>
                        </div>
                      </div>
                    )}
                    
                    {webinar.meetingPassword && (
                      <div>
                        <h4 className="text-sm font-medium text-gray-500">Meeting Password</h4>
                        <div className="flex items-center mt-1">
                          <div className="flex-1 bg-white border rounded px-3 py-2 overflow-x-auto font-mono text-sm">
                            {webinar.meetingPassword}
                          </div>
                          <Button 
                            variant="outline"
                            size="sm"
                            className="ml-2"
                            onClick={() => {
                              navigator.clipboard.writeText(webinar.meetingPassword || "");
                              toast({
                                title: "Password copied",
                              });
                            }}
                          >
                            Copy
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                  
                  <div className="text-sm text-gray-500 mt-4 border-t pt-4">
                    <p className="flex items-center">
                      <AlertCircle className="h-4 w-4 mr-2 text-blue-500" />
                      Having trouble joining? Try opening the meeting link in a new browser window.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Materials */}
          {webinar.materials && webinar.materials.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Materials</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="list-disc list-inside space-y-2">
                  {webinar.materials.map((material, index) => (
                    <li key={index}>
                      {material.url ? (
                        <a
                          href={material.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary hover:underline"
                        >
                          {material.name}
                        </a>
                      ) : (
                        <span>{material.name}</span>
                      )}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </ModernDashboardLayout>
  );
}

