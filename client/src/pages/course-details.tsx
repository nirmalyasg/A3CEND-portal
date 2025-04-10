import { useState, useRef, useEffect, useMemo } from "react";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Brain, Settings, Upload, Send, ArrowLeft, BookOpen,
  Clock, BarChart, Edit, File, FileText, LinkIcon, Video, Music,
  Lightbulb, CalendarCheck, Users, BookMarked, AlertCircle,
  AlertTriangle, CheckCircle, ChevronDown, ChevronRight, Info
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
import { CourseContentItem } from "@/components/course-content-item";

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

  const { data: courseContentResponse, isLoading: isLoadingContent } = useQuery<{ success: boolean, data: any[] }>({
    queryKey: [`/api/courses/${courseId}/content`],
    enabled: !!courseId
  });
  
  // Extract the actual content array from the response
  const courseContent = courseContentResponse?.data;
  
  // Log content details for debugging
  useEffect(() => {
    if (courseContent && Array.isArray(courseContent)) {
      console.log('Course content loaded:', {
        courseId,
        contentCount: courseContent.length || 0,
        contents: courseContent.map(item => ({
          id: item.id,
          title: item.title,
          hasFileKey: !!item.fileKey,
          url: item.url,
          fileKey: item.fileKey,
          status: item.status
        }))
      });
    } else if (courseContent) {
      console.log('Course content is not an array:', typeof courseContent, courseContent);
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

  // Filter skills to only include those associated with this course
  const courseSkills = skills?.filter(skill => 
    course.skillIds?.includes(skill.id)
  ) || [];

  return (
    <DashboardLayout courseId={courseId}>
      <div className="p-6">
        {/* Breadcrumb Navigation */}
        <nav className="flex mb-6 text-sm" aria-label="Breadcrumb">
          <ol className="inline-flex items-center space-x-1 md:space-x-3">
            <li className="inline-flex items-center">
              <Button variant="link" className="p-0 h-auto text-gray-700 hover:text-primary" onClick={() => navigate("/dashboard")}>
                Dashboard
              </Button>
            </li>
            <li>
              <div className="flex items-center">
                <ChevronRight className="h-4 w-4 text-gray-400" />
                <Button variant="link" className="p-0 ml-1 h-auto text-gray-700 hover:text-primary" onClick={() => navigate("/courses")}>
                  Courses
                </Button>
              </div>
            </li>
            <li aria-current="page">
              <div className="flex items-center">
                <ChevronRight className="h-4 w-4 text-gray-400" />
                <span className="ml-1 text-gray-500 md:ml-2 font-medium">
                  {course.title}
                </span>
              </div>
            </li>
          </ol>
        </nav>

        {/* Course Title and Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold">{course.title}</h1>
            <p className="text-muted-foreground mt-2">{course.description}</p>
          </div>
          {user?.isAdmin && (
            <div className="flex space-x-2 mt-4 md:mt-0">
              <AssignCourseForm courseId={course.id} />
              <CourseEditDialog course={course} />
            </div>
          )}
        </div>

        {/* Quick info bar - status badges */}
        <div className="flex flex-wrap gap-3 mb-6">
          <div className="flex items-center gap-2 px-3 py-2 bg-gray-100 rounded-md">
            <Clock className="h-4 w-4 text-gray-600" />
            <span className="text-sm">{course.estimatedDuration} minutes</span>
          </div>
          <div className="flex items-center gap-2 px-3 py-2 bg-gray-100 rounded-md">
            <BarChart className="h-4 w-4 text-gray-600" />
            <span className="text-sm capitalize">{course.difficulty} level</span>
          </div>
          {course.isActive ? (
            <div className="flex items-center gap-2 px-3 py-2 bg-green-100 rounded-md">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <span className="text-sm text-green-800">Active</span>
            </div>
          ) : (
            <div className="flex items-center gap-2 px-3 py-2 bg-red-100 rounded-md">
              <AlertCircle className="h-4 w-4 text-red-600" />
              <span className="text-sm text-red-800">Inactive</span>
            </div>
          )}
          {(course as any).isPublished !== undefined && (
            (course as any).isPublished ? 
              <div className="flex items-center gap-2 px-3 py-2 bg-blue-100 rounded-md">
                <BookMarked className="h-4 w-4 text-blue-600" />
                <span className="text-sm text-blue-800">Published</span>
              </div>
            : 
              <div className="flex items-center gap-2 px-3 py-2 bg-orange-100 rounded-md">
                <FileText className="h-4 w-4 text-orange-600" />
                <span className="text-sm text-orange-800">Draft</span>
              </div>
          )}
        </div>

        {/* Admin navigation buttons */}
        <div className="flex flex-wrap gap-2 mb-6">
          {user?.isAdmin && (
            <>
              <Button 
                variant="outline" 
                size="sm" 
                className="bg-white"
                onClick={() => navigate(`/courses/${courseId}/enrollments`)}
              >
                <Users className="h-4 w-4 mr-2" />
                Enrollments
              </Button>
              
              <UploadContentDialog
                courseId={course.id}
                onUploadSuccess={() => {
                  // queryClient.invalidateQueries is handled inside the UploadContentDialog component
                }}
                buttonClassName="bg-white"
                buttonSize="sm"
              />
            </>
          )}
        </div>

        {/* Skills and Learning Objectives top section */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          {/* Skills Section */}
          {courseSkills.length > 0 && (
            <Card className="bg-gradient-to-r from-blue-50 to-white border-blue-100">
              <CardHeader className="pb-2">
                <div className="flex items-center">
                  <div className="bg-primary/10 p-2 rounded-full mr-3">
                    <Lightbulb className="h-5 w-5 text-primary" />
                  </div>
                  <CardTitle className="text-lg">Required Skills</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {courseSkills.map(skill => (
                    <Badge key={skill.id} variant="secondary" className="mb-1 bg-primary/10 text-primary hover:bg-primary/20">
                      {skill.name}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
          
          {/* Learning Objectives */}
          {course.learningObjectives && course.learningObjectives.length > 0 && (
            <Card className="bg-gradient-to-r from-blue-50 to-white border-blue-100">
              <CardHeader className="pb-2">
                <div className="flex items-center">
                  <div className="bg-primary/10 p-2 rounded-full mr-3">
                    <BookMarked className="h-5 w-5 text-primary" />
                  </div>
                  <CardTitle className="text-lg">Learning Objectives</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <ul className="list-disc pl-5 space-y-1">
                  {course.learningObjectives.map((objective, index) => (
                    <li key={index} className="text-muted-foreground">{objective}</li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Main content area */}
        <div className="space-y-6 max-w-[1000px] mx-auto">
          {/* Course Content header */}
          <div className="border rounded-md p-6 bg-white shadow-sm">
            <h2 className="text-xl font-semibold mb-6 flex items-center border-b pb-3">
              <BookOpen className="h-6 w-6 mr-3 text-primary" />
              Course Content
            </h2>
          
            {/* Course Content Section */}
            {isLoadingContent ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : (!courseContent || !Array.isArray(courseContent) || courseContent.length === 0) ? (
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
                <CollapsibleContentSections 
                  courseContent={courseContent} 
                  isAdmin={user?.isAdmin}
                />
              </div>
            )}
          </div>
        </div>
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

// ContentItem component removed, using CourseContentItem directly

// Collapsible Content Sections Component
const CollapsibleContentSections = ({ 
  courseContent, 
  isAdmin 
}: { 
  courseContent: CourseContent[] | undefined, 
  isAdmin?: boolean 
}) => {
  // Create a Map to track which categories are expanded
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({});
  
  // Add content type filter
  const [activeFilter, setActiveFilter] = useState<string>("all");
  
  // Get unique content types
  const contentTypes = useMemo(() => {
    const types = new Set<string>();
    (Array.isArray(courseContent) ? courseContent : []).forEach(content => {
      const type = getContentType(content);
      types.add(type);
    });
    return Array.from(types);
  }, [courseContent]);
  
  // Filter content based on selected filter
  const filteredContent = useMemo(() => {
    if (activeFilter === "all") {
      return courseContent;
    }
    return (Array.isArray(courseContent) ? courseContent : []).filter(content => {
      return getContentType(content) === activeFilter;
    });
  }, [courseContent, activeFilter]);
  
  // Group content by category
  const contentByCategory = (Array.isArray(filteredContent) ? filteredContent : []).reduce((acc, content) => {
    const category = content.category || 'Uncategorized';
    if (!acc[category]) acc[category] = [];
    acc[category].push(content);
    return acc;
  }, {} as Record<string, CourseContent[]>);
  
  // Helper function to determine content type
  function getContentType(content: CourseContent): string {
    if (content.contentType === 'video' || (content.url && content.url.includes('youtu'))) {
      return 'video';
    } else if (content.fileKey && content.fileKey.match(/\.(pdf)$/i)) {
      return 'pdf';
    } else if (content.fileKey && content.fileKey.match(/\.(docx?|xlsx?|pptx?|csv|txt)$/i)) {
      return 'document';
    } else if (content.fileKey && content.fileKey.match(/\.(mp3|wav|ogg)$/i)) {
      return 'audio';
    } else {
      return 'other';
    }
  }
  
  // Initialize all categories as expanded by default
  useEffect(() => {
    const initialExpanded: Record<string, boolean> = {};
    Object.keys(contentByCategory).forEach(category => {
      initialExpanded[category] = true;
    });
    setExpandedCategories(initialExpanded);
  }, [courseContent?.length, activeFilter]);
  
  // Toggle category expansion
  const toggleCategory = (category: string) => {
    setExpandedCategories(prev => ({
      ...prev,
      [category]: !prev[category]
    }));
  };
  
  // Icons for content types
  const contentTypeIcons = {
    all: <FileText className="h-4 w-4 mr-2" />,
    video: <Video className="h-4 w-4 mr-2" />,
    pdf: <FileText className="h-4 w-4 mr-2" />,
    document: <FileText className="h-4 w-4 mr-2" />,
    audio: <Music className="h-4 w-4 mr-2" />,
    other: <FileText className="h-4 w-4 mr-2" />
  };

  // Content type readable labels
  const contentTypeLabels = {
    all: "All Content",
    video: "Videos",
    pdf: "PDF Documents",
    document: "Documents",
    audio: "Audio Files",
    other: "Other Files"
  };

  return (
    <>
      {/* Content type filter tabs */}
      <div className="mb-4">
        <div className="flex flex-wrap gap-2 p-1 border border-gray-200 rounded-lg bg-gray-50">
          <Button
            variant={activeFilter === "all" ? "default" : "ghost"}
            size="sm"
            onClick={() => setActiveFilter("all")}
            className="flex items-center"
          >
            {contentTypeIcons.all}
            All Content
          </Button>
          
          {contentTypes.map(type => (
            <Button
              key={type}
              variant={activeFilter === type ? "default" : "ghost"}
              size="sm"
              onClick={() => setActiveFilter(type)}
              className="flex items-center"
            >
              {contentTypeIcons[type as keyof typeof contentTypeIcons] || contentTypeIcons.other}
              {contentTypeLabels[type as keyof typeof contentTypeLabels] || type}
            </Button>
          ))}
        </div>
      </div>

      {/* Show message when no content matches the filter */}
      {Object.keys(contentByCategory).length === 0 && (
        <div className="text-center py-6 border border-dashed border-gray-200 rounded-lg bg-gray-50">
          <div className="text-gray-500 mb-2">No {activeFilter !== "all" ? contentTypeLabels[activeFilter as keyof typeof contentTypeLabels]?.toLowerCase() : "content"} found</div>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => setActiveFilter("all")}
            className="mt-2"
          >
            Show All Content
          </Button>
        </div>
      )}
      
      {Object.entries(contentByCategory).map(([category, contents]) => (
        <div key={category} className="space-y-2 border border-gray-200 rounded-md p-0 overflow-hidden shadow-sm">
          <button 
            onClick={() => toggleCategory(category)}
            className="w-full text-left font-semibold text-lg flex items-center justify-between p-4 hover:bg-slate-50 bg-gray-50 border-b border-gray-200"
          >
            <div className="flex items-center">
              <div className="bg-primary/10 p-2 rounded-full mr-3">
                <FileText className="h-5 w-5 text-primary" />
              </div>
              <div>
                <span className="font-medium">{category}</span>
                <Badge variant="outline" className="ml-3 bg-white">
                  {contents.length} {contents.length === 1 ? 'item' : 'items'}
                </Badge>
              </div>
            </div>
            <div className="bg-white p-1 rounded-full border border-gray-200">
              {expandedCategories[category] ? (
                <ChevronDown className="h-5 w-5 text-primary" />
              ) : (
                <ChevronRight className="h-5 w-5 text-primary" />
              )}
            </div>
          </button>
          
          {expandedCategories[category] && (
            <div className="p-4 pt-3 space-y-3">
              {contents.map(content => (
                <CourseContentItem key={content.id} content={content} isAdmin={isAdmin} />
              ))}
            </div>
          )}
        </div>
      ))}
    </>
  );
};

// Course Assistant feature temporarily disabled
/* 
const CourseChat = ({ course }: { course: Course }) => {
  // Implementation temporarily removed
  return null;
};
*/

const UploadContentDialog = ({ 
  courseId, 
  onUploadSuccess,
  buttonClassName = "",
  buttonSize = "default"
}: { 
  courseId: number; 
  onUploadSuccess: () => void;
  buttonClassName?: string;
  buttonSize?: "default" | "sm" | "lg"
}) => {
  const { toast } = useToast();
  const [isUploading, setIsUploading] = useState(false);
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [contentType, setContentType] = useState<'file' | 'video'>('file');
  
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
      videoUrl: "",
      summary: "",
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
        contentType: contentType,
        isRequired: data.isRequired,
        fileInfo: data.file ? {
          name: data.file.name,
          type: data.file.type,
          size: data.file.size
        } : null,
        videoUrl: data.videoUrl || null,
        summary: data.summary || null
      });
      
      // File upload validation for file content type
      if (contentType === 'file') {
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
      }
      // Video URL validation for video content type
      else if (contentType === 'video') {
        if (!data.videoUrl) {
          console.log("Upload cancelled: No video URL provided");
          toast({
            title: "Please enter a video URL",
            variant: "destructive"
          });
          return;
        }
        
        // Simple URL validation
        try {
          new URL(data.videoUrl);
        } catch (urlError) {
          console.log("Invalid URL format:", data.videoUrl);
          toast({
            title: "Invalid URL format",
            description: "Please enter a valid URL including http:// or https://",
            variant: "destructive"
          });
          return;
        }
        
        // Check for duplicate video URLs
        if (existingContent && existingContent.length > 0) {
          const duplicateVideo = existingContent.find(content => {
            return content.url === data.videoUrl;
          });
          
          if (duplicateVideo) {
            console.log(`Duplicate video URL detected: ${data.videoUrl}`);
            toast({
              title: "Video URL already exists",
              description: "This video URL has already been added to this course.",
              variant: "destructive"
            });
            return;
          }
        }
      }

      console.log("Creating FormData for upload...");
      const formData = new FormData();
      
      // Common form fields for both content types
      formData.append("title", data.title.trim());
      formData.append("description", data.description?.trim() || "");
      formData.append("category", data.category.trim());
      formData.append("isRequired", String(data.isRequired));
      formData.append("courseId", courseId.toString());
      formData.append("contentType", contentType); // Add content type to identify if it's a file or video
      
      // Content type specific fields
      if (contentType === 'file') {
        formData.append("file", data.file);
      } else if (contentType === 'video') {
        formData.append("videoUrl", data.videoUrl.trim());
        formData.append("summary", data.summary?.trim() || "");
      }
      
      // Log form data entries for debugging
      console.log("FormData entries:");
      for (const pair of Array.from(formData.entries())) {
        // Don't log the actual file content, just its name
        const valueToPrint = pair[0] === 'file' && data.file ? `[File: ${data.file.name}]` : pair[1];
        console.log(`- ${pair[0]}: ${valueToPrint}`);
      }
      
      console.log("FormData created successfully", {
        courseId,
        contentType,
        ...(contentType === 'file' ? {
          fileSize: data.file.size,
          fileName: data.file.name,
          fileType: data.file.type
        } : {
          videoUrl: data.videoUrl,
          summary: data.summary ? `${data.summary.substring(0, 30)}...` : 'None'
        })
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
        <Button 
          onClick={() => setDialogOpen(true)}
          className={buttonClassName}
          size={buttonSize}
          variant="outline"
        >
          <Upload className="mr-2 h-4 w-4" />
          Upload Content
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Upload Course Content</DialogTitle>
          <DialogDescription className="text-sm">
            Add files or video links to this course.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
          {/* Content Type Selection */}
          <div className="flex items-center space-x-4 mb-2">
            <div className="flex items-center space-x-2">
              <Button
                type="button"
                variant={contentType === "file" ? "default" : "outline"}
                size="sm"
                onClick={() => setContentType("file")}
              >
                <File className="mr-2 h-4 w-4" />
                File Upload
              </Button>
            </div>
            <div className="flex items-center space-x-2">
              <Button
                type="button"
                variant={contentType === "video" ? "default" : "outline"}
                size="sm"
                onClick={() => setContentType("video")}
              >
                <Video className="mr-2 h-4 w-4" />
                Video Link
              </Button>
            </div>
          </div>
          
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
          
          {contentType === "file" ? (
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
                      required={contentType === "file"}
                    />
                  </FormControl>
                  <FormDescription className="text-xs">
                    Supported file types: PDF, Word, PowerPoint, Excel, and media files.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          ) : (
            <>
              <FormField
                control={form.control}
                name="videoUrl"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Video URL</FormLabel>
                    <FormControl>
                      <Input 
                        {...field} 
                        placeholder="https://www.youtube.com/watch?v=example" 
                        required={contentType === "video"}
                      />
                    </FormControl>
                    <FormDescription className="text-xs">
                      Enter a video URL from YouTube, Vimeo, or other video platforms.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="summary"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Video Summary</FormLabel>
                    <FormControl>
                      <Textarea 
                        {...field} 
                        placeholder="Enter a summary of the video content..." 
                        className="min-h-[80px]"
                      />
                    </FormControl>
                    <FormDescription className="text-xs">
                      Provide a summary of the video to help learners understand its content.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </>
          )}
          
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
                  <FormDescription className="text-xs">
                    Mark this content as required for course completion
                  </FormDescription>
                </div>
              </FormItem>
            )}
          />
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

// Type definitions should be before component usage
type CourseFormat = "self-paced" | "instructor-led" | "hybrid";
type DifficultyLevel = "beginner" | "intermediate" | "advanced";

export default CourseDetailsPage;
const BEDROCK_MODELS = [
  "anthropic.claude-v2",
  "anthropic.claude-v1",
  "amazon.titan-text-express-v1",
  "ai21.j2-ultra-v1"
] as const;

const BUCKET_NAME = "a3cend-kb";