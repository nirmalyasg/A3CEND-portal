import { useState, useEffect, useCallback } from "react";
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
 * - Allows manually marking the external part as complete
 * - Handles document upload and checks if it's been analyzed
 * - Handles marking the entire assessment as complete when both steps are done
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
  const [isMarkingExternalComplete, setIsMarkingExternalComplete] = useState(false);
  const [isExternalPartCompleted, setIsExternalPartCompleted] = useState(false);
  const [isManuallyMarkingDocumentComplete, setIsManuallyMarkingDocumentComplete] = useState(false);
  const [isDocumentPartCompleted, setIsDocumentPartCompleted] = useState(false);
  const navigate = useNavigate();
  
  // Fetch document data for external assessments with specific assessment ID
  const { data: documentResponse, isLoading: isLoadingDocument, refetch: refetchDocuments } = useQuery<AssessmentDocumentResponse>({
    queryKey: ['/api/documents/check-assessment-document', assessmentId],
    queryFn: async () => {
      const response = await fetch(`/api/documents/check-assessment-document/${assessmentId}`);
      if (!response.ok) {
        throw new Error('Failed to fetch document status');
      }
      return response.json();
    },
    // Refresh every 5 seconds to check for document changes
    refetchInterval: 5000,
  });
  
  // Fetch assignment metadata to check completion status
  const { data: assignmentMetadata, isLoading: isLoadingMetadata } = useQuery<{
    success: boolean;
    data: { 
      externalPartCompleted?: boolean;
      documentPartCompleted?: boolean;
    };
  }>({
    queryKey: [`/api/assessments-360/assignments/${assignmentId}/metadata`],
    queryFn: async () => {
      const response = await fetch(`/api/assessments-360/assignments/${assignmentId}/metadata`);
      if (!response.ok) {
        // Metadata might not exist yet, which is okay
        return { success: true, data: {} };
      }
      return response.json();
    },
  });
  
  // Set initial state from metadata when it loads
  useEffect(() => {
    if (assignmentMetadata?.success && assignmentMetadata.data) {
      console.log(`Loading metadata for assessment ${assessmentId}, assignment ${assignmentId}:`, assignmentMetadata.data);
      
      if (assignmentMetadata.data.externalPartCompleted) {
        console.log(`Setting external part completed for assessment ${assessmentId}`);
        setIsExternalPartCompleted(true);
      }
      
      if (assignmentMetadata.data.documentPartCompleted) {
        console.log(`Setting document part completed for assessment ${assessmentId}`);
        setIsDocumentPartCompleted(true);
      }
    }
  }, [assignmentMetadata, assessmentId, assignmentId]);

  // Status update mutation for marking as complete
  const markCompleteStatusMutation = useMutation({
    mutationFn: async () => {
      console.log(`[${title || 'Assessment'} ID:${assessmentId}] Sending completion request to server for assignment ${assignmentId}`);
      
      return apiRequest(`/api/assessments-360/assignments/${assignmentId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: 'completed',
          // Include additional completion data to help with debugging
          metadata: {
            externalPartCompleted: isExternalPartCompleted,
            documentPartCompleted: isDocumentPartCompleted,
            completedVia: 'ExternalAssessmentHandler',
            completedAt: new Date().toISOString(),
            assessmentId: assessmentId,
            assessmentTitle: title
          }
        })
      });
    },
    onSuccess: () => {
      // Invalidate all related queries to ensure UI is up-to-date
      // Individual assignment details
      queryClient.invalidateQueries({ queryKey: [`/api/assessments-360/assignments/${assignmentId}`] });
      queryClient.invalidateQueries({ queryKey: [`/api/assessments-360/assignments/${assignmentId}/metadata`] });
      
      // List queries for dashboard and assignment lists
      queryClient.invalidateQueries({ queryKey: ["/api/assessments/user"] });
      queryClient.invalidateQueries({ queryKey: ["/api/assessment-assignments"] });
      queryClient.invalidateQueries({ queryKey: ["/api/assessments-360/user/assignments"] });
      
      // Statistics and status badges
      queryClient.invalidateQueries({ queryKey: ["/api/user-stats"] });
      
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
  
  // Status update mutation for marking external part as complete in database
  const markExternalPartCompleteMutation = useMutation({
    mutationFn: async () => {
      return apiRequest(`/api/assessments-360/assignments/${assignmentId}/metadata`, {
        method: 'PATCH',
        body: JSON.stringify({
          externalPartCompleted: true
        })
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/assessments-360/assignments/${assignmentId}`] });
      queryClient.invalidateQueries({ queryKey: [`/api/assessments-360/assignments/${assignmentId}/metadata`] });
      setIsExternalPartCompleted(true);
      setIsMarkingExternalComplete(false);
      toast({
        title: "Success",
        description: "External assessment part marked as completed",
        variant: "default",
      });
    },
    onError: (error: Error) => {
      console.error("Failed to mark external part as complete:", error);
      toast({
        title: "Error",
        description: "Failed to mark external part as complete",
        variant: "destructive",
      });
      setIsMarkingExternalComplete(false);
    }
  });
  
  // Status update mutation for marking document part as complete in database
  const markDocumentPartCompleteMutation = useMutation({
    mutationFn: async () => {
      return apiRequest(`/api/assessments-360/assignments/${assignmentId}/metadata`, {
        method: 'PATCH',
        body: JSON.stringify({
          documentPartCompleted: true
        })
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/assessments-360/assignments/${assignmentId}`] });
      queryClient.invalidateQueries({ queryKey: [`/api/assessments-360/assignments/${assignmentId}/metadata`] });
      setIsDocumentPartCompleted(true);
      setIsManuallyMarkingDocumentComplete(false);
      toast({
        title: "Success",
        description: "Document part marked as completed",
        variant: "default",
      });
    },
    onError: (error: Error) => {
      console.error("Failed to mark document part as complete:", error);
      toast({
        title: "Error",
        description: "Failed to mark document part as complete",
        variant: "destructive",
      });
      setIsManuallyMarkingDocumentComplete(false);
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

  // Handle manually marking external part as complete
  const handleMarkExternalComplete = () => {
    setIsMarkingExternalComplete(true);
    // Save the completed status to the database
    markExternalPartCompleteMutation.mutate();
  };
  
  // Handle manually marking document part as complete
  const handleMarkDocumentComplete = () => {
    setIsManuallyMarkingDocumentComplete(true);
    // Save the completed status to the database
    markDocumentPartCompleteMutation.mutate();
  };

  const isCompleted = status === "completed";
  const isInProgress = status === "in_progress";
  const isStarted = isInProgress || isCompleted; 
  const hasUploadedDocument = documentResponse?.hasAssessmentDocument || false;
  const hasAnalyzedDocument = documentResponse?.hasAnalyzedAssessment || false;

  // We'll consider the external part completed if the local state is set OR if the assessment is already fully completed
  const isExternalCompleted = isExternalPartCompleted || isCompleted;
  
  // We'll consider the document part completed if the document is analyzed OR if the manual override is set
  const isDocumentCompleted = hasAnalyzedDocument || isDocumentPartCompleted || isCompleted;
  
  // Determine if the "Mark Complete" button should be enabled
  // Both steps must be completed: external part marked complete and document part marked complete
  const canMarkComplete = isStarted && isExternalCompleted && isDocumentCompleted && !isCompleted;

  // Handle marking the entire assessment as complete
  // Use useCallback to memoize this function to avoid recreating it on every render
  const handleMarkComplete = useCallback(() => {
    // Log diagnostic information
    console.log(`[${title || 'Assessment'} ID:${assessmentId}] Marking assessment as complete:`, {
      isStarted,
      externalPartCompleted: isExternalPartCompleted,
      documentPartCompleted: isDocumentPartCompleted,
      isCompleted,
      canMarkComplete,
      status
    });
    
    setIsMarkingComplete(true);
    
    // Force the assignment status to 'completed'
    markCompleteStatusMutation.mutate();
  }, [
    title, 
    assessmentId, 
    isStarted, 
    isExternalPartCompleted, 
    isDocumentPartCompleted, 
    isCompleted, 
    canMarkComplete, 
    status, 
    setIsMarkingComplete, 
    markCompleteStatusMutation
  ]);

  // Navigate to assessment analysis page for document upload
  const handleNavigateToUpload = () => {
    // Pass assessment details as query parameters to help pre-fill the upload form
    const params = new URLSearchParams();
    params.append('assessmentId', assessmentId.toString());
    params.append('assessmentTitle', title || 'External Assessment');
    params.append('documentType', 'assessment');
    params.append('source', 'external');
    navigate(`/assessment-analysis?${params.toString()}`);
    
    // Also refetch document status after a delay to check if documents were uploaded
    setTimeout(() => {
      refetchDocuments();
    }, 1000);
  };
  
  // Additional diagnostic logging for troubleshooting Big Five assessment completion
  useEffect(() => {
    console.log(`[${title || 'Assessment'} ID:${assessmentId}] Checking auto-completion conditions:`, {
      isStarted,
      externalCompleted: isExternalCompleted,
      documentCompleted: isDocumentCompleted,
      isCompleted,
      canMarkComplete,
      status,
      isMarkingComplete
    });
  }, [title, assessmentId, isStarted, isExternalCompleted, isDocumentCompleted, isCompleted, canMarkComplete, status, isMarkingComplete]);

  // Auto-mark as complete when both steps are done
  useEffect(() => {
    if (canMarkComplete && !isMarkingComplete) {
      console.log(`[${title || 'Assessment'} ID:${assessmentId}] Auto-marking assessment as complete - both steps are done`);
      // Small delay to ensure UI updates first
      const timer = setTimeout(() => {
        handleMarkComplete();
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [canMarkComplete, isMarkingComplete, handleMarkComplete, title, assessmentId]);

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
      <Card className={isExternalCompleted ? "border-green-200" : "border-gray-200"}>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center">
              <span className="flex items-center justify-center w-6 h-6 rounded-full bg-gray-200 text-gray-700 mr-2">1</span>
              Complete External Assessment
            </CardTitle>
            {isExternalCompleted && (
              <Badge className="bg-green-500 text-white">Completed</Badge>
            )}
            {isStarted && !isExternalCompleted && (
              <Badge variant="outline">In Progress</Badge>
            )}
          </div>
          <CardDescription>
            Complete the assessment on the external website, then mark this step as done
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
            
            {isStarted && !isExternalCompleted && (
              <Alert className="bg-blue-50 border-blue-200 mt-2">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Action Required</AlertTitle>
                <AlertDescription className="text-sm">
                  Please complete the assessment on the external website, then click "Mark as Complete" below.
                </AlertDescription>
              </Alert>
            )}
            
            {isExternalCompleted && (
              <Alert className="bg-green-50 border-green-200 mt-2">
                <CheckCircle className="h-4 w-4 text-green-600" />
                <AlertTitle>Step Completed</AlertTitle>
                <AlertDescription className="text-sm">
                  You have completed the external assessment.
                </AlertDescription>
              </Alert>
            )}
          </div>
        </CardContent>
        <CardFooter className="pt-1 flex flex-col space-y-2">
          <Button 
            className="w-full"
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
                {isStarted ? "Reopen External Assessment" : "Start Assessment"}
              </>
            )}
          </Button>
          
          {/* Manual completion for external part */}
          {isStarted && !isExternalCompleted && (
            <Button 
              className="w-full bg-green-600 hover:bg-green-700"
              onClick={handleMarkExternalComplete}
              disabled={isMarkingExternalComplete}
            >
              {isMarkingExternalComplete ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Marking Complete...
                </>
              ) : (
                <>
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Mark External Assessment as Complete
                </>
              )}
            </Button>
          )}
        </CardFooter>
      </Card>

      {/* Step 2: Upload & Analyze Assessment Report */}
      <Card className={isDocumentCompleted ? "border-green-200" : "border-gray-200"}>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center">
              <span className="flex items-center justify-center w-6 h-6 rounded-full bg-gray-200 text-gray-700 mr-2">2</span>
              Upload Assessment Report
            </CardTitle>
            {isDocumentCompleted && (
              <Badge className="bg-green-500 text-white">Completed</Badge>
            )}
            {hasUploadedDocument && !isDocumentCompleted && (
              <Badge variant="outline">Needs Analysis</Badge>
            )}
          </div>
          <CardDescription>
            Upload and analyze your assessment report
          </CardDescription>
        </CardHeader>
        <CardContent className="pb-3">
          <div className="space-y-3">
            {/* Document Upload Status Messages */}
            {isDocumentCompleted ? (
              <Alert className="bg-green-50 border-green-200">
                <CheckCircle className="h-4 w-4 text-green-600" />
                <AlertTitle>Step Completed</AlertTitle>
                <AlertDescription className="text-sm">
                  {hasAnalyzedDocument 
                    ? "Your assessment document has been uploaded and analyzed successfully."
                    : "This step has been manually marked as complete."}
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
                  Upload your assessment report or mark this step as complete.
                </AlertDescription>
              </Alert>
            )}
          </div>
        </CardContent>
        <CardFooter className="pt-1 flex flex-col space-y-2">
          <Button
            className="w-full"
            variant={isDocumentCompleted ? "outline" : "default"}
            onClick={handleNavigateToUpload}
          >
            <Upload className="h-4 w-4 mr-2" />
            {hasUploadedDocument ? "Manage" : "Upload"} Assessment Report
          </Button>
          
          {/* Manual completion for document part */}
          {isStarted && !isDocumentCompleted && (
            <Button 
              className="w-full bg-green-600 hover:bg-green-700"
              onClick={handleMarkDocumentComplete}
              disabled={isManuallyMarkingDocumentComplete}
            >
              {isManuallyMarkingDocumentComplete ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Marking Complete...
                </>
              ) : (
                <>
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Mark Document Upload as Complete
                </>
              )}
            </Button>
          )}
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