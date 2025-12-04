import { useState, useEffect } from "react";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import { useQuery, useMutation } from "@tanstack/react-query";
import {
  Assessment,
  insertAssessmentSchema,
  Skill,
  LearningPath,
} from "@shared/schema";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Loader2,
  Plus,
  ClipboardList,
  Clock,
  Target,
  Lightbulb,
  AlertCircle,
  CheckCircle,
  Timer,
  Link as LinkIcon,
  ExternalLink,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { MultiSelect } from "@/components/ui/multi-select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import AssessmentButton from "@/components/assessments/AssessmentButton";
import { AssessmentsAssignedToCoachees } from "@/pages/admin-assessment-assignments.tsx";
// Interface for assessment assignments
interface AssessmentAssignment {
  id: number;
  assessmentId: number;
  assignedToUserId: number;
  assignedByUserId: number;
  status: "pending" | "in_progress" | "completed" | "expired";
  completedAt: string | null;
  expiresAt: string | null;
  createdAt: string | null;
  assessment?: Assessment;
}

// Add interface for skill option
interface SkillOption {
  value: string;
  label: string;
}

const ASSESSMENT_TYPES = [
  "quiz",
  "project",
  "peer-review",
  "360-assessment",
  "360-feedback",
  "external",
  "micro-assessment",
] as const;

// Helper to get status badge
function getStatusBadge(status: string) {
  switch (status) {
    case "pending":
      return (
        <Badge variant="outline" className="flex items-center gap-1">
          <Timer className="h-3 w-3" /> Pending
        </Badge>
      );
    case "in_progress":
      return (
        <Badge variant="secondary" className="flex items-center gap-1">
          <Clock className="h-3 w-3" /> In Progress
        </Badge>
      );
    case "completed":
      return (
        <Badge
          variant="outline"
          className="flex items-center gap-1 bg-green-100 text-green-800"
        >
          <CheckCircle className="h-3 w-3" /> Completed
        </Badge>
      );
    case "expired":
      return (
        <Badge variant="destructive" className="flex items-center gap-1">
          <AlertCircle className="h-3 w-3" /> Expired
        </Badge>
      );
    default:
      return <Badge variant="outline">{status}</Badge>;
  }
}

// Format date helper
function formatDate(dateString: string | null) {
  if (!dateString) return "N/A";
  return new Date(dateString).toLocaleDateString();
}

export default function MicroAssessmentsPage() {
  return (
    <ModernDashboardLayout>
      <AssessmentsList />
    </ModernDashboardLayout>
  );
}

export function AssessmentsList({ coachId }: { coachId?: number }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAllowed = user?.isAdmin || user?.userType === "coach";
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState(isAllowed ? "all" : "assigned");
  const [statusFilter, setStatusFilter] = useState("all");
  // Get user's direct 360-degree assessment assignments
  const { data: assessmentAssignments, isLoading: isLoadingAssignments } =
    useQuery<{ success: boolean; data: AssessmentAssignment[] }>({
      queryKey: ["/api/assessments-360/user/assignments"],
      enabled: !!user?.id,
    });

  // Get user's standard assessment assignments
  const { data: standardAssignments, isLoading: isLoadingStandardAssignments } =
    useQuery<{ success: boolean; data: AssessmentAssignment[] }>({
      queryKey: ["/api/assessment-assignments"],
      enabled: !!user?.id,
    });

  // Get learning path components including assessments
  const { data: userComponents, isLoading: isLoadingComponents } = useQuery<{
    success: boolean;
    courses: {
      id: number;
      title: string;
      description: string;
    }[];
    assessments: {
      id: number;
      title: string;
      description: string;
      type: string;
    }[];
    webinars: {
      id: number;
      title: string;
      description: string;
    }[];
    coachingTopics: any[];
  }>({
    queryKey: [`/api/learning-paths/components/${user?.id}`],
    enabled: !!user?.id,
  });

  // Get all micro assessments from unified API (admin only)
  // Using the new consolidated /api/assessments-360/micro endpoint
  const { data: allMicroAssessments, isLoading: isLoadingMicroAssessments } =
    useQuery<{ success: boolean; data: Assessment[] }>({
      queryKey: ["/api/assessments-360/micro"],
      enabled: isAllowed,
    });

  // Extract micro assessments directly from the correct data source
  const allAssessments = allMicroAssessments?.success
    ? allMicroAssessments.data || []
    : [];

  // Add query for skills and learning paths (for admin only)
  const { data: skills } = useQuery<Skill[]>({
    queryKey: ["/api/skills"],
    enabled: isAllowed,
  });

  const { data: learningPaths } = useQuery<LearningPath[]>({
    queryKey: ["/api/learning-paths"],
    enabled: isAllowed,
  });

  const skillOptions =
    skills?.map((skill) => ({
      value: skill.id.toString(),
      label: skill.name,
    })) || [];

  const learningPathOptions =
    learningPaths?.map((path) => ({
      value: path.id.toString(),
      label: path.title,
    })) || [];

  // State to conditionally show fields based on assessment type
  const [showExternalLinkField, setShowExternalLinkField] = useState(false);

  const form = useForm({
    resolver: zodResolver(insertAssessmentSchema),
    defaultValues: {
      title: "",
      description: "",
      type: "quiz",
      skillIds: [],
      duration: 60,
      passingScore: 70,
      questions: [],
      isActive: true,
      learningPathIds: [],
      externalLink: "",
    },
  });

  // Update form fields when assessment type changes
  useEffect(() => {
    const subscription = form.watch((value, { name }) => {
      if (name === "type") {
        setShowExternalLinkField(value.type === "external");
      }
    });
    return () => subscription.unsubscribe();
  }, [form.watch]);

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      console.log("Submitting micro assessment data:", data);
      // Use the unified 360/micro API endpoint with micro variant
      return await apiRequest("/api/assessments-360", {
        method: "POST",
        body: JSON.stringify({
          ...data,
          assessmentVariant: "micro",
          type: "micro-assessment",
        }),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/assessments"] });
      queryClient.invalidateQueries({ queryKey: ["/api/assessments-360"] });
      queryClient.invalidateQueries({ queryKey: ["/api/assessments-360/micro"] });
      setOpen(false);
      form.reset();
      toast({ title: "SkillPulse assessment created successfully" });
    },
    onError: (error: Error) => {
      console.error("Assessment creation error:", error);
      toast({
        title: "Failed to create assessment",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: any) => {
    // Format data for micro assessment creation
    const formattedData = {
      title: data.title,
      description: data.description,
      skillIds: data.skillIds || [],
      learningPathIds: data.learningPathIds || [],
      questions: data.questions || [],
    };
    console.log("Form submitted with data:", formattedData);
    createMutation.mutate(formattedData);
  };

  return (
    <>
      <div className="p-6 w-full min-w-0">
        <div className="flex justify-between items-center mb-6">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-gradient-to-br from-teal-500 to-blue-600 rounded-lg">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-teal-600 to-blue-600 bg-clip-text text-transparent">SkillPulse</h1>
            </div>
            <p className="text-muted-foreground text-lg">
              {isAllowed
                ? "Create and manage quick skill assessments with AI-powered insights"
                : "Take quick skill assessments and get instant feedback on your growth areas"}
            </p>
            {!isAllowed && (
              <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <p className="text-sm text-blue-700">
                  <span className="font-medium">💡 How it works:</span> Complete your assigned SkillPulse assessments in 5-10 minutes each and receive personalized growth insights.
                </p>
              </div>
            )}
          </div>
         
        </div>

        {/* Admin-only tabs */}
        {/* {isAllowed && (
          <Tabs
            defaultValue={isAllowed ? "all" : "assigned"}
            value={activeTab}
            onValueChange={setActiveTab}
            className="w-full mb-6"
          >
            <TabsList>
              <TabsTrigger value="all" onClick={() => setActiveTab("all")}>
                All Assessments
              </TabsTrigger>
              <TabsTrigger
                value="assigned"
                onClick={() => setActiveTab("assigned")}
              >
                Assigned Assessments
              </TabsTrigger>
            </TabsList>
          </Tabs>
        )} */}

     
        {/* "Assigned Assessments" tab - Available to all users */}
        {activeTab === "assigned" && !isAllowed && (
          <div className="mt-6">
            {/* <div className="flex justify-between mb-4">
              <h2 className="text-xl font-semibold">Your Assessments</h2>
              <Tabs
                defaultValue="all"
                className="w-auto"
                onValueChange={setStatusFilter}
              >
                <TabsList>
                  <TabsTrigger
                    value="all"
                    onClick={() => setStatusFilter("all")}
                  >
                    All
                  </TabsTrigger>
                  <TabsTrigger
                    value="not_started"
                    onClick={() => setStatusFilter("not_started")}
                  >
                    Not Started
                  </TabsTrigger>
                  <TabsTrigger
                    value="in_progress"
                    onClick={() => setStatusFilter("in_progress")}
                  >
                    In Progress
                  </TabsTrigger>
                  <TabsTrigger
                    value="completed"
                    onClick={() => setStatusFilter("completed")}
                  >
                    Completed
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            </div> */}

            {isLoadingAssignments ||
            isLoadingStandardAssignments ||
            isLoadingComponents ? (
              <div className="flex items-center justify-center p-8">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 w-full min-w-0">
                {/* 360-degree assessment assignments - filtered by status */}
                {assessmentAssignments?.data &&
                  assessmentAssignments.data
                    .filter((assignment) => {
                      console.log('assignment.assessment?.type',assignment.assessment?.type)
                      return assignment.assessment?.type === "micro-assessment"
                      if (statusFilter === "all") return true;
                      if (statusFilter === "not_started")
                        return assignment.status === "pending";
                      if (statusFilter === "in_progress")
                        return assignment.status === "in_progress";
                      if (statusFilter === "completed")
                        return assignment.status === "completed";
                      return true;
                    })
                    .map((assignment) => (
                      <Card
                        key={`360-${assignment.id}`}
                        className="flex flex-col cursor-pointer hover:shadow-lg transition-shadow bg-gradient-to-br from-white to-blue-50"
                      
                      >
                        <CardHeader>
                          <div className="flex items-center justify-between">
                            <CardTitle>
                              {assignment.assessment?.title ||
                                "Untitled Assessment"}
                            </CardTitle>
                            <div className="flex space-x-2">
                              {assignment.assessment?.type === "micro-assessment" && (
                                <Badge className="bg-blue-50 text-blue-600 hover:bg-blue-50 border border-blue-200">
                                  Micro
                                </Badge>
                              )}
                             
                            </div>
                          </div>
                          <CardDescription>
                            {assignment.assessment?.description ||
                              "No description available"}
                          </CardDescription>
                        </CardHeader>
                        <CardContent className="flex-1">
                          <div className="space-y-4">
                            <div className="flex flex-col gap-2">
                              <div className="text-sm font-medium">Status</div>
                              <div>{getStatusBadge(assignment.status)}</div>
                            </div>
                            {assignment.expiresAt && (
                              <div className="flex flex-col gap-2">
                                <div className="text-sm font-medium">
                                  Due Date
                                </div>
                                <div className="text-sm">
                                  {formatDate(assignment.expiresAt)}
                                </div>
                              </div>
                            )}
                            <div className="flex flex-col gap-2">
                              <div className="text-sm font-medium">
                                Assigned On
                              </div>
                              <div className="text-sm">
                                {formatDate(assignment.createdAt)}
                              </div>
                            </div>
                          </div>
                        </CardContent>
                        <CardFooter>
                          <AssessmentButton assignment={assignment} />
                        </CardFooter>
                      </Card>
                    ))}

 
 
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}
