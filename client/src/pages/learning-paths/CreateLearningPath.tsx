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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";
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
        timeLimit: 30 // default 30 days
      }
    }
  });

  const { data: skills } = useQuery({
    queryKey: ["/api/skills"],
  });

  const { data: courses } = useQuery({
    queryKey: ["/api/courses"],
  });

  const { data: webinars } = useQuery({
    queryKey: ["/api/webinars"],
  });

  const { data: assessments } = useQuery({
    queryKey: ["/api/assessments"],
  });

  const { data: coachCohorts } = useQuery({
    queryKey: ["/api/coach-cohorts"],
  });

  async function onSubmit(data: FormData) {
    try {
      await apiRequest("/api/learning-paths", {
        method: "POST",
        body: JSON.stringify(data)
      });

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
    <div className="container mx-auto py-8">
      <h1 className="text-2xl font-bold mb-6">Create Learning Path</h1>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          <Tabs defaultValue="basic" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="basic">Basic Information</TabsTrigger>
              <TabsTrigger value="components">Components</TabsTrigger>
              <TabsTrigger value="criteria">Completion Criteria</TabsTrigger>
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
                    name="targetAudience"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Target Audience</FormLabel>
                        <FormControl>
                          <Input {...field} />
                        </FormControl>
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
                        <Select onValueChange={(value) => field.onChange(parseInt(value))} value={field.value?.toString()}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select main skill" />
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
                        <FormMessage />
                      </FormItem>
                    )}
                  />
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
                    courses={courses || []}
                    webinars={webinars || []}
                    assessments={assessments || []}
                    coachCohorts={coachCohorts || []}
                  />
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="criteria">
              <Card>
                <CardHeader>
                  <CardTitle>Completion Criteria</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="completionCriteria.minimumScore"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Minimum Score (%)</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            min="0" 
                            max="100"
                            {...field} 
                            onChange={e => field.onChange(parseInt(e.target.value))} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="completionCriteria.timeLimit"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Time Limit (days)</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            min="0"
                            {...field} 
                            onChange={e => field.onChange(parseInt(e.target.value))} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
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
  );
}