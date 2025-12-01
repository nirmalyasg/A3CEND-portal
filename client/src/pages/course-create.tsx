import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { MultiSelect, Option } from "@/components/ui/multi-select";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { Loader2, ArrowLeft, CheckCircle, Video, FileText, Youtube, Presentation, Music, Link as LinkIcon, Table, BookOpen, Image } from "lucide-react";
import { insertCourseSchema, Course } from "@shared/schema";
import { z } from "zod";
import { apiRequest } from "@/lib/queryClient";

// Define course format and difficulty options
const COURSE_FORMATS = [
  "self-paced",
  "instructor-led",
  "blended",
  "workshop",
  "webinar",
] as const;
const DIFFICULTY_LEVELS = [
  "beginner",
  "intermediate",
  "advanced",
  "expert",
] as const;
const CONTENT_TYPES = [
  { value: "course", label: "Course", description: "Full learning course with modules" },
  { value: "video", label: "Video", description: "Video content (uploaded or embedded)" },
  { value: "youtube", label: "YouTube", description: "YouTube video link" },
  { value: "document", label: "Document", description: "Text-based document or article" },
  { value: "pdf", label: "PDF", description: "PDF document or file" },
  { value: "presentation", label: "Presentation", description: "Slides or presentation" },
  { value: "audio", label: "Audio", description: "Audio recording or podcast" },
  { value: "link", label: "External Link", description: "Link to external resource" },
  { value: "spreadsheet", label: "Spreadsheet", description: "Excel or spreadsheet data" },
] as const;

// Default form values
const defaultValues = {
  title: "",
  description: "",
  skillIds: [],
  format: "self-paced" as const,
  contentType: "course" as const,
  thumbnailUrl: "",
  videoUrl: "",
  difficulty: "beginner" as const,
  category: "General",
  isActive: true,
  estimatedDuration: 60, // Default 60 minutes
  prerequisites: {
    requiredSkills: [],
    requiredCourses: [],
    recommendedSkills: [],
  },
  learningObjectives: [] as string[],
};

// Course creation/edit form component
export default function CourseCreatePage(props: any) {
  const navigate = useNavigate();
  // Get course ID from either URL params or props (for route with params)
  const urlParams = useParams();
  const paramId = props?.params?.id || urlParams?.id;
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("basic");
  const isEditMode = !!paramId;

  // Ensure we have a valid ID for API calls
  const id = paramId;

  // Create a schema for course creation/editing with validation
  const courseCreateSchema = insertCourseSchema.extend({
    skillIds: z.array(z.number()).optional().default([]),
    format: z.enum(COURSE_FORMATS),
    difficulty: z.enum(DIFFICULTY_LEVELS),
    category: z.string().min(1, "Category is required"),
  });

  // Form with validation
  const form = useForm<z.infer<typeof courseCreateSchema>>({
    resolver: zodResolver(courseCreateSchema),
    defaultValues,
  });

  // Fetch course data if in edit mode
  const { data: courseData, isLoading: isLoadingCourse } = useQuery<
    { success: boolean; data: Course } | Course
  >({
    queryKey: ["/api/courses", id],
    enabled: isEditMode, // Only fetch if we're in edit mode
    staleTime: 0, // Disable caching for this query to ensure we always get fresh data
    retry: 3, // Try up to 3 times in case of failure
    // Custom fetcher to handle the direct API call
    queryFn: async () => {
      try {
        console.log(`Direct API call to get course with ID: ${id}`);
        const response = await fetch(`/api/courses/${id}`, {
          credentials: "include",
        });
        if (!response.ok) {
          throw new Error(
            `Failed to fetch course: ${response.status} ${response.statusText}`,
          );
        }
        const data = await response.json();
        console.log(`API response for course ${id}:`, data);
        return data;
      } catch (error) {
        console.error(`Error fetching course ${id}:`, error);
        throw error;
      }
    },
  });

  // Log the query parameters and response
  console.log("Course edit query:", {
    isEditMode,
    id,
    courseDataReceived: !!courseData,
    courseDataType: courseData ? typeof courseData : "undefined",
    courseDataDetails: courseData
      ? JSON.stringify(courseData).substring(0, 200) + "..."
      : "undefined",
  });

  // Set form values when course data is loaded (edit mode)
  useEffect(() => {
    if (isEditMode && courseData) {
      try {
        // Handle response data with proper typing
        let course: Course | null = null;

        if (typeof courseData === "object") {
          if (
            "success" in courseData &&
            courseData.success === true &&
            "data" in courseData
          ) {
            // Format: {success: true, data: {...}}
            course = courseData.data;
          } else if ("id" in courseData && "title" in courseData) {
            // Format: Direct course object (legacy format)
            course = courseData as unknown as Course;
          }
        }

        console.log(
          "Course data format detected:",
          course ? "Valid course data found" : "No valid course data found",
        );
        console.log(
          "Raw course data for debugging:",
          JSON.stringify(courseData, null, 2),
        );

        if (course && course.id) {
          console.log("Filling form with course data:", course.title);

          // Reset the form with the course data
          form.reset({
            title: course.title || "",
            description: course.description || "",
            learningObjectives: course.learningObjectives || [],
            skillIds: course.skillIds || [],
            format: (course.format as any) || "self-paced",
            contentType: (course.contentType as any) || "course",
            thumbnailUrl: course.thumbnailUrl || "",
            videoUrl: course.videoUrl || "",
            difficulty: (course.difficulty as any) || "beginner",
            category: course.category || "General",
            isActive: course.isActive ?? true,
            estimatedDuration: course.estimatedDuration || 60,
            prerequisites: course.prerequisites || {
              requiredSkills: [],
              requiredCourses: [],
              recommendedSkills: [],
            },
          });

          // Force a form validation after loading the data
          setTimeout(() => {
            form.trigger();
          }, 100);
        } else {
          console.error(
            "Could not find valid course data in API response:",
            courseData,
          );
        }
      } catch (error) {
        console.error("Error processing course data:", error);
      }
    }
  }, [courseData, form, isEditMode, id]);

  // Fetch all skills for selection
  const { data: skills = [], isLoading: isLoadingSkills } = useQuery({
    queryKey: ["/api/skills"],
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Course creation mutation
  const createCourse = useMutation({
    mutationFn: async (data: z.infer<typeof courseCreateSchema>) => {
      // return await apiRequest("POST", "/api/courses", data);
return await apiRequest("/api/courses", {
        method: "POST",
        body: JSON.stringify(data),
      });
    },
    onSuccess: (data: any) => {
      toast({
        title: "Course created",
        description: "Your course has been created successfully.",
        variant: "default",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/courses"] });

      // Navigate to course details if we got a course ID back
      if (data && data.data && data.data.id) {
        navigate(`/courses/${data.data.id}`);
      } else {
        // Otherwise navigate back to courses page
        navigate("/courses");
      }
    },
    onError: (error: Error) => {
      console.error("Error creating course:", error);
      toast({
        title: "Error",
        description: `Failed to create course: ${error.message}`,
        variant: "destructive",
      });
    },
  });

  // Course update mutation
  const updateCourse = useMutation({
    mutationFn: async (data: z.infer<typeof courseCreateSchema>) => {
      console.log(`Updating course ID ${id} with data:`, data);

      // First make sure skill IDs are processed correctly
      const processedData = {
        ...data,
        skillIds:
          data.skillIds?.map((id) =>
            typeof id === "string" ? parseInt(id, 10) : id,
          ) || [],
      };

      console.log(`Processed skills for update:`, processedData.skillIds);

      return await apiRequest(`/api/courses/${id}`, {
        method: "PATCH",
        body: JSON.stringify(processedData),
      });
    },
    onSuccess: (responseData) => {
      console.log("Update successful, response data:", responseData);

      // Check that the response includes updated skills
      const updatedSkills = responseData?.data?.skillIds || [];
      console.log("Returned skillIds in response:", updatedSkills);

      toast({
        title: "Course updated",
        description: "Your course has been updated successfully.",
        variant: "default",
      });

      // Force both cache updates and refetches
      queryClient.invalidateQueries({ queryKey: ["/api/courses"] });
      queryClient.refetchQueries({ queryKey: ["/api/courses"] });

      queryClient.invalidateQueries({ queryKey: ["/api/courses", id] });
      queryClient.refetchQueries({ queryKey: ["/api/courses", id] });

      // Also update the cache directly with the response data if available
      if (responseData?.data) {
        queryClient.setQueryData(["/api/courses", id], responseData);
      }

      // Navigate back to course details
      navigate(`/courses/${id}`);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: `Failed to update course: ${error.message}`,
        variant: "destructive",
      });
    },
  });

  // Handle form submission
  const onSubmit = async (data: z.infer<typeof courseCreateSchema>) => {
    // Process skill IDs to ensure they're numbers
    console.log("Form submission data:", data);

    // Check if we're on the prerequisites tab and skills are expected but none are selected
    if (
      activeTab === "prerequisites" &&
      (!data.skillIds || data.skillIds.length === 0)
    ) {
      // Show a confirmation dialog before proceeding without skills
      if (
        !window.confirm(
          "No skills are selected for this course. Do you want to continue without adding skills?",
        )
      ) {
        console.log("Form submission canceled - no skills selected");
        // Focus the skills section
        document
          .querySelector('[name="skillIds"]')
          ?.scrollIntoView({ behavior: "smooth", block: "center" });
        return; // Cancel form submission
      }
    }

    const processedData = {
      ...data,
      skillIds:
        data.skillIds?.map((id) =>
          typeof id === "string" ? parseInt(id, 10) : id,
        ) || [],
      // Convert any string array items to the proper format
      learningObjectives: data.learningObjectives || [],
    };

    console.log("Processed submission data:", processedData);
    console.log("Skills being submitted:", processedData.skillIds);

    // Check if skillIds is an array and not empty (when skills were selected)
    if (!Array.isArray(processedData.skillIds)) {
      console.warn("skillIds is not an array, converting to empty array");
      processedData.skillIds = [];
    }

    // Always show a loading toast to indicate the submission is in progress
    toast({
      title: isEditMode ? "Updating course" : "Creating course",
      description: "Processing skills and saving changes...",
      variant: "default",
    });

    if (isEditMode) {
      updateCourse.mutate(processedData);
    } else {
      createCourse.mutate(processedData);
    }
  };

  // Convert skills data to options format for MultiSelect
  const skillOptions: { label: string; value: string }[] = Array.isArray(skills)
    ? skills.map((skill: any) => ({
        label: skill.name,
        value: skill.id.toString(),
      }))
    : [];

  return (
    <ModernDashboardLayout>
      <div className="container p-6 max-w-5xl">
        <div className="flex items-center mb-6">
          <Button
            variant="ghost"
            className="mr-4"
            onClick={() => navigate("/courses")}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Content Library
          </Button>
          <div>
            <h1 className="text-3xl font-bold">
              {isEditMode ? "Edit Content" : "Add New Content"}
            </h1>
            <p className="text-muted-foreground">
              {isEditMode
                ? "Update the content details below"
                : "Fill in the details to add new learning content to the library"}
            </p>
          </div>
        </div>

        <Form {...form}>
          <form
            // Use a custom onSubmit handler to prevent automatic form submission
            onSubmit={(e) => {
              // Always prevent default browser submission
              e.preventDefault();
              e.stopPropagation();

              // Only process form submission when we explicitly call it
              // or when Submit button is clicked on the final tab
              if (activeTab === "prerequisites") {
                console.log(
                  "Form submission from Prerequisites tab, proceeding with submit",
                );
                form.handleSubmit(onSubmit)(e);
              } else {
                console.log(
                  "Form submission attempt from non-final tab, preventing submission",
                );
              }
            }}
            className="space-y-6"
          >
            {/* Tabs for organizing form fields with type="button" to prevent form submission */}
            <Tabs
              value={activeTab}
              onValueChange={(value) => {
                console.log(`Tab changing from ${activeTab} to ${value}`);
                setActiveTab(value);
              }}
              className="w-full"
            >
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger type="button" value="basic">
                  Basic Information
                </TabsTrigger>
                <TabsTrigger type="button" value="details">
                  Course Details
                </TabsTrigger>
                <TabsTrigger type="button" value="prerequisites">
                  Prerequisites & Skills
                </TabsTrigger>
              </TabsList>

              {/* Basic Information Tab */}
              <TabsContent value="basic" className="pt-4">
                <Card>
                  <CardHeader>
                    <CardTitle>Basic Course Information</CardTitle>
                    <CardDescription>
                      Enter the core details about your course
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <FormField
                      control={form.control}
                      name="title"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Course Title*</FormLabel>
                          <FormControl>
                            <Input
                              {...field}
                              placeholder="e.g., Introduction to Leadership"
                            />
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
                          <FormLabel>Description*</FormLabel>
                          <FormControl>
                            <Textarea
                              {...field}
                              placeholder="Provide a detailed description of the course..."
                              className="min-h-32"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="category"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Category*</FormLabel>
                            <FormControl>
                              <Input
                                {...field}
                                placeholder="e.g., Leadership, Technical, Soft Skills"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="estimatedDuration"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Estimated Duration (minutes)*</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                {...field}
                                onChange={(e) =>
                                  field.onChange(parseInt(e.target.value) || 0)
                                }
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Course Details Tab */}
              <TabsContent value="details" className="pt-4">
                <Card>
                  <CardHeader>
                    <CardTitle>Course Details</CardTitle>
                    <CardDescription>
                      Define how the course will be delivered and its difficulty
                      level
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <FormField
                      control={form.control}
                      name="contentType"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Content Type*</FormLabel>
                          <Select
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select content type" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {CONTENT_TYPES.map((type) => (
                                <SelectItem key={type.value} value={type.value}>
                                  <div className="flex items-center gap-2">
                                    {type.value === "course" && <BookOpen className="h-4 w-4" />}
                                    {type.value === "video" && <Video className="h-4 w-4 text-blue-500" />}
                                    {type.value === "youtube" && <Youtube className="h-4 w-4 text-red-500" />}
                                    {type.value === "document" && <FileText className="h-4 w-4 text-orange-500" />}
                                    {type.value === "pdf" && <FileText className="h-4 w-4 text-orange-500" />}
                                    {type.value === "presentation" && <Presentation className="h-4 w-4 text-purple-500" />}
                                    {type.value === "audio" && <Music className="h-4 w-4 text-green-500" />}
                                    {type.value === "link" && <LinkIcon className="h-4 w-4 text-cyan-500" />}
                                    {type.value === "spreadsheet" && <Table className="h-4 w-4 text-emerald-500" />}
                                    <span>{type.label}</span>
                                  </div>
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormDescription>
                            {CONTENT_TYPES.find(t => t.value === field.value)?.description}
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {(form.watch("contentType") === "video" || form.watch("contentType") === "youtube" || form.watch("contentType") === "link") && (
                      <FormField
                        control={form.control}
                        name="videoUrl"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>
                              {form.watch("contentType") === "youtube" ? "YouTube URL" : 
                               form.watch("contentType") === "link" ? "External URL" : "Video URL"}
                            </FormLabel>
                            <FormControl>
                              <Input
                                {...field}
                                value={field.value || ""}
                                placeholder={
                                  form.watch("contentType") === "youtube" 
                                    ? "https://www.youtube.com/watch?v=..." 
                                    : form.watch("contentType") === "link"
                                    ? "https://example.com/resource"
                                    : "https://example.com/video.mp4"
                                }
                              />
                            </FormControl>
                            <FormDescription>
                              {form.watch("contentType") === "youtube" 
                                ? "Paste the full YouTube video URL"
                                : form.watch("contentType") === "link"
                                ? "Enter the URL to the external resource"
                                : "Enter the direct video URL or embed link"}
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    )}

                    <FormField
                      control={form.control}
                      name="thumbnailUrl"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Thumbnail URL (Optional)</FormLabel>
                          <FormControl>
                            <div className="flex gap-2">
                              <Input
                                {...field}
                                value={field.value || ""}
                                placeholder="https://example.com/thumbnail.jpg"
                              />
                              <div className="flex items-center justify-center w-16 h-10 bg-muted rounded border">
                                {field.value ? (
                                  <img 
                                    src={field.value} 
                                    alt="Thumbnail preview" 
                                    className="w-full h-full object-cover rounded"
                                    onError={(e) => {
                                      (e.target as HTMLImageElement).style.display = 'none';
                                    }}
                                  />
                                ) : (
                                  <Image className="h-4 w-4 text-muted-foreground" />
                                )}
                              </div>
                            </div>
                          </FormControl>
                          <FormDescription>
                            Add a custom thumbnail image URL for this content
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="format"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Delivery Format*</FormLabel>
                            <Select
                              onValueChange={field.onChange}
                              defaultValue={field.value}
                            >
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select a format" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {COURSE_FORMATS.map((format) => (
                                  <SelectItem key={format} value={format}>
                                    {format.charAt(0).toUpperCase() +
                                      format.slice(1).replace(/-/g, " ")}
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
                            <FormLabel>Difficulty Level*</FormLabel>
                            <Select
                              onValueChange={field.onChange}
                              defaultValue={field.value}
                            >
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select difficulty" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {DIFFICULTY_LEVELS.map((level) => (
                                  <SelectItem key={level} value={level}>
                                    {level.charAt(0).toUpperCase() +
                                      level.slice(1)}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <FormField
                      control={form.control}
                      name="learningObjectives"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Learning Objectives</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="Enter learning objectives, each on a new line"
                              className="min-h-24"
                              {...field}
                              value={field.value?.join("\n") || ""}
                              onChange={(e) => {
                                const value = e.target.value;
                                const objectives = value
                                  .split("\n")
                                  .filter((obj) => obj.trim() !== "");
                                field.onChange(objectives);
                              }}
                            />
                          </FormControl>
                          <FormDescription>
                            Enter each learning objective on a new line
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Prerequisites Tab */}
              <TabsContent value="prerequisites" className="pt-4">
                <Card>
                  <CardHeader>
                    <CardTitle>Skills & Prerequisites</CardTitle>
                    <CardDescription>
                      Associate skills with the course and define prerequisites
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <FormField
                      control={form.control}
                      name="skillIds"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Skills Covered</FormLabel>
                          {isLoadingSkills ? (
                            <div className="flex items-center space-x-2 py-2">
                              <Loader2 className="h-4 w-4 animate-spin" />
                              <span className="text-sm text-muted-foreground">
                                Loading skills...
                              </span>
                            </div>
                          ) : (
                            <>
                              <div className="border rounded-md p-3">
                                <div className="mb-3">
                                  <p className="text-sm font-medium mb-2">
                                    Available Skills:
                                  </p>
                                  <div className="flex flex-wrap gap-2">
                                    {Array.isArray(skills) &&
                                      skills
                                        .filter(
                                          (skill) =>
                                            !field.value.includes(skill.id),
                                        )
                                        .map((skill) => (
                                          <button
                                            type="button"
                                            key={skill.id}
                                            className="px-3 py-1 bg-secondary hover:bg-secondary/80 rounded-md text-sm text-white"
                                            onClick={(e) => {
                                              // Prevent event propagation and default behavior
                                              e.preventDefault();
                                              e.stopPropagation();

                                              // Add skill to selected skills
                                              console.log(
                                                "Adding skill ID:",
                                                skill.id,
                                              );
                                              field.onChange([
                                                ...field.value,
                                                skill.id,
                                              ]);
                                            }}
                                          >
                                            {skill.name} +
                                          </button>
                                        ))}
                                    {Array.isArray(skills) &&
                                      skills.filter(
                                        (skill) =>
                                          !field.value.includes(skill.id),
                                      ).length === 0 && (
                                        <p className="text-sm text-muted-foreground italic">
                                          No more skills available
                                        </p>
                                      )}
                                  </div>
                                </div>

                                <div>
                                  <p className="text-sm font-medium mb-2">
                                    Selected Skills:
                                  </p>
                                  {field.value && field.value.length > 0 ? (
                                    <div className="flex flex-wrap gap-2">
                                      {field.value.map((skillId) => {
                                        const skill =
                                          Array.isArray(skills) &&
                                          skills.find((s) => s.id === skillId);
                                        return skill ? (
                                          <button
                                            type="button"
                                            key={skillId}
                                            className="px-3 py-1 bg-primary text-primary-foreground hover:bg-primary/80 rounded-md text-sm flex items-center"
                                            onClick={(e) => {
                                              // Prevent event propagation and default behavior
                                              e.preventDefault();
                                              e.stopPropagation();

                                              // Remove skill from selected skills
                                              console.log(
                                                "Removing skill ID:",
                                                skillId,
                                              );
                                              field.onChange(
                                                field.value.filter(
                                                  (id) => id !== skillId,
                                                ),
                                              );
                                            }}
                                          >
                                            {skill.name}
                                            <svg
                                              xmlns="http://www.w3.org/2000/svg"
                                              viewBox="0 0 24 24"
                                              fill="none"
                                              stroke="currentColor"
                                              strokeWidth="2"
                                              strokeLinecap="round"
                                              strokeLinejoin="round"
                                              className="h-3 w-3 ml-1"
                                            >
                                              <path d="M18 6 6 18"></path>
                                              <path d="m6 6 12 12"></path>
                                            </svg>
                                          </button>
                                        ) : (
                                          <button
                                            type="button"
                                            key={skillId}
                                            className="px-3 py-1 bg-muted text-muted-foreground rounded-md text-sm opacity-50"
                                            disabled
                                          >
                                            ID: {skillId} (loading...)
                                          </button>
                                        );
                                      })}
                                    </div>
                                  ) : (
                                    <p className="text-sm text-muted-foreground italic">
                                      No skills selected
                                    </p>
                                  )}
                                </div>
                              </div>
                              <FormDescription>
                                Select skills that learners will acquire or
                                improve by taking this course
                              </FormDescription>
                            </>
                          )}
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>

            <div className="flex justify-between pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate("/courses")}
              >
                Cancel
              </Button>

              <div className="flex gap-2">
                {activeTab !== "basic" && (
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={(e) => {
                      // Prevent any form submission event
                      e.preventDefault();
                      e.stopPropagation();

                      const currentIndex = [
                        "basic",
                        "details",
                        "prerequisites",
                      ].indexOf(activeTab);
                      if (currentIndex > 0) {
                        console.log(
                          "Moving to previous tab:",
                          ["basic", "details", "prerequisites"][
                            currentIndex - 1
                          ],
                        );
                        setActiveTab(
                          ["basic", "details", "prerequisites"][
                            currentIndex - 1
                          ],
                        );
                      }
                    }}
                  >
                    Previous
                  </Button>
                )}

                {activeTab !== "prerequisites" ? (
                  <Button
                    type="button"
                    onClick={(e) => {
                      // Prevent any form submission event
                      e.preventDefault();
                      e.stopPropagation();

                      const currentIndex = [
                        "basic",
                        "details",
                        "prerequisites",
                      ].indexOf(activeTab);
                      if (currentIndex < 2) {
                        console.log(
                          "Moving to next tab:",
                          ["basic", "details", "prerequisites"][
                            currentIndex + 1
                          ],
                        );
                        setActiveTab(
                          ["basic", "details", "prerequisites"][
                            currentIndex + 1
                          ],
                        );
                      }
                    }}
                  >
                    Next
                  </Button>
                ) : (
                  <Button
                    type="submit"
                    disabled={
                      isEditMode
                        ? updateCourse.isPending
                        : createCourse.isPending
                    }
                  >
                    {isEditMode ? (
                      updateCourse.isPending ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Updating...
                        </>
                      ) : (
                        <>
                          <CheckCircle className="mr-2 h-4 w-4" />
                          Update Content
                        </>
                      )
                    ) : createCourse.isPending ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Creating...
                      </>
                    ) : (
                      <>
                        <CheckCircle className="mr-2 h-4 w-4" />
                        Add Content
                      </>
                    )}
                  </Button>
                )}
              </div>
            </div>
          </form>
        </Form>
      </div>
    </ModernDashboardLayout>
  );
}
