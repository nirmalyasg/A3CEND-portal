import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { insertLearningPathSchema } from "@shared/schema";
import type { z } from "zod";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import { EnhancedComponentSequenceBuilder } from "@/components/learning-paths/EnhancedComponentSequenceBuilder";
import { PhasesManager } from "@/components/learning-paths/PhasesManager";
import { TimelineManager } from "@/components/learning-paths/TimelineManager";
import { MilestonesManager } from "@/components/learning-paths/MilestonesManager";
import { MultiSelect } from "@/components/ui/multi-select";
import { useState } from "react";

type FormData = z.infer<typeof insertLearningPathSchema>;

export function CreateLearningPath() {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("basic");

  const form = useForm<FormData>({
    resolver: zodResolver(insertLearningPathSchema),
    defaultValues: {
      title: "",
      description: "",
      objectives: [],
      targetAudience: "",
      status: "draft",
      skillIds: [],
      phases: [],
      timeline: {
        startDate: null,
        endDate: null,
        flexiblePacing: true,
        selfPaced: true,
        estimatedDuration: 0,
        schedulingPreferences: {
          sessionsPerWeek: 2,
          sessionDuration: 60,
          preferredDays: [],
          preferredTimes: []
        }
      },
      components: {
        sequence: [],
        adaptiveSettings: {
          enableAdaptiveLearning: false,
          adjustBasedOnPerformance: false,
          recommendAlternativePaths: false
        }
      },
      milestones: [],
      completionCriteria: {
        minimumScore: 70,
        mandatoryComponents: [],
        timeLimit: 30
      },
      prerequisites: {
        requiredSkills: [],
        minimumExperience: "none",
        prerequisiteCourses: [],
        certificationsRequired: []
      },
      adaptiveSettings: {
        enableAdaptiveLearning: false,
        adjustBasedOnPerformance: false,
        personalizeContent: false,
        trackEngagementPatterns: true
      }
    }
  });

  // Fetch employee cohorts for target audience selection
  const { data: employeeCohorts } = useQuery<any[]>({
    queryKey: ["/api/employee-cohorts"],
  });

  // Fetch components for sequence builder
  const { data: courses } = useQuery<any[]>({
    queryKey: ["/api/courses"],
  });

  const { data: webinars } = useQuery<any[]>({
    queryKey: ["/api/webinars"],
  });

  const { data: assessments } = useQuery<any[]>({
    queryKey: ["/api/assessments"],
  });

  const { data: coachCohorts } = useQuery<any[]>({
    queryKey: ["/api/coach-cohorts"],
  });

  // Fetch skills for skill mapping
  const { data: skills } = useQuery<any[]>({
    queryKey: ["/api/skills"],
  });

  const validateBasicInfo = () => {
    const basicFields = ['title', 'description', 'targetAudience'] as const;
    const result = basicFields.every(field => !form.formState.errors[field]);
    if (!result) {
      form.trigger(basicFields);
    }
    return result;
  };

  const handleTabChange = (value: string) => {
    if (value === "components" && !validateBasicInfo()) {
      toast({
        title: "Required Fields Missing",
        description: "Please fill in all required fields in Basic Information",
        variant: "destructive"
      });
      return;
    }
    setActiveTab(value);
  };

  async function onSubmit(data: FormData) {
    try {
      // First validate all fields
      const isBasicInfoValid = validateBasicInfo();
      if (!isBasicInfoValid) {
        setActiveTab("basic");
        return;
      }

      // Ensure components are properly structured
      const formData = {
        ...data,
        status: "draft" as const,
        components: {
          sequence: form.getValues("components.sequence") || []
        }
      };

      console.log("Submitting learning path:", formData);
      const response = await apiRequest("/api/learning-paths", { 
        method: "POST",
        body: JSON.stringify(formData),
        headers: {
          "Content-Type": "application/json"
        }
      });

      if (!response) {
        throw new Error('Failed to create learning path');
      }

      queryClient.invalidateQueries({ queryKey: ["/api/learning-paths"] });
      toast({
        title: "Success",
        description: "Learning path created successfully"
      });
      navigate("/learning-paths");
    } catch (error) {
      console.error("Error creating learning path:", error);
      toast({
        title: "Error",
        description: "Failed to create learning path",
        variant: "destructive"
      });
    }
  }

  return (
    <ModernDashboardLayout>
      <div className="container mx-auto py-8">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold">Create Learning Path</h1>
            <p className="text-muted-foreground">Define a new learning journey</p>
          </div>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-6">
              <TabsList className="grid w-full grid-cols-6">
                <TabsTrigger value="basic">Basic Info</TabsTrigger>
                <TabsTrigger value="phases">Phases</TabsTrigger>
                <TabsTrigger value="timeline">Timeline</TabsTrigger>
                <TabsTrigger value="components">Components</TabsTrigger>
                <TabsTrigger value="milestones">Milestones</TabsTrigger>
                <TabsTrigger value="skills">Skills</TabsTrigger>
              </TabsList>

              <TabsContent value="basic">
                <Card>
                  <CardHeader>
                    <CardTitle>Create Learning Path</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <FormField
                      control={form.control}
                      name="title"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Title</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="Enter learning path title" />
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
                            <Textarea {...field} placeholder="Describe the learning path" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="objectives"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Learning Objectives</FormLabel>
                          <FormControl>
                            <Textarea
                              {...field}
                              placeholder="Enter objectives (one per line)"
                              onChange={(e) => {
                                const objectives = e.target.value.split('\n').filter(Boolean);
                                field.onChange(objectives);
                              }}
                              value={field.value?.join('\n') || ''}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="targetAudience"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Target Audience</FormLabel>
                          <FormControl>
                            <Textarea 
                              placeholder="Specify who this learning path is intended for" 
                              {...field} 
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="status"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Status</FormLabel>
                          <Select
                            onValueChange={field.onChange}
                            value={field.value}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select status" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="draft">Draft</SelectItem>
                              <SelectItem value="published">Published</SelectItem>
                              <SelectItem value="archived">Archived</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="flex justify-end mt-6">
                      <Button
                        type="button"
                        onClick={() => handleTabChange("skills")}
                      >
                        Next: Map Skills
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="skills">
                <Card>
                  <CardHeader>
                    <CardTitle>Map Skills to Learning Path</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <FormField
                      control={form.control}
                      name="skillIds"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Skills covered by this learning path</FormLabel>
                          <FormControl>
                            <MultiSelect
                              options={skills?.map(skill => ({
                                value: skill.id.toString(),
                                label: skill.name
                              })) || []}
                              selected={(field.value || []).map(id => ({
                                value: id.toString(),
                                label: skills?.find(skill => skill.id === id)?.name || id.toString()
                              }))}
                              onChange={selected => field.onChange((selected || []).map(s => parseInt(s.value)))}
                              placeholder="Select skills..."
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="flex justify-between mt-6">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => handleTabChange("basic")}
                      >
                        Back
                      </Button>
                      <Button
                        type="button"
                        onClick={() => handleTabChange("phases")}
                      >
                        Next: Create Phases
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="phases">
                <Card>
                  <CardHeader>
                    <CardTitle>Learning Plan Phases</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <PhasesManager
                      phases={form.watch("phases") || []}
                      onPhasesChange={(phases) => form.setValue("phases", phases)}
                      disabled={false}
                    />
                    <div className="flex justify-between mt-6">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => handleTabChange("skills")}
                      >
                        Back
                      </Button>
                      <Button
                        type="button"
                        onClick={() => handleTabChange("timeline")}
                      >
                        Next: Set Timeline
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="timeline">
                <Card>
                  <CardHeader>
                    <CardTitle>Timeline & Scheduling</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <TimelineManager
                      timeline={form.watch("timeline")}
                      onTimelineChange={(timeline) => form.setValue("timeline", timeline)}
                      estimatedDuration={
                        (form.watch("phases") || []).reduce((sum: number, phase: any) => sum + phase.estimatedDuration, 0)
                      }
                      disabled={false}
                    />
                    <div className="flex justify-between mt-6">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => handleTabChange("phases")}
                      >
                        Back
                      </Button>
                      <Button
                        type="button"
                        onClick={() => handleTabChange("components")}
                      >
                        Next: Add Components
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="components">
                <Card>
                  <CardHeader>
                    <CardTitle>Learning Components</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <EnhancedComponentSequenceBuilder
                      components={form.watch("components") || { sequence: [] }}
                      onComponentsChange={(components) => form.setValue("components", components)}
                      availableComponents={{
                        courses,
                        webinars,
                        assessments,
                        coachCohorts
                      }}
                      phases={(form.watch("phases") || []).map((phase: any) => ({
                        id: phase.id,
                        title: phase.title
                      }))}
                      disabled={false}
                    />
                    <div className="flex justify-between mt-6">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => handleTabChange("timeline")}
                      >
                        Back
                      </Button>
                      <Button
                        type="button"
                        onClick={() => handleTabChange("milestones")}
                      >
                        Next: Set Milestones
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="milestones">
                <Card>
                  <CardHeader>
                    <CardTitle>Achievement Milestones</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <MilestonesManager
                      milestones={form.watch("milestones") || []}
                      onMilestonesChange={(milestones) => form.setValue("milestones", milestones)}
                      components={(form.watch("components")?.sequence || []).map((comp: any) => ({
                        type: comp.type,
                        componentId: comp.componentId,
                        componentTitle: comp.componentTitle,
                      }))}
                      disabled={false}
                    />
                    <div className="flex justify-between mt-6">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => handleTabChange("components")}
                      >
                        Back
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>

            <div className="flex justify-end gap-4">
              <Button type="button" variant="outline" onClick={() => navigate("/learning-paths")}>
                Cancel
              </Button>
              <Button type="submit">Create Learning Path</Button>
            </div>
          </form>
        </Form>
      </div>
    </ModernDashboardLayout>
  );
}