import { useState } from "react";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { useQuery, useMutation } from "@tanstack/react-query";
import { ElearningCourse, insertElearningCourseSchema } from "@shared/schema";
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
import { Loader2, Plus, BookOpen, FileQuestion, Upload } from "lucide-react";
import { format } from "date-fns";
import { z } from "zod";

const COURSE_FORMATS = ["scorm", "html5"] as const;

const ElearningPage = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState(""); // Added state for title
  const [uploading, setUploading] = useState(false); // Added state for uploading

  // Query for e-learning courses
  const { data: courses, isLoading } = useQuery<ElearningCourse[]>({
    queryKey: ["/api/elearning-courses"],
    enabled: !!user,
  });

  const form = useForm({
    resolver: zodResolver(insertElearningCourseSchema),
    defaultValues: {
      title: "",
      description: "",
      format: "scorm",
      version: "",
      packageUrl: "",
      launchUrl: "",
      skillIds: [],
      metadata: {
        duration: 0,
        objectives: [],
        prerequisites: [],
        technicalRequirements: [],
        author: "",
        organization: "",
        publishedDate: new Date().toISOString(),
      },
      tracking: {
        completion: {
          type: "percentage",
          requiredScore: 80,
        },
        allowSkip: false,
        bookmarking: true,
      },
      isActive: true,
    },
  });

  const uploadFile = async (file: File) => {
    try {
      setUploading(true);

      if (!title.trim()) {
        toast({
          title: "Title required",
          description: "Please enter a course title before uploading",
          variant: "destructive",
        });
        return;
      }

      // Step 1: Get signed URL for upload
      const queryParams = new URLSearchParams({
        filename: file.name,
        courseTitle: title
      }).toString();

      const urlResponse = await fetch(`/api/elearning/upload-url?${queryParams}`);
      if (!urlResponse.ok) {
        throw new Error("Failed to get upload URL");
      }

      const { uploadUrl, key, packageUrl, launchUrl } = await urlResponse.json();

      // Step 2: Upload file to S3
      const uploadResponse = await fetch(uploadUrl, {
        method: "PUT",
        body: file,
        headers: {
          "Content-Type": "application/zip",
        },
      });

      if (!uploadResponse.ok) {
        throw new Error("Failed to upload file to S3");
      }

      // Step 3: Extract the package
      const extractResponse = await fetch(`/api/elearning/extract?key=${encodeURIComponent(key)}`);
      if (!extractResponse.ok) {
        throw new Error("Failed to extract package");
      }

      const { success, error } = await extractResponse.json();
      if (!success) {
        throw new Error(error || "Failed to extract package");
      }

      // Update form with URLs
      form.setValue("packageUrl", packageUrl);
      form.setValue("launchUrl", launchUrl);


      toast({
        title: "Upload successful",
        description: "File uploaded and extracted successfully. Package URL: " + packageUrl + "\nLaunch URL: " + launchUrl,
      });

      // For debugging
      console.log("Package URL:", packageUrl);
      console.log("Launch URL:", launchUrl);

    } catch (error) {
      console.error("Upload error:", error);
      toast({
        title: "Upload failed",
        description: error instanceof Error ? error.message : "Failed to upload or extract package",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  const createMutation = useMutation({
    mutationFn: async (data: z.infer<typeof insertElearningCourseSchema>) => {
      const response = await apiRequest("POST", "/api/elearning-courses", data);
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to create course");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/elearning-courses"] });
      setOpen(false);
      form.reset();
      toast({ title: "E-learning course created successfully" });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to create course",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: z.infer<typeof insertElearningCourseSchema>) => {
    createMutation.mutate(data);
  };

  return (
    <DashboardLayout>
      <div className="p-6">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold">E-Learning Courses</h1>
            <p className="text-muted-foreground">
              Manage SCORM and HTML5 e-learning content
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
                  <DialogTitle>Create New E-Learning Course</DialogTitle>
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
                            <Input {...field} onChange={(e) => setTitle(e.target.value)}/> {/* Added onChange */}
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
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select format" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {COURSE_FORMATS.map((format) => (
                                <SelectItem key={format} value={format}>
                                  {format.toUpperCase()}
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
                      name="version"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Version</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="e.g., SCORM 1.2 or HTML5 Package v1.0" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Replaced with new upload component */}
                    <Card className="p-6">
                      <div className="space-y-4">
                        <div>
                          <label className="text-sm font-medium">Upload Course Package</label>
                          <div className="flex items-center gap-2 mt-1">
                            <Input
                              type="file"
                              accept=".zip"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  uploadFile(file);
                                }
                              }}
                              disabled={uploading || !title.trim()}
                            />
                            {uploading && <Loader2 className="h-4 w-4 animate-spin" />}
                          </div>
                          <p className="text-xs text-muted-foreground mt-1">
                            {!title.trim()
                              ? "Please enter a course title before uploading"
                              : "Upload your SCORM or HTML5 package (.zip file)"}
                          </p>
                        </div>
                      </div>
                    </Card>


                    <FormField
                      control={form.control}
                      name="packageUrl"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Package URL</FormLabel>
                          <FormControl>
                            <Input {...field} readOnly />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="launchUrl"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Launch URL</FormLabel>
                          <FormControl>
                            <Input {...field} readOnly />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <Button type="submit" disabled={createMutation.isPending || uploading}>
                      {(createMutation.isPending || uploading) && (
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
            <p className="text-muted-foreground">No e-learning courses available</p>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {courses.map((course) => (
              <Card key={course.id} className="flex flex-col">
                <CardHeader>
                  <CardTitle>{course.title}</CardTitle>
                  <CardDescription>{course.description}</CardDescription>
                </CardHeader>
                <CardContent className="flex-1">
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 text-sm">
                      <BookOpen className="h-4 w-4" />
                      Format: {course.format.toUpperCase()}
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <FileQuestion className="h-4 w-4" />
                      Version: {course.version}
                    </div>
                    {course.metadata?.duration && (
                      <div className="text-sm">
                        Duration: {course.metadata.duration} minutes
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default ElearningPage;