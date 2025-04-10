import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardFooter, CardTitle, CardDescription } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ExternalLink, AlertCircle, Loader2 } from "lucide-react";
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

/**
 * A component that handles different types of assessments:
 * - External assessments: redirects to external URL
 * - 360-degree assessments: shows the PaginatedSelfAssessmentForm
 * - Other assessments: shows the PaginatedSelfAssessmentForm
 */
export default function AssessmentTypeHandler({ assessmentId, assignmentId, status }: AssessmentTypeHandlerProps) {
  const { toast } = useToast();
  const [isRedirecting, setIsRedirecting] = useState(false);
  
  // Fetch assessment data
  const { data: assessmentResponse, isLoading, error } = useQuery<ApiResponse<AssessmentData>>({
    queryKey: [`/api/assessments-360/assignments/${assignmentId}/assessment`],
    enabled: !!assignmentId,
  });

  // Status update mutation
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

  // Handle external assessment redirection
  const handleRedirectToExternal = async () => {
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
      // Only update status if not already completed
      if (status !== "completed") {
        await updateStatusMutation.mutateAsync();
      }
      
      // Open external link in new tab
      window.open(assessmentResponse.data.externalLink, '_blank');
    } catch (error) {
      console.error("Error redirecting to external assessment:", error);
      
      // Still try to open the link even if the status update fails
      if (assessmentResponse?.data?.externalLink) {
        window.open(assessmentResponse.data.externalLink, '_blank');
      }
    } finally {
      setIsRedirecting(false);
    }
  };

  // Automatically redirect to external assessments on component mount
  useEffect(() => {
    if (assessmentResponse?.success && 
        assessmentResponse?.data?.type === "external" && 
        assessmentResponse?.data?.externalLink) {
      console.log("External assessment detected, initiating redirect...");
      handleRedirectToExternal();
    }
  }, [assessmentResponse]);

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
            <Alert variant="info" className="bg-blue-50 border-blue-200 mt-4">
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