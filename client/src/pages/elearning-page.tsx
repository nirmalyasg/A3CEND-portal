import { useState } from "react";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { useQuery, useMutation } from "@tanstack/react-query";
import { ElearningCourse, insertElearningCourseSchema } from "@shared/schema";
import { useAuth } from "@/hooks/use-auth";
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
import { Loader2, Plus, BookOpen, FileQuestion } from "lucide-react";

const COURSE_FORMATS = ["scorm", "html5"] as const;

const ElearningPage = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const form = useForm({
    resolver: zodResolver(insertElearningCourseSchema),
    defaultValues: {
      title: "",
      description: "",
      format: "scorm",
      version: "",
      packageUrl: "",
      launchUrl: "",
    },
  });

  const handleFileUpload = async () => {
    if (!selectedFile) return;

    try {
      setUploading(true);
      const title = form.getValues("title");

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
        filename: selectedFile.name,
        courseTitle: title
      }).toString();

      const urlResponse = await fetch(`/api/elearning/upload-url?${queryParams}`);
      if (!urlResponse.ok) {
        const errorData = await urlResponse.json();
        throw new Error(`Failed to get upload URL: ${errorData.message || urlResponse.statusText}`);
      }

      const { uploadUrl, key, packageUrl, launchUrl } = await urlResponse.json();

      // Step 2: Upload file to S3
      const uploadResponse = await fetch(uploadUrl, {
        method: "PUT",
        body: selectedFile,
        headers: {
          "Content-Type": "application/zip",
          "Content-Length": selectedFile.size.toString(),
        },
      });

      if (!uploadResponse.ok) {
        throw new Error("Failed to upload file to S3");
      }

      // Step 3: Extract the package
      const extractResponse = await fetch(`/api/elearning/extract?key=${encodeURIComponent(key)}`);
      if (!extractResponse.ok) {
        const errorData = await extractResponse.json();
        throw new Error(`Failed to extract package: ${errorData.message || extractResponse.statusText}`);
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
        description: "File uploaded and extracted successfully",
      });

      setSelectedFile(null);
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
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create New E-Learning Course</DialogTitle>
                </DialogHeader>
                <Form {...form}>
                  <form className="space-y-4">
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

                    {/* File Upload Section */}
                    <FormItem>
                      <FormLabel>Upload Course Package</FormLabel>
                      <div className="space-y-2">
                        <FormControl>
                          <Input
                            type="file"
                            accept=".zip"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                setSelectedFile(file);
                              }
                            }}
                            disabled={uploading}
                          />
                        </FormControl>
                        <div className="flex items-center gap-2">
                          <Button 
                            type="button" 
                            onClick={handleFileUpload}
                            disabled={!selectedFile || uploading || !form.getValues("title")}
                          >
                            {uploading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Upload & Extract
                          </Button>
                          {selectedFile && (
                            <p className="text-sm text-muted-foreground">
                              Selected: {selectedFile.name}
                            </p>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {!form.getValues("title")
                            ? "Please enter a course title before uploading"
                            : "Upload your SCORM or HTML5 package (.zip file)"}
                        </p>
                      </div>
                      <FormMessage />
                    </FormItem>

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

                    <Button type="button" onClick={() => setOpen(false)}>
                      Done
                    </Button>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default ElearningPage;