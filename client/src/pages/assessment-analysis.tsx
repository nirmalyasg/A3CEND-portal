import { useState, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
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
  Save,
  FileSearch,
  Info as InfoIcon,
  FileText,
  Download,
  ChevronDown,
  ChevronUp,
  Library as LibraryIcon,
  Maximize2,
  ExternalLink,
  Trash2,
  Share,
  Calendar,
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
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
  id: number;
  title: string;
  documentType: string;
  url: string;
  metadata?: {
    description?: string;
    fileSize?: number;
    mimeType?: string;
    uploadDate?: string;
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

export default function AssessmentAnalysisPage() {
  const { toast } = useToast();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);
  const descriptionInputRef = useRef<HTMLTextAreaElement>(null);
  const [activeTab, setActiveTab] = useState<string>("completed");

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

  // UI State for dialog and expanded sections
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedDocumentInsights, setSelectedDocumentInsights] =
    useState<any>(null);
  const [selectedDocumentTitle, setSelectedDocumentTitle] =
    useState<string>("");
  const [selectedDocumentId, setSelectedDocumentId] = useState<number | null>(
    null,
  );

  const [isExpanded, setIsExpanded] = useState<{ [key: string]: boolean }>({
    summary: true,
    strengths: true,
    developmentAreas: true,
    recommendations: true,
    blindSpots: false,
    hiddenStrengths: false,
  });
  const [share, setShare] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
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
  const assignmentId = searchParams.get("assignmentId")
    ? parseInt(searchParams.get("assignmentId"), 10)
    : undefined;

  console.log(assignmentId);

  // Query to fetch all documents
  const {
    data: documentsResponse,
    isLoading: isLoadingDocuments,
    refetch: refetchDocuments,
  } = useQuery<{ success: boolean; data: Document[] }>({
    queryKey: ["/api/documents"],
    staleTime: 0, // Ensure the data is always considered stale to force refetch
  });

  // Query to fetch completed assessments
  const {
    data: assessmentsResponse,
    isLoading: isLoadingAssessments,
    refetch: refetchAssessments,
  } = useQuery<{ success: boolean; data: any[] }>({
    queryKey: ["/api/assessments/user"],
    staleTime: 0,
  });

  // Extract the actual documents from the response
  const documents = documentsResponse?.success ? documentsResponse.data : [];

  // Extract completed assessments from the response
  const assessments = assessmentsResponse?.success ? assessmentsResponse.data : [];
  const completedAssessments = assessments.filter(assessment => assessment.status === "completed");

  // State to track new insights for highlighting
  const [newInsightId, setNewInsightId] = useState<number | null>(null);

  // Find assessments with insights for the insights tab, avoiding duplicates
  const assessmentsWithInsights = Array.isArray(documents)
    ? (() => {
        // First filter to just assessment documents with insights
        const allAssessments = documents.filter(
          (doc) =>
            doc.documentType === "assessment" &&
            !!doc.metadata?.assessmentInsights,
        );

        // Then remove duplicates by filename - keep only the most recent version
        const titleMap = new Map();

        // Sort by ID descending to get newest documents first (assuming higher IDs are newer)
        const sortedAssessments = [...allAssessments].sort(
          (a, b) => b.id - a.id,
        );

        // Keep only the first (most recent) document with each title
        sortedAssessments.forEach((doc) => {
          if (!titleMap.has(doc.title)) {
            titleMap.set(doc.title, doc);
          }
        });

        // Convert back to array
        return Array.from(titleMap.values());
      })()
    : [];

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

  // Handle saving insights to document
  const handleSaveInsights = () => {
    if (!currentDocumentId || !analysisResults) {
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

    // Log the analyzed data for debugging
    console.log(
      "Saving analysis results:",
      JSON.stringify(analysisResults).substring(0, 200) + "...",
    );

    // Make sure we have properly structured data for each array, ensuring they're in the expected format
    // This handles different possible response formats from OpenAI
    const ensureArray = (
      items: any[] | undefined,
      mapper: (item: any) => any,
    ): any[] => {
      if (!items) return [];
      if (!Array.isArray(items)) {
        // If it's an object, try to convert to array
        if (typeof items === "object") {
          return Object.entries(items).map(([key, value]) =>
            mapper({ key, value }),
          );
        }
        return [];
      }
      return items.map(mapper);
    };

    // Format the insights for saving with verification that each field is properly structured
    const strengths = ensureArray(analysisResults.strengths, (item) => {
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
      analysisResults.developmentAreas,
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
      analysisResults.recommendations,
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

    // Structured insights object for saving
    const insights = {
      strengths,
      developmentAreas,
      summary: analysisResults.summary || "Assessment analysis complete.",
      recommendations,
      blindSpots: analysisResults.blindSpots || [],
      hiddenStrengths: analysisResults.hiddenStrengths || [],
      processingMethod: "improved",
      extractionMethod: "openai",
      textLength: processingResults?.text?.length || 0,
      chunkCount: analysisResults.chunkCount || 0,
    };

    // Call the mutation to save insights
    saveInsightsMutation.mutate({
      documentId: currentDocumentId,
      insights,
    });
  };

  // Delete document mutation
  const deleteDocumentMutation = useMutation({
    mutationFn: async (documentId: number) => {
      const response = await fetch(`/api/documents/${documentId}`, {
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
      // Close the dialog
      setIsDialogOpen(false);

      // Reset selected document state
      setSelectedDocumentInsights(null);
      setSelectedDocumentTitle("");
      setSelectedDocumentId(null);

      // Invalidate queries to refresh data
      queryClient.invalidateQueries({ queryKey: ["/api/documents"] });

      // Show success toast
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

  // Save insights from assessment analysis
  const saveInsightsMutation = useMutation({
    mutationFn: async ({
      documentId,
      insights,
    }: {
      documentId: number;
      insights: any;
    }) => {
      const response = await fetch(
        `/api/documents/${documentId}/save-insights`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ insights }),
        },
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to save assessment insights");
      }

      return response.json();
    },
    onSuccess: (result) => {
      if (result.success) {
        // First reset forms to clear state
        resetForm();

        // Then invalidate queries to refresh data
        queryClient.invalidateQueries({ queryKey: ["/api/documents"] });

        // Show success toast
        toast({
          title: "Analysis Complete",
          description: "Analysis saved! Loading insights now...",
        });

        // Set the document ID for highlighting and navigate to insights tab
        setNewInsightId(currentDocumentId);
        setActiveTab("insights");

        // Clear highlight after delay
        setTimeout(() => {
          setNewInsightId(null);
        }, 3000);
      }
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to Save Insights",
        description: error.message,
        variant: "destructive",
      });
    },
  });
  // Analyze a document directly from the report library
  const handleAnalyzeDocument = async (documentId: number) => {
    // Set state to indicate analysis is in progress
    setIsAnalyzing(true);
    setProcessingError(null);
    setCurrentDocumentId(documentId);
    try {
      // Find the document in our local cache
      const document = documents?.find((doc) => doc.id === documentId);
      console.log({ documentId }, document);

      if (!document) {
        throw new Error(
          "Document not found in cache. Please refresh the page and try again.",
        );
      }

      // Notify user that analysis has started
      toast({
        title: "Analysis Started",
        description: `Analyzing document: ${document.title}`,
      });

      console.log("Starting analysis for document by ID:", documentId);

      // Instead of using the /api/documents/${documentId}/analyze endpoint which might
      // be returning HTML instead of JSON, we'll use the same endpoint as the Upload tab

      // First, we need to get the document URL to download it
      const documentUrl = document.url;
      console.log("Document URL:", documentUrl);

      // Use the debug-assessment-improved endpoint that we know works
      const formData = new FormData();

      // Add the documentId for reference
      formData.append("documentId", documentId.toString());
      formData.append("documentUrl", documentUrl);

      console.log("Using the improved analysis endpoint...");

      // Call the endpoint we know works in the Upload tab
      const response = await fetch(
        "/api/debug-assessment-improved/analyze-by-url",
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            documentId: documentId,
            documentUrl: documentUrl,
          }),
        },
      );

      console.log(
        "Server response status:",
        response.status,
        response.statusText,
      );

      // Check for HTTP errors first
      if (!response.ok) {
        // Try to parse error response
        let errorDetails = "";
        try {
          const errorJson = await response.json();
          errorDetails = errorJson.error || JSON.stringify(errorJson);
          console.error("Server error response:", errorJson);
        } catch (parseErr) {
          // If not JSON, get as text
          const errorText = await response.text();
          errorDetails = errorText.substring(0, 200); // Limit length
          console.error("Server error response (text):", errorText);
        }

        throw new Error(
          `Analysis failed with status ${response.status}: ${errorDetails}`,
        );
      }

      // Parse the JSON response
      let data;
      try {
        data = await response.json();
      } catch (error) {
        const jsonError = error as Error;
        throw new Error(
          `Failed to parse API response as JSON: ${jsonError.message}`,
        );
      }

      // Check for API-level errors
      if (data.success === false) {
        throw new Error(
          data.error || "Analysis failed without specific error message",
        );
      }

      // Store the analysis results with the same processing as in handleAnalyzeFile
      console.log("Analysis results from API:", data);

      // More detailed logging to understand exactly what we're receiving
      console.log("API Response Structure:", {
        success: data.success,
        hasDataProperty: !!data.data,
        topLevelKeys: Object.keys(data),
        dataKeys: data.data ? Object.keys(data.data) : "No data property",
        hasStrengthsInData: data.data?.strengths ? "Yes" : "No",
        hasStrengthsAtTop: data.strengths ? "Yes" : "No",
        hasSummaryInData: data.data?.summary ? "Yes" : "No",
        hasSummaryAtTop: data.summary ? "Yes" : "No",
      });

      // Check both possible data structures and determine which to use
      const resultData = data.data || data;

      console.log("Using this result data for display:", resultData);

      // If resultData doesn't have the expected properties, but they exist elsewhere in the structure,
      // create a properly formatted object
      let formattedResults = { ...resultData };

      // Check if we need to construct a proper result object
      if (!formattedResults.summary && !formattedResults.strengths) {
        console.log(
          "No summary or strengths found in expected locations, checking alternative locations",
        );

        // Try to build the object from various possible places
        formattedResults = {
          summary: data.summary || data.data?.summary || "No summary available",
          strengths: data.strengths || data.data?.strengths || [],
          developmentAreas:
            data.developmentAreas || data.data?.developmentAreas || [],
          recommendations:
            data.recommendations || data.data?.recommendations || [],
        };

        console.log("Constructed formatted results:", formattedResults);
      }

      // Set the analysis results
      setAnalysisResults(formattedResults);

      // Save the insights to the document
      await saveInsightsMutation.mutate({
        documentId: documentId,
        insights: formattedResults,
      });

      // Success notification
      toast({
        title: "Analysis Complete",
        description: "Document has been successfully analyzed.",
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

  // Handle file selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const selectedFile = e.target.files[0];
      setFile(selectedFile);
      setProcessingResults(null);
      setAnalysisResults(null);
      setProcessingError(null);

      // Check if this file has already been uploaded and analyzed
      if (Array.isArray(documents)) {
        const existingDoc = documents.find(
          (doc) =>
            doc.documentType === "assessment" &&
            doc.title === selectedFile.name &&
            doc.metadata?.assessmentInsights,
        );

        if (existingDoc) {
          toast({
            title: "Document Already Analyzed",
            description:
              "This document has already been analyzed. Viewing existing insights.",
          });

          // Navigate to the insights tab and highlight this document
          setNewInsightId(existingDoc.id);
          setActiveTab("insights");

          // Clear highlight after a delay
          setTimeout(() => {
            setNewInsightId(null);
          }, 3000);
        }
      }
    }
  };
  const shareFile = async (docId: number) => {
    const response = await fetch(`/api/documents/${docId}/share`, {
      method: "PATCH",
      credentials: "include",

      body: JSON.stringify({ isShared: true }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error?.message || "Failed to share file");
    }

    return response.json();
  };
  const shareFileMutation = useMutation({
    mutationFn: (docId: number) => shareFile(docId),
    onSuccess: () => {
      toast({
        title: "File Shared",
        description: "File has been shared with your coach",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to share file",
        description: error?.message || "Failed to share file with your coach",
      });
    },
  });

  const handleShareFile = (docId: number) => {
    shareFileMutation.mutate(docId);
  };
  // Process PDF file to extract text
  const handleProcessFile = async () => {
    if (!file) {
      setProcessingError("Please select a PDF file first");
      return;
    }

    setIsProcessing(true);
    setProcessingError(null);

    try {
      // First ensure the file is valid
      if (file.size === 0) {
        throw new Error(
          "The selected file is empty. Please choose a valid PDF file.",
        );
      }

      // Look for an existing, unanalyzed version of this file
      if (Array.isArray(documents) && !currentDocumentId) {
        const existingDoc = documents.find(
          (doc) =>
            doc.documentType === "assessment" &&
            doc.title === file.name &&
            !doc.metadata?.assessmentInsights,
        );

        if (existingDoc) {
          // Use the existing document instead of uploading again
          setCurrentDocumentId(existingDoc.id);

          toast({
            title: "Using Existing Document",
            description:
              "This document was previously uploaded and will now be analyzed.",
          });
        }
      }

      // Step 1: Upload the file as a document if we don't have a document ID yet
      if (!currentDocumentId) {
        const uploadFormData = new FormData();
        uploadFormData.append("document", file);
        uploadFormData.append("title", file.name || "Assessment Report");
        uploadFormData.append("documentType", "assessment");
        uploadFormData.append("description", "Uploaded for analysis");
        if (share) {
          uploadFormData.append("isShared", true);
          if (assignmentId) {
            uploadFormData.append("assessmentAssignmentId", assignmentId);
          }
        }

        const uploadResponse = await fetch("/api/documents/upload", {
          method: "POST",
          credentials: "include",
          body: uploadFormData,
        });

        if (!uploadResponse.ok) {
          throw new Error(
            `Failed to upload document: ${uploadResponse.status} ${uploadResponse.statusText}`,
          );
        }

        const uploadData = await uploadResponse.json();

        if (!uploadData.success || !uploadData.data?.id) {
          throw new Error("Failed to get uploaded document ID");
        }

        // Store the document ID for later use
        const documentId = uploadData.data.id;
        setCurrentDocumentId(documentId);

        toast({
          title: "Document Uploaded",
          description:
            "Your assessment document was uploaded successfully and is ready for analysis.",
        });
      }

      // Create form data with the file
      const formData = new FormData();
      // Make sure we're using the correct field name and including the filename
      // IMPORTANT: Must match the field name expected by the server (pdfFile)
      formData.append("pdfFile", file, file.name);

      console.log("Sending file to server for processing:", {
        name: file.name,
        size: file.size,
        type: file.type,
      });

      // Use the improved debug assessment route
      const response = await fetch(
        "/api/debug-assessment-improved/test-pdf-processing",
        {
          method: "POST",
          body: formData,
          credentials: "include",
          // Do not set Content-Type, let the browser set it with boundary
        },
      );

      if (!response.ok) {
        const errorText = await response.text();
        console.error("PDF processing error response:", errorText);
        throw new Error(
          `Processing failed with status ${response.status}: ${response.statusText}`,
        );
      }

      // Parse JSON response
      const data = await response.json();

      // Check if S3 upload failed but text processing succeeded
      if (data.success && data.uploadResult && data.uploadResult.error) {
        console.warn(
          "PDF text was processed but S3 upload failed:",
          data.uploadResult.error,
        );

        toast({
          title: "Warning: S3 Upload Failed",
          description:
            "PDF text was successfully extracted, but cloud storage upload failed. You can still analyze this document.",
          variant: "destructive",
        });
      }

      setProcessingResults(data);
      toast({
        title: "Processing Complete",
        description:
          "Your assessment document has been processed. You can now analyze it for insights.",
      });
    } catch (err) {
      console.error("Error processing file:", err);
      setProcessingError(
        err instanceof Error ? err.message : "An unknown error occurred",
      );

      toast({
        title: "Processing Failed",
        description:
          err instanceof Error ? err.message : "An unknown error occurred",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  // Analyze the file to get insights
  const handleAnalyzeFile = async () => {
    if (!file) {
      setProcessingError("Please select a PDF file first");
      return;
    }

    setIsAnalyzing(true);
    setProcessingError(null);

    try {
      // Look for an existing, unanalyzed version of this file
      if (Array.isArray(documents) && !currentDocumentId) {
        const existingDoc = documents.find(
          (doc) =>
            doc.documentType === "assessment" &&
            doc.title === file.name &&
            !doc.metadata?.assessmentInsights,
        );

        if (existingDoc) {
          // Use the existing document instead of uploading again
          setCurrentDocumentId(existingDoc.id);

          toast({
            title: "Using Existing Document",
            description:
              "This document was previously uploaded and will now be analyzed.",
          });
        }
      }

      // Step 1: Upload the file as a document if we don't have a document ID yet
      if (!currentDocumentId) {
        const uploadFormData = new FormData();
        uploadFormData.append("document", file);
        uploadFormData.append("title", file.name || "Assessment Report");
        uploadFormData.append("documentType", "assessment");
        uploadFormData.append("description", "Uploaded for analysis");
        if (share) {
          uploadFormData.append("isShared", true);
        }
        const uploadResponse = await fetch("/api/documents/upload", {
          method: "POST",
          credentials: "include",
          body: uploadFormData,
        });

        if (!uploadResponse.ok) {
          const errorText = await uploadResponse.text();
          throw new Error(
            `Failed to upload document: ${uploadResponse.status} ${uploadResponse.statusText}`,
          );
        }

        const uploadData = await uploadResponse.json();

        if (!uploadData.success || !uploadData.data?.id) {
          throw new Error("Failed to get uploaded document ID");
        }

        // Store the document ID for later use
        const documentId = uploadData.data.id;
        setCurrentDocumentId(documentId);

        toast({
          title: "Document Uploaded",
          description:
            "Your assessment document was uploaded successfully and is ready for analysis.",
        });
      }

      // Step 2: Analyze the file using our improved debug endpoint
      const formData = new FormData();
      // Make sure we're using the correct field name and including the filename
      // IMPORTANT: Must match the field name expected by the server (pdfFile)
      formData.append("pdfFile", file, file.name);

      console.log("Sending file to server:", {
        name: file.name,
        size: file.size,
        type: file.type,
      });

      // Display the form data to debug (avoiding FormData.entries() which can cause TS issues)
      console.log("FormData contents:");
      console.log(
        "pdfFile:",
        file
          ? {
              name: file.name,
              size: file.size,
              type: file.type,
            }
          : "No file available",
      );

      console.log("Sending file analysis request...");

      const response = await fetch(
        "/api/debug-assessment-improved/test-pdf-analysis",
        {
          method: "POST",
          body: formData,
          credentials: "include",
          // Do not set Content-Type, let the browser set it with boundary
        },
      );

      console.log(
        "Server response status:",
        response.status,
        response.statusText,
      );

      // Check for HTTP errors first
      if (!response.ok) {
        // Try to parse error response as JSON for more detailed error info
        let errorDetails = "";
        try {
          const errorJson = await response.json();
          errorDetails = errorJson.error || JSON.stringify(errorJson);
          console.error("Server error response:", errorJson);
        } catch (parseErr) {
          // If not JSON, get as text
          const errorText = await response.text();
          errorDetails = errorText.substring(0, 200); // Limit length
          console.error("Server error response (text):", errorText);
        }

        throw new Error(
          `Analysis failed with status ${response.status}: ${errorDetails}`,
        );
      }

      // Parse the JSON response
      let data;
      try {
        data = await response.json();
      } catch (error) {
        const jsonError = error as Error;
        throw new Error(
          `Failed to parse API response as JSON: ${jsonError.message}`,
        );
      }

      // Check for API-level errors
      if (data.success === false) {
        throw new Error(
          data.error || "Analysis failed without specific error message",
        );
      }

      // Store the analysis results
      console.log("Analysis results from API:", data);

      // More detailed logging to understand exactly what we're receiving
      console.log("API Response Structure:", {
        success: data.success,
        hasDataProperty: !!data.data,
        topLevelKeys: Object.keys(data),
        dataKeys: data.data ? Object.keys(data.data) : "No data property",
        hasStrengthsInData: data.data?.strengths ? "Yes" : "No",
        hasStrengthsAtTop: data.strengths ? "Yes" : "No",
        hasSummaryInData: data.data?.summary ? "Yes" : "No",
        hasSummaryAtTop: data.summary ? "Yes" : "No",
      });

      // Check both possible data structures and determine which to use
      const resultData = data.data || data;

      console.log("Using this result data for display:", resultData);

      // If resultData doesn't have the expected properties, but they exist elsewhere in the structure,
      // create a properly formatted object
      let formattedResults = { ...resultData };

      // Check if we need to construct a proper result object
      if (!formattedResults.summary && !formattedResults.strengths) {
        console.log(
          "No summary or strengths found in expected locations, checking alternative locations",
        );

        // Try to build the object from various possible places
        formattedResults = {
          summary: data.summary || data.data?.summary || "No summary available",
          strengths: data.strengths || data.data?.strengths || [],
          developmentAreas:
            data.developmentAreas || data.data?.developmentAreas || [],
          recommendations:
            data.recommendations || data.data?.recommendations || [],
        };

        console.log("Constructed formatted results:", formattedResults);
      }

      // Set the analysis results with our properly structured data
      setAnalysisResults(formattedResults);

      toast({
        title: "Analysis Complete",
        description:
          "Your assessment document has been successfully analyzed. Review the results and save them to continue.",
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

  // View document insights handler - now directly opens the insights dialog
  const viewDocumentInsights = (docId: number) => {
    console.log(`Viewing insights for document ID: ${docId}`);

    // Find the document and display additional information
    if (Array.isArray(documents)) {
      // Use a different variable name to avoid confusion with the DOM document object
      const foundDoc = documents.find((doc) => doc.id === docId);
      if (foundDoc) {
        console.log("Viewing insights for document:", foundDoc.title);

        // Log the insights for debugging
        console.log(
          "Document insights:",
          foundDoc.metadata?.assessmentInsights,
        );

        // Store document insights for the dialog
        if (foundDoc.metadata?.assessmentInsights) {
          setSelectedDocumentInsights(foundDoc.metadata.assessmentInsights);
          setSelectedDocumentTitle(foundDoc.title);
          setSelectedDocumentId(docId);
          setIsDialogOpen(true);
        } else {
          // Show a toast notification if there are no insights
          toast({
            title: "No Insights Available",
            description:
              "This document doesn't have any analysis insights yet.",
            variant: "destructive",
          });
        }
      } else {
        console.warn(`Document with ID ${docId} not found`);

        // Show a toast notification
        toast({
          title: "Document Not Found",
          description: "The requested document could not be found.",
          variant: "destructive",
        });
      }
    }
  };

  // For backward compatibility, keep the openInsightsDialog function
  const openInsightsDialog = (docId: number) => {
    viewDocumentInsights(docId);
  };

  // Show loading state while documents are loading
  if (isLoadingDocuments) {
    return (
      <ModernDashboardLayout initialActiveSection="development">
        <div className="flex justify-center items-center h-96">
          <div className="flex flex-col items-center">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="mt-4 text-muted-foreground">Loading documents...</p>
          </div>
        </div>
      </ModernDashboardLayout>
    );
  }

  return (
    <ModernDashboardLayout  >
      <div className="flex flex-col gap-6 p-4 md:p-8">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-bold tracking-tight">
            Assessment Analysis
          </h1>
          <p className="text-muted-foreground">
            Upload and analyze assessment reports to gain insights about
            strengths and development areas
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-[3fr_1fr]">
          <Tabs
            value={activeTab}
            onValueChange={setActiveTab}
            className="w-full"
          >
            <TabsList className="grid grid-cols-4 w-full max-w-2xl mb-4">
              <TabsTrigger value="completed">Completed Assessments</TabsTrigger>
              <TabsTrigger value="upload">Upload & Analyze</TabsTrigger>
              <TabsTrigger
                value="insights"
                disabled={
                  Array.isArray(documents) &&
                  assessmentsWithInsights.length === 0
                }
              >
                Document Insights
              </TabsTrigger>
              <TabsTrigger value="library">Report Library</TabsTrigger>
            </TabsList>

            <TabsContent value="completed" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Your Completed Assessments</CardTitle>
                  <CardDescription>
                    View and access reports from your completed assessments
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {isLoadingAssessments ? (
                    <div className="space-y-4">
                      {[1, 2, 3].map((i) => (
                        <Card key={i} className="animate-pulse">
                          <CardContent className="pt-6">
                            <div className="space-y-2">
                              <div className="h-4 bg-gray-300 rounded w-3/4"></div>
                              <div className="h-3 bg-gray-300 rounded w-1/2"></div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  ) : completedAssessments.length === 0 ? (
                    <div className="text-center py-8">
                      <CheckCircle className="h-12 w-12 mx-auto text-muted-foreground opacity-25 mb-4" />
                      <h3 className="font-medium text-lg mb-2">
                        No Completed Assessments
                      </h3>
                      <p className="text-muted-foreground mb-4">
                        Complete an assessment to see your results and reports here.
                      </p>
                      <Button onClick={() => window.open('/assessments', '_blank')}>
                        Take an Assessment
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {completedAssessments.map((assessment) => (
                        <Card key={assessment.id} className="hover:shadow-md transition-shadow">
                          <CardContent className="pt-6">
                            <div className="flex justify-between items-start">
                              <div className="flex-1">
                                <h3 className="font-semibold text-lg mb-2">
                                  {assessment.title}
                                </h3>
                                <div className="space-y-1 text-sm text-muted-foreground">
                                  <div className="flex items-center gap-2">
                                    <CheckCircle className="h-4 w-4 text-green-600" />
                                    <span>Status: Completed</span>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <Award className="h-4 w-4" />
                                    <span>Type: {assessment.type || 'Assessment'}</span>
                                  </div>
                                  {assessment.completedAt && (
                                    <div className="flex items-center gap-2">
                                      <Calendar className="h-4 w-4" />
                                      <span>
                                        Completed: {new Date(assessment.completedAt).toLocaleDateString()}
                                      </span>
                                    </div>
                                  )}
                                  {assessment.description && (
                                    <p className="mt-2 text-sm">{assessment.description}</p>
                                  )}
                                </div>
                              </div>
                              <div className="flex gap-2 ml-4">
                                {assessment.report_url && assessment.report_type === 's3' ? (
                                  <Button
                                    onClick={() => window.open(assessment.report_url, '_blank')}
                                    size="sm"
                                    className="flex items-center gap-2"
                                  >
                                    <FileText className="h-4 w-4" />
                                    View Report
                                  </Button>
                                ) : assessment.report_url && assessment.report_type === 'inline' ? (
                                  <Button
                                    onClick={() => window.open(assessment.report_url, '_blank')}
                                    size="sm"
                                    className="flex items-center gap-2"
                                  >
                                    <FileSearch className="h-4 w-4" />
                                    View Results
                                  </Button>
                                ) : assessment.status === 'completed' ? (
                                  <Button
                                    onClick={() => {
                                      // Generate real-time report for completed assessments
                                      window.open(`/reports/inline-view/${assessment.assignment_id}`, '_blank');
                                    }}
                                    size="sm"
                                    variant="outline"
                                    className="flex items-center gap-2"
                                  >
                                    <FileSearch className="h-4 w-4" />
                                    Generate Report
                                  </Button>
                                ) : (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    disabled
                                    className="flex items-center gap-2"
                                  >
                                    <AlertCircle className="h-4 w-4" />
                                    Assessment Pending
                                  </Button>
                                )}
                                <Button
                                  onClick={() => {
                                    // Navigate to retake assessment using assessment_id
                                    window.open(`/assessments/${assessment.assessment_id || assessment.id}`, '_blank');
                                  }}
                                  size="sm"
                                  variant="outline"
                                  className="flex items-center gap-2"
                                >
                                  <Target className="h-4 w-4" />
                                  Retake
                                </Button>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="upload" className="space-y-6">
              <Card className="bg-blue-50/50 border-blue-100">
                <CardContent className="pt-6">
                  <div className="flex items-start gap-4">
                    <div className="p-2 bg-blue-100 rounded-full">
                      <FileSearch className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                      <h3 className="font-medium text-lg text-blue-800">
                        Smart Assessment Analysis
                      </h3>
                      <p className="text-sm text-blue-700 mt-1">
                        Upload your assessment report to generate insights about
                        your strengths and development areas.
                      </p>
                      <p className="text-xs text-blue-600 mt-2">
                        ℹ️ For best results, upload a PDF assessment report from
                        a professional assessment provider.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Upload Assessment PDF</CardTitle>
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
                        >
                          Remove
                        </Button>
                      </div>
                    )}

                    <div className="flex items-center  gap-2">
                      {/* <div className="flex items-start gap-3">
                        <Checkbox
                          value={share}
                          id="share"
                          disabled={!file || isProcessing}
                          onCheckedChange={(checked) => setShare(checked)}
                        />
                        <Label htmlFor="share">Share with Coach</Label>
                      </div> */}
                      <Button
                        onClick={handleProcessFile}
                        disabled={!file || isProcessing}
                        variant="outline"
                        className="px-4"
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

              {/* Analysis Results */}
              {console.log("Current analysis results state:", {
                analysisResults,
                isAnalysisResultsSet: !!analysisResults,
                hasSummary: !!analysisResults?.summary,
                hasStrengths: !!analysisResults?.strengths,
                hasDevelopmentAreas: !!analysisResults?.developmentAreas,
              })}
              {/* Display debug info about the analysis results */}
              <div className="mb-4 p-4 border border-yellow-200 bg-yellow-50 rounded-md text-xs font-mono">
                <p className="font-semibold mb-1">Debug Info:</p>
                <p>
                  Analysis Results Available: {analysisResults ? "Yes" : "No"}
                </p>
                {analysisResults && (
                  <>
                    <p>Has Summary: {analysisResults.summary ? "Yes" : "No"}</p>
                    <p>
                      Has Strengths:{" "}
                      {Array.isArray(analysisResults.strengths)
                        ? `Yes (${analysisResults.strengths.length})`
                        : "No"}
                    </p>
                    <p>
                      Has Development Areas:{" "}
                      {Array.isArray(analysisResults.developmentAreas)
                        ? `Yes (${analysisResults.developmentAreas.length})`
                        : "No"}
                    </p>
                    <p>
                      Has Recommendations:{" "}
                      {Array.isArray(analysisResults.recommendations)
                        ? `Yes (${analysisResults.recommendations.length})`
                        : "No"}
                    </p>
                  </>
                )}
              </div>

              {analysisResults && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center">
                      <Lightbulb className="h-5 w-5 mr-2" />
                      Analysis Results
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {/* Summary Section */}
                      <Collapsible
                        open={isExpanded.summary}
                        onOpenChange={(open) =>
                          setIsExpanded({ ...isExpanded, summary: open })
                        }
                        className="border rounded-lg"
                      >
                        <CollapsibleTrigger className="flex w-full justify-between items-center p-4">
                          <div className="flex items-center">
                            <InfoIcon className="h-5 w-5 mr-2 text-primary" />
                            <h3 className="font-semibold">Summary</h3>
                          </div>
                          {isExpanded.summary ? (
                            <ChevronUp className="h-4 w-4" />
                          ) : (
                            <ChevronDown className="h-4 w-4" />
                          )}
                        </CollapsibleTrigger>
                        <CollapsibleContent className="px-4 pb-4">
                          <div className="text-sm space-y-2">
                            {analysisResults.summary}
                          </div>
                        </CollapsibleContent>
                      </Collapsible>

                      {/* Strengths Section */}
                      <Collapsible
                        open={isExpanded.strengths}
                        onOpenChange={(open) =>
                          setIsExpanded({ ...isExpanded, strengths: open })
                        }
                        className="border rounded-lg"
                      >
                        <CollapsibleTrigger className="flex w-full justify-between items-center p-4">
                          <div className="flex items-center">
                            <ThumbsUp className="h-5 w-5 mr-2 text-green-500" />
                            <h3 className="font-semibold">Strengths</h3>
                          </div>
                          {isExpanded.strengths ? (
                            <ChevronUp className="h-4 w-4" />
                          ) : (
                            <ChevronDown className="h-4 w-4" />
                          )}
                        </CollapsibleTrigger>
                        <CollapsibleContent className="px-4 pb-4">
                          <div className="text-sm space-y-2">
                            <ul className="list-disc list-outside ml-5 space-y-2">
                              {analysisResults.strengths?.map(
                                (
                                  strength: string | CompetencyItem,
                                  index: number,
                                ) => (
                                  <li key={index}>
                                    {typeof strength === "string"
                                      ? strength
                                      : strength.competency}
                                    {typeof strength !== "string" &&
                                      strength.description && (
                                        <div className="ml-1 text-muted-foreground">
                                          {strength.description}
                                        </div>
                                      )}
                                  </li>
                                ),
                              )}
                            </ul>
                          </div>
                        </CollapsibleContent>
                      </Collapsible>

                      {/* Development Areas Section */}
                      <Collapsible
                        open={isExpanded.developmentAreas}
                        onOpenChange={(open) =>
                          setIsExpanded({
                            ...isExpanded,
                            developmentAreas: open,
                          })
                        }
                        className="border rounded-lg"
                      >
                        <CollapsibleTrigger className="flex w-full justify-between items-center p-4">
                          <div className="flex items-center">
                            <Target className="h-5 w-5 mr-2 text-blue-500" />
                            <h3 className="font-semibold">Development Areas</h3>
                          </div>
                          {isExpanded.developmentAreas ? (
                            <ChevronUp className="h-4 w-4" />
                          ) : (
                            <ChevronDown className="h-4 w-4" />
                          )}
                        </CollapsibleTrigger>
                        <CollapsibleContent className="px-4 pb-4">
                          <div className="text-sm space-y-2">
                            <ul className="list-disc list-outside ml-5 space-y-2">
                              {analysisResults.developmentAreas?.map(
                                (
                                  area: string | CompetencyItem,
                                  index: number,
                                ) => (
                                  <li key={index}>
                                    {typeof area === "string"
                                      ? area
                                      : area.competency}
                                    {typeof area !== "string" &&
                                      area.description && (
                                        <div className="ml-1 text-muted-foreground">
                                          {area.description}
                                        </div>
                                      )}
                                  </li>
                                ),
                              )}
                            </ul>
                          </div>
                        </CollapsibleContent>
                      </Collapsible>

                      {/* Recommendations Section */}
                      <Collapsible
                        open={isExpanded.recommendations}
                        onOpenChange={(open) =>
                          setIsExpanded({
                            ...isExpanded,
                            recommendations: open,
                          })
                        }
                        className="border rounded-lg"
                      >
                        <CollapsibleTrigger className="flex w-full justify-between items-center p-4">
                          <div className="flex items-center">
                            <Lightbulb className="h-5 w-5 mr-2 text-amber-500" />
                            <h3 className="font-semibold">Recommendations</h3>
                          </div>
                          {isExpanded.recommendations ? (
                            <ChevronUp className="h-4 w-4" />
                          ) : (
                            <ChevronDown className="h-4 w-4" />
                          )}
                        </CollapsibleTrigger>
                        <CollapsibleContent className="px-4 pb-4">
                          <div className="text-sm space-y-2">
                            <ul className="list-disc list-outside ml-5 space-y-2">
                              {analysisResults.recommendations?.map(
                                (
                                  rec: string | RecommendationItem,
                                  index: number,
                                ) => (
                                  <li key={index}>
                                    {typeof rec === "string" ? rec : rec.text}
                                  </li>
                                ),
                              )}
                            </ul>
                          </div>
                        </CollapsibleContent>
                      </Collapsible>

                      {/* Save Results Button */}
                      <div className="flex justify-between">
                        <Button
                          onClick={handleSaveInsights}
                          disabled={
                            !currentDocumentId || saveInsightsMutation.isPending
                          }
                        >
                          {saveInsightsMutation.isPending ? (
                            <>
                              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                              Saving...
                            </>
                          ) : (
                            <>
                              <Save className="mr-2 h-4 w-4" />
                              Save Insights
                            </>
                          )}
                        </Button>

                        <Button
                          variant="outline"
                          onClick={() => setAnalysisResults(null)}
                        >
                          Clear Results
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="insights" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Assessment Insights</CardTitle>
                  <CardDescription>
                    Review insights from your uploaded assessment reports
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {assessmentsWithInsights.length === 0 ? (
                    <div className="text-center py-8">
                      <LibraryIcon className="h-12 w-12 mx-auto text-muted-foreground opacity-25 mb-4" />
                      <h3 className="font-medium text-lg mb-2">
                        No Assessment Insights
                      </h3>
                      <p className="text-muted-foreground mb-4">
                        You haven't analyzed any assessment reports yet.
                      </p>
                      <Button onClick={() => setActiveTab("upload")}>
                        Upload an Assessment
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {assessmentsWithInsights.map((doc) => (
                        <Card
                          key={doc.id}
                          id={`insight-doc-${doc.id}`}
                          className={`border ${newInsightId === doc.id ? "border-primary bg-primary/5 shadow-md" : ""}`}
                        >
                          <CardHeader className="pb-2">
                            <CardTitle className="text-lg">
                              {doc.title}
                            </CardTitle>
                            <CardDescription>
                              {new Date(
                                doc.metadata?.uploadDate || "",
                              ).toLocaleDateString()}
                            </CardDescription>
                          </CardHeader>
                          <CardContent>
                            <div className="space-y-3">
                              <div>
                                <h4 className="font-semibold text-sm mb-1">
                                  Summary
                                </h4>
                                <p className="text-sm text-muted-foreground">
                                  {doc.metadata?.assessmentInsights?.summary?.substring(
                                    0,
                                    150,
                                  )}
                                  ...
                                </p>
                              </div>

                              <div className="grid grid-cols-2 gap-3">
                                <div>
                                  <h4 className="font-semibold text-sm mb-1 flex items-center">
                                    <ThumbsUp className="h-4 w-4 mr-1 text-green-500" />
                                    Strengths
                                  </h4>
                                  <ul className="text-xs text-muted-foreground ml-5 list-disc">
                                    {doc.metadata?.assessmentInsights?.strengths
                                      ?.slice(0, 3)
                                      .map(
                                        (
                                          strength: string | CompetencyItem,
                                          i: number,
                                        ) => (
                                          <li key={i}>
                                            {typeof strength === "string"
                                              ? strength
                                              : strength.competency}
                                          </li>
                                        ),
                                      )}
                                  </ul>
                                </div>

                                <div>
                                  <h4 className="font-semibold text-sm mb-1 flex items-center">
                                    <Target className="h-4 w-4 mr-1 text-blue-500" />
                                    Development Areas
                                  </h4>
                                  <ul className="text-xs text-muted-foreground ml-5 list-disc">
                                    {doc.metadata?.assessmentInsights?.developmentAreas
                                      ?.slice(0, 3)
                                      .map(
                                        (
                                          area: string | CompetencyItem,
                                          i: number,
                                        ) => (
                                          <li key={i}>
                                            {typeof area === "string"
                                              ? area
                                              : area.competency}
                                          </li>
                                        ),
                                      )}
                                  </ul>
                                </div>
                              </div>

                              <div className="flex justify-between pt-2">
                                <div className="flex gap-2">
                                  <Button
                                    variant="secondary"
                                    size="sm"
                                    onClick={() => openInsightsDialog(doc.id)}
                                  >
                                    <Maximize2 className="h-4 w-4 mr-1" />
                                    View Full Analysis
                                  </Button>

                                  <Button
                                    variant="destructive"
                                    size="sm"
                                    onClick={() => {
                                      if (
                                        window.confirm(
                                          "Are you sure you want to delete this document and all its insights? This action cannot be undone.",
                                        )
                                      ) {
                                        deleteDocumentMutation.mutate(doc.id);
                                      }
                                    }}
                                    disabled={deleteDocumentMutation.isPending}
                                  >
                                    {deleteDocumentMutation.isPending ? (
                                      <Loader2 className="h-4 w-4 animate-spin" />
                                    ) : (
                                      <Trash2 className="h-4 w-4" />
                                    )}
                                  </Button>
                                </div>

                                <a
                                  href={doc.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                >
                                  <Button variant="ghost" size="sm">
                                    <Download className="h-4 w-4 mr-1" />
                                    Download
                                  </Button>
                                </a>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="library" className="space-y-4">
              <AssessmentReportLibrary
                documents={documents}
                setActiveTab={setActiveTab}
                handleAnalyzeDocument={handleAnalyzeDocument}
                handleShareFile={handleShareFile}
                deleteDocumentMutation={deleteDocumentMutation}
                shareFileMutation={shareFileMutation}
              />
            </TabsContent>
          </Tabs>

          {/* Right sidebar for insights overview */}
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Report Summary</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {Array.isArray(documents) && (
                    <>
                      <div className="flex items-center justify-between">
                        <div className="text-sm text-muted-foreground">
                          Total Reports
                        </div>
                        <div className="font-medium">
                          {
                            documents.filter(
                              (d) => d.documentType === "assessment",
                            ).length
                          }
                        </div>
                      </div>

                      <div className="flex items-center justify-between">
                        <div className="text-sm text-muted-foreground">
                          Analyzed
                        </div>
                        <div className="font-medium">
                          {assessmentsWithInsights.length}
                        </div>
                      </div>

                      <div className="flex items-center justify-between">
                        <div className="text-sm text-muted-foreground">
                          Pending Analysis
                        </div>
                        <div className="font-medium">
                          {documents.filter(
                            (d) => d.documentType === "assessment",
                          ).length - assessmentsWithInsights.length}
                        </div>
                      </div>

                      <Button
                        variant="outline"
                        className="w-full"
                        onClick={() => setActiveTab("upload")}
                      >
                        Upload New Report
                      </Button>
                    </>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Quick insights card */}
            {assessmentsWithInsights.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Top Strengths</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {assessmentsWithInsights.slice(0, 1).map((doc) => (
                      <div key={doc.id} className="space-y-2">
                        <ul className="text-sm ml-5 list-disc">
                          {doc.metadata?.assessmentInsights?.strengths
                            ?.slice(0, 5)
                            .map(
                              (
                                strength: string | CompetencyItem,
                                i: number,
                              ) => (
                                <li key={i}>
                                  {typeof strength === "string"
                                    ? strength
                                    : strength.competency}
                                </li>
                              ),
                            )}
                        </ul>

                        <Button
                          variant="link"
                          className="px-0 h-auto"
                          onClick={() => openInsightsDialog(doc.id)}
                        >
                          <Maximize2 className="h-3 w-3 mr-1" />
                          View Full Analysis
                        </Button>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>

      {/* Dialog for displaying full insights */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center">
              <FileSearch className="h-5 w-5 mr-2 text-primary" />
              Assessment Insights: {selectedDocumentTitle}
            </DialogTitle>
            <DialogDescription>
              Detailed analysis of your assessment report
            </DialogDescription>
          </DialogHeader>

          {selectedDocumentInsights && (
            <div className="space-y-6 my-4">
              {/* Summary Section */}
              <div className="space-y-2">
                <h3 className="text-lg font-semibold flex items-center">
                  <InfoIcon className="h-5 w-5 mr-2 text-primary" />
                  Summary
                </h3>
                <p className="text-sm">{selectedDocumentInsights.summary}</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Strengths Section */}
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

                {/* Development Areas Section */}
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

              {/* Recommendations Section */}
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

              {/* Additional Insights if available */}
              {selectedDocumentInsights.blindSpots &&
                selectedDocumentInsights.blindSpots.length > 0 && (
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

              {selectedDocumentInsights.hiddenStrengths &&
                selectedDocumentInsights.hiddenStrengths.length > 0 && (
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
              {selectedDocumentId && (
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => {
                    if (
                      window.confirm(
                        "Are you sure you want to delete this document and all its insights? This action cannot be undone.",
                      )
                    ) {
                      deleteDocumentMutation.mutate(selectedDocumentId);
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
    </ModernDashboardLayout>
  );
}

export function AssessmentReportLibrary({
  documents,
  setActiveTab,
  handleAnalyzeDocument,
  handleShareFile,
  deleteDocumentMutation,
  shareFileMutation,
}: {
  documents: any[];
  setActiveTab?: (tab: string) => void;
  handleAnalyzeDocument?: (id: number) => void;
  handleShareFile?: (id: number) => void;
  deleteDocumentMutation?: any;
  shareFileMutation?: any;
}) {
  const { user } = useAuth();

  const isCoach = user?.userType === "coach";

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedDocumentId, setSelectedDocumentId] = useState<number | null>(
    null,
  );
  const [selectedDocumentTitle, setSelectedDocumentTitle] =
    useState<string>("");
  const [selectedDocumentInsights, setSelectedDocumentInsights] = useState<
    any | null
  >(null);

  // View document insights handler - now directly opens the insights dialog
  const viewDocumentInsights = (docId: number) => {
    console.log(`Viewing insights for document ID: ${docId}`);

    if (Array.isArray(documents)) {
      const foundDoc = documents.find((doc) => doc.id === docId);
      if (foundDoc) {
        console.log("Viewing insights for document:", foundDoc.title);
        console.log(
          "Document insights:",
          foundDoc.metadata?.assessmentInsights,
        );

        if (foundDoc.metadata?.assessmentInsights) {
          setSelectedDocumentInsights(foundDoc.metadata.assessmentInsights);
          setSelectedDocumentTitle(foundDoc.title);
          setSelectedDocumentId(docId);
          setIsDialogOpen(true);
        } else {
          toast({
            title: "No Insights Available",
            description:
              "This document doesn't have any analysis insights yet.",
            variant: "destructive",
          });
        }
      } else {
        console.warn(`Document with ID ${docId} not found`);
        toast({
          title: "Document Not Found",
          description: "The requested document could not be found.",
          variant: "destructive",
        });
      }
    }
  };

  // For backward compatibility
  const openInsightsDialog = (docId: number) => {
    viewDocumentInsights(docId);
  };

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <LibraryIcon className="h-5 w-5 mr-2" />
            Assessment Report Library
          </CardTitle>
          <CardDescription>All uploaded assessment reports</CardDescription>
        </CardHeader>
        <CardContent>
          {Array.isArray(documents) &&
          documents.filter((d) => d.documentType === "assessment").length ===
            0 ? (
            <div className="text-center py-8">
              <LibraryIcon className="h-12 w-12 mx-auto text-muted-foreground opacity-25 mb-4" />
              <h3 className="font-medium text-lg mb-2">No Reports Found</h3>
              <p className="text-muted-foreground mb-4">
                {isCoach
                  ? "Coachee has not uploaded any assessment reports yet."
                  : "You haven't uploaded any assessment reports yet."}
              </p>
              {!isCoach && (
                <Button onClick={() => setActiveTab("upload")}>
                  Upload an Assessment
                </Button>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              {documents
                .filter((d) => d.documentType === "assessment")
                .sort((a, b) => b.id - a.id)
                .map((doc) => (
                  <div
                    key={doc.id}
                    className="flex items-center justify-between border rounded-lg p-3"
                  >
                    <div className="flex items-center">
                      <FileText className="h-5 w-5 mr-3 text-muted-foreground" />
                      <div>
                        <div className="font-medium">{doc.title}</div>
                        <div className="text-sm text-muted-foreground">
                          {new Date(doc?.createdAt || "").toLocaleDateString()}
                          {doc.metadata?.fileSize
                            ? ` · ${(doc.metadata.fileSize / 1024 / 1024).toFixed(2)} MB`
                            : ""}
                        </div>
                      </div>
                      {doc.metadata?.assessmentInsights && (
                        <Badge className="ml-3" variant="secondary">
                          <CheckCircle className="h-3 w-3 mr-1" />
                          Analyzed
                        </Badge>
                      )}
                    </div>

                    <div className="flex space-x-1">
                      {doc.metadata?.assessmentInsights && (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => openInsightsDialog(doc.id)}
                        >
                          <Maximize2 className="h-4 w-4 mr-1" />
                          View Full Analysis
                        </Button>
                      )}

                      {!isCoach && !doc.metadata?.assessmentInsights && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleAnalyzeDocument?.(doc.id)}
                        >
                          Analyze with AI
                        </Button>
                      )}

                      <a
                        href={doc.url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Button variant="ghost" size="sm">
                          <Download className="h-4 w-4" />
                        </Button>
                      </a>

                      {!isCoach && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-red-500 hover:text-red-700 hover:bg-red-50"
                          onClick={() => {
                            if (
                              window.confirm(
                                "Are you sure you want to delete this document?",
                              )
                            ) {
                              deleteDocumentMutation?.mutate?.(doc.id);
                            }
                          }}
                          disabled={deleteDocumentMutation?.isPending}
                        >
                          {deleteDocumentMutation?.isPending ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Trash2 className="h-4 w-4" />
                          )}
                        </Button>
                      )}

                      {!isCoach && (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <>
                              {/* <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setShareDialog(true)}
                              >
                                {shareFileMutation?.isPending ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                              )}
                                <Share />
                                  open={shareDialog}
                                  setOpen={setShareDialog}
                              </Button> */}
                              <ShareReportDialog documentId={doc.id} />
                            </>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>Share report with coach</p>
                          </TooltipContent>
                        </Tooltip>
                      )}
                    </div>
                  </div>
                ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Dialog for displaying full insights */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center">
              <FileSearch className="h-5 w-5 mr-2 text-primary" />
              Assessment Insights: {selectedDocumentTitle}
            </DialogTitle>
            <DialogDescription>
              Detailed analysis of your assessment report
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

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Strengths */}
                <div className="space-y-2">
                  <h3 className="text-lg font-semibold flex items-center">
                    <ThumbsUp className="h-5 w-5 mr-2 text-green-500" />
                    Strengths
                  </h3>
                  <ul className="text-sm space-y-2 list-disc list-outside ml-5">
                    {selectedDocumentInsights.strengths?.map(
                      (strength, index) => (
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
                      (area, index) => (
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
                    (rec, index) => (
                      <li key={index}>
                        {typeof rec === "string" ? rec : rec.text}
                      </li>
                    ),
                  )}
                </ul>
              </div>

              {/* Blind Spots */}
              {selectedDocumentInsights.blindSpots?.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-lg font-semibold flex items-center">
                    <AlertCircle className="h-5 w-5 mr-2 text-orange-500" />
                    Blind Spots
                  </h3>
                  <ul className="text-sm space-y-2 list-disc list-outside ml-5">
                    {selectedDocumentInsights.blindSpots.map((spot, index) => (
                      <li key={index}>
                        {typeof spot === "string" ? spot : spot.text}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Hidden Strengths */}
              {selectedDocumentInsights.hiddenStrengths?.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-lg font-semibold flex items-center">
                    <Award className="h-5 w-5 mr-2 text-purple-500" />
                    Hidden Strengths
                  </h3>
                  <ul className="text-sm space-y-2 list-disc list-outside ml-5">
                    {selectedDocumentInsights.hiddenStrengths.map(
                      (strength, index) => (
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
                        "Are you sure you want to delete this document and all its insights?",
                      )
                    ) {
                      deleteDocumentMutation.mutate(selectedDocumentId);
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
    </>
  );
}

export function ShareReportDialog({ documentId }) {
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
    console.log("Coach ID selected:", coachId);
    await shareFileMutation.mutate();
    // Handle the submission logic here
  };
  
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm">
          <Share />
        </Button>
      </DialogTrigger>
      <DialogContent>{loadingAssignments?<div className="flex justify-center py-8">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>:<>        <DialogHeader>
          <DialogTitle>Share with Coach</DialogTitle>
          <DialogDescription>Select a coach to share.</DialogDescription>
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
        ) : null}

        <DialogFooter className="mt-4">
          <Button
            type="submit"
            onClick={() => {
              if (selectedCoachId !== null) {
                onSubmit(selectedCoachId);
              }
            }}
            disabled={selectedCoachId === null || shareFileMutation.isPending}
          >
            {shareFileMutation.isPending ? (
              <LoadingSpinner className="" />
            ) : null}
            Share
          </Button>
        </DialogFooter>
      </>}
      </DialogContent>
    </Dialog>
  );
}
