import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertCircle, ExternalLink } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { LoadingSpinner } from "@/components/ui/loading-spinner";

interface ExternalAssessmentRedirectProps {
  assessmentId: number;
  assignmentId: number;
  externalLink: string;
  title: string;
  status: string;
}

export default function ExternalAssessmentRedirect({
  assessmentId,
  assignmentId,
  externalLink,
  title,
  status
}: ExternalAssessmentRedirectProps) {
  const navigate = useNavigate();
  const [isUpdating, setIsUpdating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const handleStartAssessment = async () => {
    setIsUpdating(true);
    setError(null);
    
    try {
      // Only update status if it's pending
      if (status === "pending") {
        await apiRequest(`/api/assessment-assignments/status-update/${assignmentId}`, {
          method: "PATCH",
          body: JSON.stringify({ status: "in_progress" })
        });
        
        // Invalidate queries to refresh the data
        queryClient.invalidateQueries({ queryKey: ["/api/assessment-assignments"] });
        queryClient.invalidateQueries({ queryKey: ["/api/assessments-360/user/assignments"] });
      }
      
      // Open the external link in a new tab
      window.open(externalLink, "_blank");
      
      // After a short delay, navigate back to assessments page
      setTimeout(() => {
        navigate("/assessments");
      }, 1000);
    } catch (err) {
      console.error("Error updating assessment status:", err);
      setError("Failed to update assessment status. Please try again.");
    } finally {
      setIsUpdating(false);
    }
  };
  
  // Automatic redirect if the URL has a parameter indicating we should redirect automatically
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const shouldRedirect = params.get('autoRedirect') === 'true';
    
    if (shouldRedirect && externalLink) {
      handleStartAssessment();
    }
  }, [externalLink]);
  
  return (
    <Card className="w-full max-w-2xl mx-auto mt-8">
      <CardHeader>
        <CardTitle className="text-2xl">External Assessment</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <p className="text-lg">
            <strong>{title}</strong> is an external assessment hosted on another platform.
          </p>
          
          <Alert>
            <AlertCircle className="h-5 w-5" />
            <AlertTitle>Important Information</AlertTitle>
            <AlertDescription>
              You are about to be redirected to an external assessment platform. 
              Please complete the assessment on that platform and return to this application when finished.
            </AlertDescription>
          </Alert>
          
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-5 w-5" />
              <AlertTitle>Error</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
        </div>
      </CardContent>
      <CardFooter className="flex justify-between">
        <Button 
          variant="outline" 
          onClick={() => navigate("/assessments")}
          disabled={isUpdating}
        >
          Back to Assessments
        </Button>
        <Button 
          variant="default"
          className="bg-green-600 hover:bg-green-700"
          onClick={handleStartAssessment}
          disabled={isUpdating}
        >
          {isUpdating ? (
            <>
              <LoadingSpinner className="mr-2 h-4 w-4" />
              Processing...
            </>
          ) : (
            <>
              <ExternalLink className="mr-2 h-4 w-4" />
              {status === "pending" ? "Start Assessment" : "View Assessment"}
            </>
          )}
        </Button>
      </CardFooter>
    </Card>
  );
}