import { useState } from "react";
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
import { useNavigate, useParams } from "react-router-dom";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {ExternalReportUploader} from "@/pages/assessment-analysis-repository"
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
    assessmentVariant?: "360" | "micro" | "standard";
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
      description: "Complete assessments and view insights",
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

export default function AssessmentAssignmentPage() {
  const navigate = useNavigate();
  const params = useParams<{ id: string }>();
  const { user } = useAuth();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("self-assessment");
  const isCoach = user?.userType === "coach";

  // Use assignment ID directly from URL
  const assignmentId = params.id ? parseInt(params.id) : NaN;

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

  // Query for report data when in report tab or when report is available
  const { data: reportResponse, isLoading: loadingReportDetails,refetch:refetchReport } = useQuery<{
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
      (activeTab === "report" || !!assignmentResponse?.data?.report),
  });

  console.log("Report response:", reportResponse);

  const assignment = assignmentResponse?.data;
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
    mutationFn: async (share:boolean) => {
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
      refetchReport();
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

  if (isLoading) {
    return (
      <ModernDashboardLayout navSections={learnerNavSections} initialActiveSection="assessments">
        <div className="flex justify-center items-center min-h-[50vh]">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </ModernDashboardLayout>
    );
  }

  if (!assignment) {
    return (
      <ModernDashboardLayout navSections={learnerNavSections} initialActiveSection="assessments">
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

  return (
    <ModernDashboardLayout navSections={learnerNavSections} initialActiveSection="assessments">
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

            {/* Only display the Respondents card for 360 assessments (not external or micro) */}
            {assignment.assessment?.type !== "external" && 
             assignment.assessment?.type !== "micro-assessment" &&
             assignment.assessment?.assessmentVariant !== "micro" && (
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

          <Tabs
            defaultValue="self-assessment"
            onValueChange={setActiveTab}
            value={activeTab}
          >
            <TabsList>
              <TabsTrigger value="self-assessment">Self Assessment</TabsTrigger>
              {/* Hide respondents tab for micro assessments - they are self-only */}
              {assignment.assessment?.type !== "micro-assessment" && 
               assignment.assessment?.assessmentVariant !== "micro" && (
                <TabsTrigger
                  value="respondents"
                  disabled={assignment.assessment?.type === "external"}
                >
                  Respondents
                </TabsTrigger>
              )}
              <TabsTrigger
                value="report"
              >
                {/* disabled={
                  assignment.assessment?.type === "external" ||
                  (!isAssessmentCompleted && !isReportAvailable)
                } */}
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

                          {/* For external assessments, use the simplified handler */}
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
            {/* Hide respondents content for micro assessments */}
            {assignment.assessment?.type !== "micro-assessment" && 
             assignment.assessment?.assessmentVariant !== "micro" && (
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
                      {(completedRespondents.length > 0 || selfAssessmentCompleted) && (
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
            )}
            <TabsContent value="report" className="space-y-4">
              <>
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

                  { assignment.assessment?.type != "external"&&      <SimpleAssessmentReport
                    report={reportResponse.data}
                    onDownload={handleDownloadReport}
                    isDownloading={downloadReportMutation.isPending}
                  />}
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
                          {/* {generateReportMutation.isPending && (
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          )} */}
                          <BarChart className="mr-2 h-4 w-4" />
                          Generate Report and Share
                        </Button>
                        <Button
                          onClick={handleGenerateReport}
                          disabled={generateReportMutation.isPending}
                        >
                          {/* {generateReportMutation.isPending && (
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          )} */}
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
              { assignment.assessment?.type === "external"&&  <ExternalReportUploader assignmentId={assignmentId}/>}
              </>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </ModernDashboardLayout>
  );
}
