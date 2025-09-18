import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  useNavigate,
  useParams,
  Link,
  useSearchParams,
} from "react-router-dom";
import {
  Loader2,
  ArrowLeft,
  UserPlus,
  BarChart,
  FileText,
  Clock,
  Send,
  Download,
  AlertTriangle,
  CheckCircle,
  Home,
  User,
  Target,
  Brain,
  BookOpen,
  Award,
  Video,
  Calendar,
  BrainCircuit,
  BarChart2,
  Play,
  Check,
  BarChart3,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { Separator } from "@/components/ui/separator";
import SelfAssessmentForm from "@/components/assessments/SelfAssessmentForm";
import AssessmentTypeHandler from "@/components/assessments/AssessmentTypeHandler";
import ExternalAssessmentHandler from "@/components/assessments/ExternalAssessmentHandler";
import { RespondentForm } from "@/components/assessments/RespondentForm";
import { RespondentList } from "@/components/assessments/RespondentList";
import { SimpleAssessmentReport } from "@/components/assessments/SimpleAssessmentReport";
import { Progress } from "@/components/ui/progress";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from "@/components/ui/accordion";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
// Assessment assignment page

type AssessmentAssignment = {
  id: number;
  status: "pending" | "in_progress" | "completed" | "expired";
  assessmentId: number;
  assignedToUserId: number;
  assignedByUserId: number;
  completedAt: Date | null;
  createdAt: Date | null;
  expiresAt: Date | null;
  assessment?: {
    id: number;
    title: string;
    type: string;
    description: string;
    is360Assessment: boolean;
    maxRespondents: number;
    responseDeadline: Date | null;
    externalLink?: string; // Added externalLink for external assessments
  };
  assignedToUser?: {
    id: number;
    username: string;
    email: string;
    displayName: string;
  };
  assignedByUser?: {
    id: number;
    username: string;
    displayName: string;
  };
  respondents?: Respondent[];
  report?: {
    id: number;
    status: string;
    generatedAt: Date;
    downloadUrl: string;
  };
};

type Respondent = {
  id: number;
  name: string;
  email: string;
  relationship: string;
  status: "invited" | "reminded" | "in_progress" | "completed" | "expired";
  lastReminderSent: Date | null;
  completedAt: Date | null;
};

// Create learner navigation sections
const createLearnerNavSections = () => {
  return [
    {
      id: "dashboard",
      label: "Dashboard",
      icon: Home,
      description: "Your personal workspace",
      items: [
        {
          to: "/",
          label: "My Dashboard",
          icon: Home,
          description: "Your personalized homepage",
        },
        {
          to: "/user-profile",
          label: "My Profile",
          icon: User,
          description: "Manage your profile information",
        },
        {
          to: "/development-plan",
          label: "Development Plan",
          icon: Target,
          description: "Track your growth objectives",
        },
        {
          to: "/simple-ai-coach",
          label: "AI Insights",
          icon: BrainCircuit,
          description: "Get personalized AI insights and nudges",
        },
      ],
    },
    {
      id: "learning",
      label: "Learning",
      icon: BookOpen,
      description: "Access courses and learning content",
      items: [
        {
          to: "/courses",
          label: "Courses",
          icon: BookOpen,
          description: "Browse and take courses",
        },
        {
          to: "/learning-paths",
          label: "Learning Paths",
          icon: Target,
          description: "Follow structured learning journeys",
        },
        {
          to: "/webinars",
          label: "Webinars",
          icon: Video,
          description: "Join live and recorded sessions",
        },
      ],
    },
    {
      id: "assessments",
      label: "Assessments",
      icon: Award,
      description: "Complete assessments and view reports",
      items: [
        {
          to: "/assessments",
          label: "All Assessments",
          icon: Award,
          description: "View available assessments",
        },
        {
          to: "/assessment-assignments-list",
          label: "My Assignments",
          icon: FileText,
          description: "View assigned assessments",
        },
      ],
    },
    {
      id: "coaching",
      label: "Coaching",
      icon: Brain,
      description: "Connect with coaches and track sessions",
      items: [
        {
          to: "/coaching",
          label: "Find Coaches",
          icon: Brain,
          description: "Browse available coaches",
        },
        {
          to: "/coaching-sessions",
          label: "My Sessions",
          icon: Calendar,
          description: "View coaching sessions",
        },
      ],
    },
  ];
};

export default function MicroAssessmentAssignmentPage() {
  const navigate = useNavigate();
  const params = useParams<{ id: string }>();
  const { user } = useAuth();
  const { toast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  // Use assignment ID directly from URL
  const assignmentId = params.id ? parseInt(params.id) : NaN;
  const [current, setCurrent] = useState<number>(0);
  const [completed, setCompleted] = useState<boolean[]>([false, false, false]);

  const stepTitles = [
    { id: 0, title: "Take Assessment", icon: Play },
    { id: 1, title: "Finish Scenarios", icon: FileText },
    { id: 2, title: "See Report", icon: BarChart2 },
  ];

  function markComplete(stepIdx: number) {
    setCompleted((prev) => {
      const next = [...prev];
      next[stepIdx] = true;
      return next;
    });
    // if (stepIdx < stepTitles.length - 1) setCurrent(stepIdx + 1);
  }

  function canNavigateTo(index: number) {
    if (index === current) return true;
    if (index < current) return true;
    return completed[index - 1];
  }

  const handleTabChange = (val: string) => {
    const target = Number(val.replace("step-", ""));
    if (canNavigateTo(target)) {
      setCurrent(target);
    }
  };

  const overallProgress = Math.round(
    (completed.filter(Boolean).length / completed.length) * 100,
  );
  // Get the assignment details directly with the assignment ID
  const {
    data: assignmentResponse,
    isLoading: loadingAssignmentDetails,
    refetch,
  } = useQuery<{ success: boolean; data: AssessmentAssignment }>({
    queryKey: [`/api/assessments-360/assignments/${assignmentId}`],
    enabled: !isNaN(assignmentId),
  });

  // Query for self-assessment response - must be unconditional to avoid React hooks error
  const { data: selfAssessmentResponse } = useQuery<{
    success: boolean;
    data: any;
  }>({
    queryKey: [
      `/api/assessments-360/assignments/${assignmentId}/self-assessment`,
    ],
    enabled: !isNaN(assignmentId),
  });

  // Query for report data when in report step or when report is available
  const { data: reportResponse, isLoading: loadingReportDetails } = useQuery<{
    success: boolean;
    data: {
      id?: number;
      assessmentAssignmentId: number;
      reportData: {
        summary: {
          overallScore: number;
          responseRate: number;
          completedResponses: number;
          pendingResponses: number;
          topStrengths: string[];
          topDevelopmentAreas: string[];
        };
        categoryScores: {
          category: string;
          selfScore: number;
          othersScore: number;
          gap: number;
        }[];
        questionDetails: {
          questionId: number;
          question: string;
          category: string;
          selfRating?: number;
          averageRating: number;
          responseCounts: { [rating: number]: number };
          relationshipRatings?: {
            respondentId: number;
            relationship: string;
            rating: number;
            comments?: string;
          }[];
        }[];
        relationshipBreakdown?: {
          relationship: string;
          count: number;
          averageScore: number;
        }[];
        comments?: string[];
      };
      generatedAt: string;
    };
  }>({
    // Use real-time endpoint which generates the report from assessment_responses table
    queryKey: [`/api/assessment-reports/realtime/${assignmentId}`],
    enabled:
      !isNaN(assignmentId) &&
      (current === 2 || !!assignmentResponse?.data?.report),
  });
  const assignment = assignmentResponse?.data;
  const {
    data: scenarios = [],
    isLoading: isLoadingScenarios,
    error,
  } = useQuery({
    queryKey: ["recommended-scenarios", assignmentId],
    queryFn: async () => {
      const res = await fetch(
        `/api/avatar/recommended-scenarios?assignmentId=${assignmentId}`,
      );
      if (!res.ok) {
        throw new Error("Failed to fetch scenarios");
      }

      const data = await res.json();

      if (!data.success) {
        throw new Error("API returned an error");
      }

      return data?.data?.map((s: any) => ({
        id: s.id,
        skillId: s.skill_id || s.skillId,
        name: s.name,
        description: s.description || "",
        context: s.context || "",
        instructions: s.instructions || "",
        difficulty: s.difficulty || "STANDARD",
        knowledgeId: s.knowledge_id || s.knowledgeId || "",
        image: s.image || "/demo.png",
        avatarRole: s.avatar_role || s.avatarRole || "",
        avatarName: s.avatar_name || s.avatarName || "",
        ...s,
      }));
    },
    enabled: assignment?.status === "completed",
  });
  console.log("Report response:", reportResponse);

  useEffect(() => {
    if (scenarios?.length > 0) {
      console.log("scenarios", scenarios);
      const isAllScenarioComplete = scenarios.every(
        (scenario) => scenario.isScenarioSessionCompleted,
      );
      if (isAllScenarioComplete) {
        markComplete(1);
        markComplete(2);
        if (searchParams.get("show") === "report") {
          setCurrent(2);
        }
        return;
      }
      // setScenarios(scenarios);
      const isSomeScenarioComplete = scenarios.some(
        (scenario) => scenario.isScenarioSessionCompleted,
      );

      if (isSomeScenarioComplete) {
        markComplete(1);
      }
    }
  }, [scenarios, searchParams]);

  useEffect(() => {
    if (assignment?.status === "completed") {
      markComplete(0);
    }
  }, [assignment?.status]);

  // Check if there's a self-assessment response (also must be unconditional)
  const hasSelfAssessmentResponse = !!(
    selfAssessmentResponse?.success && selfAssessmentResponse?.data
  );

  // Mutations for respondent management and report generation
  const sendReminderMutation = useMutation({
    mutationFn: async (respondentId: number) => {
      return apiRequest(
        `/api/assessments-360/respondents/${respondentId}/remind`,
        {
          method: "POST",
          body: JSON.stringify({}),
        },
      );
    },
    onSuccess: () => {
      toast({ title: "Reminder sent successfully" });
      refetch();
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to send reminder",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const generateReportMutation = useMutation({
    mutationFn: async (share: boolean) => {
      return apiRequest(
        share
          ? `/api/assessments-360/assignments/${assignmentId}/report?share=true`
          : `/api/assessments-360/assignments/${assignmentId}/report`,
        {
          method: "POST",
          body: JSON.stringify({}),
        },
      );
    },
    onSuccess: () => {
      toast({ title: "Report generated successfully" });
      refetch();
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to generate report",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const downloadReportMutation = useMutation({
    mutationFn: async () => {
      console.log("Starting download process for assignment ID:", assignmentId);

      // Use the direct download endpoint which returns the PDF data directly
      // This is the most reliable method since it doesn't depend on S3 URLs
      const directUrl = `/api/assessments-360/reports/download/${assignmentId}`;
      console.log("Using direct PDF download URL:", directUrl);

      try {
        // Check if the URL is valid
        if (!directUrl) {
          throw new Error("No valid download URL found");
        }

        // Ensure the URL is absolute
        const absoluteUrl = directUrl.startsWith("/")
          ? window.location.origin + directUrl
          : directUrl;

        console.log("Opening PDF in new window with URL:", absoluteUrl);

        // Open the PDF in a new browser window or tab
        // The 'noopener' and 'noreferrer' options increase security
        const newWindow = window.open(
          absoluteUrl,
          "_blank",
          "noopener,noreferrer",
        );

        // Check if the window was blocked by a popup blocker
        if (
          !newWindow ||
          newWindow.closed ||
          typeof newWindow.closed === "undefined"
        ) {
          console.warn(
            "Popup window may have been blocked. Attempting alternative download method...",
          );

          // Alternative method: create an invisible iframe
          const iframe = document.createElement("iframe");
          iframe.style.display = "none";
          document.body.appendChild(iframe);
          iframe.src = absoluteUrl;

          // Clean up the iframe after loading
          setTimeout(() => {
            if (iframe && iframe.parentNode) {
              iframe.parentNode.removeChild(iframe);
            }
          }, 5000);
        }

        return { success: true, url: absoluteUrl };
      } catch (error) {
        console.error("Error opening PDF:", error);
        throw error;
      }
    },
    onSuccess: (response) => {
      console.log("Download successful:", response);
      toast({
        title: "Report downloading",
        description: "Your report is being downloaded in a new tab.",
      });
    },
    onError: (error: Error) => {
      console.error("Download error details:", error);
      toast({
        title: "Failed to download report",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateAssignmentStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: number; status: string }) => {
      return apiRequest(`/api/assessments-360/assignments/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
    },
    onSuccess: () => {
      toast({
        title: "Assessment started",
        description: "You can now complete your self assessment.",
      });
      refetch();
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to start assessment",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Handle actions for respondent management
  const handleSendReminder = (respondentId: number) => {
    sendReminderMutation.mutate(respondentId);
  };

  const handleGenerateReport = (share = false) => {
    generateReportMutation.mutate(share);
  };

  const handleDownloadReport = () => {
    try {
      console.log("Initiating download for assignment ID:", assignmentId);
      downloadReportMutation.mutate();
    } catch (error) {
      console.error("Error in handleDownloadReport:", error);
      toast({
        title: "Download error",
        description:
          "An error occurred while trying to download the report. Please try again.",
        variant: "destructive",
      });
    }
  };

  function getStatusBadge(status: string) {
    switch (status) {
      case "pending":
        return <Badge variant="outline">Pending</Badge>;
      case "invited":
        return <Badge variant="outline">Invited</Badge>;
      case "reminded":
        return <Badge variant="outline">Reminded</Badge>;
      case "in_progress":
        return <Badge variant="secondary">In Progress</Badge>;
      case "completed":
        return <Badge className="bg-green-500 text-white">Completed</Badge>;
      case "expired":
        return <Badge variant="destructive">Expired</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  }

  // Loading state for assignment details query
  const isLoading = loadingAssignmentDetails;

  const learnerNavSections = createLearnerNavSections();

  {
    /* navSections={learnerNavSections} */
  }
  if (isLoading) {
    return (
      <ModernDashboardLayout
        initialActiveSection="assessments"
        activeItem="micro-assessments"
      >
        <div className="flex justify-center items-center min-h-[50vh]">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </ModernDashboardLayout>
    );
  }

  if (!assignment) {
    return (
      <ModernDashboardLayout
        initialActiveSection="assessments"
        activeItem="micro-assessments"
      >
        <div className="p-6">
          <Button
            variant="ghost"
            onClick={() => navigate("/assessments?tab=assessments")}
            className="mb-4"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Assessments
          </Button>
          <div className="text-center py-8">
            <p className="text-muted-foreground">
              Assessment assignment not found
            </p>
          </div>
        </div>
      </ModernDashboardLayout>
    );
  }

  const isAssessmentCompleted = assignment.status === "completed";
  const isReportAvailable = !!assignment.report;
  const pendingRespondents =
    assignment.respondents?.filter((r) => r.status !== "completed") || [];
  const completedRespondents =
    assignment.respondents?.filter((r) => r.status === "completed") || [];

  // Calculate completion percentage including self-assessment status
  let completionPercentage = 0;
  const totalItems = (assignment.respondents?.length || 0) + 1; // +1 for self-assessment

  // For self-assessment, it's considered completed if we have a response OR status is completed
  const selfAssessmentCompleted =
    hasSelfAssessmentResponse || assignment.status === "completed";

  // Count number of completed items
  const completedItems =
    completedRespondents.length + (selfAssessmentCompleted ? 1 : 0);

  // Calculate percentage
  if (totalItems > 0) {
    completionPercentage = Math.round((completedItems / totalItems) * 100);
  }

  console.log("Assessment completion status:", {
    totalItems,
    selfAssessmentCompleted,
    hasSelfAssessmentResponse,
    completedRespondents: completedRespondents.length,
    completedItems,
    completionPercentage,
  });
  console.log("completed", completed);

  return (
    <ModernDashboardLayout
      initialActiveSection="assessments"
      activeItem="micro-assessments"
    >
      <div className="p-6">
        <div className="flex justify-between items-center mb-6">
          <Button
            variant="ghost"
            onClick={() => navigate("/assessments?tab=assessments")}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Assessments
          </Button>
        </div>

        <div className="space-y-6">
          <div>
            <h1 className="text-3xl font-bold">
              {assignment.assessment?.title || "360 Assessment"}
            </h1>
            <p className="text-muted-foreground mt-2">
              {assignment.assessment?.description || "No description available"}
            </p>
          </div>

          <div
            className={
              assignment.assessment?.type === "external"
                ? "grid gap-6 md:grid-cols-2"
                : "grid gap-6 md:grid-cols-3"
            }
          >
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">
                  Assigned To
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-lg font-medium">
                  {assignment.assignedToUser?.displayName ||
                    assignment.assignedToUser?.username ||
                    "Unknown"}
                </div>
                <p className="text-sm text-muted-foreground">
                  {assignment.assignedToUser?.email || "No email"}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Status</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center space-x-2">
                  {getStatusBadge(assignment.status)}
                  <span className="text-lg font-medium">
                    {completionPercentage}% Complete
                  </span>
                </div>
                <p className="text-sm text-muted-foreground mt-1">
                  {assignment.completedAt
                    ? `Completed on ${format(new Date(assignment.completedAt), "PPP")}`
                    : assignment.expiresAt
                      ? `Expires on ${format(new Date(assignment.expiresAt), "PPP")}`
                      : "No deadline"}
                </p>
              </CardContent>
            </Card>

            {/* Only display the Respondents card for non-external assessments */}
            {assignment.assessment?.type !== "external" && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">
                    Respondents
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-lg font-medium">
                    {assignment.respondents?.length || 0}
                    {assignment.assessment?.maxRespondents
                      ? ` / ${assignment.assessment.maxRespondents}`
                      : ""}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {completedRespondents.length} completed,{" "}
                    {pendingRespondents.length} pending
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
          {/* <AssessmentStepper /> */}
          <Card className="w-full mx-auto">
            <CardHeader className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">Micro Assessment Flow</CardTitle>
                {/* <div className="flex items-center gap-3">
                  <div className="text-sm text-muted-foreground">Progress</div>
                  <div className="w-40">
                    <Progress value={overallProgress} />
                  </div>
                  <div className="text-sm w-10 text-right">
                    {overallProgress}%
                  </div>
                </div> */}
              </div>

              <Tabs value={`step-${current}`} onValueChange={handleTabChange}>
                <TabsList className="grid grid-cols-3 gap-2">
                  {stepTitles.map((s, idx) => {
                    const Icon = s.icon as any;
                    const isCompleted = completed[idx];
                    const disabled = !canNavigateTo(idx);
                    console.log({ disabled, idx });
                    return (
                      <TabsTrigger
                        key={s.id}
                        value={`step-${idx}`}
                        disabled={disabled}
                        className={`flex items-center justify-center gap-2 rounded-md transition-colors  
                          ${disabled ? " cursor-not-allowed " : " "}
                        `}
                        data-testid={`tab-step-${idx}`}
                      >
                        <Icon className="h-4 w-4" />
                        <span className="text-sm">{s.title}</span>
                        {isCompleted && (
                          <Check className="h-4 w-4 text-green-600" />
                        )}
                      </TabsTrigger>
                    );
                  })}
                </TabsList>

                <div className="mt-4">
                  <TabsContent value={`step-0`} className="space-y-4">
                    <Card>
                      <CardHeader>
                        <CardTitle>Complete Your Self Assessment</CardTitle>
                        <CardDescription>
                          Provide your own perspective on these competencies
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        {assignment.status === "in_progress" ||
                        assignment.status === "completed" ? (
                          <div className="space-y-6">
                            {assignment.assessment && (
                              <div className="space-y-8">
                                <div className="bg-muted p-4 rounded-lg">
                                  <h3 className="text-lg font-medium mb-2">
                                    Instructions
                                  </h3>
                                  <p>
                                    {assignment.assessment.description ||
                                      "Please rate yourself on the following competencies."}
                                  </p>
                                </div>

                                {assignment.status === "completed" && (
                                  <Alert className="bg-green-50 border-green-200">
                                    <CheckCircle className="h-4 w-4 text-green-600" />
                                    <AlertTitle>
                                      Self Assessment Completed
                                    </AlertTitle>
                                    <AlertDescription>
                                      Your self assessment has been completed.
                                      You can still view and edit your
                                      responses.
                                    </AlertDescription>
                                  </Alert>
                                )}

                                {/* For external assessments, use the simplified handler */}
                                {assignment.assessment?.type === "external" ? (
                                  <ExternalAssessmentHandler
                                    assessmentId={assignment.assessmentId}
                                    assignmentId={assignment.id}
                                    status={assignment.status}
                                    externalLink={
                                      assignment.assessment.externalLink
                                    }
                                    title={assignment.assessment.title}
                                    description={
                                      assignment.assessment.description
                                    }
                                  />
                                ) : (
                                  <AssessmentTypeHandler
                                    assessmentId={assignment.assessmentId}
                                    assignmentId={assignment.id}
                                    status={assignment.status}
                                  />
                                )}
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="text-center py-8">
                            <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                            <h3 className="text-lg font-medium">
                              Start Your Assessment
                            </h3>
                            <p className="text-muted-foreground max-w-md mx-auto mt-2">
                              Begin your self-assessment to provide your
                              perspective on these competencies.
                            </p>
                            <Button
                              className="mt-4"
                              onClick={() => {
                                updateAssignmentStatusMutation.mutate({
                                  id: assignment.id,
                                  status: "in_progress",
                                });
                              }}
                              disabled={
                                updateAssignmentStatusMutation.isPending
                              }
                            >
                              {updateAssignmentStatusMutation.isPending && (
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                              )}
                              Start Assessment
                            </Button>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </TabsContent>
                  {/* <TabsContent value={`step-0`} className="p-0">
                    {current === 0 && (
                      <CardContent>
                        <h3 className="text-lg font-medium">1 — Take Assessment</h3>
                        <p className="text-sm text-muted-foreground mt-2">
                          This is where the user does the main assessment. Put your
                          assessment UI here.
                        </p>

                        <div className="mt-4 flex gap-2">
                          <Button onClick={() => markComplete(0)}>
                            Mark assessment complete
                          </Button>
                        </div>
                      </CardContent>
                    )}
                  </TabsContent> */}

                  <TabsContent value={`step-1`} className="p-0">
                    {current === 1 && (
                      <RecommendedScenarios
                        scenarios={scenarios}
                        isLoading={isLoadingScenarios}
                        assignmentId={assignmentId}
                      />
                    )}
                  </TabsContent>

                  <TabsContent value={`step-2`} className="p-0">
                    {current === 2 && (
                      <CardContent className="p-0">
                        <div className="space-y-6">
                          <div className="w-full border rounded-md p-4">
                            <div className="flex items-center space-x-2 mb-4">
                              <Video className="h-5 w-5 text-blue-500" />
                              <h3 className="text-lg font-semibold">
                                Virtual Scenario Results
                              </h3>
                            </div>
                            {/* <Accordion
                              type="single"
                              collapsible
                              className="w-full"
                            >
                              {scenarios?.map((scenario) =>
                                scenario.isScenarioSessionCompleted ? (
                                  <AccordionItem
                                    key={scenario.id}
                                    value={`scenario-${scenario.id}`}
                                  >
                                    <AccordionTrigger>
                                      {scenario.name}
                                    </AccordionTrigger>
                                    <AccordionContent>
                                      <div>
                                        <div className="flex flex-col gap-3 p-3">
                                          {scenario.description && (
                                            <p className="text-sm text-muted-foreground">
                                              {scenario.description}
                                            </p>
                                          )}
                                        </div>
                                        {scenario?.sessionTranscriptId && (
                                          <AnalyticsReportPDF
                                            transcriptId={
                                              scenario?.sessionTranscriptId
                                            }
                                            sessionId={scenario?.sessionId}
                                          />
                                        )}
                                      </div>
                                    </AccordionContent>
                                  </AccordionItem>
                                ) : null,
                              )}
                            </Accordion> */}

                            <div className="space-y-3">
                              {scenarios?.map((scenario) =>
                                scenario.isScenarioSessionCompleted ? (
                                  <div
                                    key={scenario.id}
                                    className="flex items-center justify-between rounded-lg border p-3 hover:bg-muted/50 transition-colors"
                                  >
                                    <div className="flex items-center space-x-3">
                                      <Play className="h-4 w-4 text-green-500" />
                                      <div>
                                        <span className="font-medium">{scenario.name}</span>
                                        <p className="text-sm text-muted-foreground">
                                          Scenario completed successfully
                                        </p>
                                      </div>
                                    </div>
                                    <div className="flex items-center space-x-2">
                                      <Badge className="bg-green-500 text-white">Completed</Badge>
                                      <Dialog>
                                        <DialogTrigger asChild>
                                          <Button size="sm" variant="outline" data-testid="button-view-scenario-details">
                                            View Details
                                          </Button>
                                        </DialogTrigger>
                                      <DialogContent className="max-w-2xl max-h-[90vh] overflow-scroll">
                                        <DialogHeader>
                                          <DialogTitle>
                                            {scenario.name}
                                          </DialogTitle>
                                        </DialogHeader>
                                        <div className="space-y-4">
                                          {scenario.description && (
                                            <p className="text-sm text-muted-foreground">
                                              {scenario.description}
                                            </p>
                                          )}
                                          {scenario?.sessionTranscriptId && (
                                            <AnalyticsReportPDF
                                              transcriptId={
                                                scenario?.sessionTranscriptId
                                              }
                                              sessionId={scenario?.sessionId}
                                            />
                                          )}
                                        </div>
                                      </DialogContent>
                                    </Dialog>
                                  </div>
                                ) : null,
                              )}
                            </div>
                          </div>

                          <div className="micro-assessment-section w-full border rounded-md p-4 mt-6 bg-background">
                            <div className="section-header flex items-center space-x-2 mb-4">
                              <BarChart3 className="h-5 w-5 text-green-500" />
                              <h3 className="text-lg font-semibold">
                                Micro Assessment Reports  
                              </h3>
                            </div>
                            <div className="space-y-3">
                              {reportResponse?.success && reportResponse?.data ? (
                                <div className="flex items-center justify-between rounded-lg border p-3 hover:bg-muted/50 transition-colors">
                                  <div className="flex items-center space-x-3">
                                    <BarChart3 className="h-5 w-5 text-blue-500" />
                                    <div>
                                      <span className="font-medium">Real-Time Assessment Report</span>
                                      <p className="text-sm text-muted-foreground">
                                        Generated on {format(new Date(reportResponse.data.generatedAt), "PPP")}
                                      </p>
                                    </div>
                                  </div>
                                  <div className="flex items-center space-x-2">
                                    <Badge className="bg-green-500 text-white">Completed</Badge>
                                    <Dialog>
                                      <DialogTrigger asChild>
                                        <Button size="sm" variant="outline" data-testid="button-view-report-details">
                                          View Details
                                        </Button>
                                      </DialogTrigger>
                                      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden">
                                        <DialogHeader>
                                          <DialogTitle>Real-Time Assessment Report</DialogTitle>
                                        </DialogHeader>
                                        <div className="overflow-y-auto max-h-[calc(90vh-100px)]">
                                          <div className="space-y-4">
                                            <div className="flex justify-between items-center p-4 bg-muted rounded-lg">
                                              <div>
                                                <p className="text-sm text-muted-foreground">
                                                  Generated on {format(new Date(reportResponse.data.generatedAt), "PPP")}
                                                </p>
                                              </div>
                                              <div className="flex space-x-2">
                                                <Button
                                                  variant="outline"
                                                  size="sm"
                                                  onClick={() => {
                                                    window.open(
                                                      `/assessments/realtime-report/${assignmentId}`,
                                                      "_blank",
                                                    );
                                                  }}
                                                  data-testid="button-open-full-page"
                                                >
                                                  <FileText className="h-4 w-4 mr-2" />
                                                  Open in Full Page
                                                </Button>
                                                <Button
                                                  variant="outline"
                                                  size="sm"
                                                  onClick={handleDownloadReport}
                                                  disabled={downloadReportMutation.isPending}
                                                  data-testid="button-download-report"
                                                >
                                                  {downloadReportMutation.isPending ? (
                                                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                                  ) : (
                                                    <Download className="h-4 w-4 mr-2" />
                                                  )}
                                                  Download PDF
                                                </Button>
                                              </div>
                                            </div>
                                            <SimpleAssessmentReport
                                              report={reportResponse.data}
                                              onDownload={handleDownloadReport}
                                              isDownloading={downloadReportMutation.isPending}
                                            />
                                          </div>
                                        </div>
                                      </DialogContent>
                                    </Dialog>
                                  </div>
                                </div>
                              ) : isAssessmentCompleted ? (
                                <div className="flex items-center justify-between rounded-lg border p-3 hover:bg-muted/50 transition-colors">
                                  <div className="flex items-center space-x-3">
                                    <AlertTriangle className="h-5 w-5 text-yellow-500" />
                                    <div>
                                      <span className="font-medium">Report Generation Required</span>
                                      <p className="text-sm text-muted-foreground">
                                        Assessment completed - Generate report to view details
                                      </p>
                                    </div>
                                  </div>
                                  <div className="flex items-center space-x-2">
                                    <Badge variant="outline">Pending</Badge>
                                    <Dialog>
                                      <DialogTrigger asChild>
                                        <Button size="sm" variant="outline" data-testid="button-generate-report">
                                          Generate Report
                                        </Button>
                                      </DialogTrigger>
                                      <DialogContent className="max-w-md">
                                        <DialogHeader>
                                          <DialogTitle>Generate Assessment Report</DialogTitle>
                                        </DialogHeader>
                                        <div className="space-y-4">
                                          <p className="text-sm text-muted-foreground">
                                            The assessment is complete, but a report hasn't been generated yet. 
                                            Choose an option to generate your report.
                                          </p>
                                          <div className="flex flex-col space-y-2">
                                            <Button
                                              onClick={() => handleGenerateReport(true)}
                                              disabled={generateReportMutation.isPending}
                                              data-testid="button-generate-and-share"
                                            >
                                              {generateReportMutation.isPending && (
                                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                              )}
                                              <BarChart className="mr-2 h-4 w-4" />
                                              Generate & Share Report
                                            </Button>
                                            <Button
                                              variant="outline"
                                              onClick={handleGenerateReport}
                                              disabled={generateReportMutation.isPending}
                                              data-testid="button-generate-private"
                                            >
                                              <BarChart className="mr-2 h-4 w-4" />
                                              Generate Private Report
                                            </Button>
                                            <Button
                                              variant="outline"
                                              onClick={() =>
                                                window.open(
                                                  `/assessments/realtime-report/${assignmentId}`,
                                                  "_blank",
                                                )
                                              }
                                              data-testid="button-view-realtime"
                                            >
                                              <FileText className="h-4 w-4 mr-2" />
                                              View Real-Time Report
                                            </Button>
                                          </div>
                                        </div>
                                      </DialogContent>
                                    </Dialog>
                                  </div>
                                </div>
                              ) : (
                                <div className="flex items-center justify-between rounded-lg border p-3 hover:bg-muted/50 transition-colors">
                                  <div className="flex items-center space-x-3">
                                    <Clock className="h-5 w-5 text-blue-500" />
                                    <div>
                                      <span className="font-medium">Assessment In Progress</span>
                                      <p className="text-sm text-muted-foreground">
                                        Waiting for more respondents to complete
                                      </p>
                                    </div>
                                  </div>
                                  <div className="flex items-center space-x-2">
                                    <Badge variant="secondary">In Progress</Badge>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() =>
                                        window.open(
                                          `/assessments/realtime-report/${assignmentId}`,
                                          "_blank",
                                        )
                                      }
                                      data-testid="button-view-progress"
                                    >
                                      <FileText className="h-4 w-4 mr-2" />
                                      View Progress
                                    </Button>
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    )}
                  </TabsContent>
                </div>
              </Tabs>
            </CardHeader>
          </Card>

          {/* <Tabs
            defaultValue="self-assessment"
            onValueChange={setActiveTab}
            value={activeTab}
          >
            <TabsList>
              <TabsTrigger value="self-assessment">Self Assessment</TabsTrigger>
              <TabsTrigger
                value="respondents"
                disabled={assignment.assessment?.type === "external"}
              >
                Respondents
              </TabsTrigger>
              <TabsTrigger
                value="report"
                disabled={
                  assignment.assessment?.type === "external" ||
                  (!isAssessmentCompleted && !isReportAvailable)
                }
              >
                Report
              </TabsTrigger>
            </TabsList>
            <TabsContent value="self-assessment" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Complete Your Self Assessment</CardTitle>
                  <CardDescription>
                    Provide your own perspective on these competencies
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {assignment.status === "in_progress" ||
                  assignment.status === "completed" ? (
                    <div className="space-y-6">
                      {assignment.assessment && (
                        <div className="space-y-8">
                          <div className="bg-muted p-4 rounded-lg">
                            <h3 className="text-lg font-medium mb-2">
                              Instructions
                            </h3>
                            <p>
                              {assignment.assessment.description ||
                                "Please rate yourself on the following competencies."}
                            </p>
                          </div>

                          {assignment.status === "completed" && (
                            <Alert className="bg-green-50 border-green-200">
                              <CheckCircle className="h-4 w-4 text-green-600" />
                              <AlertTitle>Self Assessment Completed</AlertTitle>
                              <AlertDescription>
                                Your self assessment has been completed. You can
                                still view and edit your responses.
                              </AlertDescription>
                            </Alert>
                          )}

                           {assignment.assessment?.type === "external" ? (
                            <ExternalAssessmentHandler
                              assessmentId={assignment.assessmentId}
                              assignmentId={assignment.id}
                              status={assignment.status}
                              externalLink={assignment.assessment.externalLink}
                              title={assignment.assessment.title}
                              description={assignment.assessment.description}
                            />
                          ) : (
                            <AssessmentTypeHandler
                              assessmentId={assignment.assessmentId}
                              assignmentId={assignment.id}
                              status={assignment.status}
                            />
                          )}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                      <h3 className="text-lg font-medium">
                        Start Your Assessment
                      </h3>
                      <p className="text-muted-foreground max-w-md mx-auto mt-2">
                        Begin your self-assessment to provide your perspective
                        on these competencies.
                      </p>
                      <Button
                        className="mt-4"
                        onClick={() => {
                          updateAssignmentStatusMutation.mutate({
                            id: assignment.id,
                            status: "in_progress",
                          });
                        }}
                        disabled={updateAssignmentStatusMutation.isPending}
                      >
                        {updateAssignmentStatusMutation.isPending && (
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        )}
                        Start Assessment
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
            <TabsContent value="respondents" className="space-y-4">
              {!selfAssessmentCompleted ? (
                <Alert className="bg-yellow-50 border-yellow-200 mb-4">
                  <AlertTriangle className="h-4 w-4 text-yellow-600" />
                  <AlertTitle>Self Assessment Required</AlertTitle>
                  <AlertDescription>
                    You need to complete your self assessment before adding
                    respondents.
                    <Button
                      onClick={() => setActiveTab("self-assessment")}
                      variant="outline"
                      size="sm"
                      className="ml-2"
                    >
                      Go to Self Assessment
                    </Button>
                  </AlertDescription>
                </Alert>
              ) : (
                <RespondentForm
                  assessmentAssignmentId={assignment.id}
                  onSuccess={() => refetch()}
                />
              )}

              <RespondentList assessmentAssignmentId={assignment.id} />

              {assignment.respondents && assignment.respondents.length > 0 && (
                <Card>
                  <CardFooter className="flex justify-between py-4">
                    <div className="text-sm text-muted-foreground">
                      {completedRespondents.length} of{" "}
                      {assignment.respondents.length} responded (
                      {completionPercentage}%)
                    </div>
                    {(completedRespondents.length > 0 ||
                      selfAssessmentCompleted) && (
                      <Button
                        variant="outline"
                        onClick={handleGenerateReport}
                        disabled={generateReportMutation.isPending}
                      >
                        {generateReportMutation.isPending && (
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        )}
                        <BarChart className="mr-2 h-4 w-4" />
                        Generate Preliminary Report
                      </Button>
                    )}
                  </CardFooter>
                </Card>
              )}
            </TabsContent>
            <TabsContent value="report" className="space-y-4">
              {reportResponse?.success && reportResponse?.data ? (
                <>
                  <Card className="mb-2">
                    <CardHeader className="pb-2">
                      <div className="flex justify-between items-center">
                        <div>
                          <CardTitle>Real-Time Assessment Report</CardTitle>
                          <CardDescription>
                            Generated on{" "}
                            {format(
                              new Date(reportResponse.data.generatedAt),
                              "PPP",
                            )}
                          </CardDescription>
                        </div>
                        <div className="flex space-x-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              console.log(
                                `Opening real-time report for assignment ID: ${assignmentId}`,
                              );
                              window.open(
                                `/assessments/realtime-report/${assignmentId}`,
                                "_blank",
                              );
                            }}
                          >
                            <FileText className="h-4 w-4 mr-2" />
                            View in Full Page
                          </Button>
                          <Badge>{getStatusBadge("completed")}</Badge>
                        </div>
                      </div>
                    </CardHeader>
                  </Card>

                  <SimpleAssessmentReport
                    report={reportResponse.data}
                    onDownload={handleDownloadReport}
                    isDownloading={downloadReportMutation.isPending}
                  />
                </>
              ) : isAssessmentCompleted ? (
                <Card>
                  <CardContent>
                    <div className="text-center py-8">
                      <AlertTriangle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                      <h3 className="text-lg font-medium">
                        No Report Available
                      </h3>
                      <p className="text-muted-foreground max-w-md mx-auto mt-2">
                        The assessment is complete, but a report hasn't been
                        generated yet.
                      </p>
                      <div className="flex flex-col space-y-3 items-center mt-4">
                        <Button
                          onClick={() => handleGenerateReport(true)}
                          disabled={generateReportMutation.isPending}
                        >
                    
                          <BarChart className="mr-2 h-4 w-4" />
                          Generate Report and Share
                        </Button>
                        <Button
                          onClick={handleGenerateReport}
                          disabled={generateReportMutation.isPending}
                        >
                     
                          <BarChart className="mr-2 h-4 w-4" />
                          Generate Report
                        </Button>
                        <Button
                          variant="outline"
                          onClick={() =>
                            window.open(
                              `/assessments/realtime-report/${assignmentId}`,
                              "_blank",
                            )
                          }
                        >
                          <FileText className="h-4 w-4 mr-2" />
                          View Real-Time Report
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <Card>
                  <CardContent>
                    <div className="text-center py-8">
                      <Clock className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                      <h3 className="text-lg font-medium">
                        Assessment In Progress
                      </h3>
                      <p className="text-muted-foreground max-w-md mx-auto mt-2">
                        The assessment is still in progress. Reports can be
                        generated when more respondents complete the assessment.
                      </p>
                      <div className="mt-4">
                        <Button
                          variant="outline"
                          onClick={() =>
                            window.open(
                              `/assessments/realtime-report/${assignmentId}`,
                              "_blank",
                            )
                          }
                        >
                          <FileText className="h-4 w-4 mr-2" />
                          View Real-Time Report
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </TabsContent>
          </Tabs> */}
        </div>
      </div>
    </ModernDashboardLayout>
  );
}

import img from "/images/scenarios/default-scenario.png";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
// Updated image fetching logic using direct naming
const getScenarioImage = (scenarioName: string): string => {
  const imageMap: { [key: string]: string } = {
    "Addressing Team Concerns":
      "/images/scenarios/addressing-team-concerns.png",
    "Addressing a Denied Salary or Promotion Request":
      "/images/scenarios/addressing-denied-salary.png",
    "Addressing a Peer Who Frequently Misses Team Deadlines":
      "/images/scenarios/missing-team-deadlines.png",
    "Asking for Support or Backup During a Busy Period":
      "/images/scenarios/teammate-collaboration.png",
    "Collaborating on a Cross-Functional Project with Tight Deadlines":
      "/images/scenarios/cross-functional-project.png",
    "Asking for Accommodations":
      "/images/scenarios/workplace-accommodations.png",
    "Clarifying Leave Policies or Compensation Structures":
      "/images/scenarios/leave-policies.png",
    "Clarifying Miscommunication in a One-on-One Meeting":
      "/images/scenarios/one-on-one-meeting.png",
    "Asking for Support During a Busy Period":
      "/images/scenarios/workplace-support.png",
  };

  return imageMap[scenarioName] || "/images/scenarios/default-scenario.png";
};

function RecommendedScenarios({ scenarios, isLoading, assignmentId }) {
  const [skills, setSkills] = useState<Record<string, any>[]>([]);
  // const [scenarios, setScenarios] = useState<Record<string, any>[]>([]);
  const [filteredScenarios, setFilteredScenarios] = useState<
    Record<string, any>[]
  >([]);
  const [selectedSkill, setSelectedSkill] = useState<string | null>(null);
  const [selectedRole, setSelectedRole] = useState("");

  useEffect(() => {
    if (scenarios.length > 0) {
      setFilteredScenarios(scenarios);
    }
  }, [scenarios]);

  const handleSkillFilter = (skillId: string | null) => {
    setSelectedSkill(skillId);
    if (skillId) {
      window.history.pushState({}, "", `/avatar/practice?skill=${skillId}`);
    } else {
      window.history.pushState({}, "", `/avatar/practice`);
    }
  };

  return (
    <>
      {isLoading ? (
        <div className="flex justify-center items-center h-screen">
          <LoadingSpinner />
        </div>
      ) : (
        <div className="">
          <div className="mx-auto px-6 py-8">
            <div>
              {filteredScenarios.length > 0 && (
                <div className="text-center mb-8">
                  <h2 className="text-2xl font-semibold text-gray-900 mb-2">
                    {selectedSkill && currentSkill
                      ? `${currentSkill.name} Scenarios`
                      : "Available Scenarios"}
                  </h2>
                  <p className="text-gray-500">
                    {filteredScenarios.length} scenario
                    {filteredScenarios.length !== 1 ? "s" : ""} ready for
                    practice
                  </p>
                </div>
              )}

              {filteredScenarios.length === 0 ? (
                <div className="text-center py-20">
                  <div className="w-32 h-32 mx-auto mb-8 bg-gradient-to-br from-gray-100 to-gray-200 rounded-2xl flex items-center justify-center">
                    <svg
                      className="w-16 h-16 text-gray-400"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.5}
                        d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                      />
                    </svg>
                  </div>
                  <h3 className="text-2xl font-semibold text-gray-900 mb-4">
                    No scenarios available
                  </h3>
                  <p className="text-gray-500 mb-6">
                    Try selecting a different category or check back later for
                    new scenarios.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-7xl mx-auto">
                  {filteredScenarios.map((scenario, index) => {
                    const icons = [
                      { icon: "💬", bg: "from-blue-500 to-cyan-500" },
                      { icon: "🎯", bg: "from-purple-500 to-pink-500" },
                      { icon: "⚡", bg: "from-green-500 to-teal-500" },
                      { icon: "🚀", bg: "from-orange-500 to-red-500" },
                      { icon: "✨", bg: "from-indigo-500 to-purple-500" },
                      { icon: "🔥", bg: "from-pink-500 to-rose-500" },
                    ];
                    const iconData = icons[index % icons.length];

                    return (
                      <Card
                        key={scenario.id}
                        className="group hover:shadow-2xl hover:-translate-y-2 transition-all duration-300 border-0 overflow-hidden bg-white"
                      >
                        {/* Icon Header */}
                        <div
                          className={`h-24 bg-gradient-to-r ${iconData.bg} relative flex items-center justify-center`}
                        >
                          <div className="text-4xl">{iconData.icon}</div>
                          <div className="absolute top-4 right-4">
                            <Badge className="bg-white/20 text-white border-white/30 font-medium backdrop-blur-sm">
                              {scenario.difficulty || "Beginner"}
                            </Badge>
                          </div>
                        </div>

                        {/* Content */}
                        <div className="p-6">
                          <h3 className="text-xl font-bold text-gray-900 mb-3 leading-tight">
                            {scenario.name}
                          </h3>
                          <p className="text-gray-600 mb-6 leading-relaxed line-clamp-3">
                            {scenario.description}
                          </p>

                          {/* Action Button */}
                          <Link
                            to={
                              scenario.isScenarioSessionCompleted
                                ? ""
                                : `/micro-assessment-roleplay-session?scenarioId=${scenario.id}&assignmentId=${assignmentId}`
                            }
                            className="block"
                          >
                            <Button className="w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-semibold py-3 px-6 rounded-xl transition-all duration-200 group-hover:shadow-lg">
                              {scenario.isScenarioSessionCompleted
                                ? "Completed"
                                : "Start Practice"}
                              <svg
                                className="w-5 h-5 ml-2 transition-transform group-hover:translate-x-1"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M13 7l5 5m0 0l-5 5m5-5H6"
                                />
                              </svg>
                            </Button>
                          </Link>
                        </div>
                      </Card>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

import { useRef } from "react";
import generatePDF, { Resolution, Margin } from "react-to-pdf";
import { MessageSquare } from "lucide-react";

import { CoachingTab } from "@/components/ai-session-analysis/coaching-tab";
import { WordChoiceTab } from "@/components/ai-session-analysis/word-choice-tab";
import { ListeningTab } from "@/components/ai-session-analysis/listening-tab";
import { DeliveryTab } from "@/components/ai-session-analysis/delivery-tab";

const AnalyticsReportPDF = ({
  transcriptId,
  sessionId,
}: {
  transcriptId: string;
  sessionId: number;
}) => {
  const targetRef = useRef(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [activeTab, setActiveTab] = useState("coaching");
  const [activeAnalyticsTab, setActiveAnalyticsTab] = useState("listening");
  const [dowloading, setDownloading] = useState(false)

  // const { toPDF } = usePDF({ targetRef, filename: "analytics-report.pdf" });
  const { data, isLoading, error } = useQuery({
    queryKey: ["/api/avatar/session-analysis", transcriptId],
    queryFn: async () => {
      const response = await fetch("/api/avatar/session-analysis", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          transcriptId,
          sessionId,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || data?.message);
      }
      return data;
    },
    enabled: !!transcriptId,
  });
  if (isLoading) {
    return (
      <div className="w-full flex justify-center">
        <LoadingSpinner />
      </div>
    );
  }
  function toSessionData(input) {
    // const { session, transcript, analysis } = input;
    const {
      transcript: session = {},
      transcriptMessage: transcript,
      analysis,
    } = input;

    const sessionData = {
      id: String(session.id),
      transcript: transcript.messages.map((msg) => ({
        speaker: msg.speaker,
        text: msg.text,
        timestamp: msg.timestamp,
        createdAtMs: msg.createdAt,
      })),
      analytics: {
        sessionId: String(analysis.sessionId),
        overallScore: analysis.overallScore || 0,
        totalDuration: session.duration,

        talkTime: {
          userTime: analysis.userTalkTime,
          otherTime: analysis.otherTalkTime,
          userPercentage: analysis.userTalkPercentage,
        },

        wordChoice: {
          fillerWords: analysis.fillerWords.map((f) => ({
            word: f.word,
            count: f.count,
            percentage: f.percentage,
            timestamps: f.timestamps,
          })),
          weakWords: analysis.weakWords.map((w) => ({
            word: w.word,
            count: w.count,
            percentage: w.percentage,
            timestamps: w.timestamps,
          })),
          sentenceOpeners: analysis.sentenceOpeners.map((s) => ({
            opener: s.opener,
            count: s.count,
          })),
        },

        listening: {
          activeListening: analysis.activeListening,
          engagementLevel: analysis.engagementLevel,
          questionsAsked: analysis.questionsAsked,
          acknowledgments: analysis.acknowledgments,
          interruptions: analysis.interruptions,
        },

        delivery: {
          averagePacing: analysis.averagePacing,
          pacingVariation: analysis.pacingVariation.map((p) => ({
            timestamp: p.timestamp,
            wpm: p.wpm,
          })),
          tone: analysis.tone,
          pauseCount: analysis.pauseCount,
          averagePauseLength: analysis.averagePauseLength,
        },

        feedback: {
          strengths: analysis.strengths,
          growthAreas: analysis.growthAreas,
          followUpQuestions: analysis.followUpQuestions,
          summary: analysis.summary,
          pronunciation: {
            issues: analysis.pronunciationIssues,
            suggestions: analysis.pronunciationSuggestions,
          },
        },
      },
      audioUrl: session.audioUrl || undefined,
      createdAt: new Date(session.createdAt),
      updatedAt: new Date(session.updatedAt),
    };

    return sessionData;
  }
  console.log("data", data);
  const sessionData = data ? toSessionData(data) : null;

  const handleDownload = async () => {
    try {
      setDownloading(true)
      // generateAnalyticsPDF(sessionData);
      await generateAnalyticsPDFFromElement(
        "analytics-report-1",
        "analytics-report.pdf",
      );
      // generatePDF(targetRef, {
      //   filename: "analytics-report.pdf",
      //   resolution: Resolution.HIGH,
      //   page: {
      //     // margin is in MM, default is Margin.NONE = 0
      //     margin: Margin.SMALL,
      //     // default is 'A4'
      //     format: "letter",
      //   },
      // });
    } finally {
      setDownloading(false)
    }
  }
  return (
    <div>
      {/* Normal UI with Tabs (interactive for users) */}

      {/* Download button */}
      <Button
        className="mb-4 float-end"
        variant="outline"
        onClick={handleDownload}
        disabled={dowloading}
      >
      {dowloading ? (
        <>
          <LoadingSpinner className="h-4 w-4" />
          Downloading...
        </>
      ) : (
        "Download Report"
      )}      </Button>
      {/* <ReactToPdf targetRef={targetRef} filename="analytics-report.pdf" x={0} y={0} scale={0.8}>
        {({ toPdf }) => (
          <Button onClick={toPdf}>Download Report</Button>
        )}
      </ReactToPdf> */}
      {/* Hidden expanded content (always visible for PDF) */}
      <div
        id="analytics-report-1"
        ref={targetRef}
        className="absolute -left-[9999px] top-0 w-[800px]"
      >
        {/* <h2 className="text-xl font-bold flex items-center gap-2">
          <MessageSquare className="w-4 h-4" /> Coaching
        </h2> */}
        <CoachingTab analytics={sessionData.analytics} />

        <h2 className="text-xl font-bold mt-6 flex items-center gap-2">
          <BarChart3 className="w-4 h-4" /> Analytics
        </h2>

        <h3 className="text-lg font-semibold mt-4">Word Choice</h3>
        <WordChoiceTab analytics={sessionData.analytics} />

        <h3 className="text-lg font-semibold mt-4">Listening</h3>
        <ListeningTab analytics={sessionData.analytics} />

        <h3 className="text-lg font-semibold mt-4">Delivery</h3>
        <DeliveryTab analytics={sessionData.analytics} />
      </div>
      <div className="lg:col-span-2">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger
              value="coaching"
              className="flex items-center space-x-2"
            >
              <MessageSquare className="w-4 h-4" />
              <span>
                Coaching
                {/* (
                {sessionData.analytics.feedback.growthAreas.length +
                  sessionData.analytics.feedback.strengths.length}
                ) */}
              </span>
            </TabsTrigger>
            <TabsTrigger
              value="analytics"
              className="flex items-center space-x-2"
            >
              <BarChart3 className="w-4 h-4" />
              <span>Analytics</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="coaching" className="mt-6">
            <CoachingTab analytics={sessionData.analytics} />
          </TabsContent>

          <TabsContent value="analytics" className="mt-6">
            <Tabs
              value={activeAnalyticsTab}
              onValueChange={setActiveAnalyticsTab}
              className="w-full"
            >
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="word-choice">Word Choice</TabsTrigger>
                <TabsTrigger value="listening">Listening</TabsTrigger>
                <TabsTrigger value="delivery">Delivery</TabsTrigger>
              </TabsList>

              <TabsContent value="word-choice" className="mt-6">
                <WordChoiceTab analytics={sessionData.analytics} />
              </TabsContent>

              <TabsContent value="listening" className="mt-6">
                <ListeningTab analytics={sessionData.analytics} />
              </TabsContent>

              <TabsContent value="delivery" className="mt-6">
                <DeliveryTab analytics={sessionData.analytics} />
              </TabsContent>
            </Tabs>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

import jsPDF from "jspdf";
import html2canvas from "html2canvas";

export async function generateAnalyticsPDF(
  sessionData: SessionData,
): Promise<void> {
  const pdf = new jsPDF("p", "mm", "a4");
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 20;
  let yPosition = margin;

  const addWrappedText = (
    text: string,
    x: number,
    y: number,
    maxWidth: number,
    fontSize = 10,
  ) => {
    pdf.setFontSize(fontSize);
    const lines = pdf.splitTextToSize(text, maxWidth);
    pdf.text(lines, x, y);
    return y + lines.length * fontSize * 0.4;
  };

  // Header
  pdf.setFontSize(20);
  pdf.setFont("helvetica", "bold");
  pdf.text("Micro Assessment Report", margin, yPosition);
  yPosition += 15;

  pdf.setFontSize(12);
  pdf.setFont("helvetica", "normal");
  yPosition += 8;
  pdf.text(
    `Date: ${new Date(sessionData.createdAt).toLocaleDateString()}`,
    margin,
    yPosition,
  );
  yPosition += 8;
  pdf.text(
    `Duration: ${Math.round((sessionData.analytics.totalDuration || 0) / 60)} minutes`,
    margin,
    yPosition,
  );
  yPosition += 8;
  pdf.text(
    `Overall Score: ${sessionData.analytics.overallScore}%`,
    margin,
    yPosition,
  );
  yPosition += 15;

  // Summary
  if (sessionData.analytics.feedback.summary) {
    pdf.setFontSize(16);
    pdf.setFont("helvetica", "bold");
    pdf.text("Summary", margin, yPosition);
    yPosition += 10;

    pdf.setFontSize(10);
    pdf.setFont("helvetica", "normal");
    yPosition = addWrappedText(
      sessionData.analytics.feedback.summary,
      margin,
      yPosition,
      pageWidth - 2 * margin,
    );
    yPosition += 10;
  }

  // Speaking Stats
  pdf.setFontSize(16);
  pdf.setFont("helvetica", "bold");
  pdf.text("Speaking Statistics", margin, yPosition);
  yPosition += 10;

  pdf.setFontSize(10);
  pdf.setFont("helvetica", "normal");
  pdf.text(
    `Talk Time (user): ${sessionData.analytics.talkTime.userPercentage}%`,
    margin,
    yPosition,
  );
  yPosition += 6;
  pdf.text(
    `User Talk Time (sec): ${sessionData.analytics.talkTime.userTime}`,
    margin,
    yPosition,
  );
  yPosition += 6;
  pdf.text(
    `Other Talk Time (sec): ${sessionData.analytics.talkTime.otherTime}`,
    margin,
    yPosition,
  );
  yPosition += 6;
  pdf.text(`Tone: ${sessionData.analytics.delivery.tone}`, margin, yPosition);
  yPosition += 15;

  // Strengths
  if (sessionData.analytics.feedback.strengths?.length) {
    pdf.setFontSize(16);
    pdf.setFont("helvetica", "bold");
    pdf.text("Strengths", margin, yPosition);
    yPosition += 10;

    sessionData.analytics.feedback.strengths.forEach((s, idx) => {
      yPosition = addWrappedText(
        `${idx + 1}. ${s}`,
        margin,
        yPosition,
        pageWidth - 2 * margin,
      );
      yPosition += 5;
    });
    yPosition += 10;
  }

  // Growth Areas
  if (sessionData.analytics.feedback.growthAreas?.length) {
    if (yPosition > pageHeight - 60) {
      pdf.addPage();
      yPosition = margin;
    }
    pdf.setFontSize(16);
    pdf.setFont("helvetica", "bold");
    pdf.text("Areas for Improvement", margin, yPosition);
    yPosition += 10;

    sessionData.analytics.feedback.growthAreas.forEach((g, idx) => {
      yPosition = addWrappedText(
        `${idx + 1}. ${g}`,
        margin,
        yPosition,
        pageWidth - 2 * margin,
      );
      yPosition += 5;
    });
    yPosition += 10;
  }

  // Follow-up Questions
  if (sessionData.analytics.feedback.followUpQuestions?.length) {
    if (yPosition > pageHeight - 60) {
      pdf.addPage();
      yPosition = margin;
    }
    pdf.setFontSize(16);
    pdf.setFont("helvetica", "bold");
    pdf.text("Follow-up Questions", margin, yPosition);
    yPosition += 10;

    sessionData.analytics.feedback.followUpQuestions.forEach((q, idx) => {
      yPosition = addWrappedText(
        `${idx + 1}. ${q}`,
        margin,
        yPosition,
        pageWidth - 2 * margin,
      );
      yPosition += 5;
    });
  }

  pdf.save(`analytics-report.pdf`);
}
export async function generateAnalyticsPDFFromElement(
  elementId: string,
  filename: string,
): Promise<void> {
  const element = document.getElementById(elementId);
  if (!element) {
    throw new Error(`Element with id "${elementId}" not found`);
  }

  const canvas = await html2canvas(element, {
    scale: 2, // Higher resolution
    useCORS: true,
    allowTaint: true,
    backgroundColor: "#ffffff",
    logging: false,
    width: element.scrollWidth,
    height: element.scrollHeight,
    scrollX: 0,
    scrollY: 0,
    onclone: (clonedDoc) => {
      const clonedElement = clonedDoc.getElementById(elementId);
      if (clonedElement) {
        clonedElement.style.transform = "none";
        clonedElement.style.position = "static";

        // Inline all computed margin/padding for consistency
        clonedElement.querySelectorAll("*").forEach((el: Element) => {
          const comp = getComputedStyle(el as HTMLElement);
          (el as HTMLElement).style.marginTop = comp.marginTop;
          (el as HTMLElement).style.marginBottom = comp.marginBottom;
          (el as HTMLElement).style.marginLeft = comp.marginLeft;
          (el as HTMLElement).style.marginRight = comp.marginRight;
          (el as HTMLElement).style.paddingTop = comp.paddingTop;
          (el as HTMLElement).style.paddingBottom = comp.paddingBottom;
          (el as HTMLElement).style.paddingLeft = comp.paddingLeft;
          (el as HTMLElement).style.paddingRight = comp.paddingRight;
        });
      }
    },
  });

  const imgData = canvas.toDataURL("image/png", 1.0);
  const pdf = new jsPDF("p", "mm", "a4");

  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 10;
  const imgWidth = pageWidth - margin * 2;
  const imgHeight = (canvas.height * imgWidth) / canvas.width;

  let heightLeft = imgHeight;
  let position = margin;

  pdf.addImage(imgData, "PNG", margin, position, imgWidth, imgHeight);
  heightLeft -= pageHeight - margin * 2;

  while (heightLeft > 0) {
    position = heightLeft - imgHeight + margin;
    pdf.addPage();
    pdf.addImage(imgData, "PNG", margin, position, imgWidth, imgHeight);
    heightLeft -= pageHeight - margin * 2;
  }

  pdf.save(filename);
}
