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
  
  // Special debugging for type checking
  console.log("Assessment type:", assignment.assessment?.type);
  console.log("Type check result:", assignment.assessment?.type === "external");
  console.log("Type comparison:", `'${assignment.assessment?.type}' === 'external'`);
  
  // Explicit type check ensuring string comparison, handling all edge cases
  let isExternalType = false;
  if (assignment.assessment?.type !== undefined && 
      assignment.assessment?.type !== null && 
      assignment.assessment?.type.toString().trim().toLowerCase() === "external") {
    isExternalType = true;
  }
  console.log("Explicit type check result:", isExternalType);
  
  // Use the explicit type check
  const isExternalAssessment = isExternalType;
  
  const handleClick = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    
    console.log("AssessmentButton clicked for:", assignment.id, "Type:", assignment.assessment?.type, "External:", isExternalAssessment);
    
    if (isExternalAssessment) {
      // For external assessments, use our dedicated route handler
      console.log("Navigating to external assessment handler for assignment:", assignment.id);
      navigate(`/external-assessment/${assignment.id}`);
    } else {
      // For non-external assessments, navigate to the details page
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