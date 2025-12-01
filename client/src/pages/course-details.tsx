import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest } from "@/lib/queryClient";
import { Course } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import {
  TooltipProvider,
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from "@/components/ui/tooltip";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Brain,
  Settings,
  Upload,
  Send,
  ArrowLeft,
  BookOpen,
  Clock,
  BarChart,
  Edit,
  File,
  FileText,
  LinkIcon,
  Video,
  Music,
  Lightbulb,
  CalendarCheck,
  Users,
  BookMarked,
  AlertCircle,
  AlertTriangle,
  CheckCircle,
  ChevronDown,
  ChevronRight,
  Info,
  Plus,
  ClipboardList,
  Home,
  Mail,
  UserPlus,
  Briefcase,
  CreditCard,
} from "lucide-react";
import { Loader2, X } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useNavigate, useParams } from "react-router-dom";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import AssignCourseForm from "@/components/courses/AssignCourseForm";
import { CourseContentItem } from "@/components/course-content-item";
import { createCoachNavSections } from "@/pages/coach-dashboard-updated";
// Constants for the knowledge base creation steps
const CREATION_STEPS = [
  "details",
  "vector-store",
  "data-source",
  "embeddings",
  "review",
] as const;

// Knowledge Base Settings Schema
const knowledgeBaseSchema = z.object({
  name: z
    .string()
    .min(1, "Name is required")
    .max(50, "Maximum 50 characters")
    .regex(
      /^[a-zA-Z0-9-]+$/,
      "Only alphanumeric characters and hyphens are allowed",
    ),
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
      fileTypes: z.array(z.string()),
    }),
  }),
  embeddingModel: z.object({
    modelId: z.string().default("amazon.titan-embed-text-v1"),
    maxTokens: z.number().min(1).max(4096),
    chunkSize: z.number().min(1).max(1000),
    overlapSize: z.number().min(0).max(100),
  }),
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
  status?: "pending" | "processing" | "completed" | "error";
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
  category: z.string().min(1, "Category is required"),
  format: z.enum(COURSE_FORMATS),
  difficulty: z.enum(DIFFICULTY_LEVELS),
  estimatedDuration: z.number().min(1, "Duration must be at least 1 minute"),
  isActive: z.boolean(),
  isPublished: z.boolean(),
  skillIds: z.array(z.number()),
  prerequisites: z.object({
    requiredSkills: z.array(z.string()).optional(),
    requiredCourses: z.array(z.string()).optional(),
    recommendedSkills: z.array(z.string()).optional(),
  }),
  learningObjectives: z.array(z.string()).optional(),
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
  const { data: courseResponse, isLoading: isLoadingCourse } = useQuery<{
    success: boolean;
    data: Course;
  }>({
    queryKey: [`/api/courses/${courseId}`],
    enabled: !!courseId,
    refetchOnWindowFocus: false,
    staleTime: 300000, // 5 minutes
    onSuccess: (response) => {
      console.log("Course data loaded successfully:", response);
    },
    onError: (error) => {
      console.error("Error loading course data:", error);
    },
  });

  // Extract the course data from the response
  const course = courseResponse?.data;

  const { data: courseContentResponse, isLoading: isLoadingContent } =
    useQuery<{ success: boolean; data: any[] }>({
      queryKey: [`/api/courses/${courseId}/content`],
      enabled: !!courseId,
    });

  // Extract the actual content array from the response
  const courseContent = courseContentResponse?.data;

  // Log content details for debugging
  useEffect(() => {
    if (courseContent && Array.isArray(courseContent)) {
      console.log("Course content loaded:", {
        courseId,
        contentCount: courseContent.length || 0,
        contents: courseContent.map((item) => ({
          id: item.id,
          title: item.title,
          hasFileKey: !!item.fileKey,
          url: item.url,
          fileKey: item.fileKey,
          status: item.status,
        })),
      });
    } else if (courseContent) {
      console.log(
        "Course content is not an array:",
        typeof courseContent,
        courseContent,
      );
    }
  }, [courseId, courseContent]);

  const { data: skills } = useQuery<Skill[]>({
    queryKey: ["/api/skill-framework/skills"],
    enabled: !!courseId,
  });

  // Query to check if current user is enrolled in this course
  const { data: userEnrollments, isLoading: isLoadingEnrollments } = useQuery<any[]>({
    queryKey: ["/api/enrollments"],
    enabled: !!user?.id && user?.userType === 'learner',
    refetchOnWindowFocus: false,
  });

  // Find current user's enrollment for this course
  const courseEnrollment = userEnrollments?.find(
    enrollment => enrollment.type === 'course' && enrollment.courseId === numericCourseId
  );

  // Mutation to mark course as complete
  const markCourseCompleteMutation = useMutation({
    mutationFn: async () => {
      if (!courseEnrollment?.id) {
        throw new Error("No enrollment found for this course");
      }
      
      return await apiRequest(`/api/enrollments/courses/${courseEnrollment.id}`, {
        method: "PUT",
        body: JSON.stringify({
          status: "completed",
          progressPercentage: 100,
          completedAt: new Date(),
        }),
      });
    },
    onSuccess: () => {
      toast({
        title: "Course Completed! 🎉",
        description: "Your completion has been recorded and will be analyzed for your development goals.",
        duration: 5000,
      });
      
      // Refresh enrollments data
      queryClient.invalidateQueries({ queryKey: ["/api/enrollments"] });
    },
    onError: (error) => {
      console.error("Error completing course:", error);
      toast({
        title: "Failed to Complete Course",
        description: error instanceof Error ? error.message : "Please try again later.",
        variant: "destructive",
      });
    },
  });
  const handleTabChange = (tab: string) => {
    navigate(`/coach-dashboard?tab=${tab}`);
  };
  const isCoach = user?.userType === "coach";
  const isCoachingCompany = user?.userType === "coaching_company";

  // Create full navigation for coaching companies
  const createCoachingCompanyNav = () => [
    {
      id: "overview",
      label: "Company Dashboard", 
      icon: Home,
      items: [
        {
          to: "/coaching-company/dashboard?tab=overview",
          onClick: () => navigate("/coaching-company/dashboard?tab=overview"),
          label: "Company Overview",
          icon: Home,
          active: false,
        },
      ],
    },
    {
      id: "coaches",
      label: "Coach Management",
      icon: Users,
      items: [
        {
          to: "/coaching-company/dashboard?tab=coaches",
          onClick: () => navigate("/coaching-company/dashboard?tab=coaches"),
          label: "My Coaches",
          icon: Users,
          active: false,
        },
        {
          to: "/coaching-company/dashboard?tab=invitations",
          onClick: () => navigate("/coaching-company/dashboard?tab=invitations"),
          label: "Invitations",
          icon: Mail,
          active: false,
        },
        {
          to: "/coaching-company/dashboard?tab=coachees",
          onClick: () => navigate("/coaching-company/dashboard?tab=coachees"),
          label: "My Coachees",
          icon: UserPlus,
          active: false,
        },
      ],
    },
    {
      id: "engagements",
      label: "Business Center",
      icon: Briefcase,
      items: [
        {
          to: "/coaching-company/dashboard?tab=engagements",
          onClick: () => navigate("/coaching-company/dashboard?tab=engagements"),
          label: "Engagements",
          icon: Briefcase,
          active: false,
        },
        {
          to: "/coaching-company/dashboard?tab=clients",
          onClick: () => navigate("/coaching-company/dashboard?tab=clients"),
          label: "Clients",
          icon: Users,
          active: false,
        },
        {
          to: "/coaching-company/dashboard?tab=invoices",
          onClick: () => navigate("/coaching-company/dashboard?tab=invoices"),
          label: "Invoices",
          icon: Settings,
          active: false,
        },
      ],
    },
    {
      id: "financial",
      label: "Financial Management",
      icon: CreditCard,
      items: [
        {
          to: "/coaching-company/dashboard?tab=payment-gateways",
          label: "Payments",
          icon: CreditCard,
        },
        {
          to: "/coaching-company/dashboard?tab=invoices",
          label: "Invoices",
          icon: FileText,
        },
      ],
    },
    {
      id: "learning",
      label: "Learning Management",
      icon: BookOpen,
      active: true,
      items: [
        {
          to: "/coaching-company/dashboard?tab=learning-paths",
          onClick: () => navigate("/coaching-company/dashboard?tab=learning-paths"),
          label: "Learning Paths",
          icon: BookOpen,
          active: false,
        },
        {
          to: "/coaching-company/dashboard?tab=content",
          onClick: () => navigate("/coaching-company/dashboard?tab=content"),
          label: "Content Library",
          icon: BookOpen,
          active: true,
        },
        {
          to: "/coaching-company/dashboard?tab=assessments",
          onClick: () => navigate("/coaching-company/dashboard?tab=assessments"),
          label: "Assessments",
          icon: ClipboardList,
          active: false,
        },
      ],
    },
  ];

const navSections =
  isCoach
      ? createCoachNavSections("assessments", handleTabChange)
      : isCoachingCompany
      ? createCoachingCompanyNav()
      : undefined;
  // Loading states
  if (isLoadingCourse) {
    return (
      <ModernDashboardLayout 
        navSections={navSections}
        initialActiveSection={isCoachingCompany ? "learning" : undefined}
      >
        <div className="flex justify-center items-center min-h-[50vh]">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </ModernDashboardLayout>
    );
  }

  if (!course) {
    return (
      <ModernDashboardLayout 
        navSections={navSections}
        initialActiveSection={isCoachingCompany ? "learning" : undefined}
      >
        <div className="p-6">
          <Button
            variant="ghost"
            onClick={() => navigate("/courses")}
            className="mb-4"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Content Library
          </Button>
          <div className="text-center py-8">
            <p className="text-muted-foreground">Course not found</p>
          </div>
        </div>
      </ModernDashboardLayout>
    );
  }

  // Filter skills to only include those associated with this course
  const courseSkills =
    skills?.filter((skill) => course.skillIds?.includes(skill.id)) || [];
  return (
    <ModernDashboardLayout 
      courseId={courseId} 
      navSections={navSections}
      initialActiveSection={isCoachingCompany ? "learning" : undefined}
    >
      <div className="p-6">
        {/* Breadcrumb Navigation */}
        {!isCoach && (
          <nav className="flex mb-6 text-sm" aria-label="Breadcrumb">
            <ol className="inline-flex items-center space-x-1 md:space-x-3">
              <li className="inline-flex items-center">
                <Button
                  variant="link"
                  className="p-0 h-auto text-gray-700 hover:text-primary"
                  onClick={() => navigate("/dashboard")}
                >
                  Dashboard
                </Button>
              </li>
              <li>
                <div className="flex items-center">
                  <ChevronRight className="h-4 w-4 text-gray-400" />
                  <Button
                    variant="link"
                    className="p-0 ml-1 h-auto text-gray-700 hover:text-primary"
                    onClick={() => navigate("/courses")}
                  >
                    Content Library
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
        )}

        {/* Course Header with Title and Badges */}
        <div className="bg-[#04aac4] text-white rounded-lg p-6 mb-6 shadow-sm">
          <div className="flex flex-col md:flex-row justify-between items-start">
            <div className="mb-4 md:mb-0">
              <h1 className="text-3xl font-bold">{course.title}</h1>
              <p className="text-white/90 mt-2">{course.description}</p>

              {/* Quick info badges in header */}
              <div className="flex flex-wrap gap-3 mt-4">
                <div className="flex items-center gap-2 px-3 py-1 bg-white/20 backdrop-blur-sm rounded-md">
                  <Clock className="h-4 w-4" />
                  <span className="text-sm">
                    {course.estimatedDuration} minutes
                  </span>
                </div>
                <div className="flex items-center gap-2 px-3 py-1 bg-white/20 backdrop-blur-sm rounded-md">
                  <BarChart className="h-4 w-4" />
                  <span className="text-sm capitalize">
                    {course.difficulty} level
                  </span>
                </div>
                {course.isActive ? (
                  <div className="flex items-center gap-2 px-3 py-1 bg-white/20 backdrop-blur-sm rounded-md">
                    <CheckCircle className="h-4 w-4" />
                    <span className="text-sm">Active</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 px-3 py-1 bg-white/20 backdrop-blur-sm rounded-md">
                    <AlertCircle className="h-4 w-4" />
                    <span className="text-sm">Inactive</span>
                  </div>
                )}
              </div>
            </div>

            {/* Right side buttons */}
            {(user?.isAdmin || isCoach) &&(
              <div className="flex space-x-3 ml-auto">
                <AssignCourseForm courseId={course.id} />
               {user?.isAdmin && (
                 <Button
                   variant="default"
                   className="bg-primary text-white hover:bg-primary/90 px-4 font-medium"
                   onClick={() => navigate(`/content/${course.id}/edit`)}
                 >
                   <Edit className="mr-2 h-4 w-4" />
                   Edit Course
                 </Button>
               )}
              </div>
            )}
          </div>
        </div>

        {/* Course Completion Section for Learners */}
        {user?.userType === 'learner' && (
          <div className="mb-6">
            <Card className="border-2">
              <CardContent className="p-6">
                {isLoadingEnrollments ? (
                  <div className="flex items-center justify-center py-4">
                    <Loader2 className="h-6 w-6 animate-spin text-gray-500" />
                    <span className="ml-2 text-gray-500">Loading enrollment status...</span>
                  </div>
                ) : (
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      {/* Enrollment and Completion Status */}
                      {!courseEnrollment ? (
                        <div className="flex items-center space-x-3">
                          <div className="flex items-center justify-center w-10 h-10 bg-gray-100 rounded-full">
                            <BookOpen className="h-5 w-5 text-gray-500" />
                          </div>
                          <div>
                            <h3 className="font-semibold text-gray-900">Not Enrolled</h3>
                            <p className="text-sm text-gray-500">
                              You are not enrolled in this course yet
                            </p>
                          </div>
                        </div>
                    ) : courseEnrollment.status === 'completed' ? (
                      <div className="flex items-center space-x-3">
                        <div className="flex items-center justify-center w-10 h-10 bg-green-100 rounded-full">
                          <CheckCircle className="h-5 w-5 text-green-600" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-green-900">Course Completed! 🎉</h3>
                          <p className="text-sm text-green-600">
                            Completed on {courseEnrollment.completedAt 
                              ? new Date(courseEnrollment.completedAt).toLocaleDateString()
                              : 'Recently'
                            }
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center space-x-3">
                        <div className="flex items-center justify-center w-10 h-10 bg-blue-100 rounded-full">
                          <BookOpen className="h-5 w-5 text-blue-600" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-blue-900">Enrolled & In Progress</h3>
                          <p className="text-sm text-blue-600">
                            Progress: {courseEnrollment.progressPercentage || 0}% complete
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Action Button */}
                  <div className="flex items-center space-x-3">
                    {courseEnrollment && courseEnrollment.status !== 'completed' && (
                      <Button
                        onClick={() => markCourseCompleteMutation.mutate()}
                        disabled={markCourseCompleteMutation.isPending}
                        className="bg-green-600 hover:bg-green-700 text-white px-6 py-2 disabled:opacity-50 disabled:cursor-not-allowed"
                        data-testid="button-mark-complete"
                      >
                        {markCourseCompleteMutation.isPending ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            Completing...
                          </>
                        ) : (
                          <>
                            <CheckCircle className="h-4 w-4 mr-2" />
                            Mark Complete
                          </>
                        )}
                      </Button>
                    )}
                    
                    {courseEnrollment && courseEnrollment.status === 'completed' && (
                      <div className="flex items-center space-x-2 px-4 py-2 bg-green-50 border border-green-200 rounded-md">
                        <CheckCircle className="h-4 w-4 text-green-600" />
                        <span className="text-sm font-medium text-green-800">
                          Activity Tracked
                        </span>
                      </div>
                    )}
                  </div>
                  
                  {/* Progress Bar for Enrolled Users */}
                  {courseEnrollment && courseEnrollment.status !== 'completed' && (
                    <div className="mt-4">
                      <div className="flex items-center justify-between text-sm text-gray-600 mb-2">
                        <span>Course Progress</span>
                        <span>{courseEnrollment.progressPercentage || 0}%</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-blue-600 h-2 rounded-full transition-all duration-300" 
                          style={{ width: `${courseEnrollment.progressPercentage || 0}%` }}
                        ></div>
                      </div>
                    </div>
                  )}
                </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {/* Skills and Objectives Cards - Top row */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 mb-6">
          {/* Skills Section - smaller */}
          <div className="md:col-span-6">
            {courseSkills.length > 0 && (
              <Card className="h-full">
                <CardHeader className="pb-2">
                  <div className="flex items-center">
                    <Lightbulb className="mr-2 h-4 w-4 text-amber-500" />
                    <CardTitle className="text-md">Required Skills</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {courseSkills.map((skill) => (
                      <Badge
                        key={skill.id}
                        variant="secondary"
                        className="mb-1"
                      >
                        {skill.name}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Learning Objectives - smaller */}
          <div className="md:col-span-6">
            {course.learningObjectives &&
              course.learningObjectives.length > 0 && (
                <Card className="h-full">
                  <CardHeader className="pb-2">
                    <div className="flex items-center">
                      <BookMarked className="mr-2 h-4 w-4 text-blue-500" />
                      <CardTitle className="text-md">
                        Learning Objectives
                      </CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <ul className="list-disc pl-5 space-y-1 text-sm">
                      {course.learningObjectives
                        .slice(0, 3)
                        .map((objective, index) => (
                          <li key={index} className="text-muted-foreground">
                            {objective}
                          </li>
                        ))}
                      {course.learningObjectives.length > 3 && (
                        <li className="text-sm text-blue-600">
                          +{course.learningObjectives.length - 3} more
                          objectives
                        </li>
                      )}
                    </ul>
                  </CardContent>
                </Card>
              )}
          </div>
        </div>

        {/* Admin navigation buttons */}
        {user?.isAdmin && (
          <div className="flex flex-wrap gap-2 mb-6">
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
          </div>
        )}

        {/* Main Content Section */}
        <div className="border rounded-md p-6 shadow-sm bg-white">
          <h2 className="text-xl font-semibold mb-4 flex items-center">
            <BookOpen className="h-5 w-5 mr-2 text-[#04aac4]" />
            Course Content
          </h2>

          {/* Course Content Section */}
          {isLoadingContent ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : !courseContent ||
            !Array.isArray(courseContent) ||
            courseContent.length === 0 ? (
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
    </ModernDashboardLayout>
  );
};

const StatCard = ({
  icon: Icon,
  title,
  value,
}: {
  icon: any;
  title: string;
  value: string | number;
}) => (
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
        {typeof value === "string"
          ? value.charAt(0).toUpperCase() + value.slice(1)
          : value}
      </div>
    </CardContent>
  </Card>
);

// ContentItem component removed, using CourseContentItem directly

// Collapsible Content Sections Component
const CollapsibleContentSections = ({
  courseContent,
  isAdmin,
}: {
  courseContent: CourseContent[] | undefined;
  isAdmin?: boolean;
}) => {
  // Create a Map to track which categories are expanded
  const [expandedCategories, setExpandedCategories] = useState<
    Record<string, boolean>
  >({});

  // Group content by category
  const contentByCategory = (
    Array.isArray(courseContent) ? courseContent : []
  ).reduce(
    (acc, content) => {
      const category = content.category || "Uncategorized";
      if (!acc[category]) acc[category] = [];
      acc[category].push(content);
      return acc;
    },
    {} as Record<string, CourseContent[]>,
  );

  // Initialize all categories as expanded by default
  useEffect(() => {
    const initialExpanded: Record<string, boolean> = {};
    Object.keys(contentByCategory).forEach((category) => {
      initialExpanded[category] = true;
    });
    setExpandedCategories(initialExpanded);
  }, [courseContent?.length]);

  // Toggle category expansion
  const toggleCategory = (category: string) => {
    setExpandedCategories((prev) => ({
      ...prev,
      [category]: !prev[category],
    }));
  };

  return (
    <>
      {Object.entries(contentByCategory).map(([category, contents]) => (
        <div key={category} className="space-y-2 border rounded-md p-3">
          <button
            onClick={() => toggleCategory(category)}
            className="w-full text-left font-semibold text-lg flex items-center justify-between p-2 hover:bg-slate-50 rounded"
          >
            <div className="flex items-center">
              <FileText className="h-5 w-5 mr-2 text-primary" />
              <span>{category}</span>
              <Badge variant="outline" className="ml-3">
                {contents.length} {contents.length === 1 ? "item" : "items"}
              </Badge>
            </div>
            {expandedCategories[category] ? (
              <ChevronDown className="h-5 w-5 text-slate-500" />
            ) : (
              <ChevronRight className="h-5 w-5 text-slate-500" />
            )}
          </button>

          {expandedCategories[category] && (
            <div className="grid gap-4 pt-2">
              {contents.map((content) => (
                <CourseContentItem
                  key={content.id}
                  content={content}
                  isAdmin={isAdmin}
                />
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
  buttonSize = "default",
}: {
  courseId: number;
  onUploadSuccess: () => void;
  buttonClassName?: string;
  buttonSize?: "default" | "sm" | "lg";
}) => {
  const { toast } = useToast();
  const [isUploading, setIsUploading] = useState(false);
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [contentType, setContentType] = useState<"file" | "video">("file");

  // Query to get existing content to check for duplicates
  const { data: existingContent } = useQuery<any[]>({
    queryKey: [`/api/courses/${courseId}/content`],
    enabled: !!courseId && dialogOpen,
  });

  const allowedFileTypes = [
    ".pdf",
    ".doc",
    ".docx",
    ".ppt",
    ".pptx",
    ".xls",
    ".xlsx",
    ".odt",
    ".odp",
    ".ods",
    ".mp4",
    ".webm",
    ".mp3",
    ".wav",
    ".ogg",
    ".txt",
    ".csv",
    ".json",
    ".xml",
  ];

  const form = useForm({
    defaultValues: {
      title: "",
      description: "",
      category: "",
      file: null as File | null,
      videoUrl: "",
      summary: "",
      isRequired: false,
    },
  });

  const uploadMutation = useMutation({
    mutationFn: async (data: FormData) => {
      setIsUploading(true);
      try {
        console.log("⬆️ UPLOAD: Starting fetch request to upload content");

        const fileSize = data.get("file") ? (data.get("file") as File).size : 0;
        console.log(
          `⬆️ UPLOAD: File size is ${fileSize} bytes (${Math.round((fileSize / 1024 / 1024) * 100) / 100}MB)`,
        );

        // Use longer timeout for larger files based on file size
        let timeoutMs = 300000; // Default 5 minute timeout
        if (fileSize > 50 * 1024 * 1024) {
          // For files over 50MB
          timeoutMs = 600000; // 10 minute timeout
        }

        console.log(
          `⬆️ UPLOAD: Using ${timeoutMs / 1000} second timeout for upload`,
        );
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
            credentials: "include",
            // Important: Do NOT set Content-Type header manually for FormData
            // The browser will automatically set the correct boundary header
            body: data,
            signal: controller.signal,
          });

          clearTimeout(timeoutId);
          console.log(
            `⬆️ UPLOAD: Received response with status ${response.status}`,
          );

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
            message: responseData.message,
          });

          return responseData;
        } catch (fetchError) {
          clearTimeout(timeoutId);
          console.error("⬆️ UPLOAD: Fetch error:", fetchError);
          throw fetchError;
        }
      } catch (error) {
        console.error("⬆️ UPLOAD: Error in upload mutation:", error);
        if (error.name === "AbortError") {
          throw new Error(
            "Upload request timed out. The file might be too large or the server is busy.",
          );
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
        variant: "default",
      });

      // Reset form and close dialog
      form.reset();
      setDialogOpen(false); // Close the dialog after successful upload
      onUploadSuccess();
      queryClient.invalidateQueries({
        queryKey: [`/api/courses/${courseId}/content`],
      });
    },
    onError: (error: Error) => {
      console.error("⬆️ UPLOAD: Upload mutation error:", error);
      toast({
        title: "Failed to upload content",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const onSubmit = async (data: any) => {
    try {
      console.log("Upload form submission started with data:", {
        title: data.title,
        description: data.description,
        category: data.category,
        contentType: contentType,
        isRequired: data.isRequired,
        fileInfo: data.file
          ? {
              name: data.file.name,
              type: data.file.type,
              size: data.file.size,
            }
          : null,
        videoUrl: data.videoUrl || null,
        summary: data.summary || null,
      });

      // File upload validation for file content type
      if (contentType === "file") {
        if (!data.file) {
          console.log("Upload cancelled: No file selected");
          toast({
            title: "Please select a file",
            variant: "destructive",
          });
          return;
        }

        const fileExtension = data.file.name.toLowerCase().split(".").pop();
        console.log(`File extension detected: ${fileExtension}`);

        if (!allowedFileTypes.includes(`.${fileExtension}`)) {
          console.log(
            `Invalid file type: ${fileExtension} not in allowed list`,
          );
          toast({
            title: "File type not supported",
            description: `Supported file types: ${allowedFileTypes.join(", ")}`,
            variant: "destructive",
          });
          return;
        }

        // Check for duplicate files by name
        if (existingContent && existingContent.length > 0) {
          const fileName = data.file.name;
          const duplicateContent = existingContent.find((content) => {
            // Check if metadata exists and contains fileName
            if (content.metadata && content.metadata.fileName) {
              return (
                content.metadata.fileName.toLowerCase() ===
                fileName.toLowerCase()
              );
            }
            return false;
          });

          if (duplicateContent) {
            console.log(`Duplicate file detected: ${fileName}`);
            toast({
              title: "File already exists",
              description: `A file with the name "${fileName}" already exists in this course.`,
              variant: "destructive",
            });
            return;
          }
        }
      }
      // Video URL validation for video content type
      else if (contentType === "video") {
        if (!data.videoUrl) {
          console.log("Upload cancelled: No video URL provided");
          toast({
            title: "Please enter a video URL",
            variant: "destructive",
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
            description:
              "Please enter a valid URL including http:// or https://",
            variant: "destructive",
          });
          return;
        }

        // Check for duplicate video URLs
        if (existingContent && existingContent.length > 0) {
          const duplicateVideo = existingContent.find((content) => {
            return content.url === data.videoUrl;
          });

          if (duplicateVideo) {
            console.log(`Duplicate video URL detected: ${data.videoUrl}`);
            toast({
              title: "Video URL already exists",
              description:
                "This video URL has already been added to this course.",
              variant: "destructive",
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
      if (contentType === "file") {
        formData.append("file", data.file);
      } else if (contentType === "video") {
        formData.append("videoUrl", data.videoUrl.trim());
        formData.append("summary", data.summary?.trim() || "");
      }

      // Log form data entries for debugging
      console.log("FormData entries:");
      for (const pair of Array.from(formData.entries())) {
        // Don't log the actual file content, just its name
        const valueToPrint =
          pair[0] === "file" && data.file
            ? `[File: ${data.file.name}]`
            : pair[1];
        console.log(`- ${pair[0]}: ${valueToPrint}`);
      }

      console.log("FormData created successfully", {
        courseId,
        contentType,
        ...(contentType === "file"
          ? {
              fileSize: data.file.size,
              fileName: data.file.name,
              fileType: data.file.type,
            }
          : {
              videoUrl: data.videoUrl,
              summary: data.summary
                ? `${data.summary.substring(0, 30)}...`
                : "None",
            }),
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
                  <Input {...field} required />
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
                  <Input
                    {...field}
                    placeholder="e.g., Introduction, Advanced Topics"
                    required
                  />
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
                      accept={allowedFileTypes.join(",")}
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
                    Supported file types: PDF, Word, PowerPoint, Excel, and
                    media files.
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
                      Enter a video URL from YouTube, Vimeo, or other video
                      platforms.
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
                      Provide a summary of the video to help learners understand
                      its content.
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
            <Button type="submit" disabled={isUploading} className="w-full">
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
  const [currentStep, setCurrentStep] =
    useState<(typeof CREATION_STEPS)[number]>("details");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const queryClient = useQueryClient();

  const getCourseFolderName = (courseId: number, title: string) => {
    const sanitizedTitle = title.toLowerCase().replace(/[^a-z0-9]/g, "-");
    return `course_${courseId}_${sanitizedTitle}`;
  };

  const form = useForm<KnowledgeBaseConfig>({
    resolver: zodResolver(knowledgeBaseSchema),
    defaultValues: {
      name: `knowledge-base-${getCourseFolderName(course.id, course.title)}`,
      description: `Knowledge base for course: ${course.title}`,
      vectorStore: {
        type: "vector",
        dimensions: 1536,
      },
      dataSource: {
        type: "s3",
        config: {
          bucketName: "a3cendkb", // Default bucket name
          prefix: `courses/${getCourseFolderName(course.id, course.title)}`,
          fileTypes: [".pdf", ".txt", ".doc", ".docx"],
        },
      },
      embeddingModel: {
        modelId: "amazon.titan-embed-text-v1",
        maxTokens: 1000,
        chunkSize: 300,
        overlapSize: 50,
      },
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: KnowledgeBaseConfig) => {
      setIsCreating(true);
      try {
        const response = await fetch(
          `/api/courses/${course.id}/knowledge-base/create`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            credentials: "include",
            body: JSON.stringify(data),
          },
        );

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
      queryClient.invalidateQueries({
        queryKey: [`/api/courses/${course.id}`],
      });
      setIsDialogOpen(false);
      toast({
        title: "Knowledge base created successfully",
        description: `Knowledge Base ID: ${data.knowledgeBaseId}`,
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
                  Configure the knowledge base settings for this course. The
                  knowledge base will be created in AWS Bedrock.
                </DialogDescription>
              </DialogHeader>

              {/* Steps Navigation */}
              <div className="flex items-center justify-between border-b mb-6">
                {CREATION_STEPS.map((step, index) => (
                  <button
                    key={step}
                    className={`px-4 py-2 text-sm font-medium relative ${
                      currentStep === step
                        ? "textprimary border-b-2 border-primary"
                        : "text-muted-foreground"
                    }`}
                    onClick={() => setCurrentStep(step)}
                    disabled={isCreating}
                  >
                    <div className="flex items-center space-x-2">
                      <div
                        className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${
                          currentStep === step
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {index + 1}
                      </div>
                      <span>
                        {step
                          .split("-")
                          .map(
                            (word) =>
                              word.charAt(0).toUpperCase() + word.slice(1),
                          )
                          .join(" ")}
                      </span>
                    </div>
                  </button>
                ))}
              </div>

              <Form {...form}>
                <form
                  onSubmit={form.handleSubmit(onSubmit)}
                  className="space-y-6"
                >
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
                              <Input
                                {...field}
                                placeholder="Enter knowledge base name"
                              />
                            </FormControl>
                            <FormMessage />
                            <p className="text-xs text-muted-foreground">
                              Only alphanumeric characters and hyphens are
                              allowed. Maximum 50 characters.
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
                              <Input
                                {...field}
                                placeholder="Enter description"
                              />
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
                                onChange={(e) =>
                                  field.onChange(parseInt(e.target.value))
                                }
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
                                  onChange={(e) =>
                                    field.onChange(parseInt(e.target.value))
                                  }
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
                                  onChange={(e) =>
                                    field.onChange(parseInt(e.target.value))
                                  }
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
                        <h4 className="font-medium mb-2">
                          Knowledge Base Details
                        </h4>
                        <dl className="space-y-2">
                          <div>
                            <dt className="text-sm font-medium">Name</dt>
                            <dd className="text-sm">{form.watch("name")}</dd>
                          </div>
                          <div>
                            <dt className="text-sm font-medium">Description</dt>
                            <dd className="text-sm">
                              {form.watch("description") ||
                                "No description provided"}
                            </dd>
                          </div>
                        </dl>
                      </div>

                      <div className="rounded-lg border p-4">
                        <h4 className="font-medium mb-2">
                          Vector Store Configuration
                        </h4>
                        <dl className="space-y-2">
                          <div>
                            <dt className="text-sm font-medium">Dimensions</dt>
                            <dd className="text-sm">
                              {form.watch("vectorStore.dimensions")}
                            </dd>
                          </div>
                        </dl>
                      </div>

                      <div className="rounded-lg border p-4">
                        <h4 className="font-medium mb-2">Data Source</h4>
                        <dl className="space-y-2">
                          <div>
                            <dt className="text-sm font-medium">Bucket</dt>
                            <dd className="text-sm">
                              {form.watch("dataSource.config.bucketName")}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-sm font-medium">Prefix</dt>
                            <dd className="text-sm">
                              {form.watch("dataSource.config.prefix")}
                            </dd>
                          </div>
                        </dl>
                      </div>

                      <div className="rounded-lg border p-4">
                        <h4 className="font-medium mb-2">Embedding Model</h4>
                        <dl className="space-y-2">
                          <div>
                            <dt className="text-sm font-medium">Model</dt>
                            <dd className="text-sm">
                              {form.watch("embeddingModel.modelId")}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-sm font-medium">Chunk Size</dt>
                            <dd className="text-sm">
                              {form.watch("embeddingModel.chunkSize")}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-sm font-medium">
                              Overlap Size
                            </dt>
                            <dd className="text-sm">
                              {form.watch("embeddingModel.overlapSize")}
                            </dd>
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
                    <Button type="submit" disabled={isCreating}>
                      {isCreating ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Creating Knowledge Base...
                        </>
                      ) : currentStep === "review" ? (
                        "Create Knowledge Base"
                      ) : (
                        "Next"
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
                {course.knowledge_base?.knowledgeBaseId
                  ? "Created"
                  : "Not Created"}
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
                  s3://{course.knowledge_base.bucketName}/courses/
                  {getCourseFolderName(course.id, course.title)}/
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
  const [activeTab, setActiveTab] = useState("basic");
  const tabOrder = ["basic", "details", "prerequisites"];
  const { toast } = useToast();

  // State to track if we need to show the skills confirmation dialog
  const [showSkillsConfirmation, setShowSkillsConfirmation] = useState(false);
  const [nextTabAfterConfirmation, setNextTabAfterConfirmation] = useState<
    string | null
  >(null);
  const queryClient = useQueryClient();

  // Fetch skills for the form - ensure it runs when dialog is open
  // Pre-fetch skills even before dialog is open for better performance
  const {
    data: skills,
    isLoading: isLoadingSkills,
    isSuccess: skillsLoaded,
  } = useQuery<Skill[]>({
    queryKey: ["/api/skill-framework/skills"],
    // Always fetch skills to avoid dialog opening before skills are ready
    staleTime: 5 * 60 * 1000, // Cache skills data for 5 minutes to prevent unnecessary refetches
    retry: 3, // Retry failed requests 3 times
    onSuccess: (data) => {
      console.log("Skills loaded successfully:", data?.length || 0, "skills");
    },
    onError: (error) => {
      console.error("Error loading skills:", error);
      toast({
        title: "Failed to load skills",
        description: "There was an error loading the skills. Please try again.",
        variant: "destructive",
      });
    },
  });

  const form = useForm({
    resolver: zodResolver(updateCourseSchema),
    defaultValues: {
      title: course.title || "",
      description: course.description || "",
      category: course.category || "",
      format: (course.format ||
        "self-paced") as (typeof COURSE_FORMATS)[number],
      difficulty: (course.difficulty ||
        "beginner") as (typeof DIFFICULTY_LEVELS)[number],
      estimatedDuration: course.estimatedDuration || 60,
      isActive: course.isActive || false,
      // Handle isPublished if it exists, otherwise default to false
      isPublished: "isPublished" in course ? course.isPublished : false,
      skillIds: course.skillIds || [],
      prerequisites: {
        requiredSkills: course.prerequisites?.requiredSkills || [],
        requiredCourses: course.prerequisites?.requiredCourses || [],
        recommendedSkills: course.prerequisites?.recommendedSkills || [],
      },
      learningObjectives: course.learningObjectives || [],
    },
    // Prevent auto form submission on field blur
    mode: "onSubmit",
  });

  const updateMutation = useMutation({
    mutationFn: async (data: any) => {
      console.log("Sending update to server with data:", data);

      const response = await fetch(`/api/courses/${course.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error("Error response:", errorText);
        try {
          const error = JSON.parse(errorText);
          throw new Error(error.message || "Failed to update course");
        } catch (e) {
          throw new Error(
            `Failed to update course: ${errorText.substring(0, 100)}...`,
          );
        }
      }

      const responseData = await response.json();
      console.log("Update successful, response:", responseData);
      return responseData;
    },
    onSuccess: (data) => {
      console.log("Mutation success, invalidating queries and closing dialog");

      // Invalidate both the course-specific and content-specific queries
      queryClient.invalidateQueries({
        queryKey: [`/api/courses/${course.id}`],
      });
      queryClient.invalidateQueries({
        queryKey: [`/api/courses/${course.id}/content`],
      });

      // Invalidate the courses list as well
      queryClient.invalidateQueries({ queryKey: ["/api/courses"] });

      // Show success message
      toast({ title: "Course updated successfully" });

      // Reset form and close dialog with a slight delay to ensure data is refreshed
      setTimeout(() => {
        form.reset();
        setEditDialogOpen(false);
      }, 500);
    },
    onError: (error: Error) => {
      console.error("Mutation error:", error);
      toast({
        title: "Failed to update course",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const [skillsConfirmed, setSkillsConfirmed] = useState(false);
  const [pendingSubmitData, setPendingSubmitData] = useState<any>(null);

  // Enhanced function to process form data with better error handling
  const processAndSubmitForm = (data: any) => {
    console.log("Processing form data for submission:", data);

    // Ensure skillIds is an array of numbers and properly convert any string IDs
    let skillIdsAsNumbers: number[] = [];

    try {
      if (Array.isArray(data.skillIds) && data.skillIds.length > 0) {
        skillIdsAsNumbers = data.skillIds.map((id: string | number) => {
          if (typeof id === "string") {
            const parsedId = parseInt(id, 10);
            if (isNaN(parsedId)) {
              console.warn(
                `Invalid skill ID encountered: ${id}, will be filtered out`,
              );
              return NaN;
            }
            return parsedId;
          }
          return id;
        });
        // Filter out any NaN values that might occur from parsing
        skillIdsAsNumbers = skillIdsAsNumbers.filter(
          (id: number) => !isNaN(id),
        );
        console.log("Processed skillIds:", skillIdsAsNumbers);
      } else {
        console.log(
          "No skills selected or skillIds is not an array:",
          data.skillIds,
        );
      }

      // Create the processed data with the correctly handled skillIds
      const processedData = {
        ...data,
        skillIds: skillIdsAsNumbers,
        // Use the category from the form
        category: data.category || course.category, // Fallback to course.category if not provided
        // Make sure these fields are included with proper defaults if missing
        learningObjectives: Array.isArray(data.learningObjectives)
          ? data.learningObjectives
          : [],
        prerequisites: data.prerequisites || {
          requiredSkills: [],
          requiredCourses: [],
          recommendedSkills: [],
        },
      };

      console.log("Processed form data:", processedData);

      // Show notification about the update process
      toast({
        title: "Updating course",
        description: "Saving your changes...",
        variant: "default",
      });

      // Submit the data to the server
      updateMutation.mutate(processedData);
    } catch (error) {
      console.error("Error processing form data:", error);
      toast({
        title: "Error processing form",
        description:
          "There was an error processing your form data. Please try again.",
        variant: "destructive",
      });
    }
  };

  const onSubmit = (data: any, e?: React.BaseSyntheticEvent) => {
    console.log("Submitting form with data:", data);

    // Prevent default form submission behavior if event is provided
    if (e) {
      console.log("Preventing default form submission");
      e.preventDefault();
      e.stopPropagation();
    }

    // Wait for skills to load if they haven't yet
    if (isLoadingSkills) {
      console.log("Skills are still loading, deferring submission...");
      toast({
        title: "Please wait",
        description: "Skills are still loading, please try again in a moment",
        variant: "default",
      });
      return false;
    }

    // Validate that we have the necessary fields
    if (!data.title || data.title.trim() === "") {
      console.error("Missing required field: title");
      toast({
        title: "Missing Information",
        description: "Course title is required",
        variant: "destructive",
      });
      return false;
    }

    // Check if no skills are selected but we're expecting skills
    if (!data.skillIds || data.skillIds.length === 0) {
      // Store the data for later processing
      setPendingSubmitData(data);

      // Only show the confirmation dialog when explicitly submitting the form
      // Not when just navigating between tabs
      if (activeTab === "prerequisites") {
        // Ask for confirmation
        if (
          window.confirm(
            "No skills are selected for this course. Do you want to continue without adding skills?",
          )
        ) {
          console.log("User confirmed - proceeding without skills");
          setSkillsConfirmed(true);
          // We'll process the form after state updates
        } else {
          console.log("Form submission canceled - no skills selected");
          // Focus the skills section to draw user's attention
          document
            .querySelector('[name="skillIds"]')
            ?.scrollIntoView({ behavior: "smooth", block: "center" });
          setPendingSubmitData(null);
          return false; // Cancel form submission
        }
      } else {
        // We're just changing tabs, so allow it without showing the confirmation dialog
        console.log(
          "No skills selected but just changing tabs - no confirmation needed",
        );
        return false;
      }
    } else {
      // Skills are selected, proceed immediately
      processAndSubmitForm(data);
    }

    // Return false to prevent form submission from closing the dialog
    return false;
  };

  // Effect to process the form after skills confirmation
  useEffect(() => {
    if (skillsConfirmed && pendingSubmitData) {
      console.log("Processing form after skills confirmation");
      processAndSubmitForm(pendingSubmitData);
      // Reset states
      setSkillsConfirmed(false);
      setPendingSubmitData(null);
    }
  }, [skillsConfirmed, pendingSubmitData]);

  // Create a separate function to handle dialog close request
  const handleCloseRequest = () => {
    console.log("Dialog close requested, checking conditions...");

    // If update is in progress, prevent closing
    if (updateMutation.isPending) {
      console.log("Preventing dialog close while update is in progress");
      toast({
        title: "Please wait",
        description: "The course is still being updated",
        variant: "destructive",
      });
      return; // Don't close
    }

    // If skills are still loading, prevent closing
    if (isLoadingSkills) {
      console.log("Preventing dialog close while skills are loading");
      toast({
        title: "Please wait",
        description: "Skills are still loading",
        variant: "destructive",
      });
      return; // Don't close
    }

    // If no blocking conditions, close the dialog
    console.log("No blocking conditions, closing dialog");
    setEditDialogOpen(false);
  };

  // Improved dialog open/close handler with better state management
  const handleDialogOpenChange = (open: boolean) => {
    console.log("Dialog open state change requested:", open, {
      isPending: updateMutation.isPending,
      isLoadingSkills,
      editDialogOpen,
    });

    // If trying to close the dialog
    if (!open) {
      // Check if there's an ongoing update
      if (updateMutation.isPending) {
        console.log("Preventing dialog close: update in progress");
        toast({
          title: "Please wait",
          description:
            "Your course is being updated, please wait for it to complete",
          variant: "warning",
        });
        return; // Don't allow dialog to close
      }

      // Check if skills are still loading
      if (isLoadingSkills) {
        console.log("Preventing dialog close: skills still loading");
        toast({
          title: "Please wait",
          description: "Skills are still loading",
          variant: "warning",
        });
        return; // Don't allow dialog to close
      }

      // If we reach here, it's safe to close the dialog
      console.log("Dialog closing allowed, no pending operations");
      setEditDialogOpen(false);

      // Reset form state when closing
      setSkillsConfirmed(false);
      setPendingSubmitData(null);
      return;
    }

    // If trying to open
    if (open) {
      // Check if skills are loaded before opening
      if (!skillsLoaded && isLoadingSkills) {
        console.log("Skills still loading, showing toast...");
        toast({
          title: "Loading skills...",
          description: "Please wait while skills are being loaded",
          variant: "default",
        });
      }

      // Always allow opening
      setEditDialogOpen(true);
    }
  };

  return (
    <Dialog open={editDialogOpen} onOpenChange={handleDialogOpenChange}>
      <DialogTrigger asChild>
        <Button
          disabled={isLoadingSkills && !skillsLoaded}
          variant="default"
          className="bg-primary text-white hover:bg-primary/90 px-4 font-medium"
          size="default"
        >
          <Edit className="mr-2 h-4 w-4" />
          {isLoadingSkills && !skillsLoaded ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Loading Skills...
            </>
          ) : (
            "Edit Course"
          )}
        </Button>
      </DialogTrigger>
      <DialogContent
        className="max-w-2xl"
        onInteractOutside={(e) => {
          // Prevent closing the dialog by clicking outside when updating
          if (updateMutation.isPending || isLoadingSkills) {
            e.preventDefault();
          }
        }}
      >
        <DialogHeader>
          <DialogTitle>Edit Course</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form
            // Completely override the onSubmit to only trigger when we explicitly call it
            onSubmit={(e) => {
              // Always prevent default browser submission
              e.preventDefault();
              e.stopPropagation();

              // Only process form submission when we're on the final tab or explicitly calling submit
              if (activeTab === "prerequisites") {
                console.log("Final tab, processing form submission");
                form.handleSubmit(onSubmit)(e);
              } else {
                console.log("Not on final tab, preventing form submission");
              }

              // Always return false to prevent any unexpected dialog closing
              return false;
            }}
            className="space-y-4"
          >
            {/* Tabs for organizing form fields */}
            <Tabs
              value={activeTab}
              onValueChange={(newTab) => {
                // Safe tab change - prevent any form submission during tab navigation
                console.log(
                  `Tab change requested from ${activeTab} to ${newTab}`,
                );
                setActiveTab(newTab);
              }}
              className="w-full"
            >
              <div className="border-b mb-4">
                <TabsList className="flex w-full bg-transparent h-10 mb-0 gap-6">
                  <TabsTrigger
                    value="basic"
                    type="button"
                    className="flex-1 data-[state=active]:bg-transparent data-[state=active]:text-primary data-[state=active]:border-b-2 data-[state=active]:border-primary data-[state=active]:shadow-none rounded-none px-4 py-2"
                    onClick={(e) => {
                      e.preventDefault();
                      setActiveTab("basic");
                    }}
                  >
                    Basic Information
                  </TabsTrigger>
                  <TabsTrigger
                    value="details"
                    type="button"
                    className="flex-1 data-[state=active]:bg-transparent data-[state=active]:text-primary data-[state=active]:border-b-2 data-[state=active]:border-primary data-[state=active]:shadow-none rounded-none px-4 py-2"
                    onClick={(e) => {
                      e.preventDefault();
                      setActiveTab("details");
                    }}
                  >
                    Course Details
                  </TabsTrigger>
                  <TabsTrigger
                    value="prerequisites"
                    type="button"
                    className="flex-1 data-[state=active]:bg-transparent data-[state=active]:text-primary data-[state=active]:border-b-2 data-[state=active]:border-primary data-[state=active]:shadow-none rounded-none px-4 py-2"
                    onClick={(e) => {
                      e.preventDefault();
                      setActiveTab("prerequisites");
                    }}
                  >
                    Prerequisites & Skills
                  </TabsTrigger>
                </TabsList>
              </div>

              {/* Basic Information Tab */}
              <TabsContent value="basic" className="space-y-4 pt-4">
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
                      <FormDescription>
                        The category this course belongs to
                      </FormDescription>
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
                                {format.charAt(0).toUpperCase() +
                                  format.slice(1)}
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
                  name="estimatedDuration"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Estimated Duration (minutes)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          {...field}
                          onChange={(e) =>
                            field.onChange(parseInt(e.target.value))
                          }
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
              </TabsContent>

              {/* Course Details Tab */}
              <TabsContent value="details" className="space-y-4 pt-4">
                <FormField
                  control={form.control}
                  name="learningObjectives"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Learning Objectives</FormLabel>
                      <FormDescription>
                        Define what students will learn from this course (one
                        objective per line)
                      </FormDescription>
                      <FormControl>
                        <Textarea
                          {...field}
                          value={
                            Array.isArray(field.value)
                              ? field.value.join("\n")
                              : ""
                          }
                          onChange={(e) =>
                            field.onChange(
                              e.target.value.split("\n").filter(Boolean),
                            )
                          }
                          placeholder="Enter learning objectives (one per line)"
                          className="min-h-[120px]"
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
                      <FormDescription>
                        List skills that students should already have before
                        taking this course
                      </FormDescription>
                      <FormControl>
                        <Textarea
                          {...field}
                          value={
                            Array.isArray(field.value)
                              ? field.value.join("\n")
                              : ""
                          }
                          onChange={(e) =>
                            field.onChange(
                              e.target.value.split("\n").filter(Boolean),
                            )
                          }
                          placeholder="Enter required skills (one per line)"
                          className="min-h-[120px]"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </TabsContent>

              {/* Prerequisites & Skills Tab */}
              <TabsContent value="prerequisites" className="space-y-4 pt-4">
                <FormField
                  control={form.control}
                  name="skillIds"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Skills Taught in This Course</FormLabel>
                      <FormDescription>
                        Select all skills that learners will develop through
                        this course
                      </FormDescription>
                      {isLoadingSkills ? (
                        <div className="flex items-center space-x-2 py-2">
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span className="text-sm text-muted-foreground">
                            Loading skills...
                          </span>
                        </div>
                      ) : (
                        <>
                          <div className="border rounded-md p-4">
                            <div className="mb-4">
                              <p className="text-sm font-medium mb-2">
                                Available Skills:
                              </p>
                              <div className="flex flex-wrap gap-2 max-h-[200px] overflow-y-auto p-2 bg-muted/20 rounded-md">
                                {skills
                                  ?.filter(
                                    (skill) => !field.value.includes(skill.id),
                                  )
                                  .map((skill) => (
                                    <button
                                      type="button"
                                      key={skill.id}
                                      className="px-3 py-1 bg-secondary hover:bg-secondary/80 rounded-md text-sm"
                                      onClick={(e) => {
                                        // Prevent event propagation and default behavior
                                        e.preventDefault();
                                        e.stopPropagation();

                                        // Add skill to selected skills without triggering form submission
                                        console.log(
                                          "Adding skill ID:",
                                          skill.id,
                                        );

                                        // Use setValue to avoid automatic form submission
                                        const newSkillIds = [
                                          ...field.value,
                                          skill.id,
                                        ];
                                        form.setValue("skillIds", newSkillIds, {
                                          shouldValidate: false, // Don't validate automatically
                                          shouldDirty: true, // Mark as dirty
                                          shouldTouch: false, // Don't mark as touched to avoid triggering validation
                                        });
                                      }}
                                    >
                                      {skill.name}{" "}
                                      <Plus className="inline h-3 w-3 ml-1" />
                                    </button>
                                  ))}
                                {skills?.filter(
                                  (skill) => !field.value.includes(skill.id),
                                ).length === 0 && (
                                  <p className="text-sm text-muted-foreground italic p-2">
                                    No more skills available
                                  </p>
                                )}
                              </div>
                            </div>

                            <div>
                              <p className="text-sm font-medium mb-2">
                                Selected Skills:
                              </p>
                              {field.value.length > 0 ? (
                                <div className="flex flex-wrap gap-2 bg-muted/10 p-2 rounded-md">
                                  {field.value.map((skillId) => {
                                    const skill = skills?.find(
                                      (s) => s.id === skillId,
                                    );
                                    return skill ? (
                                      <button
                                        type="button"
                                        key={skillId}
                                        className="px-3 py-1 bg-primary text-primary-foreground hover:bg-primary/80 rounded-md text-sm flex items-center"
                                        onClick={(e) => {
                                          // Prevent event propagation and default behavior
                                          e.preventDefault();
                                          e.stopPropagation();

                                          // Remove skill from selected skills without triggering form submission
                                          console.log(
                                            "Removing skill ID:",
                                            skillId,
                                          );

                                          // Use setValue to avoid automatic form submission
                                          const newSkillIds =
                                            field.value.filter(
                                              (id) => id !== skillId,
                                            );
                                          form.setValue(
                                            "skillIds",
                                            newSkillIds,
                                            {
                                              shouldValidate: false, // Don't validate automatically
                                              shouldDirty: true, // Mark as dirty
                                              shouldTouch: false, // Don't mark as touched to avoid triggering validation
                                            },
                                          );
                                        }}
                                      >
                                        {skill.name}
                                        <X className="h-3 w-3 ml-1" />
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
                                <p className="text-sm text-muted-foreground italic bg-muted/10 p-3 rounded-md">
                                  No skills selected
                                </p>
                              )}
                            </div>
                          </div>
                        </>
                      )}
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </TabsContent>
            </Tabs>

            <DialogFooter className="flex justify-between">
              <div>
                {activeTab !== "basic" && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={(e) => {
                      // Prevent any form submission
                      e.preventDefault();
                      e.stopPropagation();

                      // Navigate to previous tab
                      const currentIndex = tabOrder.indexOf(activeTab);
                      if (currentIndex > 0) {
                        setActiveTab(tabOrder[currentIndex - 1]);
                      }
                    }}
                  >
                    Previous
                  </Button>
                )}
              </div>

              <div>
                {activeTab !== "prerequisites" ? (
                  <Button
                    type="button"
                    onClick={(e) => {
                      // Prevent any form submission
                      e.preventDefault();
                      e.stopPropagation();

                      // Safely navigate to next tab without triggering form validation
                      const currentIndex = tabOrder.indexOf(activeTab);
                      if (currentIndex < tabOrder.length - 1) {
                        console.log(
                          `Navigating from ${activeTab} to ${tabOrder[currentIndex + 1]}`,
                        );
                        setActiveTab(tabOrder[currentIndex + 1]);
                      }
                    }}
                  >
                    Next
                  </Button>
                ) : (
                  <Button
                    type="button" // Change to button type to prevent automatic form submission
                    disabled={updateMutation.isPending || isLoadingSkills}
                    onClick={(e) => {
                      // Prevent any automatic behavior
                      e.preventDefault();
                      e.stopPropagation();

                      console.log("Manually triggering form submission");

                      // Manually trigger form submission
                      form.handleSubmit(onSubmit)(e);
                    }}
                  >
                    {updateMutation.isPending ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Updating...
                      </>
                    ) : isLoadingSkills ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Loading Skills...
                      </>
                    ) : (
                      "Update Course"
                    )}
                  </Button>
                )}
              </div>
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
  "ai21.j2-ultra-v1",
] as const;

const BUCKET_NAME = "a3cend-kb";
