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
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center">
              <ExternalLink className="h-5 w-5 mr-2 text-blue-600" />
              Start External Assessment
            </CardTitle>
            {status === "in_progress" && (
              <Badge variant="secondary">In Progress</Badge>
            )}
            {status === "completed" && (
              <Badge className="bg-green-500 text-white">Completed</Badge>
            )}
          </div>
          <CardDescription>
            Complete the assessment by visiting the external link
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex flex-col gap-2">
              <div className="text-sm font-medium">External Link</div>
              <div className="text-sm flex items-center">
                <ExternalLink className="h-3 w-3 mr-1 text-blue-500" />
                <a 
                  href={externalLink} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-blue-500 hover:underline"
                  onClick={(e) => e.stopPropagation()}
                >
                  {externalLink}
                </a>
              </div>
            </div>
            
            <Alert className="bg-blue-50 border-blue-200 mt-4">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Important</AlertTitle>
              <AlertDescription>
                This assessment will open in a new browser tab. Make sure to complete it in one session.
              </AlertDescription>
            </Alert>
          </div>
        </CardContent>
        <CardFooter>
          <Button 
            className="w-full bg-green-600 hover:bg-green-700"
            onClick={handleStartAssessment}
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
                {status === "pending" ? "Start Assessment" : "Open Assessment"}
              </>
            )}
          </Button>
        </CardFooter>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center">
              <ArrowUpCircle className="h-5 w-5 mr-2 text-blue-600" />
              Upload Assessment Report
            </CardTitle>
            {documentResponse?.hasAnalyzedAssessment && (
              <Badge className="bg-green-500 text-white">Report Ready</Badge>
            )}
            {documentResponse?.hasAssessmentDocument && !documentResponse?.hasAnalyzedAssessment && (
              <Badge variant="outline">Needs Analysis</Badge>
            )}
            {!documentResponse?.hasAssessmentDocument && (
              <Badge variant="outline">Not Uploaded</Badge>
            )}
          </div>
          <CardDescription>
            Upload and analyze your assessment report to verify completion
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Document Upload Status */}
            {documentResponse?.hasAnalyzedAssessment ? (
              <Alert className="bg-green-50 border-green-200">
                <CheckCircle className="h-4 w-4 text-green-600" />
                <AlertTitle>Assessment Document Ready</AlertTitle>
                <AlertDescription>
                  Your assessment document has been uploaded and analyzed. You can mark this assessment as complete.
                </AlertDescription>
              </Alert>
            ) : documentResponse?.hasAssessmentDocument ? (
              <Alert className="bg-yellow-50 border-yellow-200">
                <AlertCircle className="h-4 w-4 text-yellow-600" />
                <AlertTitle>Document Needs Analysis</AlertTitle>
                <AlertDescription>
                  Your document is uploaded but not yet analyzed. Please complete the analysis before marking as complete.
                </AlertDescription>
              </Alert>
            ) : (
              <Alert className="bg-yellow-50 border-yellow-200">
                <AlertCircle className="h-4 w-4 text-yellow-600" />
                <AlertTitle>Document Upload Required</AlertTitle>
                <AlertDescription>
                  Please upload your assessment report to verify completion.
                </AlertDescription>
              </Alert>
            )}
          </div>
        </CardContent>
        <CardFooter className="flex flex-col gap-3">
          <Button
            variant={documentResponse?.hasAnalyzedAssessment ? "outline" : "default"}
            className="w-full"
            onClick={handleNavigateToUpload}
          >
            <Upload className="h-4 w-4 mr-2" />
            {documentResponse?.hasAssessmentDocument ? "Manage" : "Upload"} Assessment Report
          </Button>
          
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
    </div>
  );
}