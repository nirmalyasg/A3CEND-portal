import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { Course } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { TooltipProvider, Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Brain, Settings, Upload, Send, ArrowLeft, BookOpen,
  Clock, BarChart, Edit, File, FileText, LinkIcon, Video, Music,
  Lightbulb, CalendarCheck, Users, BookMarked, AlertCircle,
  AlertTriangle, CheckCircle
} from "lucide-react";
import { Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useNavigate, useParams } from "react-router-dom";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import AssignCourseForm from "@/components/courses/AssignCourseForm";

// Constants for the knowledge base creation steps
const CREATION_STEPS = ["details", "vector-store", "data-source", "embeddings", "review"] as const;

// Knowledge Base Settings Schema
const knowledgeBaseSchema = z.object({
  name: z
    .string()
    .min(1, "Name is required")
    .max(50, "Maximum 50 characters")
    .regex(/^[a-zA-Z0-9-]+$/, "Only alphanumeric characters and hyphens are allowed"),
  description: z.string().max(200, "Maximum 200 characters").optional(),
  vectorStore: z.object({
    type: z.literal("vector"),
    dimensions: z.number().default(1536),
  }),
  dataSource: z.object({
    type: z.literal("s3"),
    config: z.object({
      bucketName: z.string(),
      prefix: z.string(),
      fileTypes: z.array(z.string())
    })
  }),
  embeddingModel: z.object({
    modelId: z.string().default("amazon.titan-embed-text-v1"),
    maxTokens: z.number().min(1).max(4096),
    chunkSize: z.number().min(1).max(1000),
    overlapSize: z.number().min(0).max(100)
  })
});

type KnowledgeBaseConfig = z.infer<typeof knowledgeBaseSchema>;

// Types and Constants
type Skill = {
  id: number;
  name: string;
};

type CourseContent = {
  id: number;
  title: string;
  description?: string;
  contentType: string;
  url?: string;
  fileKey?: string;
  category?: string;
  isRequired: boolean;
  status?: 'pending' | 'processing' | 'completed' | 'error';
  error?: string;
  summary?: string;
  courseId?: number;
  metadata?: {
    fileSize?: number;
    mimeType?: string;
    fileName?: string;
    uploadedAt?: string;
  };
};

const COURSE_FORMATS = ["self-paced", "instructor-led", "hybrid"] as const;
const DIFFICULTY_LEVELS = ["beginner", "intermediate", "advanced"] as const;

const updateCourseSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  format: z.enum(COURSE_FORMATS),
  difficulty: z.enum(DIFFICULTY_LEVELS),
  estimatedDuration: z.number().min(1, "Duration must be at least 1 minute"),
  isActive: z.boolean(),
  isPublished: z.boolean(),
  skillIds: z.array(z.number()),
  prerequisites: z.object({
    requiredSkills: z.array(z.string()).optional(),
    requiredCourses: z.array(z.string()).optional(),
    recommendedSkills: z.array(z.string()).optional()
  }),
  learningObjectives: z.array(z.string()).optional()
});

// Update Course type to include knowledge_base
interface ExtendedCourse extends Course {
  knowledge_base?: {
    enabled: boolean;
    modelId: string;
    knowledgeBaseId?: string;
  };
}

// Component Implementation
// Adding a static property for the courseId to be referenced by child components
interface CourseDetailsPageStatic {
  courseId?: number;
}

const CourseDetailsPage: React.FC & CourseDetailsPageStatic = () => {
  const { id: courseId } = useParams();
  const numericCourseId = Number(courseId);
  const navigate = useNavigate();
  const { user } = useAuth();
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  // Set the static courseId property
  CourseDetailsPage.courseId = numericCourseId;

  // Queries
  const { data: course, isLoading: isLoadingCourse } = useQuery<Course>({
    queryKey: [`/api/courses/${courseId}`],
    enabled: !!courseId
  });

  const { data: courseContent, isLoading: isLoadingContent } = useQuery<any[]>({
    queryKey: [`/api/courses/${courseId}/content`],
    enabled: !!courseId
  });
  
  // Log content details for debugging
  useEffect(() => {
    if (courseContent) {
      console.log('Course content loaded:', {
        courseId,
        contentCount: courseContent.length || 0,
        contents: courseContent.map(item => ({
          id: item.id,
          title: item.title,
          hasFileKey: !!item.fileKey
        }))
      });
    }
  }, [courseId, courseContent]);

  const { data: skills } = useQuery<Skill[]>({
    queryKey: ['/api/skill-framework/skills'],
    enabled: !!courseId
  });


  // Loading states
  if (isLoadingCourse) {
    return (
      <DashboardLayout>
        <div className="flex justify-center items-center min-h-[50vh]">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </DashboardLayout>
    );
  }

  if (!course) {
    return (
      <DashboardLayout>
        <div className="p-6">
          <Button variant="ghost" onClick={() => navigate("/courses")} className="mb-4">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Courses
          </Button>
          <div className="text-center py-8">
            <p className="text-muted-foreground">Course not found</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout courseId={courseId}>
      <div className="p-6 space-y-6">
        {/* Header Section */}
        <div className="flex justify-between items-center">
          <Button variant="ghost" onClick={() => navigate("/courses")}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Courses
          </Button>
          {user?.isAdmin && (
            <div className="flex space-x-2">
              <AssignCourseForm courseId={course.id} />
              <CourseEditDialog course={course} />
            </div>
          )}
        </div>

        {/* Course Title and Description */}
        <div>
          <h1 className="text-3xl font-bold">{course.title}</h1>
          <p className="text-muted-foreground mt-2">{course.description}</p>
        </div>

        {/* Course Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            icon={Users}
            title="Enrolled Students"
            value={course.enrolledCount || 0}
          />
          <StatCard
            icon={BookMarked}
            title="Content Items"
            value={courseContent?.length || 0}
          />
          <StatCard
            icon={CalendarCheck}
            title="Format"
            value={course.format}
          />
          <StatCard
            icon={BarChart}
            title="Difficulty"
            value={course.difficulty}
          />
        </div>

        {/* Skills Section - Moved above content */}
        {skills?.length > 0 && (
          <Card>
            <CardHeader>
              <div className="flex items-center">
                <Lightbulb className="mr-2 h-5 w-5" />
                <CardTitle>Required Skills</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {skills.map(skill => (
                  <Badge key={skill.id} variant="secondary">
                    {skill.name}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Course Content Section */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Course Content</CardTitle>
              {user?.isAdmin && (
                <UploadContentDialog
                  courseId={course.id}
                  onUploadSuccess={() => {
                    // queryClient.invalidateQueries is handled inside the UploadContentDialog component
                  }}
                />
              )}
            </div>
          </CardHeader>
          <CardContent>
            {isLoadingContent ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : courseContent?.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-muted-foreground">No content available yet</p>
                {user?.isAdmin && (
                  <p className="text-sm text-muted-foreground mt-2">
                    Start by uploading course materials!
                  </p>
                )}
              </div>
            ) : (
              <div className="space-y-6">
                {Object.entries(
                  courseContent.reduce((acc, content) => {
                    const category = content.category || 'Uncategorized';
                    if (!acc[category]) acc[category] = [];
                    acc[category].push(content);
                    return acc;
                  }, {} as Record<string, CourseContent[]>)
                ).map(([category, contents]) => (
                  <div key={category} className="space-y-4">
                    <h3 className="font-semibold text-lg">{category}</h3>
                    <div className="grid gap-4">
                      {contents.map(content => (
                        <ContentItem key={content.id} content={content} />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Chat Widget temporarily disabled */}
      </div>
    </DashboardLayout>
  );
};

const StatCard = ({ icon: Icon, title, value }: { icon: any, title: string, value: string | number }) => (
  <Card>
    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
      <CardTitle className="text-sm font-medium">
        <div className="flex items-center space-x-2">
          <Icon className="h-4 w-4" />
          <span>{title}</span>
        </div>
      </CardTitle>
    </CardHeader>
    <CardContent>
      <div className="text-2xl font-bold">
        {typeof value === 'string' ? value.charAt(0).toUpperCase() + value.slice(1) : value}
      </div>
    </CardContent>
  </Card>
);


const ContentItem = ({ content }: { content: CourseContent }) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [generating, setGenerating] = useState(false);
  
  // Basic logging for content
  console.log('📄 CONTENT_DISPLAY: ContentItem rendering:', {
    id: content.id,
    title: content.title,
    contentType: content.contentType,
    hasMetadata: !!content.metadata,
    fileKey: content.fileKey,
    url: content.url,
    status: content.status,
    summary: content.summary
  });
  
  // Additional specific debug logging for metadata content
  if (content.metadata) {
    console.log('📝 CONTENT_METADATA:', {
      fileName: content.metadata.fileName,
      fileSize: content.metadata.fileSize,
      mimeType: content.metadata.mimeType,
      uploadedAt: content.metadata.uploadedAt
    });
  }
  
  // Define the mutation for generating a summary
  const generateSummaryMutation = useMutation({
    mutationFn: async () => {
      setGenerating(true);
      console.log(`Starting summary generation for content ID: ${content.id}, title: ${content.title}`);
      
      try {
        const courseId = content.courseId || CourseDetailsPage.courseId; // Use static courseId as fallback
        if (!courseId) {
          throw new Error('Unable to determine course ID');
        }
        
        const response = await fetch(`/api/courses/${courseId}/content/${content.id}/summarize`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          }
        });
        
        const data = await response.json();
        console.log(`Summary generation response:`, data);
        
        if (!response.ok) {
          throw new Error(data.message || 'Failed to generate summary');
        }
        
        return data;
      } catch (error) {
        console.error('Error generating summary:', error);
        throw error;
      }
      // Note: Removing setGenerating(false) from finally block
      // so it remains in "generating" state during the polling period
    },
    onSuccess: (data) => {
      // Make sure we have a valid course ID to use for query invalidation
      const courseId = content.courseId || CourseDetailsPage.courseId; // Use the static courseId as fallback
      
      console.log(`Summary generation started for document "${content.title}" (ID: ${content.id}) in course ${courseId}`);
      
      toast({
        title: "Summary generation started",
        description: "The document is being processed and summarized. This may take a moment.",
      });
      
      // Create a polling function that checks for updates every few seconds
      const pollForUpdates = (remainingAttempts = 15, interval = 3000) => {
        if (remainingAttempts <= 0) {
          console.log("Polling complete - max attempts reached");
          setGenerating(false); // Clear generating state after timeout
          return;
        }
        
        setTimeout(() => {
          console.log(`Polling for summary updates (${remainingAttempts} attempts remaining)`);
          
          // Fetch the latest content directly to check if summary is available
          fetch(`/api/courses/${courseId}/content`)
            .then(response => response.json())
            .then(data => {
              // Look for the specific content item by ID
              const updatedContent = Array.isArray(data) 
                ? data.find(item => item.id === content.id) 
                : null;
              
              // If we found the content and it has a summary or error, stop polling
              if (updatedContent) {
                console.log("Found updated content:", {
                  id: updatedContent.id,
                  status: updatedContent.status,
                  hasSummary: !!updatedContent.summary,
                  hasError: !!updatedContent.error
                });
                
                // If summary is available or there's an error, stop polling
                if (updatedContent.summary || updatedContent.status === 'error' || updatedContent.status === 'completed') {
                  console.log("Summary generation complete or failed, stopping polling");
                  setGenerating(false);
                  
                  // Invalidate the query to update the UI
                  queryClient.invalidateQueries({ queryKey: [`/api/courses/${courseId}/content`] });
                  return;
                }
              }
              
              // Continue polling if no result yet
              pollForUpdates(remainingAttempts - 1, interval);
            })
            .catch(error => {
              console.error("Error fetching content updates:", error);
              // Continue polling despite error
              pollForUpdates(remainingAttempts - 1, interval);
            });
        }, interval);
      };
      
      // Start polling for updates
      pollForUpdates();
    },
    onError: (error: Error) => {
      setGenerating(false); // Make sure to clear the generating state on error
      toast({
        title: "Failed to generate summary",
        description: error.message,
        variant: "destructive"
      });
    }
  });
  
  const getIcon = () => {
    switch (content.contentType) {
      case 'video':
        return <Video className="h-4 w-4" />;
      case 'document':
        return <File className="h-4 w-4" />;
      case 'audio':
        return <Music className="h-4 w-4" />;
      case 'link':
        return <LinkIcon className="h-4 w-4" />;
      default:
        return <File className="h-4 w-4" />;
    }
  };

  // Helper function to format file size
  const formatFileSize = (sizeInBytes?: number) => {
    if (!sizeInBytes) return 'Unknown size';
    if (sizeInBytes < 1024) return `${sizeInBytes} bytes`;
    if (sizeInBytes < 1024 * 1024) return `${(sizeInBytes / 1024).toFixed(1)} KB`;
    return `${(sizeInBytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  // Get the current processing status
  const getStatusBadge = () => {
    if (content.status === 'processing') {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">
          <Loader2 className="h-3 w-3 mr-1 animate-spin" />
          Processing
        </span>
      );
    } else if (content.status === 'error') {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-red-100 text-red-800">
          <AlertTriangle className="h-3 w-3 mr-1" />
          Error
        </span>
      );
    } else if (content.status === 'completed') {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
          <CheckCircle className="h-3 w-3 mr-1" />
          Processed
        </span>
      );
    }
    return null;
  };

  return (
    <div className="flex flex-col p-4 rounded-lg border">
      <div className="flex items-start space-x-4">
        <div className="flex-shrink-0">
          {getIcon()}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-medium text-gray-900">{content.title}</h4>
            <div className="flex items-center space-x-2">
              {getStatusBadge()}
              {content.metadata?.fileSize && (
                <span className="text-xs text-muted-foreground">
                  {formatFileSize(content.metadata.fileSize)}
                </span>
              )}
            </div>
          </div>
          
          {content.description && (
            <p className="mt-1 text-sm text-gray-500">{content.description}</p>
          )}
          
          {/* Display document summary if available, or show a placeholder during processing */}
          {content.summary ? (
            <div className="mt-3 p-3 bg-slate-50 rounded text-sm text-slate-700">
              <div className="font-medium mb-1">Summary:</div>
              <p>{content.summary}</p>
            </div>
          ) : content.status === 'processing' && (
            <div className="mt-3 p-3 bg-slate-50 rounded text-sm text-slate-700">
              <div className="font-medium mb-1 flex items-center">
                <span className="mr-2">Summary</span>
                <Loader2 className="h-3 w-3 animate-spin text-slate-400" />
              </div>
              <p className="text-slate-400 italic">Generating summary, please wait...</p>
            </div>
          )}
          
          {/* Display basic file information */}
          {content.metadata ? (
            <div className="mt-2 text-xs text-muted-foreground">
              {content.metadata.fileName && <span>Filename: {content.metadata.fileName}</span>}
            </div>
          ) : null}
          
          <div className="flex flex-wrap items-center gap-4 mt-2">
            {/* Always show a way to access content, regardless of summary status */}
            {content.url ? (
              <a
                href={content.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center text-sm text-blue-600 hover:text-blue-800"
              >
                Access Content
                <LinkIcon className="ml-1 h-3 w-3" />
              </a>
            ) : content.fileKey && (
              <a
                href={`/api/content/${content.fileKey}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center text-sm text-blue-600 hover:text-blue-800"
              >
                Download Content
                <File className="ml-1 h-3 w-3" />
              </a>
            )}
            
            {/* Display the Generate Summary button with improved visibility/state handling */}
            {content.fileKey && (
              <>
                {content.status === 'processing' || generating || generateSummaryMutation.isPending ? (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={true}
                    className="text-xs"
                  >
                    <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                    Generating Summary...
                  </Button>
                ) : !content.summary && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => generateSummaryMutation.mutate()}
                    className="text-xs"
                  >
                    <File className="h-3 w-3 mr-1" />
                    Generate Summary
                  </Button>
                )}
              </>
            )}
            
            {/* Show error details if there was an error */}
            {content.status === 'error' && content.error && (
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <AlertTriangle className="h-4 w-4 text-red-500 cursor-help" />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>{content.error}</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            )}
          </div>
        </div>
        {content.isRequired && (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-red-100 text-red-800">
            Required
          </span>
        )}
      </div>
    </div>
  );
};

// Course Assistant feature temporarily disabled
/* 
const CourseChat = ({ course }: { course: Course }) => {
  // Implementation temporarily removed
  return null;
};
*/

const UploadContentDialog = ({ courseId, onUploadSuccess }: { courseId: number; onUploadSuccess: () => void }) => {
  const { toast } = useToast();
  const [isUploading, setIsUploading] = useState(false);
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  
  // Query to get existing content to check for duplicates
  const { data: existingContent } = useQuery<any[]>({
    queryKey: [`/api/courses/${courseId}/content`],
    enabled: !!courseId && dialogOpen
  });

  const allowedFileTypes = [
    '.pdf',
    '.doc', '.docx', '.ppt', '.pptx', '.xls', '.xlsx',
    '.odt', '.odp', '.ods',
    '.mp4', '.webm',
    '.mp3', '.wav', '.ogg',
    '.txt', '.csv', '.json', '.xml'
  ];

  const form = useForm({
    defaultValues: {
      title: "",
      description: "",
      category: "",
      file: null as File | null,
      isRequired: false
    }
  });

  const uploadMutation = useMutation({
    mutationFn: async (data: FormData) => {
      setIsUploading(true);
      try {
        console.log("⬆️ UPLOAD: Starting fetch request to upload content");
        
        const fileSize = data.get('file') ? (data.get('file') as File).size : 0;
        console.log(`⬆️ UPLOAD: File size is ${fileSize} bytes (${Math.round(fileSize/1024/1024 * 100) / 100}MB)`);
        
        // Use longer timeout for larger files based on file size
        let timeoutMs = 300000; // Default 5 minute timeout
        if (fileSize > 50 * 1024 * 1024) { // For files over 50MB
          timeoutMs = 600000; // 10 minute timeout
        }
        
        console.log(`⬆️ UPLOAD: Using ${timeoutMs/1000} second timeout for upload`);
        const controller = new AbortController();
        const timeoutId = setTimeout(() => {
          console.log("⬆️ UPLOAD: Aborting fetch due to timeout");
          controller.abort();
        }, timeoutMs);
        
        // Direct upload without summary generation
        const url = `/api/courses/${courseId}/content`;
        
        console.log(`⬆️ UPLOAD: Sending fetch request to ${url}`);
        try {
          const response = await fetch(url, {
            method: "POST",
            credentials: 'include',
            // Important: Do NOT set Content-Type header manually for FormData
            // The browser will automatically set the correct boundary header
            body: data,
            signal: controller.signal
          });
          
          clearTimeout(timeoutId);
          console.log(`⬆️ UPLOAD: Received response with status ${response.status}`);
          
          if (!response.ok) {
            let errorMessage = "Failed to upload content";
            try {
              const errorData = await response.json();
              errorMessage = errorData.message || errorMessage;
            } catch (e) {
              console.error("⬆️ UPLOAD: Error parsing error response:", e);
            }
            throw new Error(errorMessage);
          }
          
          const responseData = await response.json();
          console.log("⬆️ UPLOAD: Successfully parsed response:", {
            success: responseData.success,
            hasData: !!responseData.data,
            message: responseData.message
          });
          
          return responseData;
        } catch (fetchError) {
          clearTimeout(timeoutId);
          console.error("⬆️ UPLOAD: Fetch error:", fetchError);
          throw fetchError;
        }
      } catch (error) {
        console.error("⬆️ UPLOAD: Error in upload mutation:", error);
        if (error.name === 'AbortError') {
          throw new Error("Upload request timed out. The file might be too large or the server is busy.");
        }
        throw error;
      } finally {
        setIsUploading(false);
      }
    },
    onSuccess: (data) => {
      console.log("⬆️ UPLOAD: Upload successful, data:", data);
      
      let description = data.message || "Your content is now available";
      
      toast({
        title: "Content uploaded successfully",
        description: description,
        variant: "default"
      });
      
      // Reset form and close dialog
      form.reset();
      setDialogOpen(false); // Close the dialog after successful upload
      onUploadSuccess();
      queryClient.invalidateQueries({ queryKey: [`/api/courses/${courseId}/content`] });
    },
    onError: (error: Error) => {
      console.error("⬆️ UPLOAD: Upload mutation error:", error);
      toast({
        title: "Failed to upload content",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  const onSubmit = async (data: any) => {
    try {
      console.log("Upload form submission started with data:", {
        title: data.title,
        description: data.description,
        category: data.category,
        isRequired: data.isRequired,
        fileInfo: data.file ? {
          name: data.file.name,
          type: data.file.type,
          size: data.file.size
        } : null
      });
      
      if (!data.file) {
        console.log("Upload cancelled: No file selected");
        toast({
          title: "Please select a file",
          variant: "destructive"
        });
        return;
      }

      const fileExtension = data.file.name.toLowerCase().split('.').pop();
      console.log(`File extension detected: ${fileExtension}`);
      
      if (!allowedFileTypes.includes(`.${fileExtension}`)) {
        console.log(`Invalid file type: ${fileExtension} not in allowed list`);
        toast({
          title: "File type not supported",
          description: `Supported file types: ${allowedFileTypes.join(', ')}`,
          variant: "destructive"
        });
        return;
      }
      
      // Check for duplicate files by name
      if (existingContent && existingContent.length > 0) {
        const fileName = data.file.name;
        const duplicateContent = existingContent.find(content => {
          // Check if metadata exists and contains fileName
          if (content.metadata && content.metadata.fileName) {
            return content.metadata.fileName.toLowerCase() === fileName.toLowerCase();
          }
          return false;
        });
        
        if (duplicateContent) {
          console.log(`Duplicate file detected: ${fileName}`);
          toast({
            title: "File already exists",
            description: `A file with the name "${fileName}" already exists in this course.`,
            variant: "destructive"
          });
          return;
        }
      }

      console.log("Creating FormData for upload...");
      const formData = new FormData();
      formData.append("file", data.file);
      formData.append("title", data.title.trim());
      formData.append("description", data.description?.trim() || "");
      formData.append("category", data.category.trim());
      formData.append("isRequired", String(data.isRequired));
      formData.append("courseId", courseId.toString());
      
      // Log form data entries for debugging
      console.log("FormData entries:");
      for (let pair of formData.entries()) {
        // Don't log the actual file content, just its name
        const valueToPrint = pair[0] === 'file' ? `[File: ${data.file.name}]` : pair[1];
        console.log(`- ${pair[0]}: ${valueToPrint}`);
      }
      
      console.log("FormData created successfully", {
        courseId,
        fileSize: data.file.size,
        fileName: data.file.name,
        fileType: data.file.type
      });

      console.log("Starting upload with mutation...");
      await uploadMutation.mutateAsync(formData);
      console.log("Upload mutation completed successfully");
    } catch (error) {
      console.error("Error in form submission:", error);
    }
  };

  return (
    <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
      <DialogTrigger asChild>
        <Button onClick={() => setDialogOpen(true)}>
          <Upload className="mr-2 h-4 w-4" />
          Upload Content
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Upload Course Content</DialogTitle>
          <DialogDescription>
            Add new content to this course. Supported file types: PDF, Word, PowerPoint, Excel, and media files.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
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
            control={form.control}
            name="description"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Description</FormLabel>
                <FormControl>
                  <Input {...field} />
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
                  <Input {...field} placeholder="e.g., Introduction, Advanced Topics" required />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="file"
            render={({ field: { onChange, value, ...field } }) => (
              <FormItem>
                <FormLabel>File</FormLabel>
                <FormControl>
                  <Input
                    type="file"
                    accept={allowedFileTypes.join(',')}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        onChange(file);
                      }
                    }}
                    {...field}
                    required
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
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
                  <FormDescription>
                    Mark this content as required for course completion
                  </FormDescription>
                </div>
              </FormItem>
            )}
          />
          
          {/* No summary generation options needed */}
          <DialogFooter>
            <Button
              type="submit"
              disabled={isUploading}
              className="w-full"
            >
              {isUploading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Uploading...
                </>
              ) : (
                <>
                  <Upload className="mr-2 h-4 w-4" />
                  Upload Content
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

const KnowledgeBaseSettings = ({ course }: { course: ExtendedCourse }) => {
  const { toast } = useToast();
  const [currentStep, setCurrentStep] = useState<typeof CREATION_STEPS[number]>("details");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const queryClient = useQueryClient();

  const getCourseFolderName = (courseId: number, title: string) => {
    const sanitizedTitle = title.toLowerCase().replace(/[^a-z0-9]/g, '-');
    return `course_${courseId}_${sanitizedTitle}`;
  };

  const form = useForm<KnowledgeBaseConfig>({
    resolver: zodResolver(knowledgeBaseSchema),
    defaultValues: {
      name: `knowledge-base-${getCourseFolderName(course.id, course.title)}`,
      description: `Knowledge base for course: ${course.title}`,
      vectorStore: {
        type: "vector",
        dimensions: 1536
      },
      dataSource: {
        type: "s3",
        config: {
          bucketName: "a3cendkb", // Default bucket name
          prefix: `courses/${getCourseFolderName(course.id, course.title)}`,
          fileTypes: [".pdf", ".txt", ".doc", ".docx"]
        }
      },
      embeddingModel: {
        modelId: "amazon.titan-embed-text-v1",
        maxTokens: 1000,
        chunkSize: 300,
        overlapSize: 50
      }
    }
  });

  const createMutation = useMutation({
    mutationFn: async (data: KnowledgeBaseConfig) => {
      setIsCreating(true);
      try {
        const response = await fetch(`/api/courses/${course.id}/knowledge-base/create`, {
          method: "POST",
          headers: {
            'Content-Type': 'application/json'
          },
          credentials: 'include',
          body: JSON.stringify(data)
        });

        if (!response.ok) {
          const error = await response.json();
          throw new Error(error.message || "Failed to create knowledge base");
        }

        return response.json();
      } finally {
        setIsCreating(false);
      }
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [`/api/courses/${course.id}`] });
      setIsDialogOpen(false);
      toast({
        title: "Knowledge base created successfully",
        description: `Knowledge Base ID: ${data.knowledgeBaseId}`
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to create knowledge base",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const nextStep = () => {
    const currentIndex = CREATION_STEPS.indexOf(currentStep);
    if (currentIndex < CREATION_STEPS.length - 1) {
      setCurrentStep(CREATION_STEPS[currentIndex + 1]);
    }
  };

  const previousStep = () => {
    const currentIndex = CREATION_STEPS.indexOf(currentStep);
    if (currentIndex > 0) {
      setCurrentStep(CREATION_STEPS[currentIndex - 1]);
    }
  };

  const onSubmit = async (data: KnowledgeBaseConfig) => {
    if (currentStep === "review") {
      await createMutation.mutateAsync(data);
    } else {
      nextStep();
    }
  };

  return (
    <Card className="mt-6">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Brain className="h-5 w-5" />
            <CardTitle>Course Knowledge Base</CardTitle>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm">
                <Settings className="mr-2 h-4 w-4" />
                Create Knowledge Base
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-4xl">
              <DialogHeader>
                <DialogTitle>Configure AWS Bedrock Knowledge Base</DialogTitle>
                <DialogDescription>
                  Configure the knowledge base settings for this course. The knowledge base will be created in AWS Bedrock.
                </DialogDescription>
              </DialogHeader>

              {/* Steps Navigation */}
              <div className="flex items-center justify-between border-b mb-6">
                {CREATION_STEPS.map((step, index) => (
                  <button
                    key={step}
                    className={`px-4 py-2 text-sm font-medium relative ${
                      currentStep=== step
                        ? 'textprimary border-b-2 border-primary'
                        : 'text-muted-foreground'
                    }`}
                    onClick={() => setCurrentStep(step)}
                    disabled={isCreating}
                  >
                    <div className="flex items-center space-x-2">
                      <div
                        className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${
                          currentStep === step
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-muted text-muted-foreground'
                        }`}
                      >
                        {index + 1}
                      </div>
                      <span>
                        {step.split('-').map(word =>
                          word.charAt(0).toUpperCase() + word.slice(1)
                        ).join(' ')}
                      </span>
                    </div>
                  </button>
                ))}
              </div>

              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                  {/* Step 1: Details */}
                  {currentStep === "details" && (
                    <div className="space-y-4">
                      <FormField
                        control={form.control}
                        name="name"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Knowledge Base Name</FormLabel>
                            <FormControl>
                              <Input {...field} placeholder="Enter knowledge base name" />
                            </FormControl>
                            <FormMessage />
                            <p className="text-xs text-muted-foreground">
                              Only alphanumeric characters and hyphens are allowed. Maximum 50 characters.
                            </p>
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="description"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Description (Optional)</FormLabel>
                            <FormControl>
                              <Input {...field} placeholder="Enter description" />
                            </FormControl>
                            <FormMessage />
                            <p className="text-xs text-muted-foreground">
                              Maximum 200 characters.
                            </p>
                          </FormItem>
                        )}
                      />
                    </div>
                  )}

                  {/* Step 2: Vector Store Configuration */}
                  {currentStep === "vector-store" && (
                    <div className="space-y-4">
                      <FormField
                        control={form.control}
                        name="vectorStore.dimensions"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Vector Dimensions</FormLabel>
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
                    </div>
                  )}

                  {/* Step 3: Data Source Configuration */}
                  {currentStep === "data-source" && (
                    <div className="space-y-4">
                      <FormField
                        control={form.control}
                        name="dataSource.config.bucketName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>S3 Bucket</FormLabel>
                            <FormControl>
                              <Input {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="dataSource.config.prefix"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>S3 Prefix</FormLabel>
                            <FormControl>
                              <Input {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  )}

                  {/* Step 4: Embedding Model Configuration */}
                  {currentStep === "embeddings" && (
                    <div className="space-y-4">
                      <FormField
                        control={form.control}
                        name="embeddingModel.modelId"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Embedding Model</FormLabel>
                            <Select
                              onValueChange={field.onChange}
                              defaultValue={field.value}
                            >
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="amazon.titan-embed-text-v1">
                                  Amazon Titan Text Embeddings
                                </SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <div className="grid grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="embeddingModel.chunkSize"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Chunk Size</FormLabel>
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
                          name="embeddingModel.overlapSize"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Overlap Size</FormLabel>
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
                      </div>
                    </div>
                  )}

                  {/* Step 5: Review & Create */}
                  {currentStep === "review" && (
                    <div className="space-y-4">
                      <div className="rounded-lg border p-4">
                        <h4 className="font-medium mb-2">Knowledge Base Details</h4>
                        <dl className="space-y-2">
                          <div>
                            <dt className="text-sm font-medium">Name</dt>
                            <dd className="text-sm">{form.watch("name")}</dd>
                          </div>
                          <div>
                            <dt className="text-sm font-medium">Description</dt>
                            <dd className="text-sm">{form.watch("description") || "No description provided"}</dd>
                          </div>
                        </dl>
                      </div>

                      <div className="rounded-lg border p-4">
                        <h4 className="font-medium mb-2">Vector Store Configuration</h4>
                        <dl className="space-y-2">
                          <div>
                            <dt className="text-sm font-medium">Dimensions</dt>
                            <dd className="text-sm">{form.watch("vectorStore.dimensions")}</dd>
                          </div>
                        </dl>
                      </div>

                      <div className="rounded-lg border p-4">
                        <h4 className="font-medium mb-2">Data Source</h4>
                        <dl className="space-y-2">
                          <div>
                            <dt className="text-sm font-medium">Bucket</dt>
                            <dd className="text-sm">{form.watch("dataSource.config.bucketName")}</dd>
                          </div>
                          <div>
                            <dt className="text-sm font-medium">Prefix</dt>
                            <dd className="text-sm">{form.watch("dataSource.config.prefix")}</dd>
                          </div>
                        </dl>
                      </div>

                      <div className="rounded-lg border p-4">
                        <h4 className="font-medium mb-2">Embedding Model</h4>
                        <dl className="space-y-2">
                          <div>
                            <dt className="text-sm font-medium">Model</dt>
                            <dd className="text-sm">{form.watch("embeddingModel.modelId")}</dd>
                          </div>
                          <div>
                            <dt className="text-sm font-medium">Chunk Size</dt>
                            <dd className="text-sm">{form.watch("embeddingModel.chunkSize")}</dd>
                          </div>
                          <div>
                            <dt className="text-sm font-medium">Overlap Size</dt>
                            <dd className="text-sm">{form.watch("embeddingModel.overlapSize")}</dd>
                          </div>
                        </dl>
                      </div>
                    </div>
                  )}

                  {/* Navigation Buttons */}
                  <div className="flex justify-between pt-6">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={previousStep}
                      disabled={currentStep === "details"}
                    >
                      Previous
                    </Button>
                    <Button
                      type="submit"
                      disabled={isCreating}
                    >
                      {isCreating ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Creating Knowledge Base...
                        </>
                      ) : currentStep === "review" ? (
                        'Create Knowledge Base'
                      ) : (
                        'Next'
                      )}
                    </Button>
                  </div>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        {/* Status display */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Status</p>
              <p className="text-sm text-muted-foreground">
                {course.knowledge_base?.knowledgeBaseId ? 'Created' : 'Not Created'}
              </p>
            </div>
            {course.knowledge_base?.knowledgeBaseId && (
              <div className="text-right">
                <p className="text-sm font-medium">Model</p>
                <p className="text-sm text-muted-foreground">
                  {course.knowledge_base.modelId}
                </p>
              </div>
            )}
          </div>

          {course.knowledge_base?.knowledgeBaseId && (
            <>
              <div>
                <p className="text-sm font-medium">Knowledge Base ID</p>
                <p className="text-sm text-muted-foreground">
                  {course.knowledge_base.knowledgeBaseId}
                </p>
              </div>
              <div>
                <p className="text-sm font-medium">Course Materials Location</p>
                <p className="text-sm text-muted-foreground">
                  s3://{course.knowledge_base.bucketName}/courses/{getCourseFolderName(course.id, course.title)}/
                </p>
              </div>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

const CourseEditDialog = ({ course }: { course: ExtendedCourse }) => {
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch skills for the form
  const { data: skills } = useQuery<Skill[]>({
    queryKey: ['/api/skill-framework/skills']
  });

  const form = useForm({
    resolver: zodResolver(updateCourseSchema),
    defaultValues: {
      title: course.title || "",
      description: course.description || "",
      format: (course.format || "self-paced") as typeof COURSE_FORMATS[number],
      difficulty: (course.difficulty || "beginner") as typeof DIFFICULTY_LEVELS[number],
      estimatedDuration: course.estimatedDuration || 60,
      isActive: course.isActive || false,
      isPublished: course.isPublished || false,
      skillIds: course.skillIds || [],
      prerequisites: {
        requiredSkills: course.prerequisites?.requiredSkills || [],
        requiredCourses: course.prerequisites?.requiredCourses || [],
        recommendedSkills: course.prerequisites?.recommendedSkills || []
      },
      learningObjectives: course.learningObjectives || []
    }
  });

  const updateMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await fetch(`/api/courses/${course.id}`, {
        method: "PATCH",
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify(data)
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to update course");
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/courses/${course.id}`] });
      setEditDialogOpen(false);
      toast({ title: "Course updated successfully" });
      form.reset();
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to update course",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  const onSubmit = (data: any) => {
    updateMutation.mutate(data);
  };

  return (
    <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
      <DialogTrigger asChild>
        <Button>
          <Edit className="mr-2 h-4 w-4" />
          Edit Course
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Edit Course</DialogTitle>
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

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="format"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Format</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                    >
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
              name="skillIds"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Skills</FormLabel>
                  <Select
                    onValueChange={(value) => field.onChange([...field.value, parseInt(value)])}
                    value={undefined}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select skills" />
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
                  {field.value.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {field.value.map((skillId) => {
                        const skill = skills?.find((s) => s.id === skillId);
                        return skill ? (
                          <Badge
                            key={skillId}
                            variant="secondary"
                            className="cursor-pointer"
                            onClick={() => {
                              field.onChange(field.value.filter((id) => id !== skillId));
                            }}
                          >
                            {skill.name} ×
                          </Badge>
                        ) : null;
                      })}
                    </div>
                  )}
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
              name="prerequisites.requiredSkills"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Required Skills</FormLabel>
                  <FormControl>
                    <Textarea 
                      {...field}
                      value={Array.isArray(field.value) ? field.value.join('\n') : ''}
                      onChange={(e) => field.onChange(e.target.value.split('\n').filter(Boolean))}
                      placeholder="Enter required skills (one per line)"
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
                      {...field}
                      value={Array.isArray(field.value) ? field.value.join('\n') : ''}
                      onChange={(e) => field.onChange(e.target.value.split('\n').filter(Boolean))}
                      placeholder="Enter learning objectives (one per line)"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex items-center space-x-4">
              <FormField
                control={form.control}
                name="isActive"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center space-x-2">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                    <FormLabel className="!mt-0">Active</FormLabel>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="isPublished"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center space-x-2">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                    <FormLabel className="!mt-0">Published</FormLabel>
                  </FormItem>
                )}
              />
            </div>

            <DialogFooter>
              <Button type="submit" disabled={updateMutation.isPending}>
                {updateMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Updating...
                  </>
                ) : (
                  'Update Course'
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

export default CourseDetailsPage;
const BEDROCK_MODELS = [
  "anthropic.claude-v2",
  "anthropic.claude-v1",
  "amazon.titan-text-express-v1",
  "ai21.j2-ultra-v1"
] as const;

const BUCKET_NAME = "a3cend-kb";

type CourseFormat = "self-paced" | "instructor-led" | "hybrid";
type DifficultyLevel = "beginner" | "intermediate" | "advanced";