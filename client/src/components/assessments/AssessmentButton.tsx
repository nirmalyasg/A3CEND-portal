import { Button } from "@/components/ui/button";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { ExternalLink, FileText } from "lucide-react";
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
  
  // Retrieve assessment details directly if available
  const assessmentId = assignment.assessment?.id;
  
  // Check for external assessment link
  const hasExternalLink = !!assignment.assessment?.externalLink;
  const externalLink = assignment.assessment?.externalLink;
  
  // Determine if this is an external assessment using various factors
  const isExternalAssessment = 
    // First check type indicator
    (assignment.assessment?.type === "external" || 
     // Normalize and check lowercase version
     assignment.assessment?.type?.toLowerCase() === "external" ||
     // Also consider assessments with external links as external
     hasExternalLink);

  // Handle external link click - opens in new tab
  const handleExternalClick = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    
    // Mark as in_progress if currently pending
    if (assignment.status === "pending") {
      try {
        console.log("Updating assessment status to in_progress");
        await apiRequest(`/api/assessment-assignments/${assignment.id}/status`, {
          method: "PATCH",
          body: JSON.stringify({ status: "in_progress" })
        });
        queryClient.invalidateQueries({ queryKey: ["/api/assessment-assignments"] });
      } catch (error) {
        console.error("Failed to update assessment status:", error);
      }
    }
    
    // Open the link in a new tab
    if (externalLink) {
      window.open(externalLink, "_blank");
    }
  };
  
  // Handle assessment details view - shows the assessment with document upload & mark complete 
  const handleDetailsClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    console.log("Navigating to assessment details:", assignment.id);
    navigate(`/assessment-assignments/${assignment.id}`);
  };
  
  const isCompleted = assignment.status === "completed";
  
  // For non-external assessments, we still use the original handleClick logic
  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    navigate(`/assessment-assignments/${assignment.id}`);
  };
  
  return (
    <div className="w-full">
      {/* External assessments get two buttons: Start Assessment and View Details */}
      {isExternalAssessment ? (
        <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2">
          <Button 
            variant="default" 
            className="w-full bg-green-600 hover:bg-green-700 flex items-center justify-center text-xs sm:text-sm"
            onClick={handleExternalClick}
            size="sm"
          >
            <ExternalLink className="h-3 w-3 mr-1 sm:h-4 sm:w-4 sm:mr-2" />
            <span className="truncate">
              {isCompleted ? "Open External Link" : "Start Assessment"}
            </span>
          </Button>
          
          <Button 
            variant="outline" 
            className="w-full flex items-center justify-center text-xs sm:text-sm"
            onClick={handleDetailsClick}
            size="sm"
          >
            <FileText className="h-3 w-3 mr-1 sm:h-4 sm:w-4 sm:mr-2" />
            <span className="truncate">
              {isCompleted ? "View Details" : "Mark Complete"}
            </span>
          </Button>
        </div>
      ) : (
        // Regular assessments get a single button
        <Button 
          variant="default" 
          className="w-full bg-green-600 hover:bg-green-700"
          onClick={handleClick}
        >
          {assignment.status === "pending" ? "Start Assessment" : "View Assessment"}
        </Button>
      )}
    </div>
  );
}