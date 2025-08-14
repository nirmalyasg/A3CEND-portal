import React, { useState } from "react";
import { useParams, useLocation, Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { SimpleAssessmentReport } from "@/components/assessments/SimpleAssessmentReport";
import { Loader2, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import axios from "axios";

interface ReportData {
  assessmentAssignmentId: number;
  generatedAt: string;
  reportData: {
    summary: {
      overallScore: number;
      responseRate: number;
      completedResponses: number;
      pendingResponses: number;
      topStrengths: string[];
      topDevelopmentAreas: string[];
    };
    insights: {
      strengths: string[];
      developmentAreas: string[];
      recommendations: string[];
    };
    categoryScores: {
      category: string;
      selfScore: number;
      othersScore: number;
      gap: number;
    }[];
    questionDetails: {
      questionId: number;
      question: string;
      category: string;
      selfRating?: number;
      averageRating: number;
      responseCounts: Record<number, number>;
      relationshipRatings?: {
        respondentId: number;
        relationship: string;
        rating: number;
        comments?: string;
      }[];
    }[];
    relationshipBreakdown: {
      relationship: string;
      count: number;
      averageScore: number;
    }[];
    comments: string[];
  };
}

const RealTimeAssessmentReportPage: React.FC = () => {
  const params = useParams<{ assignmentId: string }>();
  const assignmentId = params?.assignmentId;
  const [, setLocation] = useLocation();
  const [isDownloading, setIsDownloading] = useState(false);

  const parsedAssignmentId = assignmentId ? parseInt(assignmentId) : NaN;

  console.log(
    `Attempting to fetch real-time report for assignment ID: ${assignmentId}, parsed as: ${parsedAssignmentId}`,
  );

  // Handle case where assignmentId is not provided or invalid
  if (isNaN(parsedAssignmentId)) {
    console.error(`Invalid assignment ID: ${assignmentId}`);
  }

  const { data, isLoading, error, isError } = useQuery({
    queryKey: ["/api/assessment-reports/realtime", parsedAssignmentId],
    queryFn: () => {
      console.log(
        `Making API request to: /api/assessment-reports/realtime/${parsedAssignmentId}`,
      );
      return apiRequest(
        `/api/assessment-reports/realtime/${parsedAssignmentId}`,
      )
        .then((response) => {
          console.log("API response received:", response);
          return response;
        })
        .catch((err) => {
          console.error("API request failed:",err);
          throw err?.message;
        });
    },
    enabled: !isNaN(parsedAssignmentId),
  });

  const handleDownload = async () => {
    try {
      setIsDownloading(true);
      // We can add PDF download functionality in the future
      await new Promise((resolve) => setTimeout(resolve, 1000)); // Simple delay for demo
      alert("PDF download feature is coming soon!");
    } catch (error) {
      console.error("Error downloading report:", error);
    } finally {
      setIsDownloading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="container mx-auto flex flex-col items-center justify-center h-[calc(100vh-4rem)] p-4">
        <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
        <h2 className="text-2xl font-semibold mb-2">
          Generating Real-Time Report
        </h2>
        <p className="text-muted-foreground">
          This may take a moment as we process all assessment data...
        </p>
      </div>
    );
  }

  if (isError || !data?.success) {
    let errorMessage =
      "Could not load the assessment report. Please try again later.";

    if (error instanceof Error) {
      errorMessage =  error?.message.includes('404')?'Report not found':error?.message;
      
    } else if (data && !data.success && data.message) {
      errorMessage = data.message;
    }
    console.log(data, error);

    return (
      <div className="container mx-auto flex flex-col items-center justify-center h-[calc(100vh-4rem)] p-4">
        <div className="max-w-md w-full bg-white p-8 rounded-lg shadow-md text-center">
          <h2 className="text-2xl font-bold text-red-500 mb-4">
            Error Loading Report
          </h2>
          <p className="text-gray-600 mb-6">{errorMessage}</p>
          <div className="space-y-4">
            <Button onClick={() => window.location.reload()} className="w-full">
              Try Again
            </Button>
            <Button
              variant="outline"
              className="w-full"
              onClick={() => setLocation("/dashboard")}
            >
              Return to Dashboard
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const report = data.data;

  // Format the date nicely
  const formattedDate = new Date(data.data.generatedAt).toLocaleDateString(
    "en-US",
    {
      year: "numeric",
      month: "long",
      day: "numeric",
    },
  );

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="mb-8">
        <Button
          variant="ghost"
          className="flex items-center space-x-2 mb-4"
          onClick={() => setLocation("/dashboard")}
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Dashboard
        </Button>

        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-bold">
                360° Competency Assessment Report
              </h1>
              <p className="text-muted-foreground">
                Generated on {formattedDate} (Real-Time)
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow p-6">
        <SimpleAssessmentReport
          report={report}
          onDownload={handleDownload}
          isDownloading={isDownloading}
        />
      </div>
    </div>
  );
};

export default RealTimeAssessmentReportPage;
