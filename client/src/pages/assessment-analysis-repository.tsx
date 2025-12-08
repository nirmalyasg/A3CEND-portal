import { useState, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest } from "@/lib/queryClient";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from "@/components/ui/select";

import { LoadingSpinner } from "@/components/ui/loading-spinner";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import {
  Loader2,
  ThumbsUp,
  Award,
  Lightbulb,
  Target,
  CheckCircle,
  AlertCircle,
  FileSearch,
  Info as InfoIcon,
  FileText,
  Download,
  Library as LibraryIcon,
  Maximize2,
  ExternalLink,
  Trash2,
  Share,
  Upload,
  Plus,
  TrendingUp,
  BarChart3,
  Brain,
} from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useSearchParams } from "react-router-dom";

// Type definitions for assessment items
type CompetencyItem = {
  competency: string;
  description: string;
  advice?: string;
};

type RecommendationItem = {
  text: string;
};

type Document = {
  id: string | number;
  type?: "360_assessment" | "micro_assessment" | "external_document";
  title: string;
  documentType?: string;
  url?: string | null;
  createdAt?: string;
  status?: string;
  assignmentId?: number;
  assessmentId?: number;
  reportId?: number;
  documentId?: number;
  metadata?: {
    description?: string;
    fileSize?: number;
    mimeType?: string;
    uploadDate?: string;
    isAnalyzed?: boolean;
    aiAnalysis?: string;
    assessmentInsights?: {
      strengths: (string | CompetencyItem)[];
      developmentAreas: (string | CompetencyItem)[];
      summary: string;
      recommendations: (string | RecommendationItem)[];
      blindSpots?: (string | RecommendationItem)[];
      hiddenStrengths?: (string | CompetencyItem)[];
      processingMethod?: "standard" | "chunked";
      extractionMethod?: string;
      textLength?: number;
    };
  };
};

type CoachLearnerAssignment = {
  id: number;
  coach: {
    id: number;
    email: string;
  };
};

export default function AssessmentAnalysisRepositoryPage() {
  const { toast } = useToast();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [searchParams] = useSearchParams();

  // Parse URL query parameters for assessment info
  const getQueryParams = () => {
    const searchParams = new URLSearchParams(window.location.search);
    return {
      assessmentId: searchParams.get("assessmentId"),
      assessmentTitle: searchParams.get("assessmentTitle"),
      documentType: searchParams.get("documentType") || "assessment",
      source: searchParams.get("source") || "external",
    };
  };

  // Get query parameters
  const queryParams = getQueryParams();

  // UI State for dialogs and expanded sections
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedDocumentInsights, setSelectedDocumentInsights] =
    useState<any>(null);
  const [selectedDocumentTitle, setSelectedDocumentTitle] =
    useState<string>("");
  const [selectedDocumentId, setSelectedDocumentId] = useState<number | null>(
    null,
  );

  const assignmentId = searchParams.get("assignmentId")
    ? parseInt(searchParams.get("assignmentId"), 10)
    : undefined;

  // Assessment processing state
  const [file, setFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [processingResults, setProcessingResults] = useState<any>(null);
  const [analysisResults, setAnalysisResults] = useState<any>(null);
  const [processingError, setProcessingError] = useState<string | null>(null);
  const [currentDocumentId, setCurrentDocumentId] = useState<number | null>(
    null,
  );

  // Query to fetch all documents
  const {
    data: reportsResponse,
    isLoading: isLoadingDocuments,
    refetch: refetchDocuments,
  } = useQuery<{ success: boolean; data: Document[]; summary: any }>({
    queryKey: ["/api/all-assessment-reports"],
    staleTime: 0, // Ensure the data is always considered stale to force refetch
  });

  // Extract the actual reports from the response
  const documents = reportsResponse?.success ? reportsResponse.data : [];
  const reportsSummary = reportsResponse?.summary;

  // Helper function to get appropriate icon for report type
  const getReportIcon = (reportType?: string) => {
    switch (reportType) {
      case "360_assessment":
        return <TrendingUp className="h-5 w-5 mr-3 text-blue-600" />;
      case "micro_assessment":
        return <Brain className="h-5 w-5 mr-3 text-purple-600" />;
      case "external_document":
        return <FileText className="h-5 w-5 mr-3 text-muted-foreground" />;
      default:
        return <FileText className="h-5 w-5 mr-3 text-muted-foreground" />;
    }
  };

  // Helper function to get report type badge
  const getReportTypeBadge = (reportType?: string) => {
    switch (reportType) {
      case "360_assessment":
        return (
          <Badge variant="outline" className="border-blue-600 text-blue-600">
            360° Assessment
          </Badge>
        );
      case "micro_assessment":
        return (
          <Badge
            variant="outline"
            className="border-purple-600 text-purple-600"
          >
            Micro Assessment
          </Badge>
        );
      case "external_document":
        return (
          <Badge variant="outline" className="border-gray-500 text-gray-600">
            External Report
          </Badge>
        );
      default:
        return null;
    }
  };

  // State to track new insights for highlighting
  const [newInsightId, setNewInsightId] = useState<number | null>(null);

  const isCoach = user?.userType === "coach";

  // All documents from the unified API are assessment reports
  const assessmentReports = Array.isArray(documents)
    ? documents.sort((a, b) => {
        // Sort by creation date (newest first)
        const dateA = new Date(a.createdAt || "").getTime();
        const dateB = new Date(b.createdAt || "").getTime();
        return dateB - dateA;
      })
    : [];

  // Get analyzed vs unanalyzed counts using the new API structure
  const analyzedCount = assessmentReports.filter(
    (doc) => doc.metadata?.isAnalyzed,
  ).length;
  const unanalyzedCount = assessmentReports.length - analyzedCount;

  // Reset form and analysis state
  const resetForm = () => {
    setFile(null);
    setProcessingResults(null);
    setAnalysisResults(null);
    setProcessingError(null);
    setCurrentDocumentId(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // Handle file selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const selectedFile = e.target.files[0];
      setFile(selectedFile);
      setProcessingResults(null);
      setAnalysisResults(null);
      setProcessingError(null);

      // Check if this file has already been uploaded and analyzed
      const existingDoc = assessmentReports.find(
        (doc) =>
          doc.title === selectedFile.name && doc.metadata?.assessmentInsights,
      );

      if (existingDoc) {
        toast({
          title: "Document Already Analyzed",
          description:
            "This document has already been analyzed. You can view the existing analysis below.",
        });
        // Clear the file selection since it already exists
        setFile(null);
        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }
      }
    }
  };

  // Handle saving insights to document
  const handleSaveInsights = async (insights?: any, documentId: string) => {
    const insightsToSave = insights || analysisResults;

    if (!documentId || !insightsToSave) {
      console.error(
        "Cannot save insights: missing document ID or analysis results",
      );
      toast({
        title: "Cannot Save Insights",
        description:
          "Missing required data to save insights. Try reanalyzing the document.",
        variant: "destructive",
      });
      return;
    }

    // Format the insights for saving
    const ensureArray = (
      items: any[] | undefined,
      mapper: (item: any) => any,
    ): any[] => {
      if (!items) return [];
      if (!Array.isArray(items)) {
        if (typeof items === "object") {
          return Object.entries(items).map(([key, value]) =>
            mapper({ key, value }),
          );
        }
        return [];
      }
      return items.map(mapper);
    };

    const strengths = ensureArray(insightsToSave.strengths, (item) => {
      if (typeof item === "string") {
        return { competency: item, description: item };
      }
      return {
        competency:
          item.competency || item.name || item.key || "Unnamed Strength",
        description:
          item.description ||
          (typeof item.value === "string"
            ? item.value
            : JSON.stringify(item.value)) ||
          "No description provided",
      };
    });

    const developmentAreas = ensureArray(
      insightsToSave.developmentAreas,
      (item) => {
        if (typeof item === "string") {
          return { competency: item, description: item };
        }
        return {
          competency:
            item.competency ||
            item.name ||
            item.key ||
            "Unnamed Development Area",
          description:
            item.description ||
            (typeof item.value === "string"
              ? item.value
              : JSON.stringify(item.value)) ||
            "No description provided",
        };
      },
    );

    const recommendations = ensureArray(
      insightsToSave.recommendations,
      (item) => {
        if (typeof item === "string") {
          return { text: item };
        }
        return {
          text:
            item.text ||
            item.recommendation ||
            (typeof item.value === "string"
              ? item.value
              : JSON.stringify(item.value)) ||
            "No recommendation text",
        };
      },
    );

    const formattedInsights = {
      strengths,
      developmentAreas,
      summary: insightsToSave.summary || "Assessment analysis complete.",
      recommendations,
      blindSpots: insightsToSave.blindSpots || [],
      hiddenStrengths: insightsToSave.hiddenStrengths || [],
      processingMethod: "improved",
      extractionMethod: "openai",
      textLength: processingResults?.text?.length || 0,
      chunkCount: insightsToSave.chunkCount || 0,
    };

    try {
      const response = await fetch(
        `/api/documents/${documentId || currentDocumentId}/save-insights`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ insights: formattedInsights }),
        },
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to save assessment insights");
      }

      const result = await response.json();

      if (result.success) {
        // Reset forms to clear state
        resetForm();

        // Invalidate queries to refresh data
        queryClient.invalidateQueries({ queryKey: ["/api/documents"] });

        // Set the document ID for highlighting
        setNewInsightId(currentDocumentId);

        // Clear highlight after delay
        setTimeout(() => {
          setNewInsightId(null);
        }, 3000);
      }
    } catch (error) {
      console.error("Error saving insights:", error);
      throw error;
    }
  };
  // `/api/assessment-reports/${reportId}`
  // Delete document mutation
  const deleteDocumentMutation = useMutation({
    mutationFn: async (documentId?: number, reportId?: number) => {
      const route = reportId
        ? `/api/assessment-reports/${reportId}`
        : `/api/documents/${documentId}`;
      const response = await fetch(route, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to delete document");
      }

      return response.json();
    },
    onSuccess: () => {
      // Close any open dialogs
      setIsDialogOpen(false);
      setSelectedDocumentInsights(null);
      setSelectedDocumentTitle("");
      setSelectedDocumentId(null);

      // Invalidate queries to refresh data
      queryClient.invalidateQueries({ queryKey: ["/api/documents"] });
      queryClient.invalidateQueries({
        queryKey: ["/api/all-assessment-reports"],
      });

      toast({
        title: "Document Deleted",
        description:
          "The document and its insights have been permanently deleted.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to Delete Document",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Analyze a document directly from the report library
  const handleAnalyzeDocument = async (documentId: number) => {
    setIsAnalyzing(true);
    setProcessingError(null);

    try {
      const document = assessmentReports.find((doc) => doc.id === documentId);
      setCurrentDocumentId(document.documentId);
      console.log("document", document);
      if (!document) {
        throw new Error(
          "Document not found. Please refresh the page and try again.",
        );
      }

      toast({
        title: "Analysis Started",
        description: `Analyzing document: ${document.title}`,
      });

      const documentUrl = document.url;

      const response = await fetch(
        "/api/debug-assessment-improved/analyze-by-url",
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            documentId: document.documentId,
            documentUrl: documentUrl,
          }),
        },
      );

      if (!response.ok) {
        let errorDetails = "";
        try {
          const errorJson = await response.json();
          errorDetails = errorJson.error || JSON.stringify(errorJson);
        } catch (parseErr) {
          const errorText = await response.text();
          errorDetails = errorText.substring(0, 200);
        }

        throw new Error(
          `Analysis failed with status ${response.status}: ${errorDetails}`,
        );
      }

      let data;
      try {
        data = await response.json();
      } catch (error) {
        const jsonError = error as Error;
        throw new Error(
          `Failed to parse API response as JSON: ${jsonError.message}`,
        );
      }

      if (data.success === false) {
        throw new Error(
          data.error || "Analysis failed without specific error message",
        );
      }

      const resultData = data.data || data;
      let formattedResults = { ...resultData };

      if (!formattedResults.summary && !formattedResults.strengths) {
        formattedResults = {
          summary: data.summary || data.data?.summary || "No summary available",
          strengths: data.strengths || data.data?.strengths || [],
          developmentAreas:
            data.developmentAreas || data.data?.developmentAreas || [],
          recommendations:
            data.recommendations || data.data?.recommendations || [],
        };
      }

      // Save the insights automatically
      await handleSaveInsights(formattedResults, document.documentId);

      toast({
        title: "Analysis Complete",
        description: "Document has been successfully analyzed and saved.",
      });
    } catch (error: any) {
      console.error("Error analyzing document:", error);
      setProcessingError(error.message || "Failed to analyze document");

      toast({
        title: "Analysis Failed",
        description:
          error.message || "There was a problem analyzing the document",
        variant: "destructive",
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  // View document insights handler
  const viewDocumentInsights = (docId: string | number) => {
    const foundDoc = assessmentReports.find((doc) => doc.id === docId);

    if (foundDoc) {
      let insights = null;

      if (foundDoc.metadata?.assessmentInsights) {
        insights = foundDoc.metadata.assessmentInsights;
      } else if (
        foundDoc.type === "micro_assessment" &&
        foundDoc.metadata?.aiAnalysis
      ) {
        // Create insights structure for micro assessments
        insights = {
          summary: foundDoc.metadata.aiAnalysis,
          strengths: [],
          developmentAreas: [],
          recommendations: [
            "Review the AI analysis above",
            "Apply insights to your development plan",
          ],
        };
      }

      if (insights) {
        setSelectedDocumentInsights(insights);
        setSelectedDocumentTitle(foundDoc.title);
        setSelectedDocumentId(docId);
        setIsDialogOpen(true);
      } else {
        toast({
          title: "No Insights Available",
          description: "This document doesn't have any analysis insights yet.",
          variant: "destructive",
        });
      }
    } else {
      toast({
        title: "Document Not Found",
        description: "The requested document could not be found.",
        variant: "destructive",
      });
    }
  };

  // Handle 360-degree report viewing - generate PDF on-demand
  const handleView360Report = async (assignmentId: number) => {
    try {
      toast({
        title: "Generating Report",
        description:
          "Please wait while we generate your 360-degree assessment report...",
      });
      // /api/assessments-360/reports/download/${assignmentId}
      ///assignments/:id/report
      // Generate the report via API call
      const response = await apiRequest(
        `/api/assessments-360/assignments/${assignmentId}/report/download`,
        {
          method: "GET",
          // body: JSON.stringify({}),
        },
      );

      const reportUrl = response?.data?.url;
      // if (response.success && response.data.reportUrl) {
      if (response.success && reportUrl) {
        // Open the PDF in a new tab
        const newWindow = window.open(reportUrl, "_blank");

        if (newWindow) {
          newWindow.focus();
        } else {
          // Fallback for popup blockers - use iframe method
          const iframe = document.createElement("iframe");
          iframe.style.display = "none";
          document.body.appendChild(iframe);
          iframe.src = reportUrl;

          // Clean up iframe after loading
          setTimeout(() => {
            if (iframe && iframe.parentNode) {
              iframe.parentNode.removeChild(iframe);
            }
          }, 5000);
        }

        toast({
          title: "Report Generated",
          description:
            "Your 360-degree assessment report has been opened in a new window.",
        });
      } else {
        throw new Error(response.message || "Failed to generate report");
      }
    } catch (error: any) {
      console.error("Error generating 360-degree report:", error);
      toast({
        title: "Report Generation Failed",
        description:
          error.message ||
          "There was a problem generating the report. Please try again.",
        variant: "destructive",
      });
    }
  };
  async function fetchS3File(url: string): Promise<void> {
    try {
      window.open(url, "_blank");
      return;
      const response = await fetch(url, { method: "HEAD" });

      if (!response.ok) {
        const text = await response.text();

        // Detect expired S3 URL
        if (
          response.status === 403 &&
          text.includes("<Message>Request has expired</Message>")
        ) {
          throw new Error("S3_LINK_EXPIRED");
        }

        throw new Error(`Failed to fetch S3 file: ${response.status}`);
      }

      // Link is valid → open in new tab
      window.open(url, "_blank");
    } catch (err: any) {
      console.log("Error fetching S3 file:", err);

      // if (err.message === "S3_LINK_EXPIRED") {
      console.log("S3 link expired — refreshing...");

      // Ask backend for a new pre-signed URL
      const res = await fetch(
        `/api/refresh-s3-link?url=${encodeURIComponent(url)}`,
        {
          method: "GET",
          headers: { "Content-Type": "application/json" },
        },
      ).then((r) => r.json());

      if (!res.success || !res.data?.url) {
        console.error("Failed to refresh S3 link:", res);
        toast({ title: "Failed to download", variant: "destructive" });
      }

      const newUrl = res.data.url;
      window.open(newUrl, "_blank");
      return;
      // console.log("Got new S3 link:", newUrl);

      // Retry
      // return await fetchS3File(newUrl);
      // }
      toast({ title: "Failed to download", variant: "destructive" });
    }
  }

  // Handle micro assessment report viewing
  const handleViewMicroReport = (assessmentId: number) => {
    window.open(`/micro-assessment/results/${assessmentId}`, "_blank");
  };
  console.log("assessmentReports", assessmentReports);
  return (
    <ModernDashboardLayout>
      {isLoadingDocuments ? (
        <div className="flex justify-center items-center h-96">
          <div className="flex flex-col items-center">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="mt-4 text-muted-foreground">Loading reports...</p>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-6 p-4 md:p-8">
          {/* Header Section */}
          <div className="flex flex-col gap-2">
            <h1 className="text-3xl font-bold tracking-tight">
              Assessment Report Repository
            </h1>
            <p className="text-muted-foreground">
              Upload external reports or manage your assessment repository with
              comprehensive analysis tools
            </p>
          </div>

          {/* Upload Section */}
          {/* {!isCoach && (
            <Card className="border-dashed border-2 border-muted-foreground/25 bg-muted/20">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Upload className="h-5 w-5" />
                  Upload External Report
                </CardTitle>
                <CardDescription>
                  Upload assessment reports from external sources for analysis
                  and management
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <Input
                    id="file"
                    type="file"
                    accept="application/pdf"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    disabled={isProcessing || isAnalyzing}
                    className="py-2"
                    data-testid="input-upload-file"
                  />

                  {file && (
                    <div className="flex items-center justify-between border rounded p-3 bg-gray-50">
                      <div className="flex items-center">
                        <FileText className="h-5 w-5 mr-2 text-muted-foreground" />
                        <div>
                          <div className="font-medium">{file.name}</div>
                          <div className="text-sm text-muted-foreground">
                            {(file.size / 1024 / 1024).toFixed(2)} MB
                          </div>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setFile(null);
                          if (fileInputRef.current) {
                            fileInputRef.current.value = "";
                          }
                        }}
                        disabled={isProcessing || isAnalyzing}
                        data-testid="button-remove-file"
                      >
                        Remove
                      </Button>
                    </div>
                  )}

                  <div className="flex items-center gap-2">
                    <Button
                      onClick={handleProcessFile}
                      disabled={!file || isProcessing}
                      variant="outline"
                      className="px-4"
                      data-testid="button-process-pdf"
                    >
                      {isProcessing ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        "Process PDF"
                      )}
                    </Button>

                    <Button
                      onClick={handleAnalyzeFile}
                      disabled={!file || isAnalyzing}
                      className="px-4 flex-1"
                      data-testid="button-analyze-ai"
                    >
                      {isAnalyzing ? (
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      ) : null}
                      Analyze with AI
                    </Button>

                    <Button
                      onClick={resetForm}
                      disabled={!file || isProcessing || isAnalyzing}
                      variant="ghost"
                      data-testid="button-reset"
                    >
                      Reset
                    </Button>
                  </div>

                  {processingError && (
                    <div className="bg-destructive/10 text-destructive p-3 rounded-md border border-destructive/20">
                      <div className="flex items-start">
                        <AlertCircle className="h-5 w-5 mr-2 mt-0.5 flex-shrink-0" />
                        <div>
                          <h4 className="font-semibold mb-1">Error</h4>
                          <p className="text-sm">{processingError}</p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )} */}
          {/* <ExternalReportUploader
            refetchDocuments={refetchDocuments}
            assessmentReports={assessmentReports}
          /> */}
          {/* handleSaveInsights={handleSaveInsights} */}

          {/* Repository Statistics */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">
                      Total Reports
                    </p>
                    <p
                      className="text-3xl font-bold"
                      data-testid="text-total-reports"
                    >
                      {assessmentReports.length}
                    </p>
                  </div>
                  <LibraryIcon className="h-8 w-8 text-muted-foreground" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">
                      Analyzed
                    </p>
                    <p
                      className="text-3xl font-bold text-green-600"
                      data-testid="text-analyzed-count"
                    >
                      {analyzedCount}
                    </p>
                  </div>
                  <CheckCircle className="h-8 w-8 text-green-600" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">
                      Pending Analysis
                    </p>
                    <p
                      className="text-3xl font-bold text-amber-600"
                      data-testid="text-pending-count"
                    >
                      {unanalyzedCount}
                    </p>
                  </div>
                  <AlertCircle className="h-8 w-8 text-amber-600" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Reports Repository */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <LibraryIcon className="h-5 w-5 mr-2" />
                Assessment Reports Repository
              </CardTitle>
              <CardDescription>
                All assessment reports with analysis and management tools
              </CardDescription>
            </CardHeader>
            <CardContent>
              {assessmentReports.length === 0 ? (
                <div className="text-center py-8">
                  <LibraryIcon className="h-12 w-12 mx-auto text-muted-foreground opacity-25 mb-4" />
                  <h3 className="font-medium text-lg mb-2">No Reports Found</h3>
                  <p className="text-muted-foreground mb-4">
                    {isCoach
                      ? "Learners have not uploaded any assessment reports yet."
                      : "You haven't uploaded any assessment reports yet."}
                  </p>
                  {!isCoach && (
                    <p className="text-sm text-muted-foreground">
                      Use the upload section above to add your first report.
                    </p>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  {assessmentReports.map((doc) => (
                    <div
                      key={doc.id}
                      className={`flex items-center justify-between border rounded-lg p-4 transition-all ${
                        newInsightId === doc.id
                          ? "border-primary bg-primary/5 shadow-md"
                          : "hover:bg-muted/25"
                      }`}
                      data-testid={`card-document-${doc.id}`}
                    >
                      <div className="flex items-center flex-1">
                        {getReportIcon(doc.type)}
                        <div className="flex-1">
                          <div className="flex items-center gap-3 flex-wrap">
                            <div
                              className="font-medium"
                              data-testid={`text-title-${doc.id}`}
                            >
                              {doc.title}
                            </div>
                            {getReportTypeBadge(doc.type)}
                            {doc.metadata?.isAnalyzed && (
                              <Badge
                                className="flex items-center gap-1"
                                variant="secondary"
                              >
                                <CheckCircle className="h-3 w-3" />
                                Analyzed
                              </Badge>
                            )}
                          </div>
                          <div
                            className="text-sm text-muted-foreground mt-1"
                            data-testid={`text-date-${doc.id}`}
                          >
                            {new Date(doc.createdAt || "").toLocaleDateString()}
                            {doc.metadata?.fileSize
                              ? ` • ${(doc.metadata.fileSize / 1024 / 1024).toFixed(2)} MB`
                              : ""}
                          </div>

                          {/* Insights preview for analyzed documents */}
                          {doc.metadata?.assessmentInsights && (
                            <div className="mt-2 p-2 bg-muted/30 rounded text-xs">
                              <p className="text-muted-foreground line-clamp-2">
                                {doc.metadata.assessmentInsights.summary?.substring(
                                  0,
                                  120,
                                )}
                                ...
                              </p>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Action buttons */}
                      <div className="flex space-x-1 ml-4">
                        {/* View Full Analysis button for analyzed documents */}
                        {doc.metadata?.assessmentInsights && (
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => viewDocumentInsights(doc.id)}
                            data-testid={`button-view-analysis-${doc.id}`}
                          >
                            <Maximize2 className="h-4 w-4 mr-1" />
                            View Analysis
                          </Button>
                        )}

                        {/* Analyze button for unanalyzed documents (learners only) */}
                        {!isCoach && !doc.metadata?.assessmentInsights && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleAnalyzeDocument(doc.id)}
                            disabled={isAnalyzing}
                            data-testid={`button-analyze-${doc.id}`}
                          >
                            {isAnalyzing ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              "Analyze with AI"
                            )}
                          </Button>
                        )}

                        {/* Download/View PDF button - handle different report types */}
                        {doc.type === "360_assessment" && doc.assignmentId ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                              handleView360Report(doc.assignmentId!)
                            }
                            data-testid={`button-download-360-${doc.id}`}
                          >
                            <Download className="h-4 w-4" />
                          </Button>
                        ) : doc.type === "micro_assessment" &&
                          doc.assessmentId ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                              handleViewMicroReport(doc.assessmentId!)
                            }
                            title="View Full Results"
                            data-testid={`button-view-micro-${doc.id}`}
                          >
                            <ExternalLink className="h-4 w-4" />
                          </Button>
                        ) : doc.type === "external_document" && doc.url ? (
                          // <a
                          //   href={doc.url}
                          //   target="_blank"
                          //   rel="noopener noreferrer"
                          // >
                          <Button
                            variant="ghost"
                            size="sm"
                            data-testid={`button-download-external-${doc.id}`}
                            onClick={() => fetchS3File(doc.url!)}
                          >
                            <Download className="h-4 w-4" />
                          </Button>
                        ) : (
                          // </a>
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled
                            title="No report available"
                            data-testid={`button-no-report-${doc.id}`}
                          >
                            <Download className="h-4 w-4 opacity-50" />
                          </Button>
                        )}

                        {/* Share button (learners only) */}
                        {!isCoach && (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <ShareReportDialog
                                documentId={doc.documentId}
                                reportId={doc?.reportId}
                                reportUrl={doc?.url}
                              />
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>Share report with coach</p>
                            </TooltipContent>
                          </Tooltip>
                        )}

                        {/* Delete button (learners only) */}
                        {!isCoach && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-red-500 hover:text-red-700 hover:bg-red-50"
                            onClick={() => {
                              if (
                                window.confirm(
                                  "Are you sure you want to delete this document and all its insights? This action cannot be undone.",
                                )
                              ) {
                                deleteDocumentMutation.mutate(
                                  doc?.documentId,
                                  doc?.reportId,
                                );
                              }
                            }}
                            disabled={deleteDocumentMutation.isPending}
                            data-testid={`button-delete-${doc.id}`}
                          >
                            {deleteDocumentMutation.isPending ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Trash2 className="h-4 w-4" />
                            )}
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Dialog for displaying full insights */}
      {!isLoadingDocuments && (
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center">
                <FileSearch className="h-5 w-5 mr-2 text-primary" />
                Assessment Insights: {selectedDocumentTitle}
              </DialogTitle>
              <DialogDescription>
                Detailed analysis of the assessment report
              </DialogDescription>
            </DialogHeader>

            {selectedDocumentInsights && (
              <div className="space-y-6 my-4">
                {/* Summary */}
                <div className="space-y-2">
                  <h3 className="text-lg font-semibold flex items-center">
                    <InfoIcon className="h-5 w-5 mr-2 text-primary" />
                    Summary
                  </h3>
                  <p className="text-sm">{selectedDocumentInsights.summary}</p>
                </div>

                {/* Full Analysis for Micro Assessments */}
                {selectedDocumentInsights.fullAnalysis && (
                  <div className="space-y-2">
                    <h3 className="text-lg font-semibold flex items-center">
                      <Brain className="h-5 w-5 mr-2 text-purple-500" />
                      Full Analysis
                    </h3>
                    <div className="bg-muted/50 rounded-lg p-4 text-sm whitespace-pre-wrap prose prose-sm dark:prose-invert max-w-none">
                      {selectedDocumentInsights.fullAnalysis
                        .replace(/^\"+|\"+$/g, '')
                        .replace(/\\n/g, '\n')
                        .replace(/\*\*/g, '')}
                    </div>
                  </div>
                )}

                {/* Only show Strengths/Development Areas grid if we have data */}
                {((selectedDocumentInsights.strengths?.length > 0) || 
                  (selectedDocumentInsights.developmentAreas?.length > 0)) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Strengths */}
                  <div className="space-y-2">
                    <h3 className="text-lg font-semibold flex items-center">
                      <ThumbsUp className="h-5 w-5 mr-2 text-green-500" />
                      Strengths
                    </h3>
                    <ul className="text-sm space-y-2 list-disc list-outside ml-5">
                      {selectedDocumentInsights.strengths?.map(
                        (strength: string | CompetencyItem, index: number) => (
                          <li key={index} className="pb-1">
                            <span className="font-medium">
                              {typeof strength === "string"
                                ? strength
                                : strength.competency}
                            </span>
                            {typeof strength !== "string" &&
                              strength.description && (
                                <p className="text-muted-foreground mt-1">
                                  {strength.description}
                                </p>
                              )}
                          </li>
                        ),
                      )}
                    </ul>
                  </div>

                  {/* Development Areas */}
                  <div className="space-y-2">
                    <h3 className="text-lg font-semibold flex items-center">
                      <Target className="h-5 w-5 mr-2 text-blue-500" />
                      Development Areas
                    </h3>
                    <ul className="text-sm space-y-2 list-disc list-outside ml-5">
                      {selectedDocumentInsights.developmentAreas?.map(
                        (area: string | CompetencyItem, index: number) => (
                          <li key={index} className="pb-1">
                            <span className="font-medium">
                              {typeof area === "string"
                                ? area
                                : area.competency}
                            </span>
                            {typeof area !== "string" && area.description && (
                              <p className="text-muted-foreground mt-1">
                                {area.description}
                              </p>
                            )}
                          </li>
                        ),
                      )}
                    </ul>
                  </div>
                </div>
                )}

                {/* Recommendations */}
                <div className="space-y-2">
                  <h3 className="text-lg font-semibold flex items-center">
                    <Lightbulb className="h-5 w-5 mr-2 text-amber-500" />
                    Recommendations
                  </h3>
                  <ul className="text-sm space-y-2 list-disc list-outside ml-5">
                    {selectedDocumentInsights.recommendations?.map(
                      (rec: string | RecommendationItem, index: number) => (
                        <li key={index}>
                          {typeof rec === "string" ? rec : rec.text}
                        </li>
                      ),
                    )}
                  </ul>
                </div>

                {/* Blind Spots */}
                {selectedDocumentInsights?.blindSpots?.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="text-lg font-semibold flex items-center">
                      <AlertCircle className="h-5 w-5 mr-2 text-orange-500" />
                      Blind Spots
                    </h3>
                    <ul className="text-sm space-y-2 list-disc list-outside ml-5">
                      {selectedDocumentInsights.blindSpots.map(
                        (spot: string | RecommendationItem, index: number) => (
                          <li key={index}>
                            {typeof spot === "string" ? spot : spot.text}
                          </li>
                        ),
                      )}
                    </ul>
                  </div>
                )}

                {/* Hidden Strengths */}
                {selectedDocumentInsights?.hiddenStrengths?.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="text-lg font-semibold flex items-center">
                      <Award className="h-5 w-5 mr-2 text-purple-500" />
                      Hidden Strengths
                    </h3>
                    <ul className="text-sm space-y-2 list-disc list-outside ml-5">
                      {selectedDocumentInsights.hiddenStrengths.map(
                        (strength: string | CompetencyItem, index: number) => (
                          <li key={index}>
                            <span className="font-medium">
                              {typeof strength === "string"
                                ? strength
                                : strength.competency}
                            </span>
                            {typeof strength !== "string" &&
                              strength.description && (
                                <p className="text-muted-foreground mt-1">
                                  {strength.description}
                                </p>
                              )}
                          </li>
                        ),
                      )}
                    </ul>
                  </div>
                )}
              </div>
            )}

            <DialogFooter className="flex justify-between items-center">
              <div>
                {!isCoach && selectedDocumentId && (
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => {
                      if (
                        window.confirm(
                          "Are you sure you want to delete this document and all its insights? This action cannot be undone.",
                        )
                      ) {
                        const doc = assessmentReports.find(
                          (doc) => doc.id === selectedDocumentId,
                        );
                        if (doc) {
                          deleteDocumentMutation.mutate(
                            doc?.documentId,
                            doc?.reportId,
                          );
                        }
                      }
                    }}
                    disabled={deleteDocumentMutation.isPending}
                  >
                    {deleteDocumentMutation.isPending ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        Deleting...
                      </>
                    ) : (
                      <>
                        <Trash2 className="h-4 w-4 mr-2" />
                        Delete Document
                      </>
                    )}
                  </Button>
                )}
              </div>
              <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </ModernDashboardLayout>
  );
}

// Share Report Dialog Component
export function ShareReportDialog({
  documentId,
  reportId,
  reportUrl,
}: {
  documentId: number;
  reportId: number;
  reportUrl: string | null;
}) {
  const { user } = useAuth();
  const userId = user?.id;
  const { toast } = useToast();

  const [open, setOpen] = useState(false);
  const [selectedCoachId, setSelectedCoachId] = useState<number | null>(null);

  // Fetch coach-learner assignments for this learner
  const { data: assignmentsResponse, isLoading: loadingAssignments } =
    useQuery<{ success: boolean; data: CoachLearnerAssignment[] }>({
      queryKey: ["/api/coach-learner-assignments/my-coaches"],
      enabled: !!userId && open,
    });

  // Get the assignments data
  const assignments = assignmentsResponse?.success
    ? assignmentsResponse?.data
    : [];
  const coaches =
    (assignments?.length &&
      assignments?.map((assignment) => assignment.coach)) ||
    [];

  const shareFile = async () => {
    const response = await fetch(`/api/documents/share`, {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        learnerId: userId,
        coachId: selectedCoachId,
        documentId,
        reportId,
        reportUrl,
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error?.message || "Failed to share file");
    }

    return response.json();
  };

  const shareFileMutation = useMutation({
    mutationFn: () => shareFile(),
    onSuccess: () => {
      toast({
        title: "File Shared",
        description: "File has been shared with your coach",
      });
      setOpen(false);
    },
    onError: (error: any) => {
      toast({
        title: "Failed to share file",
        description: error?.message || "Failed to share file with your coach",
      });
    },
  });

  const onSubmit = async (coachId: number) => {
    setSelectedCoachId(coachId);
    await shareFileMutation.mutate();
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          data-testid={`button-share-${documentId}`}
        >
          <Share className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent>
        {loadingAssignments ? (
          <div className="flex justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Share with Coach</DialogTitle>
              <DialogDescription>
                Select a coach to share this report with.
              </DialogDescription>
            </DialogHeader>

            {coaches?.length ? (
              <div className="space-y-4">
                <Label htmlFor="coach-select">Coach</Label>
                <Select
                  onValueChange={(value) => setSelectedCoachId(Number(value))}
                >
                  <SelectTrigger id="coach-select">
                    <SelectValue placeholder="Select a coach" />
                  </SelectTrigger>
                  <SelectContent>
                    {coaches?.map((coach) => (
                      <SelectItem key={coach.id} value={coach.id.toString()}>
                        {coach.email}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : (
              <p className="text-muted-foreground">
                No coaches assigned to your account.
              </p>
            )}

            <DialogFooter className="mt-4">
              <Button
                type="submit"
                onClick={() => {
                  if (selectedCoachId !== null) {
                    onSubmit(selectedCoachId);
                  }
                }}
                disabled={
                  selectedCoachId === null || shareFileMutation.isPending
                }
              >
                {shareFileMutation.isPending ? <LoadingSpinner /> : null}
                Share
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

interface ExternalReportUploaderProps {
  assignmentId?: number | null;
  assessmentReports?: any[];
  refetchDocuments?: () => void;
  assessmentTitle?: string;
  // handleSaveInsights?: (data: any) => Promise<void>;
}

export function ExternalReportUploader({
  assignmentId,
  assessmentReports,
  refetchDocuments,
  assessmentTitle,
  // handleSaveInsights,
}: ExternalReportUploaderProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [currentDocumentId, setCurrentDocumentId] = useState<number | null>(
    null,
  );
  const [processingResults, setProcessingResults] = useState<any>(null);
  const [analysisResults, setAnalysisResults] = useState<any>(null);
  const { user } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [processingError, setProcessingError] = useState<string | null>(null);
  const [selectedDocumentInsights, setSelectedDocumentInsights] =
    useState<any>(null);
  const [selectedDocumentTitle, setSelectedDocumentTitle] =
    useState<string>("");
  const [selectedDocumentId, setSelectedDocumentId] = useState<number | null>(
    null,
  );
  const isCoach = user?.userType === "coach";
  const [searchParams] = useSearchParams();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFile(e.target.files[0]);
    }
  };

  // Parse URL query parameters for assessment info
  const getQueryParams = () => {
    const searchParams = new URLSearchParams(window.location.search);
    return {
      assessmentId: searchParams.get("assessmentId"),
      assessmentTitle: searchParams.get("assessmentTitle"),
      documentType: searchParams.get("documentType") || "assessment",
      source: searchParams.get("source") || "external",
    };
  };

  // Get query parameters
  const queryParams = getQueryParams();
  // Handle saving insights to document
  const handleSaveInsights = async (insights?: any, documentId) => {
    const insightsToSave = insights || analysisResults;

    if (!documentId || !insightsToSave) {
      console.error(
        "Cannot save insights: missing document ID or analysis results",
      );
      toast({
        title: "Cannot Save Insights",
        description:
          "Missing required data to save insights. Try reanalyzing the document.",
        variant: "destructive",
      });
      return;
    }

    // Format the insights for saving
    const ensureArray = (
      items: any[] | undefined,
      mapper: (item: any) => any,
    ): any[] => {
      if (!items) return [];
      if (!Array.isArray(items)) {
        if (typeof items === "object") {
          return Object.entries(items).map(([key, value]) =>
            mapper({ key, value }),
          );
        }
        return [];
      }
      return items.map(mapper);
    };

    const strengths = ensureArray(insightsToSave.strengths, (item) => {
      if (typeof item === "string") {
        return { competency: item, description: item };
      }
      return {
        competency:
          item.competency || item.name || item.key || "Unnamed Strength",
        description:
          item.description ||
          (typeof item.value === "string"
            ? item.value
            : JSON.stringify(item.value)) ||
          "No description provided",
      };
    });

    const developmentAreas = ensureArray(
      insightsToSave.developmentAreas,
      (item) => {
        if (typeof item === "string") {
          return { competency: item, description: item };
        }
        return {
          competency:
            item.competency ||
            item.name ||
            item.key ||
            "Unnamed Development Area",
          description:
            item.description ||
            (typeof item.value === "string"
              ? item.value
              : JSON.stringify(item.value)) ||
            "No description provided",
        };
      },
    );

    const recommendations = ensureArray(
      insightsToSave.recommendations,
      (item) => {
        if (typeof item === "string") {
          return { text: item };
        }
        return {
          text:
            item.text ||
            item.recommendation ||
            (typeof item.value === "string"
              ? item.value
              : JSON.stringify(item.value)) ||
            "No recommendation text",
        };
      },
    );

    const formattedInsights = {
      strengths,
      developmentAreas,
      summary: insightsToSave.summary || "Assessment analysis complete.",
      recommendations,
      blindSpots: insightsToSave.blindSpots || [],
      hiddenStrengths: insightsToSave.hiddenStrengths || [],
      processingMethod: "improved",
      extractionMethod: "openai",
      textLength: processingResults?.text?.length || 0,
      chunkCount: insightsToSave.chunkCount || 0,
    };

    try {
      const response = await fetch(
        `/api/documents/${documentId || currentDocumentId}/save-insights`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ insights: formattedInsights }),
        },
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to save assessment insights");
      }

      const result = await response.json();

      if (result.success) {
        // Reset forms to clear state
        resetForm();

        // Invalidate queries to refresh data
        queryClient.invalidateQueries({ queryKey: ["/api/documents"] });
      }
    } catch (error) {
      console.error("Error saving insights:", error);
      throw error;
    }
  };

  const handleProcessFile = async () => {
    if (!file) {
      setProcessingError("Please select a PDF file first");
      return;
    }

    setIsProcessing(true);
    setProcessingError(null);

    try {
      if (file.size === 0) throw new Error("The selected file is empty.");

      // Check existing unprocessed doc
      if (!currentDocumentId && assessmentReports) {
        const existingDoc = assessmentReports?.find(
          (doc) => doc.title === file.name && !doc.metadata?.assessmentInsights,
        );

        if (existingDoc) {
          setCurrentDocumentId(existingDoc.id);
          toast({
            title: "Using Existing Document",
            description:
              "This document was already uploaded. Proceeding with analysis.",
          });
          setIsProcessing(false);
          return;
        }
      }

      const formData = new FormData();
      formData.append("document", file);
      formData.append("title", file.name);
      formData.append("documentType", queryParams.documentType || "pdf");
      formData.append(
        "description",
        queryParams.description || "Uploaded report",
      );

      if (queryParams.courseId)
        formData.append("courseId", queryParams.courseId);
      if (assignmentId)
        formData.append("assessmentAssignmentId", assignmentId.toString());

      const metadata = {
        source: queryParams.source || "manual-upload",
        assessmentId:
          queryParams.assessmentId || assignmentId.toString() || null,
        assessmentTitle: queryParams.assessmentTitle || assessmentTitle || null,
      };
      formData.append("metadata", JSON.stringify(metadata));

      const response = await fetch("/api/documents/upload", {
        method: "POST",
        credentials: "include",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to upload document");
      }

      console.log("Document uploaded successfully:", data);
      setProcessingResults(data);
      setCurrentDocumentId(data.data?.id || data.data?.document?.id);

      toast({
        title: "Upload Complete",
        description: "Document uploaded successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/documents"] });

      // refetchDocuments && refetchDocuments();
      return data;
    } catch (err) {
      console.error("Error uploading file:", err);
      setProcessingError(
        err instanceof Error ? err.message : "Unknown error occurred",
      );
      toast({
        title: "Upload Failed",
        description:
          err instanceof Error ? err.message : "Unknown error occurred",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleAnalyzeFile = async () => {
    setIsAnalyzing(true);
    setProcessingError(null);
    if (!file && !currentDocumentId) {
      setProcessingError(
        "Please upload a PDF first or select an existing document to analyze",
      );
      return;
    }
    if (!file) {
      setProcessingError("Please select a PDF file first");
      return;
    }
    let processedFile = processingResults;
    if (!processedFile) {
      console.log("Processing file first...");
      processedFile = await handleProcessFile();
    }
    const docId = processedFile?.data?.id || processedFile?.data?.document?.id;

    const documentUrl = processedFile?.data?.url;
    console.log("documentUrl", documentUrl);
    try {
      const response = await fetch(
        "/api/debug-assessment-improved/analyze-by-url",
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            documentId: docId,
            documentUrl: documentUrl,
          }),
        },
      );

      const data = await response.json();
      if (!response.ok || data.success === false) {
        throw new Error(data.error || "Failed to analyze file");
      }

      const resultData = data.data || data;
      const formattedResults = {
        summary: resultData.summary || "No summary available",
        strengths: resultData.strengths || [],
        developmentAreas: resultData.developmentAreas || [],
        recommendations: resultData.recommendations || [],
      };

      setAnalysisResults(formattedResults);
      setSelectedDocumentInsights(formattedResults);
      setSelectedDocumentTitle(processedFile?.data?.title || "");
      if (docId) {
        await handleSaveInsights(formattedResults, docId);
      }

      toast({
        title: "Analysis Complete",
        description: "Your document has been analyzed successfully.",
      });
    } catch (err) {
      console.error("Error analyzing file:", err);
      setProcessingError(
        err instanceof Error ? err.message : "An unknown error occurred",
      );
      toast({
        title: "Analysis Failed",
        description:
          err instanceof Error ? err.message : "An unknown error occurred",
        variant: "destructive",
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const resetForm = () => {
    setFile(null);
    setProcessingResults(null);
    setAnalysisResults(null);
    setProcessingError(null);
    setCurrentDocumentId(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  if (isCoach) return null;

  console.log("currentDocumentId", currentDocumentId);
  return (
    <div>
      <Card className="border-dashed border-2 border-muted-foreground/25 bg-muted/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5" />
            Upload External Report
          </CardTitle>
          <CardDescription>
            Upload assessment reports from external sources for analysis and
            management
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <Input
              id="file"
              type="file"
              accept="application/pdf"
              ref={fileInputRef}
              onChange={handleFileChange}
              disabled={isProcessing || isAnalyzing}
              className="py-2"
              data-testid="input-upload-file"
            />

            {file && (
              <div className="flex items-center justify-between border rounded p-3 bg-gray-50">
                <div className="flex items-center">
                  <FileText className="h-5 w-5 mr-2 text-muted-foreground" />
                  <div>
                    <div className="font-medium">{file.name}</div>
                    <div className="text-sm text-muted-foreground">
                      {(file.size / 1024 / 1024).toFixed(2)} MB
                    </div>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={resetForm}
                  disabled={isProcessing || isAnalyzing}
                >
                  Remove
                </Button>
              </div>
            )}

            <div className="flex items-center gap-2">
              <Button
                onClick={handleProcessFile}
                disabled={!file || isProcessing}
                variant="outline"
                className="px-4"
              >
                {isProcessing && !isAnalyzing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  "Process PDF"
                )}
              </Button>

              <Button
                onClick={handleAnalyzeFile}
                disabled={!file || isAnalyzing}
                className="px-4 flex-1"
              >
                {isAnalyzing && (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                )}
                Analyze with AI
              </Button>

              <Button
                onClick={resetForm}
                disabled={!file || isProcessing || isAnalyzing}
                variant="ghost"
              >
                Reset
              </Button>
            </div>

            {processingError && (
              <div className="bg-destructive/10 text-destructive p-3 rounded-md border border-destructive/20">
                <div className="flex items-start">
                  <AlertCircle className="h-5 w-5 mr-2 mt-0.5 flex-shrink-0" />
                  <div>
                    <h4 className="font-semibold mb-1">Error</h4>
                    <p className="text-sm">{processingError}</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {selectedDocumentInsights && (
        <div className="space-y-6 my-4">
          {/* Summary */}
          <div className="space-y-2">
            <h3 className="text-lg font-semibold flex items-center">
              <InfoIcon className="h-5 w-5 mr-2 text-primary" />
              Summary
            </h3>
            <p className="text-sm">{selectedDocumentInsights.summary}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Strengths */}
            <div className="space-y-2">
              <h3 className="text-lg font-semibold flex items-center">
                <ThumbsUp className="h-5 w-5 mr-2 text-green-500" />
                Strengths
              </h3>
              <ul className="text-sm space-y-2 list-disc list-outside ml-5">
                {selectedDocumentInsights.strengths?.map(
                  (strength: string | CompetencyItem, index: number) => (
                    <li key={index} className="pb-1">
                      <span className="font-medium">
                        {typeof strength === "string"
                          ? strength
                          : strength.competency}
                      </span>
                      {typeof strength !== "string" && strength.description && (
                        <p className="text-muted-foreground mt-1">
                          {strength.description}
                        </p>
                      )}
                    </li>
                  ),
                )}
              </ul>
            </div>

            {/* Development Areas */}
            <div className="space-y-2">
              <h3 className="text-lg font-semibold flex items-center">
                <Target className="h-5 w-5 mr-2 text-blue-500" />
                Development Areas
              </h3>
              <ul className="text-sm space-y-2 list-disc list-outside ml-5">
                {selectedDocumentInsights.developmentAreas?.map(
                  (area: string | CompetencyItem, index: number) => (
                    <li key={index} className="pb-1">
                      <span className="font-medium">
                        {typeof area === "string" ? area : area.competency}
                      </span>
                      {typeof area !== "string" && area.description && (
                        <p className="text-muted-foreground mt-1">
                          {area.description}
                        </p>
                      )}
                    </li>
                  ),
                )}
              </ul>
            </div>
          </div>

          {/* Recommendations */}
          <div className="space-y-2">
            <h3 className="text-lg font-semibold flex items-center">
              <Lightbulb className="h-5 w-5 mr-2 text-amber-500" />
              Recommendations
            </h3>
            <ul className="text-sm space-y-2 list-disc list-outside ml-5">
              {selectedDocumentInsights.recommendations?.map(
                (rec: string | RecommendationItem, index: number) => (
                  <li key={index}>
                    {typeof rec === "string" ? rec : rec.text}
                  </li>
                ),
              )}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
