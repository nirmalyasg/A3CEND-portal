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
  
  // Full debug of the assignment object
  console.log("AssessmentButton FULL DATA:", JSON.stringify(assignment, null, 2));
  
  // Retrieve assessment details directly if available
  const assessmentId = assignment.assessment?.id;
  
  // DIRECT APPROACH: Check for external assessment link
  const hasExternalLink = !!assignment.assessment?.externalLink;
  const externalLink = assignment.assessment?.externalLink;
  
  // Debug external information
  console.log(`AssessmentButton: ID ${assessmentId}, has external link: ${hasExternalLink}, link: ${externalLink}`);
  
  // Determine if this is an external assessment using various factors
  const isExternalAssessment = 
    // First check type indicator
    (assignment.assessment?.type === "external" || 
     // Normalize and check lowercase version
     assignment.assessment?.type?.toLowerCase() === "external" ||
     // Also consider assessments with external links as external
     hasExternalLink);
  
  console.log("Is external assessment (updated logic):", isExternalAssessment);
  
  const handleClick = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    
    console.log("AssessmentButton clicked for:", assignment.id, "Type:", assignment.assessment?.type, "External:", isExternalAssessment);
    
    // DIRECT APPROACH: If assessment has external link, open directly in new tab
    if (isExternalAssessment && externalLink) {
      console.log("Opening external link directly:", externalLink);
      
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
      window.open(externalLink, "_blank");
    } 
    // Normal redirect flow for assessments without direct links
    else if (isExternalAssessment) {
      console.log("Navigating to external assessment handler for assignment:", assignment.id);
      navigate(`/external-assessment/${assignment.id}`);
    } else {
      console.log("Navigating to assessment assignment details:", assignment.id);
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