import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardFooter, CardTitle, CardDescription } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ExternalLink, AlertCircle, Loader2, CheckCircle, Upload } from "lucide-react";
import { useNavigate } from "react-router-dom";
import PaginatedSelfAssessmentForm from "./PaginatedSelfAssessmentForm";

interface AssessmentTypeHandlerProps {
  assessmentId: number;
  assignmentId: number;
  status: string;
}

interface ApiResponse<T> {
  success: boolean;
  data: T;
  error?: string;
}

interface AssessmentQuestion {
  id: number;
  question: string;
  competency: string;
  category?: string;
}

interface AssessmentData {
  id: number;
  title: string;
  description?: string;
  type: string;
  questions: AssessmentQuestion[];
  externalLink?: string;
  is360Assessment?: boolean;
}

interface AssessmentDocumentResponse {
  success: boolean;
  hasAssessmentDocument: boolean;
  hasAnalyzedAssessment: boolean;
  assessmentDocument: any;
}

/**
 * A component that handles different types of assessments:
 * - External assessments: redirects to external URL
 * - 360-degree assessments: shows the PaginatedSelfAssessmentForm
 * - Other assessments: shows the PaginatedSelfAssessmentForm
 */
export default function AssessmentTypeHandler({ assessmentId, assignmentId, status }: AssessmentTypeHandlerProps) {
  const { toast } = useToast();
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [isMarkingComplete, setIsMarkingComplete] = useState(false);
  const [shouldRedirectToMicro, setShouldRedirectToMicro] = useState(false);
  const navigate = useNavigate();
  
  // Fetch assessment data
  const { data: assessmentResponse, isLoading, error } = useQuery<ApiResponse<AssessmentData>>({
    queryKey: [`/api/assessments-360/assignments/${assignmentId}/assessment`],
    enabled: !!assignmentId,
  });

  // Fetch document data for external assessments
  const { data: documentResponse, isLoading: isLoadingDocument } = useQuery<AssessmentDocumentResponse>({
    queryKey: ['/api/documents/check-assessment-document'],
    enabled: assessmentResponse?.data?.type === "external",
  });

  // Status update mutation for starting assessment
  const updateStatusMutation = useMutation({
    mutationFn: async () => {
      return apiRequest(`/api/assessments-360/assignments/${assignmentId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: 'in_progress'
        })
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/assessments-360/assignments/${assignmentId}`] });
    },
    onError: (error: Error) => {
      console.error("Failed to update assessment status:", error);
    }
  });

  // Status update mutation for marking as complete
  const markCompleteStatusMutation = useMutation({
    mutationFn: async () => {
      return apiRequest(`/api/assessments-360/assignments/${assignmentId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: 'completed'
        })
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/assessments-360/assignments/${assignmentId}`] });
      toast({
        title: "Success",
        description: "Assessment marked as completed successfully",
        variant: "default",
      });
      setIsMarkingComplete(false);
    },
    onError: (error: Error) => {
      console.error("Failed to mark assessment as complete:", error);
      toast({
        title: "Error",
        description: "Failed to mark assessment as complete",
        variant: "destructive",
      });
      setIsMarkingComplete(false);
    }
  });

  // Handle micro-assessment redirect in useEffect to avoid navigation during render
  useEffect(() => {
    if (assessmentResponse?.success && assessmentResponse?.data?.type === "micro-assessment" && !shouldRedirectToMicro) {
      setShouldRedirectToMicro(true);
      navigate(`/micro-assessment/take/${assessmentId}`);
    }
  }, [assessmentResponse, assessmentId, navigate, shouldRedirectToMicro]);

  // Handle external assessment redirection using central redirect component
  const handleRedirectToExternal = () => {
    if (!assessmentResponse?.data?.externalLink) {
      toast({
        title: "Error",
        description: "External assessment URL is missing",
        variant: "destructive",
      });
      return;
    }

    setIsRedirecting(true);
    
    try {
      // Use our centralized redirect mechanism
      navigate(`/external-assessment/${assignmentId}`);
    } catch (error) {
      console.error("Error navigating to external assessment redirect:", error);
      setIsRedirecting(false);
      
      // Fallback: directly open the link 
      window.open(assessmentResponse.data.externalLink, '_blank');
    }
  };

  // Handle marking external assessment as complete
  const handleMarkComplete = () => {
    // Check if document has been analyzed before allowing mark as complete
    if (!documentResponse?.hasAnalyzedAssessment) {
      toast({
        title: "Document Required",
        description: "Please upload and analyze your assessment report before marking as complete",
        variant: "destructive",
      });
      return;
    }

    setIsMarkingComplete(true);
    markCompleteStatusMutation.mutate();
  };

  // Navigate to assessment analysis page for document upload
  const handleNavigateToUpload = () => {
    navigate('/assessment-analysis');
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-10">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-2">Loading assessment...</span>
      </div>
    );
  }

  if (!assessmentResponse?.success || !assessmentResponse?.data) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Error</AlertTitle>
        <AlertDescription>
          Unable to load assessment. Please try again later.
        </AlertDescription>
      </Alert>
    );
  }

  const assessment = assessmentResponse.data;
  const isCompleted = status === "completed";

  // Handle micro-assessment type - redirect handled by useEffect above
  if (assessment.type === "micro-assessment" || shouldRedirectToMicro) {
    return (
      <div className="flex items-center justify-center py-10">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-2">Redirecting to assessment...</span>
      </div>
    );
  }

  // Handle external assessment type
  if (assessment.type === "external" && assessment.externalLink) {
    return (
      <Card className="flex flex-col">
        <CardHeader className="bg-blue-50 rounded-t-lg">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center">
              <ExternalLink className="h-5 w-5 mr-2 text-blue-600" />
              {assessment.title}
            </CardTitle>
            <Badge variant="outline" className="bg-blue-100 text-blue-700">External Assessment</Badge>
          </div>
          <CardDescription>
            {assessment.description || "This assessment is hosted on an external platform"}
          </CardDescription>
        </CardHeader>
        <CardContent className="mt-4">
          <div className="space-y-4">
            <div className="flex flex-col gap-2">
              <div className="text-sm font-medium">External Link</div>
              <div className="text-sm flex items-center">
                <ExternalLink className="h-3 w-3 mr-1 text-blue-500" />
                <a 
                  href={assessment.externalLink} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-blue-500 hover:underline"
                  onClick={(e) => e.stopPropagation()}
                >
                  {assessment.externalLink}
                </a>
              </div>
            </div>
            
            {isCompleted ? (
              <Alert className="bg-green-50 border-green-200 mt-4">
                <CheckCircle className="h-4 w-4 text-green-600" />
                <AlertTitle>Assessment Completed</AlertTitle>
                <AlertDescription>
                  You have successfully completed this assessment.
                </AlertDescription>
              </Alert>
            ) : (
              <>
                <Alert className="bg-blue-50 border-blue-200 mt-4">
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>Important</AlertTitle>
                  <AlertDescription>
                    This assessment will open in a new browser tab. Make sure to complete it in one session.
                  </AlertDescription>
                </Alert>
                
                {/* Document Upload Status */}
                {documentResponse && !isLoadingDocument && (
                  <>
                    {documentResponse.hasAnalyzedAssessment ? (
                      <Alert className="bg-green-50 border-green-200 mt-2">
                        <CheckCircle className="h-4 w-4 text-green-600" />
                        <AlertTitle>Assessment Document Ready</AlertTitle>
                        <AlertDescription>
                          Your assessment document has been uploaded and analyzed. You can mark this assessment as complete.
                        </AlertDescription>
                      </Alert>
                    ) : documentResponse.hasAssessmentDocument ? (
                      <Alert className="bg-yellow-50 border-yellow-200 mt-2">
                        <AlertCircle className="h-4 w-4 text-yellow-600" />
                        <AlertTitle>Document Needs Analysis</AlertTitle>
                        <AlertDescription>
                          Your document is uploaded but not yet analyzed. Please complete the analysis before marking as complete.
                        </AlertDescription>
                      </Alert>
                    ) : (
                      <Alert className="bg-yellow-50 border-yellow-200 mt-2">
                        <AlertCircle className="h-4 w-4 text-yellow-600" />
                        <AlertTitle>Document Upload Required</AlertTitle>
                        <AlertDescription>
                          Please upload your assessment report to verify completion.
                        </AlertDescription>
                      </Alert>
                    )}
                  </>
                )}
              </>
            )}
          </div>
        </CardContent>
        <CardFooter className="flex flex-col gap-3">
          {!isCompleted && (
            <div className="flex flex-col sm:flex-row w-full gap-3">
              <Button 
                className="w-full bg-green-600 hover:bg-green-700"
                onClick={handleRedirectToExternal}
                disabled={isRedirecting}
              >
                {isRedirecting ? (
                  <>
                    <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                    Redirecting...
                  </>
                ) : (
                  <>
                    <ExternalLink className="h-5 w-5 mr-2" />
                    Start Assessment
                  </>
                )}
              </Button>
              
              <Button
                variant="outline"
                className="w-full"
                onClick={handleNavigateToUpload}
              >
                <Upload className="h-4 w-4 mr-2" />
                Upload Assessment Report
              </Button>
            </div>
          )}
          
          {!isCompleted && documentResponse?.hasAnalyzedAssessment && (
            <Button 
              className="w-full mt-2 bg-primary"
              onClick={handleMarkComplete}
              disabled={isMarkingComplete}
            >
              {isMarkingComplete ? (
                <>
                  <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                  Marking Complete...
                </>
              ) : (
                <>
                  <CheckCircle className="h-5 w-5 mr-2" />
                  Mark Assessment as Complete
                </>
              )}
            </Button>
          )}
        </CardFooter>
      </Card>
    );
  }

  // For 360-assessments and other assessment types, use the PaginatedSelfAssessmentForm
  return (
    <PaginatedSelfAssessmentForm 
      assessmentId={assessmentId}
      assignmentId={assignmentId}
      status={status}
    />
  );
}