import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useNavigate, useParams } from "react-router-dom";
import { Loader2, ArrowLeft, UserPlus, BarChart, FileText, Clock, Send, Download, AlertTriangle, CheckCircle } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { Separator } from "@/components/ui/separator";
import SelfAssessmentForm from "@/components/assessments/SelfAssessmentForm";

// Schemas for form validation
const addRespondentSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  name: z.string().min(2, "Please enter a name"),
  relationship: z.string().min(1, "Please select a relationship type"),
});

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

export default function AssessmentAssignmentPage() {
  const navigate = useNavigate();
  const params = useParams<{ id: string }>();
  const { user } = useAuth();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("respondents");
  
  // Use assessment ID from URL to retrieve the assignment
  const assessmentId = params.id ? parseInt(params.id) : NaN;

  // First we need to get the assignment ID for the given assessment
  const { data: assignmentData, isLoading: loadingAssignment } = useQuery<{ success: boolean, data: AssessmentAssignment }>({
    queryKey: [`/api/assessments-360/${assessmentId}/assignment`],
    enabled: !isNaN(assessmentId),
  });
  
  const assignmentId = assignmentData?.data?.id;
  
  const { data: assignmentResponse, isLoading: loadingAssignmentDetails, refetch } = useQuery<{ success: boolean, data: AssessmentAssignment }>({
    queryKey: [`/api/assessments-360/assignments/${assignmentId}`],
    enabled: !isNaN(assessmentId) && !!assignmentId,
  });
  
  const assignment = assignmentResponse?.data;

  const form = useForm({
    resolver: zodResolver(addRespondentSchema),
    defaultValues: {
      email: "",
      name: "",
      relationship: "",
    },
  });

  const addRespondentMutation = useMutation({
    mutationFn: async (data: z.infer<typeof addRespondentSchema>) => {
      // For the new URL structure, we should use the assignment ID directly
      const response = await fetch(
        `/api/assessments-360/assignments/${assignmentId}/respondents`,
        {
          method: "POST",
          headers: {
            'Content-Type': 'application/json',
          },
          credentials: 'include',
          body: JSON.stringify({
            respondentEmail: data.email,
            respondentName: data.name,
            relationship: data.relationship,
          })
        });
      
      const jsonResponse = await response.json();
      
      if (!response.ok || !jsonResponse.success) {
        console.error('Add respondent error:', jsonResponse);
        throw new Error(jsonResponse.error || "Failed to add respondent");
      }
      
      return jsonResponse;
    },
    onSuccess: () => {
      toast({ title: "Respondent added successfully" });
      form.reset({
        email: "",
        name: "",
        relationship: "",
      });
      refetch();
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to add respondent",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const sendReminderMutation = useMutation({
    mutationFn: async (respondentId: number) => {
      const response = await apiRequest(
        `/api/assessments-360/respondents/${respondentId}/remind`,
        {
          method: "POST",
          body: JSON.stringify({})
        });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to send reminder");
      }
      return response.json();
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
    mutationFn: async () => {
      const response = await apiRequest(
        `/api/assessments-360/${assessmentId}/report`,
        {
          method: "POST",
          body: JSON.stringify({
            assignmentId
          })
        });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to generate report");
      }
      return response.json();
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
      // For GET requests with a body, we need to use URL params instead
      const url = `/api/assessments-360/${assessmentId}/report/download?assignmentId=${assignmentId}`;
      const response = await apiRequest(
        url,
        {
          method: "GET",
          headers: { Accept: "application/json" }
        });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to download report");
      }
      return response.json();
    },
    onSuccess: (data) => {
      if (data.url) {
        window.open(data.url, "_blank");
      } else {
        toast({
          title: "No report URL available",
          variant: "destructive",
        });
      }
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to download report",
        description: error.message,
        variant: "destructive",
      });
    },
  });
  
  const updateAssignmentStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: number; status: string }) => {
      const response = await apiRequest(
        `/api/assessments-360/assignments/${id}`,
        {
          method: "PATCH",
          body: JSON.stringify({ status })
        }
      );
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to update assessment status");
      }
      return response.json();
    },
    onSuccess: () => {
      toast({ title: "Assessment started", description: "You can now complete your self assessment." });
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

  const onSubmit = (data: z.infer<typeof addRespondentSchema>) => {
    addRespondentMutation.mutate(data);
  };

  const handleSendReminder = (respondentId: number) => {
    sendReminderMutation.mutate(respondentId);
  };

  const handleGenerateReport = () => {
    generateReportMutation.mutate();
  };

  const handleDownloadReport = () => {
    downloadReportMutation.mutate();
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

  // Combined loading state for both assignments queries
  const isLoading = loadingAssignment || loadingAssignmentDetails;
  
  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex justify-center items-center min-h-[50vh]">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </DashboardLayout>
    );
  }

  if (!assignment) {
    return (
      <DashboardLayout>
        <div className="p-6">
          <Button
            variant="ghost"
            onClick={() => navigate("/assessments")}
            className="mb-4"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Assessments
          </Button>
          <div className="text-center py-8">
            <p className="text-muted-foreground">Assessment assignment not found</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  const isAssessmentCompleted = assignment.status === "completed";
  const isReportAvailable = !!assignment.report;
  const pendingRespondents = assignment.respondents?.filter(r => r.status !== "completed") || [];
  const completedRespondents = assignment.respondents?.filter(r => r.status === "completed") || [];
  const completionPercentage = assignment.respondents?.length 
    ? Math.round((completedRespondents.length / assignment.respondents.length) * 100) 
    : 0;

  return (
    <DashboardLayout>
      <div className="p-6">
        <div className="flex justify-between items-center mb-6">
          <Button
            variant="ghost"
            onClick={() => navigate("/assessments")}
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

          <div className="grid gap-6 md:grid-cols-3">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Assigned To</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-lg font-medium">
                  {assignment.assignedToUser?.displayName || assignment.assignedToUser?.username || "Unknown"}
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

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Respondents</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-lg font-medium">
                  {assignment.respondents?.length || 0} 
                  {assignment.assessment?.maxRespondents 
                    ? ` / ${assignment.assessment.maxRespondents}` 
                    : ""}
                </div>
                <p className="text-sm text-muted-foreground">
                  {completedRespondents.length} completed, {pendingRespondents.length} pending
                </p>
              </CardContent>
            </Card>
          </div>

          <Tabs defaultValue="self-assessment" onValueChange={setActiveTab} value={activeTab}>
            <TabsList>
              <TabsTrigger value="self-assessment">Self Assessment</TabsTrigger>
              <TabsTrigger value="respondents">Respondents</TabsTrigger>
              <TabsTrigger value="report" disabled={!isAssessmentCompleted && !isReportAvailable}>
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
                  {assignment.status === "in_progress" || assignment.status === "completed" ? (
                    <div className="space-y-6">
                      {assignment.assessment && (
                        <div className="space-y-8">
                          <div className="bg-muted p-4 rounded-lg">
                            <h3 className="text-lg font-medium mb-2">Instructions</h3>
                            <p>{assignment.assessment.description || "Please rate yourself on the following competencies."}</p>
                          </div>
                          
                          <SelfAssessmentForm 
                            assessmentId={assignment.assessmentId} 
                            assignmentId={assignment.id}
                            status={assignment.status}
                          />
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                      <h3 className="text-lg font-medium">Start Your Assessment</h3>
                      <p className="text-muted-foreground max-w-md mx-auto mt-2">
                        Begin your self-assessment to provide your perspective on these competencies.
                      </p>
                      <Button
                        className="mt-4"
                        onClick={() => {
                          updateAssignmentStatusMutation.mutate({ id: assignment.id, status: "in_progress" });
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
              {!isAssessmentCompleted && (
                <Card>
                  <CardHeader>
                    <CardTitle>Add Respondent</CardTitle>
                    <CardDescription>
                      Invite colleagues to provide feedback for this assessment
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Form {...form}>
                      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <FormField
                            control={form.control}
                            name="name"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Name</FormLabel>
                                <FormControl>
                                  <Input placeholder="John Doe" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name="email"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Email</FormLabel>
                                <FormControl>
                                  <Input placeholder="john.doe@example.com" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name="relationship"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Relationship</FormLabel>
                                <FormControl>
                                  <select
                                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm transition-colors placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                                    {...field}
                                  >
                                    <option value="">Select relationship</option>
                                    <option value="manager">Manager</option>
                                    <option value="peer">Peer/Colleague</option>
                                    <option value="direct_report">Direct Report</option>
                                    <option value="other">Other</option>
                                  </select>
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                        <Button
                          type="submit"
                          disabled={
                            addRespondentMutation.isPending ||
                            (assignment.assessment?.maxRespondents !== null &&
                              (assignment.respondents?.length || 0) >= (assignment.assessment?.maxRespondents || 0))
                          }
                        >
                          {addRespondentMutation.isPending && (
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          )}
                          Add Respondent
                        </Button>
                      </form>
                    </Form>
                  </CardContent>
                </Card>
              )}

              <Card>
                <CardHeader>
                  <CardTitle>Respondents</CardTitle>
                  <CardDescription>
                    People who have been invited to provide feedback
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {assignment.respondents && assignment.respondents.length > 0 ? (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Name</TableHead>
                          <TableHead>Email</TableHead>
                          <TableHead>Relationship</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Last Updated</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {assignment.respondents.map((respondent) => (
                          <TableRow key={respondent.id}>
                            <TableCell className="font-medium">{respondent.name}</TableCell>
                            <TableCell>{respondent.email}</TableCell>
                            <TableCell>
                              {respondent.relationship.charAt(0).toUpperCase() + respondent.relationship.slice(1).replace('_', ' ')}
                            </TableCell>
                            <TableCell>{getStatusBadge(respondent.status)}</TableCell>
                            <TableCell>
                              {respondent.completedAt
                                ? format(new Date(respondent.completedAt), "PPP")
                                : respondent.lastReminderSent
                                ? format(new Date(respondent.lastReminderSent), "PPP")
                                : "N/A"}
                            </TableCell>
                            <TableCell className="text-right">
                              {respondent.status !== "completed" && !isAssessmentCompleted && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleSendReminder(respondent.id)}
                                  disabled={sendReminderMutation.isPending}
                                >
                                  {sendReminderMutation.isPending && (
                                    <Loader2 className="mr-2 h-3 w-3 animate-spin" />
                                  )}
                                  <Send className="h-3 w-3 mr-1" />
                                  Remind
                                </Button>
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  ) : (
                    <div className="text-center py-4">
                      <p className="text-muted-foreground">No respondents added yet</p>
                    </div>
                  )}
                </CardContent>
                {!isAssessmentCompleted && assignment.respondents && assignment.respondents.length > 0 && (
                  <CardFooter className="flex justify-between">
                    <div className="text-sm text-muted-foreground">
                      {completedRespondents.length} of {assignment.respondents.length} responded ({completionPercentage}%)
                    </div>
                    {completedRespondents.length > 0 && (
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
                )}
              </Card>
            </TabsContent>
            <TabsContent value="report" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Assessment Report</CardTitle>
                  <CardDescription>
                    Summary of feedback and assessment results
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {isReportAvailable ? (
                    <div className="space-y-4">
                      <div className="flex justify-between items-center">
                        <div>
                          <h3 className="text-lg font-medium">Report Status: {assignment.report && getStatusBadge(assignment.report.status)}</h3>
                          <p className="text-sm text-muted-foreground">
                            {assignment.report && assignment.report.generatedAt && 
                              `Generated on ${format(new Date(assignment.report.generatedAt), "PPP")}`
                            }
                          </p>
                        </div>
                        <Button
                          onClick={handleDownloadReport}
                          disabled={downloadReportMutation.isPending}
                        >
                          {downloadReportMutation.isPending && (
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          )}
                          <Download className="mr-2 h-4 w-4" />
                          Download Report
                        </Button>
                      </div>
                      <Separator />
                      <div className="pt-4">
                        <h3 className="text-lg font-medium mb-2">Report Summary</h3>
                        <div className="p-4 bg-muted rounded-lg">
                          <p>This report includes feedback from {completedRespondents.length} respondents, covering assessment competencies.</p>
                          <p className="mt-2">Download the full report to see detailed feedback, competency scores, and improvement recommendations.</p>
                        </div>
                      </div>
                    </div>
                  ) : isAssessmentCompleted ? (
                    <div className="text-center py-8">
                      <AlertTriangle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                      <h3 className="text-lg font-medium">No Report Available</h3>
                      <p className="text-muted-foreground max-w-md mx-auto mt-2">
                        The assessment is complete, but a report hasn't been generated yet.
                      </p>
                      <Button
                        className="mt-4"
                        onClick={handleGenerateReport}
                        disabled={generateReportMutation.isPending}
                      >
                        {generateReportMutation.isPending && (
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        )}
                        <BarChart className="mr-2 h-4 w-4" />
                        Generate Report
                      </Button>
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <Clock className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                      <h3 className="text-lg font-medium">Assessment In Progress</h3>
                      <p className="text-muted-foreground max-w-md mx-auto mt-2">
                        The assessment is still in progress. Reports can be generated when more respondents complete the assessment.
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </DashboardLayout>
  );
}