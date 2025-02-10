import React, { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Webinar, type Skill } from "@shared/schema";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, ArrowLeft, Video, Calendar, Users, Clock, Edit, Lightbulb } from "lucide-react";
import { useLocation } from "wouter";
import { format } from "date-fns";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { apiRequest, queryClient } from "@/lib/queryClient";

const WEBINAR_FORMATS = ["live", "recorded", "hybrid"] as const;

export default function WebinarDetailsPage({ params }: { params: { id: string } }) {
  const [, navigate] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const webinarId = parseInt(params.id);

  const { data: webinar, isLoading: webinarLoading } = useQuery<Webinar>({
    queryKey: [`/api/webinars/${webinarId}`],
    enabled: !isNaN(webinarId),
  });

  const { data: skills, isLoading: skillsLoading } = useQuery<Skill[]>({
    queryKey: ['/api/skills'],
  });

  const webinarSkills = skills?.filter(skill => webinar?.skillIds?.includes(skill.id)) || [];

  const form = useForm({
    defaultValues: {
      title: "",
      description: "",
      format: "live" as typeof WEBINAR_FORMATS[number],
      duration: 60,
      scheduledAt: new Date().toISOString().slice(0, 16),
      maxParticipants: 100,
      skillIds: [] as number[],
      prerequisites: {
        requiredLevel: 1,
        requiredSkills: [],
        recommendedSkills: []
      },
      materials: []
    },
  });

  useEffect(() => {
    if (webinar) {
      form.reset({
        ...webinar,
        scheduledAt: new Date(webinar.scheduledAt).toISOString().slice(0, 16),
      });
    }
  }, [webinar, form]);

  const updateMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("PATCH", `/api/webinars/${webinarId}`, data);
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

  const onSubmit = (data: any) => {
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
        <div className="flex justify-between items-center mb-6">
          <Button
            variant="ghost"
            onClick={() => navigate("/webinars")}
            className="mb-4"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Webinars
          </Button>

          {user?.isAdmin && (
            <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Edit className="mr-2 h-4 w-4" />
                  Edit Webinar
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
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