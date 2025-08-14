import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Loader2, ExternalLink } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";

interface ExternalAssessmentRedirectProps {
  params: {
    id: string;
  };
}

export default function ExternalAssessmentRedirect({ params }: ExternalAssessmentRedirectProps) {
  const [, setLocation] = useLocation();
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [externalUrl, setExternalUrl] = useState<string | null>(null);
  const { toast } = useToast();
  
  useEffect(() => {
    async function fetchAssignmentAndRedirect() {
      try {
        // Get the assignment data
        const assignmentId = params.id;
        console.log("Fetching assignment details for:", assignmentId);
        
        // Try getting data from assessment-assignments first (for standard assessments)
        let assignmentResponse = await apiRequest(`/api/assessment-assignments/${assignmentId}`);
        
        // If that fails, try the 360 assessment endpoint
        if (!assignmentResponse.success) {
          console.log("Standard assessment not found, trying 360 endpoint");
          assignmentResponse = await apiRequest(`/api/assessments-360/assignments/${assignmentId}`);
        }
        
        if (!assignmentResponse.success) {
          setErrorMessage("Assignment not found or you don't have permission to access it.");
          setIsLoading(false);
          return;
        }
        
        const assignment = assignmentResponse.data;
        console.log("Assignment data:", assignment);
        
        // Get the assessment details if needed
        let assessmentData = assignment.assessment;
        if (!assessmentData && assignment.assessmentId) {
          console.log("Fetching detailed assessment data for ID:", assignment.assessmentId);
          const assessmentResponse = await apiRequest(`/api/assessments-360/assignments/${assignmentId}/assessment`);
          if (assessmentResponse.success) {
            assessmentData = assessmentResponse.data;
          }
        }
        
        console.log("Assessment data:", assessmentData);
        
        if (!assessmentData || assessmentData.type !== "external") {
          setErrorMessage("This is not an external assessment.");
          setIsLoading(false);
          return;
        }
        
        // Fetch the external link directly from the database to ensure we have the latest
        console.log("Querying database for external link");
        const externalLinkResponse = await apiRequest(`/api/assessments/${assessmentData.id}`);
        const externalLink = 
          (externalLinkResponse.success && externalLinkResponse.data?.externalLink) || 
          assessmentData.externalLink;
        
        if (!externalLink) {
          setErrorMessage("External link is missing for this assessment. Please contact an administrator.");
          setIsLoading(false);
          return;
        }
        
        // Save the external URL for the manual button
        setExternalUrl(externalLink);
        
        // Only update status if it's pending
        if (assignment.status === "pending") {
          console.log("Updating status to in_progress");
          const statusEndpoint = assignment.assessment?.is360Assessment ? 
            `/api/assessments-360/assignments/${assignmentId}/status` : 
            `/api/assessment-assignments/${assignmentId}/status`;
            
          const result = await apiRequest(statusEndpoint, {
            method: "PATCH",
            body: JSON.stringify({ status: "in_progress" })
          });
          console.log("Status update result:", result);
          
          // Invalidate queries to refresh the data
          queryClient.invalidateQueries({ queryKey: ["/api/assessment-assignments"] });
          queryClient.invalidateQueries({ queryKey: ["/api/assessments/user"] });
          queryClient.invalidateQueries({ queryKey: ["/api/assessments-360/user/assignments"] });
        }
        
        // Display toast notification before redirecting
        toast({
          title: "Opening external assessment",
          description: "You will be redirected to an external assessment site.",
        });
        
        // Open the external link in a new tab
        console.log("Opening external link:", externalLink);
        window.open(externalLink, "_blank");
        
        // Don't automatically navigate away - let the user control navigation
        setIsLoading(false);
        
      } catch (error) {
        console.error("Error in external assessment redirect:", error);
        setErrorMessage("An error occurred while processing your request.");
        setIsLoading(false);
      }
    }
    
    fetchAssignmentAndRedirect();
  }, [params.id, navigate, toast]);
  
  if (errorMessage) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] p-4">
        <div className="bg-red-50 border border-red-200 rounded-lg p-6 max-w-md w-full text-center">
          <h2 className="text-xl font-semibold text-red-700 mb-2">Error</h2>
          <p className="text-gray-700 mb-4">{errorMessage}</p>
          <Button
            onClick={() => setLocation("/assessments")}
            variant="default"
          >
            Go back to assessments
          </Button>
        </div>
      </div>
    );
  }
  
  if (!isLoading && externalUrl) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] p-4">
        <div className="bg-white border border-gray-200 rounded-lg p-6 max-w-md w-full text-center">
          <h2 className="text-xl font-semibold text-gray-900 mb-2">External Assessment</h2>
          <p className="text-gray-600 mb-6">
            The external assessment should have opened in a new tab. 
            If it didn't open automatically, you can click the button below.
          </p>
          
          <div className="flex flex-col gap-4">
            <Button 
              onClick={() => window.open(externalUrl, "_blank")}
              variant="default"
              className="bg-green-600 hover:bg-green-700"
            >
              <ExternalLink className="h-4 w-4 mr-2" />
              Open External Assessment
            </Button>
            
            <Button
              onClick={() => setLocation("/assessments")}
              variant="outline"
            >
              Return to Assessments
            </Button>
          </div>
        </div>
      </div>
    );
  }
  
  return (
    <div className="flex flex-col items-center justify-center min-h-[50vh] p-4">
      <div className="bg-white border border-gray-200 rounded-lg p-6 max-w-md w-full text-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto mb-4" />
        <h2 className="text-xl font-semibold text-gray-900 mb-2">Opening External Assessment</h2>
        <p className="text-gray-600 mb-4">
          You are being redirected to an external assessment site.
          If it doesn't open automatically, please check your browser's popup settings.
        </p>
        <Button
          onClick={() => setLocation("/assessments")}
          variant="outline"
        >
          Go back to assessments
        </Button>
      </div>
    </div>
  );
}