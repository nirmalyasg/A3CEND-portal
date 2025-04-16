import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardFooter, CardTitle, CardDescription } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ExternalLink, AlertCircle, Loader2, CheckCircle, Upload, ArrowUpCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";

interface ExternalAssessmentHandlerProps {
  assessmentId: number;
  assignmentId: number;
  status: string;
  externalLink?: string;
  title?: string;
  description?: string;
}

interface AssessmentDocumentResponse {
  success: boolean;
  hasAssessmentDocument: boolean;
  hasAnalyzedAssessment: boolean;
  assessmentDocument: any;
}

/**
 * A simplified component to handle external assessments
 * - Provides a clean UI with just an external link and document upload
 * - Handles starting assessment (opening external link)
 * - Handles document upload
 * - Handles marking as complete
 */
export default function ExternalAssessmentHandler({ 
  assessmentId, 
  assignmentId, 
  status, 
  externalLink, 
  title,
  description 
}: ExternalAssessmentHandlerProps) {
  const { toast } = useToast();
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [isMarkingComplete, setIsMarkingComplete] = useState(false);
  const navigate = useNavigate();
  
  // Fetch document data for external assessments
  const { data: documentResponse, isLoading: isLoadingDocument, refetch: refetchDocuments } = useQuery<AssessmentDocumentResponse>({
    queryKey: ['/api/documents/check-assessment-document'],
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
      queryClient.invalidateQueries({ queryKey: ["/api/assessments/user"] });
      queryClient.invalidateQueries({ queryKey: ["/api/assessment-assignments"] });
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

  // Status update mutation for starting assessment
  const startAssessmentMutation = useMutation({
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
      queryClient.invalidateQueries({ queryKey: ["/api/assessments/user"] });
      queryClient.invalidateQueries({ queryKey: ["/api/assessment-assignments"] });
      
      // Open the external link in a new tab
      if (externalLink) {
        window.open(externalLink, "_blank");
      }
      
      setIsRedirecting(false);
    },
    onError: (error: Error) => {
      console.error("Failed to update assessment status:", error);
      setIsRedirecting(false);
      toast({
        title: "Error",
        description: "Failed to start assessment",
        variant: "destructive",
      });
    }
  });

  // Handle external assessment redirection with status update
  const handleStartAssessment = () => {
    if (!externalLink) {
      toast({
        title: "Error",
        description: "External assessment URL is missing",
        variant: "destructive",
      });
      return;
    }

    setIsRedirecting(true);
    
    // Update status to in_progress if it's pending
    if (status === "pending") {
      startAssessmentMutation.mutate();
    } else {
      // If already in progress, just open the link
      window.open(externalLink, "_blank");
      setIsRedirecting(false);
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

  const isCompleted = status === "completed";
  const isInProgress = status === "in_progress";
  const isStarted = isInProgress || isCompleted;
  const hasUploadedDocument = documentResponse?.hasAssessmentDocument || false;
  const hasAnalyzedDocument = documentResponse?.hasAnalyzedAssessment || false;

  // Determine if the "Mark Complete" button should be enabled
  // Both steps must be completed: starting the assessment and having an analyzed document
  const canMarkComplete = isStarted && hasAnalyzedDocument && !isCompleted;

  if (isLoadingDocument) {
    return (
      <div className="flex justify-center items-center py-8">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-2">Checking document status...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Step 1: Start/Open the External Assessment */}
      <Card className={isStarted ? "border-green-200" : "border-gray-200"}>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center">
              <span className="flex items-center justify-center w-6 h-6 rounded-full bg-gray-200 text-gray-700 mr-2">1</span>
              Start External Assessment
            </CardTitle>
            {isStarted && (
              <Badge className="bg-green-500 text-white">Completed</Badge>
            )}
          </div>
          <CardDescription>
            Complete the assessment by visiting the external website
          </CardDescription>
        </CardHeader>
        <CardContent className="pb-3">
          <div className="space-y-3">
            {externalLink && (
              <div className="flex items-center text-sm">
                <ExternalLink className="h-3 w-3 mr-1 text-blue-500 flex-shrink-0" />
                <a 
                  href={externalLink} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-blue-500 hover:underline truncate"
                >
                  {externalLink}
                </a>
              </div>
            )}
            
            {!isStarted && (
              <Alert className="bg-blue-50 border-blue-200 mt-2">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Important</AlertTitle>
                <AlertDescription className="text-sm">
                  Start the assessment to begin. It will open in a new browser tab.
                </AlertDescription>
              </Alert>
            )}
            
            {isStarted && (
              <Alert className="bg-green-50 border-green-200 mt-2">
                <CheckCircle className="h-4 w-4 text-green-600" />
                <AlertTitle>Step Completed</AlertTitle>
                <AlertDescription className="text-sm">
                  You have started the assessment. You can reopen it anytime.
                </AlertDescription>
              </Alert>
            )}
          </div>
        </CardContent>
        <CardFooter className="pt-1">
          <Button 
            className={`w-full ${isStarted ? "bg-gray-100 text-gray-700 hover:bg-gray-200" : "bg-blue-600 hover:bg-blue-700"}`}
            onClick={handleStartAssessment}
            disabled={isRedirecting}
            variant={isStarted ? "outline" : "default"}
          >
            {isRedirecting ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Redirecting...
              </>
            ) : (
              <>
                <ExternalLink className="h-4 w-4 mr-2" />
                {isStarted ? "Reopen Assessment" : "Start Assessment"}
              </>
            )}
          </Button>
        </CardFooter>
      </Card>

      {/* Step 2: Upload & Analyze Assessment Report */}
      <Card className={hasAnalyzedDocument ? "border-green-200" : "border-gray-200"}>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center">
              <span className="flex items-center justify-center w-6 h-6 rounded-full bg-gray-200 text-gray-700 mr-2">2</span>
              Upload Assessment Report
            </CardTitle>
            {hasAnalyzedDocument && (
              <Badge className="bg-green-500 text-white">Completed</Badge>
            )}
            {hasUploadedDocument && !hasAnalyzedDocument && (
              <Badge variant="outline">Needs Analysis</Badge>
            )}
          </div>
          <CardDescription>
            Upload and analyze your assessment report to verify completion
          </CardDescription>
        </CardHeader>
        <CardContent className="pb-3">
          <div className="space-y-3">
            {/* Document Upload Status Messages */}
            {hasAnalyzedDocument ? (
              <Alert className="bg-green-50 border-green-200">
                <CheckCircle className="h-4 w-4 text-green-600" />
                <AlertTitle>Step Completed</AlertTitle>
                <AlertDescription className="text-sm">
                  Your assessment document has been uploaded and analyzed successfully.
                </AlertDescription>
              </Alert>
            ) : hasUploadedDocument ? (
              <Alert className="bg-yellow-50 border-yellow-200">
                <AlertCircle className="h-4 w-4 text-yellow-600" />
                <AlertTitle>Document Needs Analysis</AlertTitle>
                <AlertDescription className="text-sm">
                  Your document is uploaded but still needs to be analyzed.
                </AlertDescription>
              </Alert>
            ) : (
              <Alert className="bg-blue-50 border-blue-200">
                <AlertCircle className="h-4 w-4 text-blue-600" />
                <AlertTitle>Required Step</AlertTitle>
                <AlertDescription className="text-sm">
                  Upload your assessment report to complete this step.
                </AlertDescription>
              </Alert>
            )}
          </div>
        </CardContent>
        <CardFooter className="pt-1">
          <Button
            variant={hasAnalyzedDocument ? "outline" : "default"}
            className={`w-full ${hasAnalyzedDocument ? "bg-gray-100 text-gray-700 hover:bg-gray-200" : "bg-blue-600 hover:bg-blue-700"}`}
            onClick={handleNavigateToUpload}
          >
            <Upload className="h-4 w-4 mr-2" />
            {hasUploadedDocument ? "Manage" : "Upload"} Assessment Report
          </Button>
        </CardFooter>
      </Card>

      {/* Mark Complete Button - Only shown when both steps are completed */}
      {canMarkComplete && (
        <Card className="border-green-200 bg-green-50">
          <CardContent className="pt-6 pb-6">
            <div className="text-center space-y-4">
              <CheckCircle className="h-12 w-12 text-green-600 mx-auto" />
              <div>
                <h3 className="text-lg font-medium">Ready to Complete</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  You've completed all required steps for this assessment.
                </p>
              </div>
              <Button 
                className="w-full bg-green-600 hover:bg-green-700"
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
            </div>
          </CardContent>
        </Card>
      )}

      {/* Display completed status */}
      {isCompleted && (
        <Card className="border-green-200 bg-green-50">
          <CardContent className="pt-6 pb-6">
            <div className="text-center space-y-4">
              <CheckCircle className="h-12 w-12 text-green-600 mx-auto" />
              <div>
                <h3 className="text-lg font-medium">Assessment Completed</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  You have successfully completed this assessment.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}