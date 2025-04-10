import { Button } from "@/components/ui/button";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { ExternalLink } from "lucide-react";
import { useNavigate } from "react-router-dom";

interface AssessmentButtonProps {
  assignment: {
    id: number;
    status: string;
    assessment?: {
      id: number;
      title: string;
      type: string;
      externalLink?: string;
    };
  };
}

export default function AssessmentButton({ assignment }: AssessmentButtonProps) {
  const navigate = useNavigate();
  
  const isExternalAssessment = assignment.assessment?.type === "external" && assignment.assessment?.externalLink;
  
  const handleClick = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    
    if (isExternalAssessment) {
      // For external assessments, update status and redirect to external link
      try {
        // Only update status if it's pending
        if (assignment.status === "pending") {
          await apiRequest(`/api/assessment-assignments/status-update/${assignment.id}`, {
            method: "PATCH",
            body: JSON.stringify({ status: "in_progress" })
          });
          
          // Invalidate queries to refresh the data
          queryClient.invalidateQueries({ queryKey: ["/api/assessment-assignments"] });
          queryClient.invalidateQueries({ queryKey: ["/api/assessments-360/user/assignments"] });
        }
      } catch (error) {
        console.error("Error updating assessment status:", error);
      } finally {
        // Open the external link in a new tab
        if (assignment.assessment?.externalLink) {
          window.open(assignment.assessment.externalLink, "_blank");
        }
      }
    } else {
      // For non-external assessments, navigate to the details page
      navigate(`/assessment-assignments/${assignment.id}`);
    }
  };
  
  return (
    <Button 
      variant={isExternalAssessment ? "default" : "outline"} 
      className={`w-full ${isExternalAssessment ? "bg-green-600 hover:bg-green-700" : ""}`}
      onClick={handleClick}
    >
      {isExternalAssessment ? (
        <>
          <ExternalLink className="h-4 w-4 mr-2" />
          {assignment.status === "pending" ? "Start Assessment" : "View Assessment"}
        </>
      ) : (
        assignment.status === "pending" ? "Start Assessment" : "View Assessment"
      )}
    </Button>
  );
}