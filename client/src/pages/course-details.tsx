import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { Course, Skill } from "@shared/schema";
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
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Brain, Settings, Upload, Loader2, Send, ArrowLeft, BookOpen,
  Clock, BarChart, Edit, File, FileText, LinkIcon, Video, Music,
  Lightbulb, CalendarCheck, Users, BookMarked, AlertCircle,
} from "lucide-react";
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
  summary?: string;  // Dedicated column for document summary
  metadata?: {
    fileSize?: number;
    mimeType?: string;
    fileName?: string;
    uploadedAt?: string;
    summary?: string;  // Legacy - for backward compatibility
    keyPoints?: string[];
    estimatedReadingTime?: number;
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
const CourseDetailsPage = () => {
  const { id: courseId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();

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
          hasSummaryColumn: !!item.summary,
          hasSummaryMetadata: !!item.metadata?.summary,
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

        {/* Chat Widget - Always show */}
        <CourseChat course={course} />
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
  const [isGeneratingSummary, setIsGeneratingSummary] = useState(false);
  
  // Enhanced debug logging for content
  console.log('📄 CONTENT_DISPLAY: ContentItem rendering:', {
    id: content.id,
    title: content.title,
    contentType: content.contentType,
    hasMetadata: !!content.metadata,
    hasSummaryColumn: !!content.summary,
    hasSummaryMetadata: !!content.metadata?.summary,
    summaryLength: content.summary?.length || content.metadata?.summary?.length,
    fileKey: content.fileKey,
    url: content.url
  });
  
  // Additional specific debug logging for metadata content
  if (content.metadata) {
    console.log('📝 CONTENT_METADATA:', {
      fileName: content.metadata.fileName,
      fileSize: content.metadata.fileSize,
      mimeType: content.metadata.mimeType,
      uploadedAt: content.metadata.uploadedAt,
      summary: content.metadata.summary ? 
        `${content.metadata.summary.substring(0, 50)}...` : 
        'No summary available'
    });
  }
  
  // Log status for debugging
  console.log('🔄 CONTENT_STATUS:', {
    id: content.id,
    status: content.status || 'unknown',
    error: content.error || 'none'
  });
  
  // Function to trigger summary generation for pending documents
  const generateSummary = async () => {
    try {
      setIsGeneratingSummary(true);
      console.log('🔄 Generating summary for content:', content.id);
      
      // Update UI status immediately to show processing
      toast({
        title: 'Summary generation started',
        description: 'Starting summary generation process...',
        variant: 'default',
      });
      
      const response = await fetch(`/api/content/${content.id}/generate-summary`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to generate summary');
      }
      
      const data = await response.json();
      
      toast({
        title: 'Summary generation in progress',
        description: 'Processing has started. This may take a minute to complete.',
        variant: 'default',
      });
      
      // Refresh the content data to show updated status
      queryClient.invalidateQueries({ queryKey: [`/api/courses/${data.courseId}/content`] });
    } catch (error) {
      console.error('Error generating summary:', error);
      toast({
        title: 'Summary generation failed',
        description: error.message || 'Failed to generate summary',
        variant: 'destructive',
      });
    } finally {
      setIsGeneratingSummary(false);
    }
  };
  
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

  return (
    <div className="flex items-start space-x-4 p-4 rounded-lg border">
      <div className="flex-shrink-0">
        {getIcon()}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-medium text-gray-900">{content.title}</h4>
          {content.metadata?.fileSize && (
            <span className="text-xs text-muted-foreground">
              {formatFileSize(content.metadata.fileSize)}
            </span>
          )}
        </div>
        
        {content.description && (
          <p className="mt-1 text-sm text-gray-500">{content.description}</p>
        )}
        
        {/* Display processing status */}
        {content.status === 'processing' && (
          <div className="mt-2 flex items-center space-x-2 text-xs text-amber-600">
            <Loader2 className="h-3 w-3 animate-spin" />
            <span>Processing document...</span>
          </div>
        )}
        
        {content.status === 'pending' && (
          <div className="mt-2 flex items-center space-x-2 text-xs text-blue-600">
            <Clock className="h-3 w-3" />
            <span>Waiting to process document...</span>
          </div>
        )}
        
        {content.status === 'error' && (
          <div className="mt-2 flex items-center space-x-2 text-xs text-red-600">
            <AlertCircle className="h-3 w-3" />
            <span>Error processing document: {content.error || 'Unknown error'}</span>
          </div>
        )}
        
        {/* Display document summary if available - check dedicated column first, then metadata */}
        {content.summary || content.metadata?.summary ? (
          <div className="mt-3 mb-2 bg-muted/50 p-3 rounded-md">
            <p className="text-xs font-medium text-muted-foreground mb-1">Summary:</p>
            <p className="text-sm">{content.summary || content.metadata?.summary}</p>
          </div>
        ) : (
          <div className="mt-1 text-xs text-muted-foreground">
            {content.metadata ? 'No summary available' : 'No metadata available'}
          </div>
        )}
        
        <div className="flex flex-wrap items-center gap-4 mt-2">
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
          
          {/* Generate Summary button - show only if document is in 'pending' status */}
          {content.contentType === 'document' && content.status === 'pending' && content.fileKey && (
            <Button 
              variant="outline" 
              size="sm" 
              onClick={generateSummary}
              disabled={isGeneratingSummary}
              className="h-7 text-xs"
            >
              {isGeneratingSummary ? (
                <>
                  <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Brain className="mr-1 h-3 w-3" />
                  Generate Summary
                </>
              )}
            </Button>
          )}
        </div>
      </div>
      {content.isRequired && (
        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-red-100 text-red-800">
          Required
        </span>
      )}
    </div>
  );
};

const CourseChat = ({ course }: { course: Course }) => {
  const [message, setMessage] = useState("");
  const [chatHistory, setChatHistory] = useState<Array<{
    role: 'user' | 'assistant';
    content: string;
    timestamp: string;
    sources?: Array<{ file: string; score: number }>;
  }>>([]);
  const { toast } = useToast();
  const [error, setError] = useState<string | null>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  const chatMutation = useMutation({
    mutationFn: async (message: string) => {
      const response = await fetch('https://hljr7m0bq6.execute-api.ap-south-1.amazonaws.com/dev/query', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          query: message,
          courseId: course.id,
          courseName: course.title
        })
      });

      const responseText = await response.text();

      try {
        const outerData = JSON.parse(responseText);
        const middleData = outerData.body;
        const innerData = typeof middleData.body === 'string'
          ? JSON.parse(middleData.body)
          : middleData.body;

        if (!innerData.answer) {
          throw new Error('No answer found in the response');
        }

        return {
          answer: innerData.answer,
          sources: innerData.sources || []
        };

      } catch (error: any) {
        throw new Error(`Failed to parse chat response: ${error.message}`);
      }
    },
    onSuccess: (data) => {
      const newMessage = {
        role: 'assistant' as const,
        content: data.answer,
        timestamp: new Date().toISOString(),
        sources: data.sources
      };

      setChatHistory(prev => [...prev, newMessage]);
      setMessage("");
      setError(null);

      if (chatContainerRef.current) {
        chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
      }
    },
    onError: (error: Error) => {
      setError(error.message);
      toast({
        title: "Failed to send message",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;

    const userMessage = {
      role: 'user' as const,
      content: message,
      timestamp: new Date().toISOString()
    };
    setChatHistory(prev => [...prev, userMessage]);
    chatMutation.mutate(message);
  };

  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [chatHistory]);


  return (
    <div className="fixed bottom-4 right-4 z-50 bg-background border rounded-lg shadow-lg w-[400px] flex flex-col">
      <div className="p-4 border-b flex items-center bg-primary text-primary-foreground rounded-t-lg">
        <Brain className="h-5 w-5 mr-2" />
        <h3 className="font-semibold">Course Assistant</h3>
      </div>

      <div
        ref={chatContainerRef}
        className="flex-1 h-[400px] overflow-y-auto p-4 space-y-4"
      >
        {chatHistory.map((msg, index) => (
          <div
            key={index}
            className={`flex ${
              msg.role === "user" ? "justify-end" : "justify-start"
            }`}
          >
            <div
              className={`max-w-[80%] rounded-lg px-4 py-2 ${
                msg.role === "user"
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted"
              }`}
            >
              <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
              <div className="mt-2 text-xs opacity-70">
                <time dateTime={msg.timestamp}>
                  {new Date(msg.timestamp).toLocaleTimeString()}
                </time>
              </div>
              {'sources' in msg && msg.sources && msg.sources.length > 0 && (
                <div className="mt-2 text-xs border-t pt-2">
                  <p className="font-medium">Sources:</p>
                  <ul className="list-disc list-inside">
                    {msg.sources.map((source: any, idx: number) => (
                      <li key={idx} className="opacity-70">
                        {source.file} ({Math.round(source.score * 100)}% match)
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        ))}
        {chatMutation.isPending && (
          <div className="flex justify-center py-4">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        )}
      </div>

      <div className="p-4 border-t">
        <form onSubmit={handleSendMessage}>
          <div className="flex gap-2">
            <Input
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Ask about the course materials..."
              disabled={chatMutation.isPending}
              className="flex-1"
            />
            <Button
              type="submit"
              disabled={chatMutation.isPending || !message.trim()}
              size="icon"
            >
              {chatMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </Button>
          </div>
          {error && (
            <p className="text-sm text-destructive mt-2">{error}</p>
          )}
        </form>
      </div>
    </div>
  );
};

const UploadContentDialog = ({ courseId, onUploadSuccess }: { courseId: number; onUploadSuccess: () => void }) => {
  const { toast } = useToast();
  const [isUploading, setIsUploading] = useState(false);
  const [skipSummary, setSkipSummary] = useState(true); // Default to skip summary generation during upload
  const queryClient = useQueryClient();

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
        console.log("⬆️ UPLOAD: Skip summary generation:", skipSummary);
        
        // Use a longer timeout for larger files
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 300000); // 5 minute timeout
        
        // Append skipSummary flag to the URL as a query parameter
        const url = `/api/courses/${courseId}/content${skipSummary ? '?skipSummary=true' : ''}`;
        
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
      if (skipSummary && data.data?.id) {
        description += ". Click 'Generate Summary' once it appears in the list.";
      }
      
      toast({
        title: "Content uploaded successfully",
        description: description,
        variant: "default"
      });
      
      form.reset();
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
        skipSummary: skipSummary,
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
    <Dialog>
      <DialogTrigger asChild>
        <Button>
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
          
          {/* Option to skip summary generation */}
          <div className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
            <Checkbox
              checked={skipSummary}
              onCheckedChange={(checked) => setSkipSummary(!!checked)}
              id="skipSummary"
            />
            <div className="space-y-1 leading-none">
              <label
                htmlFor="skipSummary"
                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
              >
                Two-step Upload Process
              </label>
              <p className="text-sm text-muted-foreground">
                Upload the document first, then generate the summary later (recommended for large files)
              </p>
            </div>
          </div>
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
          bucketName: "a3cend-kb", // Default bucket name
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