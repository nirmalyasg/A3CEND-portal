import React from "react";
import { useParams, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Loader2, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Link } from "wouter";

// Type for the detailed assessment report data
interface AssessmentReport {
  id: number;
  reportTitle: string;
  reportType: string;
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
    categoryScores: {
      category: string;
      selfScore: number;
      othersScore: number;
      gap: number;
    }[];
    questionDetails: {
      questionId: number;
      questionText: string;
      competency: string;
      selfRating: number;
      othersRating: number;
      gap: number;
    }[];
    relationshipBreakdown?: {
      manager?: {
        averageScore: number;
        topStrength: string;
        topDevelopmentArea: string;
      };
      peer?: {
        averageScore: number;
        topStrength: string;
        topDevelopmentArea: string;
      };
      direct_report?: {
        averageScore: number;
        topStrength: string;
        topDevelopmentArea: string;
      };
      [key: string]:
        | {
            averageScore: number;
            topStrength: string;
            topDevelopmentArea: string;
          }
        | undefined;
    };
    insights: {
      strengths: string[];
      developmentAreas: string[];
      blindSpots: string[];
      hiddenStrengths: string[];
    };
    recommendations: string[];
  };
  assessmentAssignmentId: number;
}

const AssessmentReportPage: React.FC = () => {
  let { reportId } = useParams<{ reportId: string }>();
  reportId = parseInt(reportId);
  const [, setLocation] = useLocation();

  const { data, isLoading, error } = useQuery({
    queryKey: ["/api/assessment-reports", reportId],
    // queryFn: () =>
    //   apiRequest<{ success: boolean; data: AssessmentReport }>(
    //     `/api/assessment-reports/${reportId}`,
    //   ),
    queryFn: async (): Promise<{ success: boolean; data: AssessmentReport }> => {
      const response = await fetch(`/api/assessment-reports/${reportId}`, {
        method: 'GET',
        credentials: 'include', // optional, based on your setup
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const json = await response.json();

      if (!response.ok) {
        throw new Error(json?.message || 'Failed to fetch assessment report');
      }

      return json;
    },
    enabled: !isNaN(reportId),
  });

   if (isLoading) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="mt-4 text-lg">Loading assessment report...</p>
      </div>
    );
  }

  if (error || !data?.success) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center p-8">
        <h2 className="text-2xl font-bold text-red-500 mb-4">
          Error Loading Report
        </h2>
        <p className="text-gray-600">
          {error instanceof Error
            ? error.message
            : "Could not load the assessment report. Please try again later."}
        </p>
        <Button
           className="flex items-center space-x-2 mt-2"
          onClick={() => setLocation(-1)}
        >
          <>
            <ArrowLeft className="h-4 w-4" />
            <span>Go Back </span>
          </>
        </Button>
      </div>
    );
  }

  const report = data.data;
  const reportData = report.reportData;

  // Format the date nicely
  const formattedDate = new Date(report.generatedAt).toLocaleDateString(
    "en-US",
    {
      year: "numeric",
      month: "long",
      day: "numeric",
    },
  );
  return (
    <div className="container mx-auto py-8 px-4">
      <div className="flex justify-between items-center mb-6">
        <Button
          variant="ghost"
          className="flex items-center space-x-2"
          onClick={() => setLocation(-1)}
        >
          <>
            <ArrowLeft className="h-4 w-4" />
            <span>Go Back </span>
          </>
        </Button>
        <Button variant="outline">Download Report</Button>
      </div>

      <Card className="mb-8">
        <CardHeader>
          <div className="flex justify-between items-start">
            <div>
              <CardTitle className="text-2xl">
                {report?.reportTitle || ""}
              </CardTitle>
              <CardDescription>
                {report?.reportType === "360-feedback"
                  ? "360° Feedback Assessment"
                  : report.reportType}
                <span className="mx-2">•</span>
                Generated on {formattedDate}
              </CardDescription>
            </div>
            {!isNaN(reportData?.summary?.overallScore) && (
              <Badge
                variant="outline"
                className="text-md font-semibold px-4 py-1"
              >
                Overall Score: {reportData.summary.overallScore.toFixed(1)}/5
              </Badge>
            )}
          </div>
        </CardHeader>
      </Card>

      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="strengths">Strengths</TabsTrigger>
          <TabsTrigger value="development">Development Areas</TabsTrigger>
          <TabsTrigger value="insights">
            Blind Spots & Hidden Strengths
          </TabsTrigger>
          <TabsTrigger value="recommendations">Recommendations</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="mt-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Response Summary</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between mb-2">
                      <span className="text-sm font-medium">Response Rate</span>
                      <span className="text-sm font-medium">
                        {reportData?.summary?.responseRate || ""}%
                      </span>
                    </div>
                    <Progress
                      value={reportData.summary.responseRate || ""}
                      className="h-2"
                    />
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>
                      {reportData.summary.completedResponses || ""} Responses
                      Received
                    </span>
                    <span>
                      {reportData.summary.pendingResponses || ""} Pending
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Top Strengths</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {reportData?.summary?.topStrengths &&
                    reportData.summary.topStrengths.map((strength, index) => (
                      <li
                        key={`strength-${index}`}
                        className="flex items-center space-x-2"
                      >
                        <span className="h-2 w-2 rounded-full bg-green-500"></span>
                        <span>{strength}</span>
                      </li>
                    ))}
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Development Areas</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {reportData?.summary?.topDevelopmentAreas &&
                    reportData?.summary?.topDevelopmentAreas?.map(
                      (area, index) => (
                        <li
                          key={`dev-${index}`}
                          className="flex items-center space-x-2"
                        >
                          <span className="h-2 w-2 rounded-full bg-amber-500"></span>
                          <span>{area}</span>
                        </li>
                      ),
                    )}
                </ul>
              </CardContent>
            </Card>
          </div>

          <Card className="mt-6">
            <CardHeader>
              <CardTitle>Competency Breakdown</CardTitle>
              <CardDescription>
                See how your self-ratings compare with feedback from others
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {reportData?.categoryScores &&
                  reportData?.categoryScores?.map((category, index) => (
                    <div key={`category-${index}`} className="space-y-2">
                      <div className="flex justify-between items-center">
                        <h4 className="font-medium">{category.category}</h4>
                        <div className="flex space-x-4 text-sm">
                          <div className="flex items-center space-x-1">
                            <span className="h-3 w-3 rounded-full bg-blue-500"></span>
                            <span>Self: {category.selfScore.toFixed(1)}</span>
                          </div>
                          <div className="flex items-center space-x-1">
                            <span className="h-3 w-3 rounded-full bg-purple-500"></span>
                            <span>
                              Others: {category.othersScore.toFixed(1)}
                            </span>
                          </div>
                          <div className="flex items-center space-x-1">
                            <span>
                              Gap: {Math.abs(category.gap).toFixed(1)}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <div className="text-xs mb-1">Self Rating</div>
                          <Progress
                            value={category.selfScore * 20}
                            className="h-2 bg-gray-200"
                          />
                        </div>
                        <div>
                          <div className="text-xs mb-1">Others Rating</div>
                          <Progress
                            value={category.othersScore * 20}
                            className="h-2 bg-gray-200"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            </CardContent>
          </Card>

          {reportData?.relationshipBreakdown && (
            <Card className="mt-6">
              <CardHeader>
                <CardTitle>Feedback by Relationship</CardTitle>
                <CardDescription>
                  How different groups perceive your performance
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {Object.entries(reportData?.relationshipBreakdown)?.map(
                    ([relationship, data]) => {
                      if (!data) return null;

                      // Format relationship label
                      const label = relationship
                        .split("_")
                        .map(
                          (word) =>
                            word.charAt(0).toUpperCase() + word.slice(1),
                        )
                        .join(" ");

                      return (
                        <div
                          key={relationship}
                          className="border rounded-lg p-4"
                        >
                          <h4 className="font-medium text-center mb-4">
                            {label}
                          </h4>
                          <div className="text-center mb-3">
                            <span className="text-2xl font-bold">
                              {data.averageScore.toFixed(1)}
                            </span>
                            <span className="text-sm text-gray-500">/5</span>
                          </div>
                          <Separator className="my-3" />
                          <div className="space-y-2">
                            <div>
                              <p className="text-xs text-gray-500">
                                Top Strength
                              </p>
                              <p className="text-sm">{data.topStrength}</p>
                            </div>
                            <div>
                              <p className="text-xs text-gray-500">
                                Development Area
                              </p>
                              <p className="text-sm">
                                {data.topDevelopmentArea}
                              </p>
                            </div>
                          </div>
                        </div>
                      );
                    },
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Strengths Tab */}
        <TabsContent value="strengths" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Your Key Strengths</CardTitle>
              <CardDescription>
                Areas where both you and others rate your performance highly
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-4">
                {reportData?.insights?.strengths &&
                  reportData?.insights?.strengths?.map((strength, index) => (
                    <li
                      key={`str-${index}`}
                      className="bg-green-50 border border-green-200 rounded-lg p-4"
                    >
                      <div className="flex items-start">
                        <div className="h-6 w-6 rounded-full bg-green-500 flex items-center justify-center text-white mr-3 mt-0.5">
                          {index + 1}
                        </div>
                        <div>
                          <p className="font-medium">{strength}</p>
                        </div>
                      </div>
                    </li>
                  ))}
              </ul>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Development Areas Tab */}
        <TabsContent value="development" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Development Areas</CardTitle>
              <CardDescription>
                Areas that would benefit from focused improvement efforts
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-4">
                {reportData?.insights?.developmentAreas &&
                  reportData?.insights?.developmentAreas?.map((area, index) => (
                    <li
                      key={`dev-${index}`}
                      className="bg-amber-50 border border-amber-200 rounded-lg p-4"
                    >
                      <div className="flex items-start">
                        <div className="h-6 w-6 rounded-full bg-amber-500 flex items-center justify-center text-white mr-3 mt-0.5">
                          {index + 1}
                        </div>
                        <div>
                          <p className="font-medium">{area}</p>
                        </div>
                      </div>
                    </li>
                  ))}
              </ul>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Insights Tab */}
        <TabsContent value="insights" className="mt-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Blind Spots</CardTitle>
                <CardDescription>
                  Areas where you rate yourself higher than others do
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-4">
                  {reportData?.insights?.blindSpots &&
                    reportData?.insights?.blindSpots?.map((spot, index) => (
                      <li
                        key={`blind-${index}`}
                        className="bg-blue-50 border border-blue-200 rounded-lg p-4"
                      >
                        <div className="flex items-start">
                          <div className="h-6 w-6 rounded-full bg-blue-500 flex items-center justify-center text-white mr-3 mt-0.5">
                            {index + 1}
                          </div>
                          <div>
                            <p className="font-medium">{spot}</p>
                          </div>
                        </div>
                      </li>
                    ))}
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Hidden Strengths</CardTitle>
                <CardDescription>
                  Areas where others rate you higher than you rate yourself
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-4">
                  {reportData?.insights?.hiddenStrengths &&
                    reportData?.insights?.hiddenStrengths?.map(
                      (strength, index) => (
                        <li
                          key={`hidden-${index}`}
                          className="bg-purple-50 border border-purple-200 rounded-lg p-4"
                        >
                          <div className="flex items-start">
                            <div className="h-6 w-6 rounded-full bg-purple-500 flex items-center justify-center text-white mr-3 mt-0.5">
                              {index + 1}
                            </div>
                            <div>
                              <p className="font-medium">{strength}</p>
                            </div>
                          </div>
                        </li>
                      ),
                    )}
                </ul>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Recommendations Tab */}
        <TabsContent value="recommendations" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Development Recommendations</CardTitle>
              <CardDescription>
                Specific, actionable steps to help you improve
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-4">
                {reportData?.recommendations &&
                  reportData?.recommendations?.map((recommendation, index) => (
                    <li
                      key={`rec-${index}`}
                      className="bg-gray-50 border border-gray-200 rounded-lg p-4"
                    >
                      <div className="flex items-start">
                        <div className="h-6 w-6 rounded-full bg-gray-500 flex items-center justify-center text-white mr-3 mt-0.5">
                          {index + 1}
                        </div>
                        <div>
                          <p className="font-medium">{recommendation}</p>
                        </div>
                      </div>
                    </li>
                  ))}
              </ul>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AssessmentReportPage;
