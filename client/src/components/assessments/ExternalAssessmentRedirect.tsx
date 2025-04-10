import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface ExternalAssessmentRedirectProps {
  params: {
    id: string;
  };
}

export default function ExternalAssessmentRedirect({ params }: ExternalAssessmentRedirectProps) {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const { toast } = useToast();
  
  useEffect(() => {
    async function fetchAssignmentAndRedirect() {
      try {
        // Get the assignment data
        const assignmentId = params.id;
        console.log("Fetching assignment details for:", assignmentId);
        
        const assignmentResponse = await apiRequest(`/api/assessment-assignments/${assignmentId}`);
        
        if (!assignmentResponse.success) {
          setErrorMessage("Assignment not found or you don't have permission to access it.");
          setIsLoading(false);
          return;
        }
        
        const assignment = assignmentResponse.data;
        console.log("Assignment data:", assignment);
        
        if (!assignment.assessment || assignment.assessment.type !== "external") {
          setErrorMessage("This is not an external assessment.");
          setIsLoading(false);
          return;
        }
        
        const externalLink = assignment.assessment.externalLink;
        
        if (!externalLink) {
          setErrorMessage("External link is missing for this assessment.");
          setIsLoading(false);
          return;
        }
        
        // Only update status if it's pending
        if (assignment.status === "pending") {
          console.log("Updating status to in_progress");
          const result = await apiRequest(`/api/assessment-assignments/${assignmentId}/status`, {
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
          description: "You will be redirected to an external assessment page.",
        });
        
        // Open the external link in a new tab
        console.log("Opening external link:", externalLink);
        window.open(externalLink, "_blank");
        
        // Navigate back to assessments page after a short delay
        setTimeout(() => {
          navigate("/assessments");
        }, 2000);
        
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
          <button
            onClick={() => navigate("/assessments")}
            className="px-4 py-2 bg-primary text-white rounded hover:bg-primary/90 transition-colors"
          >
            Go back to assessments
          </button>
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
        <button
          onClick={() => navigate("/assessments")}
          className="px-4 py-2 bg-primary text-white rounded hover:bg-primary/90 transition-colors"
        >
          Go back to assessments
        </button>
      </div>
    </div>
  );
}