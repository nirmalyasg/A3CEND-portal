import { useState } from "react";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { useQuery, useMutation } from "@tanstack/react-query";
import { LearningPath, Course, Skill, insertLearningPathSchema } from "@shared/schema";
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
import { Loader2, Plus, ChevronRight, BookOpen, Award } from "lucide-react";

const DIFFICULTY_LEVELS = [
  "Beginner",
  "Intermediate",
  "Advanced"
];

export default function LearningPathsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);

  const { data: learningPaths, isLoading } = useQuery<LearningPath[]>({
    queryKey: ["/api/learning-paths"],
  });

  const { data: courses } = useQuery<Course[]>({
    queryKey: ["/api/courses"],
  });

  const { data: skills } = useQuery<Skill[]>({
    queryKey: ["/api/skills"],
  });

  const form = useForm({
    resolver: zodResolver(insertLearningPathSchema),
    defaultValues: {
      title: "",
      description: "",
      difficulty: "Beginner",
      skillIds: [],
      prerequisites: {
        requiredSkills: [],
        requiredPaths: [],
        minimumLevel: 1
      },
      completionCriteria: {
        requiredCourses: [],
        minimumScore: 70,
        timeLimit: null
      }
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      console.log("Submitting learning path data:", data);
      const res = await apiRequest("POST", "/api/learning-paths", data);
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || "Failed to create learning path");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/learning-paths"] });
      setOpen(false);
      form.reset();
      toast({ title: "Learning path created successfully" });
    },
    onError: (error: Error) => {
      console.error("Learning path creation error:", error);
      toast({ 
        title: "Failed to create learning path", 
        description: error.message,
        variant: "destructive" 
      });
    },
  });

  const onSubmit = (data: any) => {
    console.log("Form submitted with data:", data);
    createMutation.mutate(data);
  };

  return (
    <DashboardLayout>
      <div className="p-6">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold">Learning Paths</h1>
            <p className="text-muted-foreground">Structured learning journeys for career growth</p>
          </div>
          {user?.isAdmin && (
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  Create Path
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Create Learning Path</DialogTitle>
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
                      name="difficulty"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Difficulty</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select difficulty" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {DIFFICULTY_LEVELS.map((level) => (
                                <SelectItem key={level} value={level}>
                                  {level}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <Button type="submit" disabled={createMutation.isPending}>
                      {createMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      Create Path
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
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {learningPaths?.map((path) => (
              <Card key={path.id} className="flex flex-col">
                <CardHeader>
                  <CardTitle>{path.title}</CardTitle>
                  <CardDescription>{path.description}</CardDescription>
                </CardHeader>
                <CardContent className="flex-1">
                  <div className="space-y-4">
                    <div>
                      <h4 className="text-sm font-medium flex items-center mb-2">
                        <BookOpen className="h-4 w-4 mr-2" />
                        Associated Courses
                      </h4>
                      <div className="space-y-2">
                        {path.courseIds?.map((courseId) => {
                          const course = courses?.find((c) => c.id === courseId);
                          return course ? (
                            <div key={course.id} className="flex items-center text-sm">
                              <ChevronRight className="h-3 w-3 mr-1" />
                              {course.title}
                            </div>
                          ) : null;
                        })}
                      </div>
                    </div>
                    <div>
                      <h4 className="text-sm font-medium flex items-center mb-2">
                        <Award className="h-4 w-4 mr-2" />
                        Required Skills
                      </h4>
                      <div className="space-y-2">
                        {path.skillIds?.map((skillId) => {
                          const skill = skills?.find((s) => s.id === skillId);
                          return skill ? (
                            <div key={skill.id} className="flex items-center text-sm">
                              <ChevronRight className="h-3 w-3 mr-1" />
                              {skill.name}
                            </div>
                          ) : null;
                        })}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}