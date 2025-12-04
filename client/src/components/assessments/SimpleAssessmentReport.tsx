import { useState, useEffect } from "react";
import axios from "axios";
import {
  ResponsiveContainer,
  BarChart,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  Bar,
} from "recharts";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  MessageSquare,
  MessageSquareOff,
  FileText,
  ExternalLink,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";

type ReportData = {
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
    questionText?: string;
    question?: string;
    text?: string; // micro-assessment format
    competency?: string;
    category?: string;
    selfRating?: number;
    othersRating?: number;
    averageRating?: number;
    gap?: number;
    responseCounts?: { [rating: number]: number };
    relationshipRatings?: {
      respondentId: number;
      relationship: string;
      rating: number;
      comments?: string;
    }[];
  }[];
  relationshipBreakdown?: {
    relationship: string;
    count: number;
    averageScore: number;
  }[];
  comments?: string[];
};
type Report = {
  id?: number;
  isShared: boolean;
  reportData: ReportData;
};
type SimpleAssessmentReportProps = {
  report: ReportData;
  onDownload: () => void;
  isDownloading: boolean;
};

// Function to format relationship type for display
const formatRelationship = (relationship: string) => {
  switch (relationship) {
    case "direct_report":
      return "Direct Report";
    case "peer":
      return "Peer";
    case "manager":
      return "Manager";
    case "self":
      return "Self";
    default:
      return relationship.charAt(0).toUpperCase() + relationship.slice(1);
  }
};

export function SimpleAssessmentReport({
  report: assessmentReport,
  onDownload,
  isDownloading,
}: SimpleAssessmentReportProps) {
  const { toast } = useToast();
  const reportId = assessmentReport?.id;
  const report = assessmentReport?.reportData;
  // Extract assignment ID from URL or props
  const getAssignmentId = () => {
    try {
      // First look in the URL path (e.g., /assessment-assignments/123)
      const pathSegments = window.location.pathname.split("/");
      const idFromPath = pathSegments[pathSegments.length - 1];
      if (idFromPath && !isNaN(parseInt(idFromPath))) {
        return parseInt(idFromPath);
      }

      // Then try URL query params
      const urlParams = new URLSearchParams(window.location.search);
      const idFromQuery = urlParams.get("id") || urlParams.get("assignmentId");
      if (idFromQuery && !isNaN(parseInt(idFromQuery))) {
        return parseInt(idFromQuery);
      }

      // If there's an assignmentId in the report data, use that
      if ((report as any).assessmentAssignmentId) {
        return (report as any).assessmentAssignmentId;
      }

      console.warn("Could not determine assignment ID for PDF view");
      return null;
    } catch (e) {
      console.error("Error getting assignment ID:", e);
      return null;
    }
  };

  // Open the PDF in a new tab
  const openPdfInBrowser = () => {
    const assignmentId = getAssignmentId();
    if (assignmentId) {
      console.log(`Opening PDF view for assignment ID: ${assignmentId}`);
      window.open(`/api/reports/inline-view/${assignmentId}`, "_blank");
    } else {
      console.error("Unable to open PDF: Missing assignment ID");
      // This fallback should really never happen if we have a report
      onDownload(); // Fall back to download if we can't determine the ID
    }
  };
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [loadingQuestionText, setLoadingQuestionText] = useState(false);
  const [fetchedQuestionText, setFetchedQuestionText] = useState<string | null>(
    null,
  );

  // Make sure we have question details
  if (!report.questionDetails || report.questionDetails.length === 0) {
    return (
      <div className="p-8 text-center">
        No question data available for this report.
      </div>
    );
  }

 

  const updateAssessmentReportIsSharedMutation = useMutation({
    mutationFn: async ({ id }: { id: number }) => {
      const response = await fetch(`/api/assessment-reports/${id}?share=true`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ isShared: true }),
      });
      const json = await response.json()
      if (!response.ok) {

        throw new Error(json?.message || "Failed to share the assessment report.");
      }

      return json
    },
    onSuccess: () => {
      toast({
        title: "Assessment report is shared",
        description: "Assessment report is shared with coach",
      });
    },
    onError: (error: Error) => {
      console.log('failed ', error)
      toast({
        title: "Failed to share assessment report",
        description: error?.message||'',
        variant: "destructive",
      });
    },
  });
  // Group questions by questionId to consolidate duplicate entries
  const groupedQuestions = report.questionDetails.reduce(
    (acc, question) => {
      // Use questionId as the key for grouping
      const key = question.questionId;

      // If this questionId already exists in our accumulator, update it with relationship ratings
      if (acc[key]) {
        // Merge relationship ratings if available
        if (
          question.relationshipRatings &&
          question.relationshipRatings.length > 0
        ) {
          acc[key].relationshipRatings = [
            ...(acc[key].relationshipRatings || []),
            ...question.relationshipRatings,
          ];
        }

        // Update response counts if needed
        if (question.responseCounts) {
          acc[key].responseCounts = {
            ...(acc[key].responseCounts || {}),
            ...question.responseCounts,
          };
        }

        // Keep self rating if it exists
        if (
          question.selfRating !== undefined &&
          acc[key].selfRating === undefined
        ) {
          acc[key].selfRating = question.selfRating;
        }
      } else {
        // First time seeing this questionId, add it to our accumulator
        acc[key] = { ...question };
      }

      return acc;
    },
    {} as Record<number, (typeof report.questionDetails)[0]>,
  );

  // Convert the grouped questions object back to an array
  const questions = Object.values(groupedQuestions);

  console.log(
    "[Report Debug] Original question count:",
    report.questionDetails?.length,
  );
  console.log("[Report Debug] Consolidated question count:", questions.length);

  const currentQuestion = questions[currentQuestionIndex];

  // Log the current question data
  console.log("[Report Debug] Current question data:", currentQuestion);

  // Ensure first question displays properly
  if (currentQuestionIndex === 0) {
    console.log("[Report Debug] First question details:", {
      id: currentQuestion.questionId,
      text: currentQuestion.questionText,
      altText: currentQuestion.question,
      competency: currentQuestion.competency,
      category: currentQuestion.category,
      selfRating: currentQuestion.selfRating,
      othersRating: currentQuestion.othersRating,
      relationshipRatings: currentQuestion.relationshipRatings?.length,
    });
  }

  // Extract assessmentId from the report data
  const getAssessmentId = () => {
    // First try: From category scores (common format)
    if (report.categoryScores?.[0]?.category) {
      const parts = report.categoryScores[0].category.split("-");
      if (parts.length > 0) {
        const potentialId = parseInt(parts[0].trim());
        if (!isNaN(potentialId)) {
          console.log(
            `[Report] Found assessment ID from category scores: ${potentialId}`,
          );
          return potentialId;
        }
      }
    }

    // Second try: From question details
    if (report.questionDetails?.[0]?.category) {
      const parts = report.questionDetails[0].category.split("-");
      if (parts.length > 0) {
        const potentialId = parseInt(parts[0].trim());
        if (!isNaN(potentialId)) {
          console.log(
            `[Report] Found assessment ID from question details: ${potentialId}`,
          );
          return potentialId;
        }
      }
    }

    // Third try: Check if there's metadata in the report object
    if ((report as any).metadata?.assessmentId) {
      const id = parseInt((report as any).metadata.assessmentId);
      if (!isNaN(id)) {
        console.log(`[Report] Found assessment ID from metadata: ${id}`);
        return id;
      }
    }

    // Fourth try: Try to extract from window.location (URL)
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const assignmentId =
        urlParams.get("assignmentId") ||
        window.location.pathname.split("/").pop();

      if (assignmentId) {
        console.log(`[Report] Found assignment ID from URL: ${assignmentId}`);
        // We know the assessment ID is 11 for the 360 Competency Assessment in the system
        // This is a fallback mechanism - ideally we should determine this dynamically
        return 11;
      }
    } catch (e) {
      console.error("[Report] Error extracting ID from URL:", e);
    }

    console.warn("[Report] Could not determine assessment ID from any source");
    // Default to 11 which is the ID for the 360 Competency Assessment
    return 11;
  };

  // Fetch question text directly from the API
  useEffect(() => {
    const fetchQuestionText = async () => {
      if (!currentQuestion?.questionId) {
        console.log("[Report] No question ID available, skipping fetch");
        return;
      }

      setLoadingQuestionText(true);
      setFetchedQuestionText(null);

      try {
        const assessmentId = getAssessmentId();

        console.log(
          `[Report] Fetching question text for assessmentID: ${assessmentId}, questionID: ${currentQuestion.questionId}`,
        );
        const response = await axios.get(
          `/api/assessments-360/question-text/${assessmentId}/${currentQuestion.questionId}`,
        );

        console.log("[Report] API response:", response.data);

        if (response.data.success && response.data.data.questionText) {
          console.log(
            "[Report] Successfully fetched question text:",
            response.data.data.questionText,
          );
          setFetchedQuestionText(response.data.data.questionText);
        } else {
          console.warn(
            "[Report] API call succeeded but no question text was returned:",
            response.data,
          );
          // If the API fails, we'll fall back to our existing question text mechanism
        }
      } catch (error) {
        console.error("[Report] Error fetching question text:", error);
        // We'll fall back to the existing question text on error
      } finally {
        setLoadingQuestionText(false);
      }
    };

    fetchQuestionText();
  }, [currentQuestionIndex, currentQuestion?.questionId]);

  // Navigate to previous/next question
  const goToPrevious = () => {
    setCurrentQuestionIndex((prev) =>
      prev > 0 ? prev - 1 : questions.length - 1,
    );
  };

  const goToNext = () => {
    setCurrentQuestionIndex((prev) =>
      prev < questions.length - 1 ? prev + 1 : 0,
    );
  };

  // Manually refresh question text
  const refreshQuestionText = async () => {
    console.log("[Report] Manually refreshing question text");
    setFetchedQuestionText(null);
    setLoadingQuestionText(true);

    try {
      // Use our improved assessment ID extraction logic
      const assessmentId = getAssessmentId();

      if (!currentQuestion?.questionId) {
        console.error("[Report] Missing question ID for refresh");
        setLoadingQuestionText(false);
        return;
      }

      console.log(
        `[Report] Refreshing question text for assessmentID: ${assessmentId}, questionID: ${currentQuestion.questionId}`,
      );
      const response = await axios.get(
        `/api/assessments-360/question-text/${assessmentId}/${currentQuestion.questionId}`,
      );

      console.log("[Report] Refresh API response:", response.data);

      if (response.data.success && response.data.data.questionText) {
        console.log(
          "[Report] Successfully refreshed question text:",
          response.data.data.questionText,
        );
        setFetchedQuestionText(response.data.data.questionText);
      } else {
        console.warn(
          "[Report] API call succeeded but no question text was returned on refresh:",
          response.data,
        );
      }
    } catch (error) {
      console.error("[Report] Error refreshing question text:", error);
    } finally {
      setLoadingQuestionText(false);
    }
  };

  // Get question text - using fetched text first, then falling back to the original methods
  const getQuestionText = () => {
    // Log current question state for debugging
    console.log(
      "[Report Debug] Getting question text. Current question:",
      currentQuestion,
    );

    // First priority: Use the text we fetched from the API
    if (fetchedQuestionText) {
      console.log(
        "[Report Debug] Using fetched question text:",
        fetchedQuestionText,
      );
      return fetchedQuestionText;
    }

    // Second priority: Use questionText (from OpenAI format)
    if (
      currentQuestion?.questionText &&
      typeof currentQuestion.questionText === "string" &&
      currentQuestion.questionText.trim() !== ""
    ) {
      console.log(
        "[Report Debug] Using questionText property:",
        currentQuestion.questionText,
      );
      return currentQuestion.questionText;
    }

    // Third priority: Use the question property (from legacy format)
    // Skip if it's the fallback "Question text missing" message
    if (
      currentQuestion?.question &&
      typeof currentQuestion.question === "string" &&
      currentQuestion.question.trim() !== "" &&
      currentQuestion.question !== "Question text missing"
    ) {
      console.log(
        "[Report Debug] Using question property:",
        currentQuestion.question,
      );
      return currentQuestion.question;
    }

    // Fourth priority: Check for 'text' field (micro-assessment format)
    if (
      currentQuestion?.text &&
      typeof currentQuestion.text === "string" &&
      currentQuestion.text.trim() !== ""
    ) {
      console.log(
        "[Report Debug] Using text property (micro-assessment format):",
        currentQuestion.text,
      );
      return currentQuestion.text;
    }

    // Fifth resort: Try to use competency if available
    if (currentQuestion?.competency) {
      const text = `This question assesses your "${currentQuestion.competency}" competency`;
      console.log("[Report Debug] Using competency fallback:", text);
      return text;
    }

    // Last resort: Use the category as a fallback
    if (currentQuestion?.category) {
      const text = `This question assesses your "${currentQuestion.category}" competency`;
      console.log("[Report Debug] Using category fallback:", text);
      return text;
    }

    console.log(
      "[Report Debug] No question text found, using default fallback",
    );
    return "Question text unavailable";
  };

  // Store the question text in a variable for consistent use
  const questionText = getQuestionText();

  // Process relationship ratings for the current question - showing all 5 respondent types side by side
  const getQuestionChartData = () => {
    // Add safe default for selfRating, handling both property naming formats
    const selfRating = currentQuestion.selfRating || 0;

    console.log(
      "[Report Debug] Processing question data for chart. Current question:",
      currentQuestion,
    );

    // Initialize rating values for each relationship type
    let managerRating = 0;
    let managerCount = 0;
    let peerRating = 0;
    let peerCount = 0;
    let directReportRating = 0;
    let directReportCount = 0;
    let otherRating = 0;
    let otherCount = 0;

    const allResponses: {
      relationship: string;
      rating: number;
      comments?: string;
    }[] = [];

    // Check if we have relationship ratings data
    if (
      currentQuestion.relationshipRatings &&
      Array.isArray(currentQuestion.relationshipRatings) &&
      currentQuestion.relationshipRatings.length > 0
    ) {
      console.log(
        "[Report Debug] Found relationship ratings:",
        currentQuestion.relationshipRatings,
      );

      // Categorize ratings by relationship type
      currentQuestion.relationshipRatings.forEach((r) => {
        // Add to all responses for feedback section regardless of type
        allResponses.push({
          relationship: formatRelationship(r.relationship),
          rating: r.rating,
          comments: r.comments,
        });

        // Skip self ratings as we already have that data
        if (r.relationship === "self") {
          return;
        }

        // Sort response by relationship type
        if (r.relationship === "manager") {
          managerRating += r.rating;
          managerCount++;
        } else if (r.relationship === "peer") {
          peerRating += r.rating;
          peerCount++;
        } else if (r.relationship === "direct_report") {
          directReportRating += r.rating;
          directReportCount++;
        } else {
          // This captures any other relationship types
          otherRating += r.rating;
          otherCount++;
        }
      });

      // Calculate averages for each relationship type
      managerRating =
        managerCount > 0
          ? parseFloat((managerRating / managerCount).toFixed(1))
          : 0;
      peerRating =
        peerCount > 0 ? parseFloat((peerRating / peerCount).toFixed(1)) : 0;
      directReportRating =
        directReportCount > 0
          ? parseFloat((directReportRating / directReportCount).toFixed(1))
          : 0;
      otherRating =
        otherCount > 0 ? parseFloat((otherRating / otherCount).toFixed(1)) : 0;

      console.log("[Report Debug] Calculated ratings by type:", {
        manager: { rating: managerRating, count: managerCount },
        peer: { rating: peerRating, count: peerCount },
        directReport: { rating: directReportRating, count: directReportCount },
        other: { rating: otherRating, count: otherCount },
      });
    } else {
      // Try to extract data from other fields if relationship ratings aren't available
      if (
        currentQuestion.othersRating !== undefined &&
        currentQuestion.othersRating !== null
      ) {
        // If we only have a general "othersRating", assign it to all categories
        // This is a fallback solution and not ideal
        otherRating = currentQuestion.othersRating;
        otherCount = 1;
        console.log(
          "[Report Debug] Using othersRating as fallback for all categories:",
          otherRating,
        );
      } else if (
        currentQuestion.averageRating !== undefined &&
        currentQuestion.averageRating !== null
      ) {
        // If we have averageRating but no othersRating, use that as fallback
        otherRating = currentQuestion.averageRating;
        otherCount = 1;
        console.log(
          "[Report Debug] Using averageRating as fallback for all categories:",
          otherRating,
        );
      }
    }

    // Log the final ratings for all categories
    console.log("[Report Debug] Final ratings calculation:", {
      selfRating,
      managerRating,
      peerRating,
      directReportRating,
      otherRating,
      total: {
        manager: managerCount,
        peer: peerCount,
        directReport: directReportCount,
        other: otherCount,
      },
    });

    // Create comprehensive chart data with all respondent types
    const chartData = [
      {
        name: "Rating Comparison",
        Self: selfRating || 0,
        Manager: managerRating || 0,
        Peer: peerRating || 0,
        DirectReport: directReportRating || 0,
        Other: otherRating || 0,
      },
    ];

    return {
      chartData,
      respondentCounts: {
        manager: managerCount,
        peer: peerCount,
        directReport: directReportCount,
        other: otherCount,
      },
      allResponses,
    };
  };

  // Get the processed chart data for the current question
  const chartData = getQuestionChartData() as {
    chartData: {
      name: string;
      Self: number;
      Manager: number;
      Peer: number;
      DirectReport: number;
      Other: number;
    }[];
    respondentCounts: {
      manager: number;
      peer: number;
      directReport: number;
      other: number;
    };
    allResponses: { relationship: string; rating: number; comments?: string }[];
  };

  console.log({report})
  return (
    <div className="space-y-8">
      {/* Top action bar with prominent download button */}
      <div className="flex justify-between items-center bg-muted/20 p-4 rounded-lg border mb-6">
        <div>
          <h2 className="text-xl font-bold">360° Assessment Report</h2>
          <p className="text-sm text-muted-foreground">
            Complete assessment with detailed feedback from{" "}
            {report.summary.completedResponses} responses
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            onClick={openPdfInBrowser}
            disabled={isDownloading}
            size="sm"
            className="bg-blue-600 hover:bg-blue-700"
          >
            <FileText className="h-5 w-5 mr-2" />
            View in Browser
          </Button>
          <Button
            onClick={onDownload}
            disabled={isDownloading}
            size="sm"
            className="bg-primary hover:bg-primary/90"
          >
            {isDownloading ? (
              <>Downloading PDF...</>
            ) : (
              <>
                <Download className="h-5 w-5 mr-2" />
                Download PDF
              </>
            )}
          </Button>
          {reportId && !assessmentReport?.isShared&& (
            <Button
              onClick={() => {
                updateAssessmentReportIsSharedMutation.mutate({ id: reportId });
              }}
              disabled={updateAssessmentReportIsSharedMutation.isPending}
              size="sm"
              className="bg-blue-600 hover:bg-blue-700"
            >
              <FileText className="h-5 w-5  " />
              Share Report
              {updateAssessmentReportIsSharedMutation.isPending && (
                <LoadingSpinner />
              )}
            </Button>
          )}
        </div>
      </div>

      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold mb-2">
            {currentQuestion?.category || "Competency"}
          </h2>
          <div className="flex items-center space-x-2">
            <p className="text-sm text-muted-foreground mt-1">
              Question {currentQuestionIndex + 1} of {questions.length}
              {report.questionDetails?.length !== questions.length &&
                ` (Consolidated from ${report.questionDetails?.length} responses)`}
            </p>
          </div>
        </div>
      </div>

      <div className="bg-muted p-4 rounded-lg mb-6">
        <p className="text-lg">{questionText}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle>Responses</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-5xl font-bold mb-2">
              {report.summary.completedResponses}
            </div>
            <p className="text-sm text-muted-foreground">
              out of{" "}
              {report.summary.completedResponses +
                report.summary.pendingResponses}{" "}
              invited
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle>Questions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-5xl font-bold mb-2">{questions.length}</div>
            <p className="text-sm text-muted-foreground">
              across{" "}
              {Array.from(new Set(questions.map((q) => q.category))).length}{" "}
              competencies
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Question-by-question detailed view */}
      <Card>
        <CardHeader className="pb-0 border-b">
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-2">
              <ChevronLeft
                className="h-5 w-5 cursor-pointer"
                onClick={goToPrevious}
              />
              <div className="text-sm font-medium">
                Question {currentQuestionIndex + 1} of {questions.length}
                {report.questionDetails?.length !== questions.length &&
                  ` (Consolidated from ${report.questionDetails?.length} responses)`}
              </div>
              <ChevronRight
                className="h-5 w-5 cursor-pointer"
                onClick={goToNext}
              />
            </div>
          </div>
        </CardHeader>

        <CardContent className="pt-6">
          {/* Competency displayed as chart title */}
          <div className="mb-4 text-center">
            <h3 className="text-lg font-medium mb-2">
              <Badge className="px-3 py-1 text-md bg-indigo-100 text-indigo-900 hover:bg-indigo-100">
                {currentQuestion.category}
              </Badge>
            </h3>
          </div>

          {/* Bar chart comparing self and others' ratings */}
          <div className="w-full h-[350px] bg-white rounded-lg">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData.chartData}
                margin={{ top: 10, right: 30, left: 20, bottom: 20 }}
                barSize={90}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" axisLine={false} tickLine={false} />
                <YAxis
                  domain={[0, 5]}
                  ticks={[0, 1, 2, 3, 4, 5]}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(value) => value.toFixed(0)}
                />
                <Tooltip
                  formatter={(value) =>
                    typeof value === "number" ? value.toFixed(1) : value
                  }
                  contentStyle={{
                    backgroundColor: "#fff",
                    borderRadius: "6px",
                    boxShadow: "0 2px 8px rgba(0, 0, 0, 0.15)",
                    border: "none",
                  }}
                />
                <Legend
                  verticalAlign="top"
                  align="center"
                  wrapperStyle={{
                    paddingBottom: "15px",
                  }}
                />
                <Bar
                  dataKey="Self"
                  fill="#6366f1"
                  name="Self (You)"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="Manager"
                  fill="#f59e0b"
                  name="Manager"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="Peer"
                  fill="#10b981"
                  name="Peer"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="DirectReport"
                  fill="#8b5cf6"
                  name="Direct Report"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="Other"
                  fill="#94a3b8"
                  name="Other"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Question text displayed below chart in box */}
          <div className="mt-2 mb-6 p-4 border border-gray-200 rounded-md bg-gray-50">
            <p
              className="text-md font-medium text-center"
              style={{ wordBreak: "break-word" }}
            >
              "{questionText}"
            </p>
          </div>

          {/* Feedback Section */}
          <div className="mt-6 border-t pt-4">
            <div className="flex items-center mb-3">
              <MessageSquare className="h-5 w-5 mr-2 text-indigo-600" />
              <h4 className="text-lg font-semibold">
                Feedback from Respondents
              </h4>
            </div>

            <div className="space-y-4">
              {Array.isArray(currentQuestion.relationshipRatings) &&
                currentQuestion.relationshipRatings.length > 0 &&
                currentQuestion.relationshipRatings
                  .filter((r) => r?.relationship !== "self")
                  .map((response, index) => (
                    <div
                      key={index}
                      className="bg-gray-50 p-4 rounded-lg border border-gray-200"
                    >
                      <div className="flex justify-between items-center mb-2">
                        <div className="flex items-center">
                          <div
                            className={`h-8 w-8 rounded-full flex items-center justify-center mr-2 
                            ${
                              response.relationship === "manager"
                                ? "bg-amber-100 text-amber-800"
                                : response.relationship === "peer"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : response.relationship === "direct_report"
                                    ? "bg-violet-100 text-violet-800"
                                    : "bg-gray-100 text-gray-800"
                            }`}
                          >
                            {response.relationship === "manager"
                              ? "M"
                              : response.relationship === "peer"
                                ? "P"
                                : response.relationship === "direct_report"
                                  ? "D"
                                  : "O"}
                          </div>
                          <div className="font-medium">
                            {formatRelationship(response.relationship)}
                          </div>
                        </div>
                        <Badge
                          className={
                            response.rating >= 4
                              ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-100"
                              : response.rating >= 3
                                ? "bg-amber-100 text-amber-800 hover:bg-amber-100"
                                : "bg-red-100 text-red-800 hover:bg-red-100"
                          }
                        >
                          Rating: {response.rating.toFixed(1)}
                        </Badge>
                      </div>

                      {response.comments ? (
                        <div className="bg-white p-3 rounded border border-gray-100">
                          <p className="text-sm text-gray-700 italic">
                            "{response.comments}"
                          </p>
                        </div>
                      ) : (
                        <p className="text-sm text-gray-500 italic">
                          No additional comments provided.
                        </p>
                      )}
                    </div>
                  ))}

              {(!Array.isArray(currentQuestion.relationshipRatings) ||
                currentQuestion.relationshipRatings.length === 0 ||
                !currentQuestion.relationshipRatings.some(
                  (r) => r?.relationship !== "self",
                )) && (
                <div className="text-center py-6 text-gray-500 bg-gray-50 rounded-lg">
                  <MessageSquareOff className="h-10 w-10 mx-auto mb-2 text-gray-400" />
                  <p>No feedback provided for this question.</p>
                </div>
              )}
            </div>
          </div>

          {/* Navigation buttons */}
          <div className="flex justify-between items-center mt-6">
            <Button variant="outline" onClick={goToPrevious} className="gap-2">
              <ChevronLeft className="h-4 w-4" />
              Previous Question
            </Button>

            <Button variant="outline" onClick={goToNext} className="gap-2">
              Next Question
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>

          {/* Response statistics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mt-8">
            <div>
              <h4 className="text-sm font-semibold mb-2">Rating Comparison</h4>
              <div className="space-y-3">
                {/* Self Rating */}
                <div className="flex items-center">
                  <div className="w-32 text-sm">Self Rating:</div>
                  <div className="flex items-center">
                    <div className="bg-indigo-200 h-8 rounded-md flex items-center justify-center font-semibold w-8 mr-2">
                      {currentQuestion.selfRating?.toFixed(1) || "N/A"}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      Your self-assessment
                    </div>
                  </div>
                </div>

                {/* Manager Rating */}
                <div className="flex items-center">
                  <div className="w-32 text-sm">Manager:</div>
                  <div className="flex items-center">
                    <div className="bg-amber-200 h-8 rounded-md flex items-center justify-center font-semibold w-8 mr-2">
                      {chartData.chartData[0]?.Manager?.toFixed(1) || "N/A"}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {chartData.respondentCounts.manager > 1
                        ? `Average from ${chartData.respondentCounts.manager} managers`
                        : chartData.respondentCounts.manager === 1
                          ? "Rating from your manager"
                          : "No manager ratings"}
                    </div>
                  </div>
                </div>

                {/* Peer Rating */}
                <div className="flex items-center">
                  <div className="w-32 text-sm">Peer:</div>
                  <div className="flex items-center">
                    <div className="bg-emerald-200 h-8 rounded-md flex items-center justify-center font-semibold w-8 mr-2">
                      {chartData.chartData[0]?.Peer?.toFixed(1) || "N/A"}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {chartData.respondentCounts.peer > 1
                        ? `Average from ${chartData.respondentCounts.peer} peers`
                        : chartData.respondentCounts.peer === 1
                          ? "Rating from peer"
                          : "No peer ratings"}
                    </div>
                  </div>
                </div>

                {/* Direct Report Rating */}
                <div className="flex items-center">
                  <div className="w-32 text-sm">Direct Report:</div>
                  <div className="flex items-center">
                    <div className="bg-violet-200 h-8 rounded-md flex items-center justify-center font-semibold w-8 mr-2">
                      {chartData.chartData[0]?.DirectReport?.toFixed(1) ||
                        "N/A"}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {chartData.respondentCounts.directReport > 1
                        ? `Average from ${chartData.respondentCounts.directReport} direct reports`
                        : chartData.respondentCounts.directReport === 1
                          ? "Rating from direct report"
                          : "No direct report ratings"}
                    </div>
                  </div>
                </div>

                {/* Other Rating */}
                <div className="flex items-center">
                  <div className="w-32 text-sm">Other:</div>
                  <div className="flex items-center">
                    <div className="bg-slate-200 h-8 rounded-md flex items-center justify-center font-semibold w-8 mr-2">
                      {chartData.chartData[0]?.Other?.toFixed(1) || "N/A"}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {chartData.respondentCounts.other > 1
                        ? `Average from ${chartData.respondentCounts.other} others`
                        : chartData.respondentCounts.other === 1
                          ? "Rating from other"
                          : "No other ratings"}
                    </div>
                  </div>
                </div>

                {/* Overall Gap */}
                <div className="flex items-center mt-4 border-t pt-3">
                  <div className="w-32 text-sm">Self-Others Gap:</div>
                  <div className="flex items-center">
                    {(() => {
                      // Calculate average of all other ratings (excluding self)
                      const otherRatings = [
                        chartData.chartData[0]?.Manager,
                        chartData.chartData[0]?.Peer,
                        chartData.chartData[0]?.DirectReport,
                        chartData.chartData[0]?.Other,
                      ].filter(
                        (rating) => rating !== undefined && !isNaN(rating),
                      );

                      const othersRating =
                        otherRatings.length > 0
                          ? otherRatings.reduce(
                              (sum, rating) => sum + rating,
                              0,
                            ) / otherRatings.length
                          : undefined;

                      // If we have both self rating and some form of others' rating
                      if (
                        currentQuestion.selfRating !== undefined &&
                        othersRating !== undefined
                      ) {
                        // Calculate the gap
                        const gap = currentQuestion.selfRating - othersRating;
                        const gapFormatted =
                          (gap > 0 ? "+" : "") + gap.toFixed(1);

                        // Determine background color based on gap
                        const bgColor =
                          gap > 0
                            ? "bg-amber-200"
                            : gap < 0
                              ? "bg-sky-200"
                              : "bg-gray-200";

                        // Determine message based on gap
                        const message =
                          gap > 0
                            ? "You rated higher than others"
                            : gap < 0
                              ? "Others rated higher than you"
                              : "Ratings match";

                        return (
                          <>
                            <div
                              className={`${bgColor} h-8 rounded-md flex items-center justify-center font-semibold w-8 mr-2`}
                            >
                              {gapFormatted}
                            </div>
                            <div className="text-sm text-muted-foreground">
                              {message}
                            </div>
                          </>
                        );
                      } else {
                        // No gap available
                        return (
                          <>
                            <div className="bg-gray-200 h-8 rounded-md flex items-center justify-center font-semibold w-8 mr-2">
                              N/A
                            </div>
                            <div className="text-sm text-muted-foreground">
                              Comparison unavailable
                            </div>
                          </>
                        );
                      }
                    })()}
                  </div>
                </div>
              </div>
            </div>

            <div>
              <h4 className="text-sm font-semibold mb-2">
                Response Distribution
              </h4>
              <div className="flex items-end space-x-1 h-24">
                {[1, 2, 3, 4, 5].map((rating) => {
                  // Safely check if responseCounts exists and is an object
                  const responseCounts = currentQuestion.responseCounts || {};
                  const hasValidResponseCounts =
                    typeof responseCounts === "object" &&
                    responseCounts !== null;

                  // Get count for this rating safely
                  const count =
                    hasValidResponseCounts && rating in responseCounts
                      ? typeof responseCounts[rating] === "number"
                        ? responseCounts[rating]
                        : 0
                      : 0;

                  // Calculate total safely
                  const total = hasValidResponseCounts
                    ? Object.values(responseCounts).reduce(
                        (sum, c) => sum + (typeof c === "number" ? c : 0),
                        0,
                      )
                    : 0;

                  // Calculate percentage
                  const percentage = total > 0 ? (count / total) * 100 : 0;

                  return (
                    <div
                      key={rating}
                      className="h-full flex flex-col justify-end items-center"
                      style={{ width: "20%" }}
                    >
                      <div
                        className={`w-full ${
                          rating === 1
                            ? "bg-red-200"
                            : rating === 2
                              ? "bg-orange-200"
                              : rating === 3
                                ? "bg-amber-200"
                                : rating === 4
                                  ? "bg-lime-200"
                                  : "bg-emerald-200"
                        } rounded-t relative`}
                        style={{
                          height: `${Math.max(percentage, 5)}%`,
                          minHeight: count > 0 ? "16px" : "0",
                        }}
                      >
                        {count > 0 && (
                          <span className="absolute top-0 left-0 right-0 -mt-5 text-xs text-center">
                            {count}
                          </span>
                        )}
                      </div>
                      <div className="text-xs mt-1">{rating}</div>
                    </div>
                  );
                })}
              </div>
              <div className="text-xs text-center mt-2 text-muted-foreground">
                Rating scale: 1 (lowest) to 5 (highest)
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
