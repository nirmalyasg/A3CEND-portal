import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Course, Skill } from "@shared/schema";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MultiSelect } from "@/components/ui/multi-select";
import { Badge } from "@/components/ui/badge";
import { Loader2, Plus } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";

// Form validation schema
const createCourseSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().min(1, "Description is required"),
  category: z.string().min(1, "Category is required"),
  skillIds: z.array(z.number()).min(1, "At least one skill must be selected"),
  format: z.enum(["self-paced", "instructor-led", "hybrid"]),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]),
  estimatedDuration: z.number().min(1, "Duration must be greater than 0"),
  learningObjectives: z.array(z.string()).min(1, "At least one learning objective is required"),
  isActive: z.boolean().default(true),
});

type CourseFormData = z.infer<typeof createCourseSchema>;

export default function CoursesPage() {
  console.log("CoursesPage component mounting"); // Debug log

  useEffect(() => {
    console.log("CoursesPage mounted"); // Debug log for component lifecycle
  }, []);

  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();

  // Fetch courses based on user role
  const { data: coursesData, isLoading } = useQuery<{ success: boolean; data: Course[] }>({
    queryKey: ["/api/courses"],
    enabled: !!user,
  });

  // Fetch skills for the form
  const { data: skills } = useQuery<Skill[]>({
    queryKey: ['/api/skill-framework/skills'],
  });

  console.log("Courses data:", coursesData); // Debug log for data fetching

  const courses = coursesData?.data || [];
  const skillOptions = skills?.map(skill => ({
    value: skill.id.toString(),
    label: skill.name,
  })) || [];

  const form = useForm<CourseFormData>({
    resolver: zodResolver(createCourseSchema),
    defaultValues: {
      title: "",
      description: "",
      category: "",
      skillIds: [],
      format: "self-paced",
      difficulty: "beginner",
      estimatedDuration: 60,
      learningObjectives: [],
      isActive: true,
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: CourseFormData) => {
      // Clean and validate all strings to ensure no HTML content
      const sanitizeString = (str: string | null | undefined): string => {
        if (!str) return '';
        return str.replace(/[<>]/g, '').trim();
      };

      const courseData = {
        title: sanitizeString(data.title),
        description: sanitizeString(data.description),
        category: sanitizeString(data.category),
        skillIds: Array.isArray(data.skillIds) ? data.skillIds.map(id => Number(id)) : [],
        format: data.format || 'self-paced',
        difficulty: data.difficulty || 'beginner',
        estimatedDuration: Math.max(1, parseInt(data.estimatedDuration?.toString() || '0')),
        learningObjectives: Array.isArray(data.learningObjectives) ?
          data.learningObjectives.map(obj => sanitizeString(obj)).filter(Boolean) : [],
        chat_enabled: false,
        isActive: true
      };

      const result = await apiRequest('/api/courses', {
        method: 'POST',
        body: JSON.stringify(courseData),
        headers: {
          'Content-Type': 'application/json'
        }
      });

      if (!result.success) {
        throw new Error(result.message || 'Failed to create course');
      }

      return result.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/courses"] });
      toast({ title: "Course created successfully" });
      setOpen(false);
      form.reset();
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to create course",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const toggleChatMutation = useMutation({
    mutationFn: async ({ courseId, enabled }: { courseId: number; enabled: boolean }) => {
      const result = await apiRequest(`/api/courses/${courseId}/toggle-chat`, {
        method: 'POST',
        body: JSON.stringify({ enabled }),
        headers: {
          'Content-Type': 'application/json'
        }
      });

      if (!result.success) {
        throw new Error(result.message || 'Failed to toggle chat');
      }

      return result.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/courses"] });
      toast({ title: "Chat settings updated successfully" });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to update chat settings",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  return (
    <DashboardLayout>
      <div className="p-6">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold">Courses</h1>
            <p className="text-muted-foreground">
              {user?.isAdmin
                ? "Browse and manage available courses"
                : "Your assigned courses"
              }
            </p>
          </div>
          {user?.isAdmin && (
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  Create Course
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Create New Course</DialogTitle>
                </DialogHeader>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(data => createMutation.mutate(data))} className="space-y-4">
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
                      name="category"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Category</FormLabel>
                          <FormControl>
                            <Input {...field} />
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
                          <FormControl>
                            <MultiSelect
                              options={skillOptions}
                              selected={field.value.map(id => ({
                                value: id.toString(),
                                label: skillOptions.find(opt => opt.value === id.toString())?.label || id.toString()
                              }))}
                              onChange={selected => field.onChange(selected.map(s => parseInt(s.value)))}
                              placeholder="Select skills..."
                            />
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
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select format" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {["self-paced", "instructor-led", "hybrid"].map((format) => (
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
                      name="difficulty"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Difficulty</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select difficulty" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {["beginner", "intermediate", "advanced"].map((level) => (
                                <SelectItem key={level} value={level}>
                                  {level.charAt(0).toUpperCase() + level.slice(1)}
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
                      name="estimatedDuration"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Estimated Duration (minutes)</FormLabel>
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
                      name="learningObjectives"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Learning Objectives</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="Enter learning objectives (one per line)"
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

                    <Button type="submit" disabled={createMutation.isPending}>
                      {createMutation.isPending ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Creating...
                        </>
                      ) : (
                        'Create Course'
                      )}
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
        ) : courses.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-muted-foreground">No courses available</p>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {courses.map((course) => {
              const courseSkills = skills?.filter(skill =>
                course.skillIds?.includes(skill.id)
              ) || [];

              return (
                <Card
                  key={course.id}
                  className="cursor-pointer hover:shadow-md transition-shadow"
                  onClick={() => navigate(`/courses/${course.id}`)}
                >
                  <CardHeader>
                    <CardTitle>{course.title}</CardTitle>
                    <CardDescription>{course.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2 text-sm">
                      <p><span className="font-medium">Category:</span> {course.category}</p>
                      <p><span className="font-medium">Format:</span> {course.format}</p>
                      <p><span className="font-medium">Difficulty:</span> {course.difficulty}</p>
                      <p><span className="font-medium">Duration:</span> {course.estimatedDuration} minutes</p>
                      {courseSkills.length > 0 && (
                        <div>
                          <span className="font-medium">Skills:</span>
                          <div className="flex flex-wrap gap-1 mt-1">
                            {courseSkills.map(skill => (
                              <Badge key={skill.id} variant="secondary">
                                {skill.name}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}
                      <Button onClick={() => toggleChatMutation.mutate({courseId: course.id, enabled: !course.chat_enabled})}>
                        {course.chat_enabled ? 'Disable Chat' : 'Enable Chat'}
                      </Button>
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