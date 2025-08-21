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
import { useQuery, useMutation } from "@tanstack/react-query";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import { EnhancedComponentSequenceBuilder } from "@/components/learning-paths/EnhancedComponentSequenceBuilder";
import { TimelineManager } from "@/components/learning-paths/TimelineManager";
import { MultiSelect } from "@/components/ui/multi-select";
import { Switch } from "@/components/ui/switch";
import { Sparkles, Loader2, Brain } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useState } from "react";

type FormData = z.infer<typeof insertLearningPathSchema>;

export function CreateLearningPath() {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("basic");
  const [useAIGeneration, setUseAIGeneration] = useState(false);
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);
  const [aiGeneratedData, setAiGeneratedData] = useState<any>(null);

  // AI Learning Path Generation Mutation
  const generateAIPathMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("/api/generate-personalized-learning-path", {
        method: "POST",
      });
      return response;
    },
    onSuccess: (data) => {
      console.log("AI Generated Path Data:", data);
      
      // Handle the AI-generated learning path response
      if (data.success && data.data) {
        const generatedPath = data.data;
        setAiGeneratedData(generatedPath);
        
        // Auto-populate form fields with comprehensive AI-generated data
        form.setValue("title", generatedPath.title || "AI-Enhanced Learning Journey");
        form.setValue("description", generatedPath.description || "AI-generated learning path based on your profile and goals");
        form.setValue("difficulty", generatedPath.difficulty || "intermediate");
        form.setValue("status", "draft");
        
        // Set AI-generated components with enhanced details
        if (generatedPath.pathData?.sequence) {
          const totalDuration = generatedPath.pathData.sequence.reduce((sum: number, comp: any) => sum + (comp.estimatedDuration || 60), 0);
          
          form.setValue("components", {
            sequence: generatedPath.pathData.sequence.map((comp: any) => ({
              type: comp.type,
              componentId: comp.componentId,
              componentTitle: comp.componentTitle,
              description: comp.description || "",
              estimatedDuration: comp.estimatedDuration || 60,
              requiredForCompletion: comp.requiredForCompletion || false,
              difficulty: comp.difficulty || "intermediate",
              skills: comp.skills || [],
              reasoning: comp.reasoning || "AI-recommended based on your profile and goals",
              prerequisites: []
            })),
            adaptiveSettings: {
              enableAdaptiveLearning: true,
              adjustBasedOnPerformance: true,
              recommendAlternativePaths: true
            }
          });
          
          // Set AI-generated timeline based on components
          const estimatedWeeks = Math.ceil(totalDuration / (60 * 5)); // Assuming 5 hours per week
          form.setValue("timeline", {
            startDate: new Date().toISOString().split('T')[0],
            expectedEndDate: new Date(Date.now() + estimatedWeeks * 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            flexibleScheduling: true,
            paceSettings: {
              recommendedPace: "moderate",
              allowSelfPaced: true,
              enforceSequencing: false,
              adaptivePacing: true
            },
            milestones: generatedPath.pathData.sequence
              .filter((comp: any) => comp.requiredForCompletion)
              .map((comp: any, index: number) => ({
                id: `milestone-${index + 1}`,
                title: `Complete ${comp.componentTitle}`,
                description: `Milestone for completing ${comp.type}`,
                targetDate: new Date(Date.now() + (index + 1) * estimatedWeeks * 7 * 24 * 60 * 60 * 1000 / generatedPath.pathData.sequence.filter((c: any) => c.requiredForCompletion).length).toISOString().split('T')[0],
                isRequired: true
              }))
          });
        }
        
        // Extract and set skills from AI-generated components
        const extractedSkills = generatedPath.pathData?.sequence
          ?.flatMap((comp: any) => comp.skills || [])
          .filter((skill: string, index: number, arr: string[]) => arr.indexOf(skill) === index) // Remove duplicates
          .slice(0, 8) || []; // Limit to 8 skills
        
        if (extractedSkills.length > 0) {
          form.setValue("targetSkills", extractedSkills);
        }
        
        // Set AI insights and additional metadata
        if (generatedPath.aiInsights) {
          form.setValue("aiInsights", generatedPath.aiInsights);
        }
        
        // Set enhanced learning path metadata
        form.setValue("prerequisites", {
          requiredSkills: [],
          minimumExperience: "none",
          prerequisiteCourses: [],
          certificationsRequired: []
        });
        
        form.setValue("completionCriteria", {
          minimumScore: 75,
          mandatoryComponents: generatedPath.pathData?.sequence
            ?.filter((comp: any) => comp.requiredForCompletion)
            .map((comp: any) => comp.componentId.toString()) || [],
          timeLimit: Math.ceil(generatedPath.pathData?.totalDuration / 60) || 30 // Convert to days
        });
        
        form.setValue("adaptiveSettings", {
          enableAdaptiveLearning: true,
          adjustBasedOnPerformance: true,
          personalizeContent: true,
          trackEngagementPatterns: true
        });
        
        // Switch to skills tab to continue customization
        setActiveTab("skills");
        
        toast({
          title: "AI Learning Path Generated!",
          description: "Your personalized learning path has been created. Review and customize as needed.",
        });
      }
    },
    onError: (error: any) => {
      console.error("AI Generation Error:", error);
      toast({
        title: "AI Generation Failed",
        description: "Could not generate AI learning path. Please create manually.",
        variant: "destructive",
      });
    },
  });

  const handleAIGeneration = async () => {
    setIsGeneratingAI(true);
    try {
      await generateAIPathMutation.mutateAsync();
    } catch (error) {
      console.error("AI Generation failed:", error);
    } finally {
      setIsGeneratingAI(false);
    }
  };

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
          
          {/* AI Generation Toggle */}
          <div className="flex items-center gap-4">
            <div className="flex items-center space-x-2">
              <Switch
                id="ai-mode"
                checked={useAIGeneration}
                onCheckedChange={setUseAIGeneration}
                disabled={isGeneratingAI}
              />
              <label
                htmlFor="ai-mode"
                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 flex items-center gap-2"
              >
                <Sparkles className="h-4 w-4 text-purple-500" />
                AI-Powered Generation
              </label>
            </div>
            
            {useAIGeneration && (
              <Button
                type="button"
                onClick={handleAIGeneration}
                disabled={isGeneratingAI}
                className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
              >
                {isGeneratingAI ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Brain className="h-4 w-4 mr-2" />
                    Generate AI Path
                  </>
                )}
              </Button>
            )}
          </div>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-6">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="basic">Basic Info</TabsTrigger>
                <TabsTrigger value="skills">Skills</TabsTrigger>
                <TabsTrigger value="timeline">Timeline</TabsTrigger>
                <TabsTrigger value="components">Components</TabsTrigger>
              </TabsList>

              <TabsContent value="basic">
                <Card>
                  <CardHeader>
                    <CardTitle>Basic Information</CardTitle>
                    {aiGeneratedData && (
                      <Alert className="bg-gradient-to-r from-purple-50 to-pink-50 border-purple-200">
                        <Brain className="h-4 w-4" />
                        <AlertDescription>
                          This learning path was generated using AI based on your profile, assessments, and goals. 
                          You can customize any part as needed.
                        </AlertDescription>
                      </Alert>
                    )}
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
                        Next: Timeline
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
                      estimatedDuration={0}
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
                      phases={[]}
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