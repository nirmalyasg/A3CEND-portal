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

export default function AssessmentButton({
  assignment,
}: AssessmentButtonProps) {
  const navigate = useNavigate();

  // Retrieve assessment details directly if available
  const assessmentId = assignment.assessment?.id;

  // Check for external assessment link
  const hasExternalLink = !!assignment.assessment?.externalLink;
  const externalLink = assignment.assessment?.externalLink;

  // Determine if this is an external assessment using various factors
  const isExternalAssessment =
    // First check type indicator
    assignment.assessment?.type === "external" ||
    // Normalize and check lowercase version
    assignment.assessment?.type?.toLowerCase() === "external" ||
    // Also consider assessments with external links as external
    hasExternalLink;
  const isMicroAssessment = assignment.assessment?.type === "micro-assessment";
  // Handle external assessment click - navigates to assessment detail page
  const handleExternalClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    console.log("Navigating to external assessment:", assignment.id);
    navigate(`/assessment-assignments/${assignment.id}`);
  };

  const isCompleted = assignment.status === "completed";

  // For non-external assessments, we still use the original handleClick logic
  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (isMicroAssessment) {
      navigate(`/micro-assessment-assignments/${assignment.id}`);
      return;
    } else if (isExternalAssessment) {
      navigate(`/assessment-assignments/${assignment.id}`);
      return;
    }
    navigate(`/assessment-assignments/${assignment.id}`);
  };

  return (
    <div className="w-full">
      {/* All assessments now get a single button with consistent behavior */}
      {/* onClick={isExternalAssessment ? handleExternalClick : handleClick} */}
      {assignment.status === "completed" ? (
        <Button
          variant="default"
          className="w-full bg-blue-600 hover:bg-blue-700"
          onClick={handleClick}
        >
          View Assessment
        </Button>
      ) : (
        <Button
          variant="default"
          className="w-full bg-green-600 hover:bg-green-700"
          onClick={handleClick}
        >
          Start Assessment
        </Button>
      )}
    </div>
  );
}
