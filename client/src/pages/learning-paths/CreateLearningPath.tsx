import { useState } from "react";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { insertLearningPathSchema } from "@shared/schema";
import type { z } from "zod";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ComponentSequenceBuilder } from "@/components/learning-paths/ComponentSequenceBuilder";

type FormData = z.infer<typeof insertLearningPathSchema>;

export function CreateLearningPath() {
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const [activeTab, setActiveTab] = useState("basic");

  const form = useForm<FormData>({
    resolver: zodResolver(insertLearningPathSchema),
    defaultValues: {
      title: "",
      description: "",
      objectives: [],
      targetAudience: "",
      status: "draft",
      components: {
        sequence: []
      },
      completionCriteria: {
        minimumScore: 70,
        mandatoryComponents: [],
        timeLimit: 30
      }
    }
  });

  const validateBasicInfo = () => {
    const basicFields = ['title', 'description', 'objectives', 'targetAudience'] as const;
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
      if (!validateBasicInfo()) {
        setActiveTab("basic");
        return;
      }

      const formData = {
        title: data.title,
        description: data.description,
        objectives: data.objectives || [],
        targetAudience: data.targetAudience,
        status: "draft" as const,
        components: {
          sequence: form.getValues("components.sequence").map(component => ({
            type: component.type,
            componentId: component.componentId,
            componentTitle: component.componentTitle,
            requiredForCompletion: component.requiredForCompletion || false,
            estimatedDuration: component.estimatedDuration || 0
          }))
        },
        completionCriteria: {
          minimumScore: 70,
          mandatoryComponents: [],
          timeLimit: 30
        }
      };

      console.log("Submitting learning path data:", formData);

      const response = await apiRequest("POST", "/api/learning-paths", formData);
      const responseData = await response.json();

      if (!response.ok) {
        throw new Error(responseData.message || 'Failed to create learning path');
      }

      console.log("Learning path created successfully:", responseData);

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
        description: error instanceof Error ? error.message : "Failed to create learning path",
        variant: "destructive"
      });
    }
  }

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

  return (
    <DashboardLayout>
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
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="basic">Basic Information</TabsTrigger>
                <TabsTrigger value="components">Learning Path Components</TabsTrigger>
              </TabsList>

              <TabsContent value="basic">
                <Card>
                  <CardHeader>
                    <CardTitle>Basic Information</CardTitle>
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
                          <Select
                            onValueChange={field.onChange}
                            value={field.value}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select target audience" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {employeeCohorts?.map((cohort: any) => (
                                <SelectItem key={cohort.id} value={cohort.name}>
                                  {cohort.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="flex justify-end">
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
                    <CardTitle>Learning Path Components</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ComponentSequenceBuilder
                      form={form}
                      courses={courses || []}
                      webinars={webinars || []}
                      assessments={assessments || []}
                      coachCohorts={coachCohorts || []}
                    />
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
    </DashboardLayout>
  );
}

export default CreateLearningPath;