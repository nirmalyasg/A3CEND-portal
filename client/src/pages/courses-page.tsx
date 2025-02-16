import { useState } from "react";
import { useLocation } from "wouter";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Course, insertCourseSchema, Skill } from "@shared/schema";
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
import { Loader2, Plus, FileText, Link as LinkIcon } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";

interface LearningPathComponents {
  courses: Course[];
  assessments: any[];
  webinars: any[];
  coachingTopics: any[];
}

const COURSE_FORMATS = ["video", "text", "interactive", "mixed"] as const;
const DIFFICULTY_LEVELS = ["beginner", "intermediate", "advanced"] as const;
const CONTENT_TYPES = ["video", "document", "audio", "link"] as const;

type ContentType = typeof CONTENT_TYPES[number];

const contentSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  contentType: z.enum(CONTENT_TYPES),
  url: z.string().url("Please enter a valid URL").optional(),
  fileKey: z.string().optional(),
  isRequired: z.boolean().default(false)
});

type ContentFormData = z.infer<typeof contentSchema>;

const createCourseSchema = insertCourseSchema.extend({
  format: z.enum(COURSE_FORMATS),
  difficulty: z.enum(DIFFICULTY_LEVELS),
  content: z.array(contentSchema).optional()
});

type CourseFormData = z.infer<typeof createCourseSchema>;

export default function CoursesPage() {
  const [, navigate] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [contentItems, setContentItems] = useState<ContentFormData[]>([]);
  const [contentDialogOpen, setContentDialogOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  // For admin: fetch all courses
  const { data: allCourses, isLoading: isLoadingAllCourses } = useQuery<Course[]>({
    queryKey: ["/api/courses"],
    enabled: user?.isAdmin,
  });

  // For regular users: fetch courses from their learning paths
  const { data: learningPathComponents, isLoading: isLoadingComponents } = useQuery<LearningPathComponents>({
    queryKey: [`/api/users/${user?.id}/learning-path-components`],
    enabled: !user?.isAdmin && !!user?.id,
    onSuccess: (data) => {
      console.log("Learning path components loaded:", {
        coursesCount: data?.courses?.length,
        courses: data?.courses
      });
    },
    onError: (error) => {
      console.error("Error loading learning path components:", error);
      toast({
        title: "Error loading courses",
        description: "Failed to load your assigned courses",
        variant: "destructive",
      });
    }
  });

  // Query for skills with full framework data
  const { data: skills } = useQuery<Skill[]>({
    queryKey: ['/api/skill-framework/skills'],
  });

  // Use the appropriate courses based on user type
  const courses = user?.isAdmin ? allCourses : learningPathComponents?.courses ?? [];
  const isLoading = user?.isAdmin ? isLoadingAllCourses : isLoadingComponents;

  console.log("Current user:", user?.id, "Is admin:", user?.isAdmin);
  console.log("Courses to display:", courses);

  const skillOptions = skills?.map(skill => ({
    value: skill.id.toString(),
    label: skill.name,
  })) || [];

  const contentForm = useForm<ContentFormData>({
    resolver: zodResolver(contentSchema),
    defaultValues: {
      title: "",
      description: "",
      contentType: "link",
      url: "",
      isRequired: false
    }
  });

  const form = useForm<CourseFormData>({
    resolver: zodResolver(createCourseSchema),
    defaultValues: {
      title: "",
      description: "",
      format: "video",
      difficulty: "beginner",
      category: "",
      skillIds: [],
      prerequisites: {
        requiredSkills: [],
        requiredCourses: [],
        recommendedSkills: [],
      },
      learningObjectives: [],
      estimatedDuration: 60,
      isActive: true,
      content: []
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: CourseFormData) => {
      const courseResponse = await apiRequest("POST", "/api/courses", {
        ...data,
        content: undefined
      });

      if (!courseResponse.ok) {
        const error = await courseResponse.json();
        throw new Error(error.message || "Failed to create course");
      }

      const course = await courseResponse.json();

      if (contentItems.length > 0) {
        const contentPromises = contentItems.map((content, index) =>
          apiRequest("POST", `/api/courses/${course.id}/content`, {
            ...content,
            metadata: { order: index }
          })
        );

        await Promise.all(contentPromises);
      }

      return course;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/courses"] });
      setOpen(false);
      form.reset();
      setContentItems([]);
      toast({ title: "Course created successfully" });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to create course",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
    }
  };

  const handleContentSubmit = async (data: ContentFormData) => {
    try {
      if (data.contentType !== 'link' && selectedFile) {
        setUploading(true);
        const formData = new FormData();
        formData.append('file', selectedFile);
        formData.append('category', data.contentType);
        formData.append('title', data.title);
        formData.append('description', data.description || '');
        formData.append('isRequired', String(data.isRequired));

        const uploadResponse = await fetch(`/api/courses/${form.watch('id')}/content`, {
          method: 'POST',
          body: formData,
        });

        if (!uploadResponse.ok) {
          const errorData = await uploadResponse.json();
          throw new Error(errorData.message || 'Failed to upload file');
        }

        const responseData = await uploadResponse.json();
        if (!responseData.success) {
          throw new Error(responseData.message || 'Failed to process content');
        }

        data.fileKey = responseData.data.fileKey;
        data.url = responseData.data.url;
      }

      setContentItems([...contentItems, data]);
      setContentDialogOpen(false);
      contentForm.reset();
      setSelectedFile(null);
    } catch (error) {
      console.error('Content upload error:', error);
      toast({
        title: "Failed to add content",
        description: error instanceof Error ? error.message : "Unknown error occurred",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  const onSubmit = (data: CourseFormData) => {
    if (user?.isAdmin) {
      createMutation.mutate(data);
    }
  };

  return (
    <DashboardLayout>
      <div className="p-6">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold">Courses</h1>
            <p className="text-muted-foreground">
              {user?.isAdmin
                ? "Browse and manage available courses"
                : "Your assigned courses from learning paths"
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
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select format" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {COURSE_FORMATS.map((format) => (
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
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select difficulty" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {DIFFICULTY_LEVELS.map((level) => (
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
                              onChange={(e) => field.onChange(parseInt(e.target.value, 10))}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Content Section */}
                    <div className="space-y-4">
                      <div className="flex justify-between items-center">
                        <h3 className="text-lg font-medium">Course Content</h3>
                        <Dialog open={contentDialogOpen} onOpenChange={setContentDialogOpen}>
                          <DialogTrigger asChild>
                            <Button
                              type="button"
                              variant="outline"
                            >
                              <Plus className="mr-2 h-4 w-4" />
                              Add Content
                            </Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Add Course Content</DialogTitle>
                            </DialogHeader>
                            <Form {...contentForm}>
                              <form onSubmit={contentForm.handleSubmit(handleContentSubmit)} className="space-y-4">
                                <FormField
                                  control={contentForm.control}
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
                                  control={contentForm.control}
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
                                  control={contentForm.control}
                                  name="contentType"
                                  render={({ field }) => (
                                    <FormItem>
                                      <FormLabel>Content Type</FormLabel>
                                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                                        <FormControl>
                                          <SelectTrigger>
                                            <SelectValue placeholder="Select content type" />
                                          </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                          {CONTENT_TYPES.map((type) => (
                                            <SelectItem key={type} value={type}>
                                              {type.charAt(0).toUpperCase() + type.slice(1)}
                                            </SelectItem>
                                          ))}
                                        </SelectContent>
                                      </Select>
                                      <FormMessage />
                                    </FormItem>
                                  )}
                                />

                                {contentForm.watch("contentType") === 'link' ? (
                                  <FormField
                                    control={contentForm.control}
                                    name="url"
                                    render={({ field }) => (
                                      <FormItem>
                                        <FormLabel>URL</FormLabel>
                                        <FormControl>
                                          <Input {...field} type="url" placeholder="https://" />
                                        </FormControl>
                                        <FormMessage />
                                      </FormItem>
                                    )}
                                  />
                                ) : (
                                  <FormItem>
                                    <FormLabel>Upload File</FormLabel>
                                    <FormControl>
                                      <div className="flex items-center space-x-2">
                                        <Input
                                          type="file"
                                          onChange={handleFileChange}
                                          accept={
                                            contentForm.watch("contentType") === 'video' ? 'video/*' :
                                              contentForm.watch("contentType") === 'document' ? '.pdf,.doc,.docx' :
                                                contentForm.watch("contentType") === 'audio' ? 'audio/*' : undefined
                                          }
                                        />
                                        {uploading && <Loader2 className="h-4 w-4 animate-spin" />}
                                      </div>
                                    </FormControl>
                                    <FormMessage />
                                  </FormItem>
                                )}

                                <FormField
                                  control={contentForm.control}
                                  name="isRequired"
                                  render={({ field }) => (
                                    <FormItem className="flex items-center space-x-2">
                                      <FormControl>
                                        <input
                                          type="checkbox"
                                          checked={field.value}
                                          onChange={field.onChange}
                                          className="h-4 w-4"
                                        />
                                      </FormControl>
                                      <FormLabel className="!mt-0">Required Content</FormLabel>
                                      <FormMessage />
                                    </FormItem>
                                  )}
                                />
                                <Button type="submit" disabled={uploading}>
                                  {uploading ? (
                                    <>
                                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                      Uploading...
                                    </>
                                  ) : (
                                    'Add Content'
                                  )}
                                </Button>
                              </form>
                            </Form>
                          </DialogContent>
                        </Dialog>
                      </div>

                      {/* List of added content */}
                      <div className="space-y-2">
                        {contentItems.map((content, index) => (
                          <Card key={index}>
                            <CardHeader className="py-3">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center space-x-2">
                                  {content.contentType === "link" ? (
                                    <LinkIcon className="h-4 w-4" />
                                  ) : (
                                    <FileText className="h-4 w-4" />
                                  )}
                                  <CardTitle className="text-sm font-medium">
                                    {content.title}
                                  </CardTitle>
                                </div>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => {
                                    setContentItems(contentItems.filter((_, i) => i !== index));
                                  }}
                                >
                                  Remove
                                </Button>
                              </div>
                            </CardHeader>
                          </Card>
                        ))}
                      </div>
                    </div>

                    <Button type="submit" disabled={createMutation.isPending}>
                      {createMutation.isPending && (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      )}
                      Create Course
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
        ) : !courses || courses.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-muted-foreground">
              {user?.isAdmin
                ? "No courses have been created yet"
                : "You don't have any courses assigned in your learning paths"
              }
            </p>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {courses.map((course) => {
              // Map course skills using the framework skills data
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
                      <p><span className="font-medium">Difficulty:</span> {course.difficulty}</p>
                      <p><span className="font-medium">Format:</span> {course.format}</p>
                      <p><span className="font-medium">Duration:</span> {course.estimatedDuration} minutes</p>
                      {courseSkills && courseSkills.length > 0 && (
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