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
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MultiSelect } from "@/components/ui/multi-select";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Loader2, Plus, Upload, ChevronRight, ChevronLeft, File, FileText, Check, X, ExternalLink, Video } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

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

// Define the DocumentUploadSection component for the second step
interface DocumentUploadSectionProps {
  courseId: number | null;
  uploadedDocuments: Array<{
    id: number;
    title: string;
    fileName: string;
    contentType?: string;
    summary?: string;
    url?: string;
  }>;
  onDocumentUpload: (data: {
    title: string;
    description: string;
    category: string;
    file?: File;
    videoUrl?: string;
    summary?: string;
    contentType: string;
    isRequired: boolean;
  }) => Promise<void>;
  isUploading: boolean;
  onFinish: () => void;
}

function DocumentUploadSection({
  courseId,
  uploadedDocuments,
  onDocumentUpload,
  isUploading,
  onFinish
}: DocumentUploadSectionProps) {
  const { toast } = useToast();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [contentType, setContentType] = useState<'document' | 'video'>('document');
  
  // Form state for uploads
  const uploadForm = useForm({
    defaultValues: {
      title: "",
      description: "",
      category: "General",
      file: null as unknown as File,
      videoUrl: "",
      summary: "",
      isRequired: false
    }
  });
  
  // Allowed file types for document uploads
  const allowedFileTypes = [
    '.pdf', '.doc', '.docx', '.ppt', '.pptx', '.xls', '.xlsx',
    '.odt', '.odp', '.ods', '.txt', '.csv', '.json', '.xml'
  ];
  
  // Handle file selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file type
      const fileExtension = file.name.toLowerCase().split('.').pop();
      if (!fileExtension || !allowedFileTypes.includes(`.${fileExtension}`)) {
        toast({
          title: "File type not supported",
          description: `Supported file types: ${allowedFileTypes.join(', ')}`,
          variant: "destructive"
        });
        return;
      }
      
      setSelectedFile(file);
      uploadForm.setValue("file", file);
      
      // Create a preview URL for the file if it's a PDF
      if (fileExtension === 'pdf') {
        const url = URL.createObjectURL(file);
        setPreviewUrl(url);
      } else {
        setPreviewUrl("");
      }
      
      // Auto-fill title if empty
      if (!uploadForm.getValues("title")) {
        // Use file name without extension as default title
        const titleFromFileName = file.name.split('.').slice(0, -1).join('.');
        uploadForm.setValue("title", titleFromFileName);
      }
    }
  };
  
  // Handle form submission
  const handleSubmit = async (data: any) => {
    if (contentType === 'document' && !data.file) {
      toast({
        title: "Please select a file",
        variant: "destructive"
      });
      return;
    }
    
    if (contentType === 'video' && !data.videoUrl) {
      toast({
        title: "Please enter a video URL",
        variant: "destructive"
      });
      return;
    }
    
    try {
      await onDocumentUpload({
        ...data,
        contentType,
        file: contentType === 'document' ? data.file : undefined,
        videoUrl: contentType === 'video' ? data.videoUrl : undefined,
        summary: contentType === 'video' ? data.summary : undefined
      });
      
      // Reset form and state
      uploadForm.reset({
        title: "",
        description: "",
        category: "General",
        file: null as unknown as File,
        videoUrl: "",
        summary: "",
        isRequired: false
      });
      setSelectedFile(null);
      setPreviewUrl("");
    } catch (error) {
      console.error("Error uploading content:", error);
    }
  };
  
  return (
    <div className="flex flex-col md:flex-row gap-6 h-[70vh]">
      <div className="flex-1">
        <div className="mb-4">
          <div className="flex justify-center space-x-1 border rounded-md p-1 mb-4">
            <Button 
              type="button" 
              variant={contentType === 'document' ? 'default' : 'ghost'}
              onClick={() => setContentType('document')}
              className="w-full"
            >
              <FileText className="h-4 w-4 mr-2" />
              Document
            </Button>
            <Button 
              type="button" 
              variant={contentType === 'video' ? 'default' : 'ghost'}
              onClick={() => setContentType('video')}
              className="w-full"
            >
              <Video className="h-4 w-4 mr-2" />
              Video
            </Button>
          </div>
        </div>
        <form onSubmit={uploadForm.handleSubmit(handleSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField
              control={uploadForm.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Title</FormLabel>
                  <FormControl>
                    <Input{...field} required />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={uploadForm.control}
              name="category"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Category</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="e.g., Introduction, Reference Material" required />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          
          <FormField
            control={uploadForm.control}
            name="description"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Description</FormLabel>
                <FormControl>
                  <Textarea {...field} placeholder={`Description of this ${contentType}`} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          
          {contentType === 'document' ? (
            <FormField
              control={uploadForm.control}
              name="file"
              render={({ field: { onChange, value, ...field } }) => (
                <FormItem>
                  <FormLabel>File</FormLabel>
                  <FormControl>
                    <Input
                      type="file"
                      accept={allowedFileTypes.join(',')}
                      onChange={(e) => {
                        handleFileChange(e);
                      }}
                      {...field}
                      required
                    />
                  </FormControl>
                  <FormDescription className="text-xs">
                    Supported formats: PDF, Word, PowerPoint, Excel, and text files
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          ) : (
            <>
              <FormField
                control={uploadForm.control}
                name="videoUrl"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Video URL</FormLabel>
                    <FormControl>
                      <Input 
                        {...field} 
                        placeholder="Enter YouTube or Vimeo URL" 
                        required 
                      />
                    </FormControl>
                    <FormDescription className="text-xs">
                      Enter a YouTube, Vimeo or other video platform URL
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={uploadForm.control}
                name="summary"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Video Summary</FormLabel>
                    <FormControl>
                      <Textarea 
                        {...field} 
                        placeholder="Provide a summary for this video" 
                        className="h-24"
                      />
                    </FormControl>
                    <FormDescription className="text-xs">
                      Unlike documents, videos require a manually entered summary
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </>
          )}
          
          <FormField
            control={uploadForm.control}
            name="isRequired"
            render={({ field }) => (
              <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                <FormControl>
                  <Checkbox
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                </FormControl>
                <div className="space-y-1 leading-none">
                  <FormLabel>Required Content</FormLabel>
                  <FormDescription className="text-xs">
                    Mark this {contentType} as required for course completion
                  </FormDescription>
                </div>
              </FormItem>
            )}
          />
          
          <div className="flex space-x-2">
            <Button type="submit" disabled={isUploading}>
              {isUploading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {contentType === 'document' ? 'Uploading...' : 'Adding...'}
                </>
              ) : (
                <>
                  {contentType === 'document' ? (
                    <>
                      <Upload className="mr-2 h-4 w-4" />
                      Upload Document
                    </>
                  ) : (
                    <>
                      <Plus className="mr-2 h-4 w-4" />
                      Add Video
                    </>
                  )}
                </>
              )}
            </Button>
            {isUploading && (
              <div className="mt-2 text-sm space-y-1">
                <div className="flex items-center text-amber-600">
                  <Loader2 className="h-3 w-3 mr-2 animate-spin" />
                  <p>Processing document in chunks for improved performance...</p>
                </div>
                <div className="text-xs text-muted-foreground pl-5">
                  <p>Large documents are processed in smaller chunks to improve speed and accuracy.</p>
                  <p>This optimization may take a few moments to complete.</p>
                </div>
              </div>
            )}
            
            <Button 
              type="button" 
              variant="outline" 
              onClick={onFinish} 
              disabled={isUploading}
            >
              Finish
            </Button>
          </div>
        </form>
      </div>
      
      <div className="w-full md:w-1/2 bg-muted/20 rounded-md p-4 flex flex-col">
        <h3 className="text-lg font-semibold mb-2">Added Content</h3>
        
        {uploadedDocuments.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
            <FileText className="h-12 w-12 mb-2" />
            <p>No content added yet</p>
            <p className="text-sm">Upload documents or add videos using the form</p>
          </div>
        ) : (
          <div className="space-y-3 overflow-auto flex-grow">
            {uploadedDocuments.map(doc => (
              <div key={doc.id} className="border rounded-md p-3 bg-white">
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    {doc.contentType === 'video' ? (
                      <Video className="h-5 w-5 mr-2 text-blue-500" />
                    ) : (
                      <File className="h-5 w-5 mr-2 text-blue-500" />
                    )}
                    <div>
                      <h4 className="font-medium">{doc.title}</h4>
                      <p className="text-xs text-muted-foreground">
                        {doc.contentType === 'video' ? 'Video' : doc.fileName}
                      </p>
                    </div>
                  </div>
                  {doc.url && (
                    <a 
                      href={doc.url} 
                      target="_blank" 
                      rel="noreferrer" 
                      className="text-blue-500 hover:text-blue-700"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  )}
                </div>
                {doc.summary && (
                  <div className="mt-2 text-sm">
                    <p className="text-xs font-medium text-muted-foreground mb-1">Summary:</p>
                    <p className="text-sm">{doc.summary}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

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

  // State for multi-step course creation
  const [currentStep, setCurrentStep] = useState<'details' | 'documents'>('details');
  const [createdCourseId, setCreatedCourseId] = useState<number | null>(null);
  const [uploadedDocuments, setUploadedDocuments] = useState<{
    id: number;
    title: string;
    fileName: string;
    contentType?: string;
    summary?: string;
    url?: string;
  }[]>([]);
  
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

  // Clean strings for validation
  const sanitizeString = (str: string | null | undefined): string => {
    if (!str) return '';
    return str.replace(/[<>]/g, '').trim();
  };

  // Create a course
  const createMutation = useMutation({
    mutationFn: async (data: CourseFormData) => {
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
        isActive: true
      };

      // Call API to create the course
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
    onSuccess: (data) => {
      toast({ 
        title: "Course created successfully",
        description: "Now you can add documents to this course"
      });
      
      // Save the created course ID and move to document upload step
      setCreatedCourseId(data.id);
      setCurrentStep('documents');
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to create course",
        description: error.message,
        variant: "destructive",
      });
    },
  });
  
  // Document upload mutation
  const uploadDocumentMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      if (!createdCourseId) {
        throw new Error('No course ID available for document upload');
      }
      
      const file = formData.get('file') as File;
      const fileSize = file?.size || 0;
      const isLargeDocument = fileSize > 1000000; // 1MB threshold for "large" documents
      
      console.log(`Uploading document: ${file?.name}, size: ${fileSize} bytes`);
      
      try {
        // Set a timeout for very large documents that might take a long time
        const timeoutMs = isLargeDocument ? 60000 : 30000; // 1 minute for large docs, 30 seconds for others
        
        // Create an AbortController to handle timeouts
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
        
        const response = await fetch(`/api/courses/${createdCourseId}/content`, {
          method: "POST",
          credentials: 'include',
          body: formData,
          signal: controller.signal
        });
        
        // Clear the timeout since the request is complete
        clearTimeout(timeoutId);

        if (!response.ok) {
          const errorData = await response.json();
          if (isLargeDocument && response.status === 504) {
            throw new Error("Document processing timed out. The document may be too large or complex to process quickly. Try a smaller document or try again later.");
          }
          throw new Error(errorData.message || "Failed to upload document");
        }

        return await response.json();
      } catch (error) {
        console.error("Document upload error:", error);
        if (error instanceof DOMException && error.name === 'AbortError') {
          throw new Error("Document upload timed out. The server might still be processing the document in the background.");
        }
        throw error;
      }
    },
    onSuccess: (result) => {
      if (result.success && result.data) {
        // Add the uploaded document to the list
        setUploadedDocuments(prev => [
          ...prev, 
          {
            id: result.data.id,
            title: result.data.title,
            fileName: result.data.metadata?.fileName || 'Document',
            contentType: result.data.contentType || 'document',
            summary: result.data.summary,
            url: result.data.url
          }
        ]);
        
        // Display appropriate message based on content type
        if (result.data.contentType === 'video') {
          toast({
            title: "Video added successfully",
            description: result.data.summary 
              ? "Video link added with summary." 
              : "Video link added without summary."
          });
        } else {
          toast({
            title: "Document uploaded successfully",
            description: result.data.summary 
              ? "Document processed and summarized successfully." 
              : "Document uploaded but no summary was generated."
          });
        }
        
        // Query the course content again to ensure we have the latest data, including summaries
        queryClient.invalidateQueries({ queryKey: [`/api/courses/${createdCourseId}/content`] });
      }
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to add content",
        description: error.message,
        variant: "destructive"
      });
    }
  });
  
  // Function to handle content upload (document or video)
  const handleDocumentUpload = async (data: {
    title: string;
    description: string;
    category: string;
    file?: File;
    videoUrl?: string;
    summary?: string;
    contentType: string;
    isRequired: boolean;
  }) => {
    if (!createdCourseId) {
      toast({
        title: "Error",
        description: "No course available to add content to",
        variant: "destructive"
      });
      return;
    }
    
    const formData = new FormData();
    formData.append("title", data.title.trim());
    formData.append("description", data.description?.trim() || "");
    formData.append("category", data.category.trim());
    formData.append("contentType", data.contentType);
    formData.append("isRequired", String(data.isRequired));
    formData.append("courseId", createdCourseId.toString());
    
    // Handle video content
    if (data.contentType === 'video' && data.videoUrl) {
      formData.append("videoUrl", data.videoUrl.trim());
      if (data.summary) {
        formData.append("summary", data.summary.trim());
      }
    } 
    // Handle document content
    else if (data.contentType === 'document' && data.file) {
      formData.append("file", data.file);
    }
    
    await uploadDocumentMutation.mutateAsync(formData);
  };
  
  // Function to close dialog and reset state
  const handleDialogClose = (open: boolean) => {
    if (!open) {
      // Only reset everything if the dialog is being closed
      setOpen(false);
      setCurrentStep('details');
      setCreatedCourseId(null);
      setUploadedDocuments([]);
      form.reset();
    } else {
      setOpen(true);
    }
  };

  return (
    <DashboardLayout>
      <div className="p-6">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold">Content</h1>
            <p className="text-muted-foreground">
              {user?.isAdmin
                ? "Browse and manage available content"
                : "Click on the different buckets to explore relevant content for the topic..."
              }
            </p>
          </div>
          {user?.isAdmin && (
            <Dialog open={open} onOpenChange={handleDialogClose}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  Create Content
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>{currentStep === 'details' ? 'Create New Content' : 'Add Content Materials'}</DialogTitle>
                  <DialogDescription className="text-sm">
                    {currentStep === 'details' 
                      ? 'Enter content details below. Documents or videos can be added in the next step.'
                      : 'Upload documents or add video links for this content. Documents will be processed and summarized.'}
                  </DialogDescription>
                </DialogHeader>
                
                {currentStep === 'details' ? (
                  <Form {...form}>
                    <form onSubmit={form.handleSubmit(data => createMutation.mutate(data))} className="space-y-3">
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
                              <Textarea {...field} className="min-h-[80px]" />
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

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                      </div>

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
                                className="min-h-[80px]"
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
                          <>
                            Create Content
                            <ChevronRight className="ml-2 h-4 w-4" />
                          </>
                        )}
                      </Button>
                    </form>
                  </Form>
                ) : (
                  <DocumentUploadSection 
                    courseId={createdCourseId} 
                    uploadedDocuments={uploadedDocuments}
                    onDocumentUpload={handleDocumentUpload}
                    isUploading={uploadDocumentMutation.isPending}
                    onFinish={() => {
                      queryClient.invalidateQueries({ queryKey: ["/api/courses"] });
                      if (createdCourseId) {
                        navigate(`/courses/${createdCourseId}`);
                      }
                      setOpen(false);
                      setCurrentStep('details');
                      setCreatedCourseId(null);
                      setUploadedDocuments([]);
                    }}
                  />
                )}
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
                  className="cursor-pointer hover:shadow-lg transition-all border border-primary/10 overflow-hidden group bg-white"
                  onClick={() => navigate(`/courses/${course.id}`)}
                >
                  <div className="h-2 bg-gradient-to-r from-primary to-blue-500"></div>
                  <CardHeader className="pb-2">
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <CardTitle className="text-xl group-hover:text-primary transition-colors">{course.title}</CardTitle>
                        <CardDescription className="line-clamp-2 mt-1 h-10">{course.description}</CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm mb-3">
                      <div className="flex items-center gap-2">
                        <div className="bg-primary/10 p-1.5 rounded-full">
                          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary"><path d="M12 20.94c1.5 0 2.75 1.06 4 1.06 3 0 6-8 6-12.22A4.91 4.91 0 0 0 17 5c-2.22 0-4 1.44-5 2-1-.56-2.78-2-5-2a4.9 4.9 0 0 0-5 4.78C2 14 5 22 8 22c1.25 0 2.5-1.06 4-1.06Z"></path><path d="M10 2c1 .5 2 2 2 5"></path></svg>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Category</p>
                          <p className="font-medium">{course.category}</p>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <div className="bg-primary/10 p-1.5 rounded-full">
                          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary"><path d="M12 2H2v10h10V2Z"></path><path d="M22 12h-9.1l-1.2 2H22v8H12v-8"></path><path d="M12 10.6V12H2v-1.4"></path><path d="m2 7 5 3 5-3"></path></svg>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Format</p>
                          <p className="font-medium">{course.format.replace('-', ' ')}</p>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <div className="bg-primary/10 p-1.5 rounded-full">
                          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary"><path d="M12 20v-8"></path><path d="M18 20V9.87a4 4 0 0 0-1.36-3L12 3 7.36 6.87a4 4 0 0 0-1.36 3V20"></path><path d="m12 12-2 1.67c-.5.33-.5 1.33 0 1.66l2 1.34 2-1.34c.5-.33.5-1.33 0-1.66L12 12Z"></path></svg>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Difficulty</p>
                          <p className="font-medium capitalize">{course.difficulty}</p>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <div className="bg-primary/10 p-1.5 rounded-full">
                          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Duration</p>
                          <p className="font-medium">{course.estimatedDuration} min</p>
                        </div>
                      </div>
                    </div>
                    
                    {courseSkills.length > 0 && (
                      <div className="border-t pt-3">
                        <p className="text-xs text-muted-foreground mb-2">Skills</p>
                        <div className="flex flex-wrap gap-1.5">
                          {courseSkills.slice(0, 3).map(skill => (
                            <Badge key={skill.id} variant="outline" className="bg-primary/5 text-primary border-primary/20 hover:bg-primary/10">
                              {skill.name}
                            </Badge>
                          ))}
                          {courseSkills.length > 3 && (
                            <Badge variant="outline" className="bg-muted/50">
                              +{courseSkills.length - 3} more
                            </Badge>
                          )}
                        </div>
                      </div>
                    )}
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