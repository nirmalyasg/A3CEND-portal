import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useLocation } from "wouter";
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
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { ComponentSequenceBuilder } from "@/components/learning-paths/ComponentSequenceBuilder";

type FormData = z.infer<typeof insertLearningPathSchema>;

export function CreateLearningPath() {
  const { toast } = useToast();
  const [, navigate] = useLocation();

  const form = useForm<FormData>({
    resolver: zodResolver(insertLearningPathSchema),
    defaultValues: {
      title: "",
      description: "",
      objectives: [],
      targetAudience: "",
      difficulty: "beginner",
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

  const { data: employeeCohorts = [] } = useQuery({
    queryKey: ["/api/employee-cohorts"],
  });

  const { data: skills = [] } = useQuery({
    queryKey: ["/api/skills"],
  });

  const { data: courses = [] } = useQuery({
    queryKey: ["/api/courses"],
  });

  const { data: webinars = [] } = useQuery({
    queryKey: ["/api/webinars"],
  });

  const { data: assessments = [] } = useQuery({
    queryKey: ["/api/assessments"],
  });

  const { data: coachCohorts = [] } = useQuery({
    queryKey: ["/api/coach-cohorts"],
  });

  async function onSubmit(data: FormData) {
    try {
      const response = await apiRequest("POST", "/api/learning-paths", data);

      queryClient.invalidateQueries({ queryKey: ["/api/learning-paths"] });
      toast({
        title: "Success",
        description: "Learning path created successfully"
      });
      navigate("/learning-paths");
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to create learning path",
        variant: "destructive"
      });
    }
  }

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
                      <div className="space-y-4">
                        <RadioGroup
                          onValueChange={(value) => {
                            if (value === 'custom') {
                              field.onChange('');
                            } else {
                              const cohort = employeeCohorts?.find((c: any) => c.id.toString() === value);
                              field.onChange(cohort?.name || '');
                            }
                          }}
                          defaultValue="custom"
                        >
                          <div className="flex items-center space-x-2">
                            <RadioGroupItem value="custom" id="custom" />
                            <label htmlFor="custom">Custom Audience</label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <RadioGroupItem value="cohort" id="cohort" />
                            <label htmlFor="cohort">Employee Cohort</label>
                          </div>
                        </RadioGroup>

                        <FormControl>
                          {form.watch("targetAudience") === 'cohort' ? (
                            <Select onValueChange={(value) => field.onChange(value)}>
                              <SelectTrigger>
                                <SelectValue placeholder="Select employee cohort" />
                              </SelectTrigger>
                              <SelectContent>
                                {employeeCohorts?.map((cohort: any) => (
                                  <SelectItem key={cohort.id} value={cohort.name}>
                                    {cohort.name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          ) : (
                            <Input {...field} placeholder="Define target audience" />
                          )}
                        </FormControl>
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="difficulty"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Difficulty Level</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select difficulty" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="beginner">Beginner</SelectItem>
                          <SelectItem value="intermediate">Intermediate</SelectItem>
                          <SelectItem value="advanced">Advanced</SelectItem>
                          <SelectItem value="expert">Expert</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="skillId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Main Skill</FormLabel>
                      <Select 
                        onValueChange={(value) => field.onChange(parseInt(value))} 
                        value={field.value?.toString()}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select main skill" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {skills?.map((skill: any) => (
                            <SelectItem key={skill.id} value={skill.id.toString()}>
                              {skill.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Learning Path Components</CardTitle>
              </CardHeader>
              <CardContent>
                <ComponentSequenceBuilder
                  courses={courses}
                  webinars={webinars}
                  assessments={assessments}
                  coachCohorts={coachCohorts}
                />
              </CardContent>
            </Card>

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