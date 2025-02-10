import { useState } from "react";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Webinar, insertWebinarSchema, type Skill } from "@shared/schema";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Plus, Calendar, Clock, Users, Lightbulb } from "lucide-react";
import { format } from "date-fns";
import { z } from "zod";
import { useLocation } from "wouter";
import { Badge } from "@/components/ui/badge";

const WEBINAR_FORMATS = ["live", "recorded", "hybrid"] as const;

// Interface for learning path components response
interface LearningPathComponents {
  courses: any[];
  assessments: any[];
  webinars: Webinar[];
  coachingTopics: any[];
}

const createWebinarSchema = insertWebinarSchema.extend({
  format: z.enum(WEBINAR_FORMATS),
  scheduledAt: z.string()
    .min(1, "Scheduled date and time is required")
    .transform((val) => new Date(val))
});

export default function WebinarsPage() {
  const [, navigate] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);

  // Query for all webinars (admin only)
  const { data: allWebinars, isLoading: isLoadingAllWebinars } = useQuery<Webinar[]>({
    queryKey: ["/api/webinars"],
    enabled: user?.isAdmin,
  });

  // Add skills query
  const { data: skills } = useQuery<Skill[]>({
    queryKey: ['/api/skill-framework/skills'],
  });

  // For regular users, get only assigned webinars from their learning paths
  const { data: learningPathComponents, isLoading: isLoadingComponents } = useQuery<LearningPathComponents>({
    queryKey: [`/api/users/${user?.id}/learning-path-components`],
    enabled: !user?.isAdmin && !!user?.id,
  });

  // Use the appropriate webinars based on user type
  const webinars = user?.isAdmin ? allWebinars : learningPathComponents?.webinars || [];
  const isLoading = user?.isAdmin ? isLoadingAllWebinars : isLoadingComponents;

  const form = useForm({
    resolver: zodResolver(createWebinarSchema),
    defaultValues: {
      title: "",
      description: "",
      format: "live",
      presenterId: user?.id || 0,
      skillIds: [],
      duration: 60,
      maxParticipants: 100,
      scheduledAt: new Date().toISOString().slice(0, 16),
      prerequisites: {
        requiredSkills: [],
        recommendedSkills: [],
        requiredLevel: 1,
      },
      materials: [],
      isActive: true,
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: z.infer<typeof createWebinarSchema>) => {
      const response = await apiRequest("POST", "/api/webinars", {
        ...data,
        scheduledAt: new Date(data.scheduledAt).toISOString(),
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
      toast({ title: "Webinar created successfully" });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to create webinar",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: z.infer<typeof createWebinarSchema>) => {
    if (user?.isAdmin) {
      data.presenterId = user.id;
      createMutation.mutate(data);
    }
  };

  return (
    <DashboardLayout>
      <div className="p-6">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold">Webinars</h1>
            <p className="text-muted-foreground">
              {user?.isAdmin
                ? "Schedule and manage live learning sessions"
                : "Your assigned webinars from learning paths"
              }
            </p>
          </div>
          {user?.isAdmin && (
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  Create Webinar
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Schedule New Webinar</DialogTitle>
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
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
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
                      name="scheduledAt"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Scheduled Date and Time</FormLabel>
                          <FormControl>
                            <Input
                              type="datetime-local"
                              {...field}
                              value={field.value ? new Date(field.value).toISOString().slice(0, 16) : ''}
                              onChange={(e) => field.onChange(e.target.value)}
                            />
                          </FormControl>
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
                          <FormLabel>Maximum Participants</FormLabel>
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
                    <Button type="submit" disabled={createMutation.isPending}>
                      {createMutation.isPending && (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      )}
                      Schedule Webinar
                    </Button>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
          )}
        </div>

        {isLoading ? (
          <div className="flex justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : !webinars || webinars.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-muted-foreground">
              {user?.isAdmin
                ? "No webinars have been created yet"
                : "You don't have any webinars assigned in your learning paths"
              }
            </p>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {webinars.map((webinar) => {
              const webinarSkills = skills?.filter(skill =>
                webinar.skillIds?.includes(skill.id)
              ) || [];

              return (
                <Card
                  key={webinar.id}
                  className="flex flex-col cursor-pointer hover:shadow-lg transition-shadow"
                  onClick={() => navigate(`/webinars/${webinar.id}`)}
                >
                  <CardHeader>
                    <CardTitle>{webinar.title}</CardTitle>
                    <CardDescription>{webinar.description}</CardDescription>
                  </CardHeader>
                  <CardContent className="flex-1">
                    <div className="space-y-4">
                      <div className="flex items-center gap-4">
                        <div className="flex items-center text-sm">
                          <Calendar className="h-4 w-4 mr-2" />
                          {format(new Date(webinar.scheduledAt), "PPP")}
                        </div>
                        <div className="flex items-center text-sm">
                          <Clock className="h-4 w-4 mr-2" />
                          {format(new Date(webinar.scheduledAt), "p")}
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="flex items-center text-sm">
                          <Clock className="h-4 w-4 mr-2" />
                          {webinar.duration} minutes
                        </div>
                        <div className="flex items-center text-sm">
                          <Users className="h-4 w-4 mr-2" />
                          Max {webinar.maxParticipants} participants
                        </div>
                      </div>
                      <div className="text-sm">
                        Format: {webinar.format.charAt(0).toUpperCase() + webinar.format.slice(1)}
                      </div>
                      {webinarSkills.length > 0 && (
                        <div>
                          <div className="flex items-center text-sm mb-2">
                            <Lightbulb className="h-4 w-4 mr-2" />
                            Skills covered:
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {webinarSkills.map(skill => (
                              <Badge key={skill.id} variant="secondary">
                                {skill.name}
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
    </DashboardLayout>
  );
}