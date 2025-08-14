import { useState, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { 
  Loader2, ThumbsUp, Award, Lightbulb, Target, 
  CheckCircle, AlertCircle, Save, FileSearch, Info as InfoIcon, 
  FileText, Download, ChevronDown, ChevronUp, Library as LibraryIcon,
  Maximize2, ExternalLink, Trash2
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";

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
      processingMethod?: 'standard' | 'chunked';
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
  const [activeTab, setActiveTab] = useState<string>("upload");
  
  // Parse URL query parameters for assessment info
  const getQueryParams = () => {
    const searchParams = new URLSearchParams(window.location.search);
    return {
      assessmentId: searchParams.get('assessmentId'),
      assessmentTitle: searchParams.get('assessmentTitle'),
      documentType: searchParams.get('documentType') || 'assessment',
      source: searchParams.get('source') || 'external'
    };
  };

  // Get query parameters
  const queryParams = getQueryParams();
  
  // UI State for dialog and expanded sections
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedDocumentInsights, setSelectedDocumentInsights] = useState<any>(null);
  const [selectedDocumentTitle, setSelectedDocumentTitle] = useState<string>("");
  const [selectedDocumentId, setSelectedDocumentId] = useState<number | null>(null);
  
  const [isExpanded, setIsExpanded] = useState<{[key: string]: boolean}>({
    summary: true,
    strengths: true,
    developmentAreas: true,
    recommendations: true,
    blindSpots: false,
    hiddenStrengths: false
  });
  
  // Assessment processing state
  const [file, setFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [processingResults, setProcessingResults] = useState<any>(null);
  const [analysisResults, setAnalysisResults] = useState<any>(null);
  const [processingError, setProcessingError] = useState<string | null>(null);
  const [currentDocumentId, setCurrentDocumentId] = useState<number | null>(null);
  
  // Query to fetch all documents
  const { data: documentsResponse, isLoading: isLoadingDocuments, refetch: refetchDocuments } = useQuery<{success: boolean, data: Document[]}>({
    queryKey: ['/api/documents'],
    staleTime: 0, // Ensure the data is always considered stale to force refetch
  });
  
  // Extract the actual documents from the response
  const documents = documentsResponse?.success ? documentsResponse.data : [];
  
  // State to track new insights for highlighting
  const [newInsightId, setNewInsightId] = useState<number | null>(null);
  
  // Find assessments with insights for the insights tab, avoiding duplicates
  const assessmentsWithInsights = Array.isArray(documents) 
    ? (() => {
        // First filter to just assessment documents with insights
        const allAssessments = documents.filter(doc => 
          doc.documentType === 'assessment' && 
          !!doc.metadata?.assessmentInsights
        );
        
        // Then remove duplicates by filename - keep only the most recent version
        const titleMap = new Map();
        
        // Sort by ID descending to get newest documents first (assuming higher IDs are newer)
        const sortedAssessments = [...allAssessments].sort((a, b) => b.id - a.id);
        
        // Keep only the first (most recent) document with each title
        sortedAssessments.forEach(doc => {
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
      fileInputRef.current.value = '';
    }
  };
  
  // Handle saving insights to document
  const handleSaveInsights = () => {
    if (!currentDocumentId || !analysisResults) {
      console.error("Cannot save insights: missing document ID or analysis results");
      toast({
        title: "Cannot Save Insights",
        description: "Missing required data to save insights. Try reanalyzing the document.",
        variant: "destructive",
      });
      return;
    }
    
    // Log the analyzed data for debugging
    console.log("Saving analysis results:", JSON.stringify(analysisResults).substring(0, 200) + "...");
    
    // Make sure we have properly structured data for each array, ensuring they're in the expected format
    // This handles different possible response formats from OpenAI
    const ensureArray = (items: any[] | undefined, mapper: (item: any) => any): any[] => {
      if (!items) return [];
      if (!Array.isArray(items)) {
        // If it's an object, try to convert to array
        if (typeof items === 'object') {
          return Object.entries(items).map(([key, value]) => mapper({ key, value }));
        }
        return [];
      }
      return items.map(mapper);
    };
    
    // Format the insights for saving with verification that each field is properly structured
    const strengths = ensureArray(analysisResults.strengths, (item) => {
      if (typeof item === 'string') {
        return { competency: item, description: item };
      }
      return {
        competency: item.competency || item.name || item.key || "Unnamed Strength",
        description: item.description || (typeof item.value === 'string' ? item.value : JSON.stringify(item.value)) || "No description provided"
      };
    });
    
    const developmentAreas = ensureArray(analysisResults.developmentAreas, (item) => {
      if (typeof item === 'string') {
        return { competency: item, description: item };
      }
      return {
        competency: item.competency || item.name || item.key || "Unnamed Development Area",
        description: item.description || (typeof item.value === 'string' ? item.value : JSON.stringify(item.value)) || "No description provided"
      };
    });
    
    const recommendations = ensureArray(analysisResults.recommendations, (item) => {
      if (typeof item === 'string') {
        return { text: item };
      }
      return {
        text: item.text || item.recommendation || (typeof item.value === 'string' ? item.value : JSON.stringify(item.value)) || "No recommendation text"
      };
    });
    
    // Structured insights object for saving
    const insights = {
      strengths,
      developmentAreas,
      summary: analysisResults.summary || "Assessment analysis complete.",
      recommendations,
      blindSpots: analysisResults.blindSpots || [],
      hiddenStrengths: analysisResults.hiddenStrengths || [],
      processingMethod: 'improved',
      extractionMethod: 'openai',
      textLength: processingResults?.text?.length || 0,
      chunkCount: analysisResults.chunkCount || 0,
    };
    
    // Call the mutation to save insights
    saveInsightsMutation.mutate({ 
      documentId: currentDocumentId, 
      insights 
    });
  };
  
  // Delete document mutation
  const deleteDocumentMutation = useMutation({
    mutationFn: async (documentId: number) => {
      const response = await fetch(`/api/documents/${documentId}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        }
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to delete document');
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
      queryClient.invalidateQueries({ queryKey: ['/api/documents'] });
      
      // Show success toast
      toast({
        title: "Document Deleted",
        description: "The document and its insights have been permanently deleted.",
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
    mutationFn: async ({ documentId, insights }: { documentId: number, insights: any }) => {
      const response = await fetch(`/api/documents/${documentId}/save-insights`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ insights }),
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to save assessment insights');
      }
      
      return response.json();
    },
    onSuccess: (result) => {
      if (result.success) {
        // First reset forms to clear state
        resetForm();
        
        // Then invalidate queries to refresh data
        queryClient.invalidateQueries({ queryKey: ['/api/documents'] });
        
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
        const existingDoc = documents.find(doc => 
          doc.documentType === 'assessment' && 
          doc.title === selectedFile.name && 
          doc.metadata?.assessmentInsights
        );
        
        if (existingDoc) {
          toast({
            title: "Document Already Analyzed",
            description: "This document has already been analyzed. Viewing existing insights."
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

  // Process PDF file to extract text
  const handleProcessFile = async () => {
    if (!file) {
      setProcessingError('Please select a PDF file first');
      return;
    }

    setIsProcessing(true);
    setProcessingError(null);
    
    try {
      // First ensure the file is valid
      if (file.size === 0) {
        throw new Error('The selected file is empty. Please choose a valid PDF file.');
      }
      
      // Look for an existing, unanalyzed version of this file
      if (Array.isArray(documents) && !currentDocumentId) {
        const existingDoc = documents.find(doc => 
          doc.documentType === 'assessment' && 
          doc.title === file.name && 
          !doc.metadata?.assessmentInsights
        );
        
        if (existingDoc) {
          // Use the existing document instead of uploading again
          setCurrentDocumentId(existingDoc.id);
          
          toast({
            title: "Using Existing Document",
            description: "This document was previously uploaded and will now be analyzed.",
          });
        }
      }
      
      // Step 1: Upload the file as a document if we don't have a document ID yet
      if (!currentDocumentId) {
        const uploadFormData = new FormData();
        uploadFormData.append('document', file);
        uploadFormData.append('title', file.name || 'Assessment Report');
        uploadFormData.append('documentType', 'assessment');
        uploadFormData.append('description', 'Uploaded for analysis');
        
        // Add assessment metadata from URL query parameters
        const { assessmentId, assessmentTitle } = queryParams;
        if (assessmentId && assessmentTitle) {
          console.log(`Adding assessment metadata: ID=${assessmentId}, Title=${assessmentTitle}`);
          const metadata = JSON.stringify({
            assessmentId: parseInt(assessmentId),
            assessmentTitle
          });
          uploadFormData.append('metadata', metadata);
        }
        
        const uploadResponse = await fetch('/api/documents/upload', {
          method: 'POST',
          credentials: 'include',
          body: uploadFormData,
        });
        
        if (!uploadResponse.ok) {
          throw new Error(`Failed to upload document: ${uploadResponse.status} ${uploadResponse.statusText}`);
        }
        
        const uploadData = await uploadResponse.json();
        
        if (!uploadData.success || !uploadData.data?.id) {
          throw new Error('Failed to get uploaded document ID');
        }
        
        // Store the document ID for later use
        const documentId = uploadData.data.id;
        setCurrentDocumentId(documentId);
        
        toast({
          title: "Document Uploaded",
          description: "Your assessment document was uploaded successfully and is ready for analysis.",
        });
      }

      // Create form data with the file
      const formData = new FormData();
      // Make sure we're using the correct field name and including the filename
      // IMPORTANT: Must match the field name expected by the server (pdfFile)
      formData.append('pdfFile', file, file.name);
      
      console.log('Sending file to server for processing:', {
        name: file.name,
        size: file.size,
        type: file.type
      });
      
      // Use the improved debug assessment route
      const response = await fetch('/api/debug-assessment-improved/test-pdf-processing', {
        method: 'POST',
        body: formData,
        credentials: 'include'
      });
      
      if (!response.ok) {
        throw new Error(`Failed to process document: ${response.status} ${response.statusText}`);
      }
      
      const result = await response.json();
      console.log("Document processing result:", result);
      
      if (!result.success) {
        throw new Error(result.message || 'Document processing failed');
      }
      
      // Store the processed text for later analysis
      setProcessingResults(result.data);
      
      // Show success toast
      toast({
        title: "Document Processed",
        description: "Your assessment report has been processed. Ready for analysis.",
      });
      
      // Automatically start the analysis phase
      await handleAnalyzeDocument(result.data);
      
    } catch (error) {
      console.error("Document processing error:", error);
      setProcessingError(error instanceof Error ? error.message : 'An unexpected error occurred');
      toast({
        title: "Processing Failed",
        description: error instanceof Error ? error.message : 'Failed to process document',
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };
  
  // Analyze the extracted document text
  const handleAnalyzeDocument = async (processingData?: any) => {
    const dataToAnalyze = processingData || processingResults;
    
    if (!dataToAnalyze || !dataToAnalyze.text) {
      setProcessingError('No document text to analyze. Please process a document first.');
      return;
    }
    
    setIsAnalyzing(true);
    setProcessingError(null);
    
    try {
      // Prepare the analysis payload
      const analysisPayload = {
        text: dataToAnalyze.text,
        title: file?.name || 'Assessment Report'
      };
      
      // Call the AI analysis endpoint
      const analysisResponse = await fetch('/api/debug-assessment-improved/test-assessment-improved', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(analysisPayload),
        credentials: 'include'
      });
      
      if (!analysisResponse.ok) {
        throw new Error(`Failed to analyze document: ${analysisResponse.status} ${analysisResponse.statusText}`);
      }
      
      const analysisResult = await analysisResponse.json();
      console.log("Document analysis result:", analysisResult);
      
      if (!analysisResult.success) {
        throw new Error(analysisResult.message || 'Document analysis failed');
      }
      
      // Store the analysis results
      setAnalysisResults(analysisResult.data);
      
      // Show success toast
      toast({
        title: "Analysis Complete",
        description: "Your assessment report has been analyzed. Review and save the insights.",
      });
      
      // Auto save if we're confident in the results and have a document ID
      if (currentDocumentId && analysisResult.data && analysisResult.data.summary) {
        // Small delay before saving to allow UI to update
        setTimeout(() => {
          handleSaveInsights();
        }, 500);
      }
      
    } catch (error) {
      console.error("Document analysis error:", error);
      setProcessingError(error instanceof Error ? error.message : 'An unexpected error occurred during analysis');
      toast({
        title: "Analysis Failed",
        description: error instanceof Error ? error.message : 'Failed to analyze document',
        variant: "destructive",
      });
    } finally {
      setIsAnalyzing(false);
    }
  };
  
  // Handle opening a document in the dialog
  const handleOpenDocument = (document: Document) => {
    if (document.metadata?.assessmentInsights) {
      setSelectedDocumentInsights(document.metadata.assessmentInsights);
      setSelectedDocumentTitle(document.title);
      setSelectedDocumentId(document.id);
      setIsDialogOpen(true);
    } else {
      toast({
        title: "No Insights Available",
        description: "This document doesn't have any assessment insights to display.",
        variant: "destructive",
      });
    }
  };
  
  // Handle closing the dialog
  const handleCloseDialog = () => {
    setIsDialogOpen(false);
    setSelectedDocumentInsights(null);
    setSelectedDocumentTitle("");
    setSelectedDocumentId(null);
  };
  
  // Handle toggling expanded sections
  const toggleSection = (section: string) => {
    setIsExpanded(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };
  
  // Get download URL for a document 
  const handleDownloadDocument = async (documentId: number) => {
    try {
      const response = await fetch(`/api/documents/${documentId}/download`, {
        credentials: 'include'
      });
      
      if (!response.ok) {
        throw new Error('Failed to generate download URL');
      }
      
      const result = await response.json();
      
      if (result.success && result.url) {
        // Open the download URL in a new tab
        window.open(result.url, '_blank');
      } else {
        throw new Error('Invalid download URL response');
      }
    } catch (error) {
      console.error("Download error:", error);
      toast({
        title: "Download Failed",
        description: error instanceof Error ? error.message : 'Failed to download document',
        variant: "destructive",
      });
    }
  };
  
  // Handle deleting a document
  const handleDeleteDocument = () => {
    if (selectedDocumentId) {
      deleteDocumentMutation.mutate(selectedDocumentId);
    } else {
      toast({
        title: "Cannot Delete Document",
        description: "No document selected for deletion.",
        variant: "destructive",
      });
    }
  };

  // Format date for display
  const formatDate = (dateString: string | undefined) => {
    if (!dateString) return "Unknown date";
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <ModernDashboardLayout>
      <div className="container py-6 max-w-7xl mx-auto">
        <div className="flex flex-col items-start gap-4 md:flex-row md:justify-between md:gap-8">
          <div className="flex-1">
            <h1 className="text-3xl font-bold tracking-tight">Assessment Analysis</h1>
            <p className="text-gray-500 mt-2">
              Upload and analyze assessment reports to gain valuable insights about strengths and development areas.
            </p>
          </div>
        </div>
        
        <Tabs className="mt-6" defaultValue="upload" value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="upload">Upload & Analyze</TabsTrigger>
            <TabsTrigger value="insights">My Assessment Insights</TabsTrigger>
          </TabsList>
          
          {/* Upload & Analysis Tab */}
          <TabsContent value="upload" className="mt-4 space-y-6">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle>Upload Assessment Document</CardTitle>
                <CardDescription>
                  Upload your assessment report (PDF) to extract strengths, opportunities, and more.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="grid w-full max-w-lg gap-2">
                    <div className="flex items-center">
                      <label htmlFor="document-upload" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                        Document (PDF)
                      </label>
                      {file && (
                        <Badge className="ml-2 bg-green-100 text-green-800 hover:bg-green-200">
                          {file.name} ({(file.size / 1024).toFixed(1)} KB)
                        </Badge>
                      )}
                    </div>
                    <Input 
                      id="document-upload" 
                      type="file" 
                      ref={fileInputRef}
                      accept=".pdf" 
                      onChange={handleFileChange}
                      disabled={isProcessing || isAnalyzing}
                      className="text-sm"
                    />
                  </div>
                  
                  {processingError && (
                    <div className="text-red-500 text-sm py-2 px-3 bg-red-50 rounded-md border border-red-100">
                      <AlertCircle className="h-4 w-4 inline-block mr-1" /> 
                      {processingError}
                    </div>
                  )}
                  
                  {/* URL Query Parameters Info */}
                  {queryParams.assessmentId && queryParams.assessmentTitle && (
                    <div className="text-blue-500 text-sm py-2 px-3 bg-blue-50 rounded-md border border-blue-100">
                      <InfoIcon className="h-4 w-4 inline-block mr-1" /> 
                      Uploading for assessment: {queryParams.assessmentTitle} (ID: {queryParams.assessmentId})
                    </div>
                  )}
                  
                  <div className="flex flex-col sm:flex-row gap-2 pt-2">
                    <Button 
                      onClick={handleProcessFile} 
                      disabled={!file || isProcessing || isAnalyzing}
                      className="sm:flex-1"
                    >
                      {isProcessing ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Processing...
                        </>
                      ) : (
                        <>
                          <FileSearch className="mr-2 h-4 w-4" />
                          Process Document
                        </>
                      )}
                    </Button>
                    
                    <Button 
                      onClick={() => handleAnalyzeDocument()} 
                      disabled={!processingResults || isProcessing || isAnalyzing}
                      className="sm:flex-1"
                      variant={processingResults ? "default" : "outline"}
                    >
                      {isAnalyzing ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Analyzing...
                        </>
                      ) : (
                        <>
                          <Lightbulb className="mr-2 h-4 w-4" />
                          Analyze Content
                        </>
                      )}
                    </Button>
                    
                    <Button
                      onClick={handleSaveInsights}
                      disabled={!analysisResults || isProcessing || isAnalyzing}
                      className="sm:flex-1"
                      variant={analysisResults ? "default" : "outline"}
                    >
                      <Save className="mr-2 h-4 w-4" />
                      Save Insights
                    </Button>
                  </div>
                </div>
                
                {/* Processing Progress */}
                {isProcessing && (
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Processing Document</label>
                    <Progress value={45} className="h-2" />
                    <p className="text-xs text-gray-500">
                      Extracting text content from your document...
                    </p>
                  </div>
                )}
                
                {/* Analysis Progress */}
                {isAnalyzing && (
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Analyzing Content</label>
                    <Progress value={60} className="h-2" />
                    <p className="text-xs text-gray-500">
                      Using AI to extract strengths, development areas, and recommendations...
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
            
            {/* Analysis Results Preview */}
            {analysisResults && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center justify-between">
                    <span>Analysis Results</span>
                    <Badge variant="outline" className="ml-2">Preview</Badge>
                  </CardTitle>
                  <CardDescription>
                    Here's what we found in your assessment document. Click "Save Insights" to store this analysis.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Summary Section */}
                  <Collapsible 
                    open={isExpanded.summary} 
                    onOpenChange={() => toggleSection('summary')}
                    className="border rounded-md"
                  >
                    <CollapsibleTrigger asChild>
                      <div className="flex justify-between items-center p-3 cursor-pointer hover:bg-gray-50">
                        <div className="flex items-center">
                          <FileText className="h-5 w-5 mr-2 text-blue-500" />
                          <h3 className="text-lg font-medium">Summary</h3>
                        </div>
                        {isExpanded.summary ? (
                          <ChevronUp className="h-5 w-5" />
                        ) : (
                          <ChevronDown className="h-5 w-5" />
                        )}
                      </div>
                    </CollapsibleTrigger>
                    <CollapsibleContent className="p-4 border-t">
                      <p className="text-gray-700 whitespace-pre-line">
                        {analysisResults.summary || "No summary available."}
                      </p>
                    </CollapsibleContent>
                  </Collapsible>
                  
                  {/* Strengths Section */}
                  <Collapsible 
                    open={isExpanded.strengths} 
                    onOpenChange={() => toggleSection('strengths')}
                    className="border rounded-md"
                  >
                    <CollapsibleTrigger asChild>
                      <div className="flex justify-between items-center p-3 cursor-pointer hover:bg-gray-50">
                        <div className="flex items-center">
                          <ThumbsUp className="h-5 w-5 mr-2 text-green-500" />
                          <h3 className="text-lg font-medium">Strengths</h3>
                        </div>
                        {isExpanded.strengths ? (
                          <ChevronUp className="h-5 w-5" />
                        ) : (
                          <ChevronDown className="h-5 w-5" />
                        )}
                      </div>
                    </CollapsibleTrigger>
                    <CollapsibleContent className="p-4 border-t">
                      {Array.isArray(analysisResults.strengths) && analysisResults.strengths.length > 0 ? (
                        <ul className="space-y-3">
                          {analysisResults.strengths.map((strength: any, index: number) => {
                            // Handle different formats that might come from the API
                            const title = typeof strength === 'string' ? 
                              strength : 
                              (strength.competency || strength.title || strength.name || 'Unnamed Strength');
                            
                            const description = typeof strength === 'string' ? 
                              null : 
                              (strength.description || null);
                            
                            return (
                              <li key={index} className="border-b pb-2 last:border-b-0 last:pb-0">
                                <h4 className="font-medium text-green-700">{title}</h4>
                                {description && (
                                  <p className="text-sm text-gray-600 mt-1">{description}</p>
                                )}
                              </li>
                            );
                          })}
                        </ul>
                      ) : (
                        <p className="text-gray-500 italic">No strengths identified.</p>
                      )}
                    </CollapsibleContent>
                  </Collapsible>
                  
                  {/* Development Areas Section */}
                  <Collapsible 
                    open={isExpanded.developmentAreas} 
                    onOpenChange={() => toggleSection('developmentAreas')}
                    className="border rounded-md"
                  >
                    <CollapsibleTrigger asChild>
                      <div className="flex justify-between items-center p-3 cursor-pointer hover:bg-gray-50">
                        <div className="flex items-center">
                          <Target className="h-5 w-5 mr-2 text-orange-500" />
                          <h3 className="text-lg font-medium">Development Areas</h3>
                        </div>
                        {isExpanded.developmentAreas ? (
                          <ChevronUp className="h-5 w-5" />
                        ) : (
                          <ChevronDown className="h-5 w-5" />
                        )}
                      </div>
                    </CollapsibleTrigger>
                    <CollapsibleContent className="p-4 border-t">
                      {Array.isArray(analysisResults.developmentAreas) && analysisResults.developmentAreas.length > 0 ? (
                        <ul className="space-y-3">
                          {analysisResults.developmentAreas.map((area: any, index: number) => {
                            // Handle different formats that might come from the API
                            const title = typeof area === 'string' ? 
                              area : 
                              (area.competency || area.title || area.name || 'Unnamed Development Area');
                            
                            const description = typeof area === 'string' ? 
                              null : 
                              (area.description || null);
                            
                            return (
                              <li key={index} className="border-b pb-2 last:border-b-0 last:pb-0">
                                <h4 className="font-medium text-orange-700">{title}</h4>
                                {description && (
                                  <p className="text-sm text-gray-600 mt-1">{description}</p>
                                )}
                              </li>
                            );
                          })}
                        </ul>
                      ) : (
                        <p className="text-gray-500 italic">No development areas identified.</p>
                      )}
                    </CollapsibleContent>
                  </Collapsible>
                  
                  {/* Recommendations Section */}
                  <Collapsible 
                    open={isExpanded.recommendations} 
                    onOpenChange={() => toggleSection('recommendations')}
                    className="border rounded-md"
                  >
                    <CollapsibleTrigger asChild>
                      <div className="flex justify-between items-center p-3 cursor-pointer hover:bg-gray-50">
                        <div className="flex items-center">
                          <Award className="h-5 w-5 mr-2 text-blue-500" />
                          <h3 className="text-lg font-medium">Recommendations</h3>
                        </div>
                        {isExpanded.recommendations ? (
                          <ChevronUp className="h-5 w-5" />
                        ) : (
                          <ChevronDown className="h-5 w-5" />
                        )}
                      </div>
                    </CollapsibleTrigger>
                    <CollapsibleContent className="p-4 border-t">
                      {Array.isArray(analysisResults.recommendations) && analysisResults.recommendations.length > 0 ? (
                        <ul className="space-y-2">
                          {analysisResults.recommendations.map((recommendation: any, index: number) => {
                            // Handle different formats
                            const text = typeof recommendation === 'string' ? 
                              recommendation : 
                              (recommendation.text || recommendation.recommendation || 'No recommendation text');
                            
                            return (
                              <li key={index} className="flex items-start">
                                <span className="inline-flex items-center justify-center h-6 w-6 rounded-full bg-blue-100 text-blue-800 text-xs mr-2 mt-0.5 flex-shrink-0">
                                  {index + 1}
                                </span>
                                <span className="text-gray-700">{text}</span>
                              </li>
                            );
                          })}
                        </ul>
                      ) : (
                        <p className="text-gray-500 italic">No recommendations available.</p>
                      )}
                    </CollapsibleContent>
                  </Collapsible>
                  
                  {/* Save Button */}
                  <div className="flex justify-end pt-2">
                    <Button 
                      onClick={handleSaveInsights}
                      className="bg-green-600 hover:bg-green-700"
                      disabled={isProcessing || isAnalyzing}
                    >
                      <Save className="mr-2 h-5 w-5" />
                      Save All Insights
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>
          
          {/* Insights Tab */}
          <TabsContent value="insights" className="mt-4 space-y-6">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle>My Assessment Insights</CardTitle>
                <CardDescription>
                  View and manage all your analyzed assessment reports.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isLoadingDocuments ? (
                  <div className="flex justify-center items-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    <span className="ml-2">Loading your assessment documents...</span>
                  </div>
                ) : assessmentsWithInsights.length === 0 ? (
                  <div className="text-center py-12">
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gray-100 mb-4">
                      <LibraryIcon className="h-8 w-8 text-gray-400" />
                    </div>
                    <h3 className="text-lg font-medium mb-2">No Assessment Insights</h3>
                    <p className="text-gray-500 max-w-md mx-auto mb-6">
                      You haven't analyzed any assessment documents yet. Upload and analyze an assessment report to see insights here.
                    </p>
                    <Button onClick={() => setActiveTab("upload")}>
                      Upload Assessment Report
                    </Button>
                  </div>
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {assessmentsWithInsights.map((document) => (
                      <Card 
                        key={document.id} 
                        className={`hover:border-primary cursor-pointer transition-all duration-200 ${
                          newInsightId === document.id ? 'border-primary bg-primary/5 shadow-md' : ''
                        }`}
                        onClick={() => handleOpenDocument(document)}
                      >
                        <CardContent className="p-4">
                          <div className="flex items-start justify-between">
                            <div className="space-y-1 flex-1 min-w-0">
                              <h3 className="font-medium text-sm truncate" title={document.title}>
                                {document.title}
                              </h3>
                              <p className="text-xs text-gray-500">
                                {document.metadata?.uploadedAt ? formatDate(document.metadata.uploadedAt) : 'Unknown date'}
                              </p>
                            </div>
                            <div>
                              <Badge variant="outline" className="ml-2 whitespace-nowrap">
                                {document.metadata?.assessmentInsights?.strengths?.length || 0} Strengths
                              </Badge>
                            </div>
                          </div>
                          <div className="mt-4">
                            <p className="text-xs text-gray-600 line-clamp-2">
                              {document.metadata?.assessmentInsights?.summary?.substring(0, 100)}...
                            </p>
                          </div>
                          <div className="mt-4 flex items-center justify-between">
                            <div className="flex -space-x-2">
                              <span className="inline-flex items-center justify-center h-6 w-6 rounded-full bg-green-100 text-green-800 text-xs border border-white">
                                {document.metadata?.assessmentInsights?.strengths?.length || 0}S
                              </span>
                              <span className="inline-flex items-center justify-center h-6 w-6 rounded-full bg-orange-100 text-orange-800 text-xs border border-white">
                                {document.metadata?.assessmentInsights?.developmentAreas?.length || 0}D
                              </span>
                              <span className="inline-flex items-center justify-center h-6 w-6 rounded-full bg-blue-100 text-blue-800 text-xs border border-white">
                                {document.metadata?.assessmentInsights?.recommendations?.length || 0}R
                              </span>
                            </div>
                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={(e) => {
                              e.stopPropagation(); // Prevent card click
                              handleDownloadDocument(document.id);
                            }}>
                              <Download className="h-4 w-4" />
                              <span className="sr-only">Download</span>
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
      
      {/* Insights Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={handleCloseDialog}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex items-center justify-between">
              <DialogTitle className="text-xl font-bold">{selectedDocumentTitle}</DialogTitle>
              <div className="flex gap-2">
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="text-xs h-8"
                  onClick={() => selectedDocumentId && handleDownloadDocument(selectedDocumentId)}
                >
                  <Download className="h-3.5 w-3.5 mr-1" />
                  Download
                </Button>
                <Button 
                  variant="destructive" 
                  size="sm" 
                  className="text-xs h-8"
                  onClick={handleDeleteDocument}
                >
                  <Trash2 className="h-3.5 w-3.5 mr-1" />
                  Delete
                </Button>
              </div>
            </div>
            <DialogDescription>
              Assessment insights and analysis
            </DialogDescription>
          </DialogHeader>
          
          {selectedDocumentInsights && (
            <div className="space-y-6 mt-4">
              {/* Summary Section */}
              <div>
                <h3 className="text-lg font-medium flex items-center">
                  <FileText className="h-5 w-5 mr-2 text-blue-500" />
                  Summary
                </h3>
                <div className="mt-2 p-4 bg-gray-50 rounded-md">
                  <p className="text-gray-700 whitespace-pre-line">
                    {selectedDocumentInsights.summary || "No summary available."}
                  </p>
                </div>
              </div>
              
              {/* Strengths Section */}
              <div>
                <h3 className="text-lg font-medium flex items-center">
                  <ThumbsUp className="h-5 w-5 mr-2 text-green-500" />
                  Strengths
                </h3>
                <div className="mt-2 space-y-3">
                  {Array.isArray(selectedDocumentInsights.strengths) && selectedDocumentInsights.strengths.length > 0 ? (
                    <div className="grid gap-3 md:grid-cols-2">
                      {selectedDocumentInsights.strengths.map((strength: any, index: number) => {
                        // Handle different formats
                        const title = typeof strength === 'string' ? 
                          strength : 
                          (strength.competency || strength.title || strength.name || 'Unnamed Strength');
                        
                        const description = typeof strength === 'string' ? 
                          null : 
                          (strength.description || null);
                        
                        return (
                          <div key={index} className="border rounded-md p-3 bg-green-50">
                            <h4 className="font-medium text-green-700">{title}</h4>
                            {description && (
                              <p className="text-sm text-gray-600 mt-1">{description}</p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-gray-500 italic">No strengths identified.</p>
                  )}
                </div>
              </div>
              
              {/* Development Areas Section */}
              <div>
                <h3 className="text-lg font-medium flex items-center">
                  <Target className="h-5 w-5 mr-2 text-orange-500" />
                  Development Areas
                </h3>
                <div className="mt-2 space-y-3">
                  {Array.isArray(selectedDocumentInsights.developmentAreas) && selectedDocumentInsights.developmentAreas.length > 0 ? (
                    <div className="grid gap-3 md:grid-cols-2">
                      {selectedDocumentInsights.developmentAreas.map((area: any, index: number) => {
                        // Handle different formats
                        const title = typeof area === 'string' ? 
                          area : 
                          (area.competency || area.title || area.name || 'Unnamed Development Area');
                        
                        const description = typeof area === 'string' ? 
                          null : 
                          (area.description || null);
                        
                        return (
                          <div key={index} className="border rounded-md p-3 bg-orange-50">
                            <h4 className="font-medium text-orange-700">{title}</h4>
                            {description && (
                              <p className="text-sm text-gray-600 mt-1">{description}</p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-gray-500 italic">No development areas identified.</p>
                  )}
                </div>
              </div>
              
              {/* Recommendations Section */}
              <div>
                <h3 className="text-lg font-medium flex items-center">
                  <Award className="h-5 w-5 mr-2 text-blue-500" />
                  Recommendations
                </h3>
                <div className="mt-2">
                  {Array.isArray(selectedDocumentInsights.recommendations) && selectedDocumentInsights.recommendations.length > 0 ? (
                    <ul className="space-y-3 bg-blue-50 rounded-md p-4">
                      {selectedDocumentInsights.recommendations.map((recommendation: any, index: number) => {
                        // Handle different formats
                        const text = typeof recommendation === 'string' ? 
                          recommendation : 
                          (recommendation.text || recommendation.recommendation || 'No recommendation text');
                        
                        return (
                          <li key={index} className="flex items-start">
                            <span className="inline-flex items-center justify-center h-6 w-6 rounded-full bg-blue-200 text-blue-800 text-xs mr-2 mt-0.5 flex-shrink-0">
                              {index + 1}
                            </span>
                            <span className="text-gray-700">{text}</span>
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <p className="text-gray-500 italic">No recommendations available.</p>
                  )}
                </div>
              </div>
              
              {/* Hidden Strengths Section */}
              {Array.isArray(selectedDocumentInsights.hiddenStrengths) && selectedDocumentInsights.hiddenStrengths.length > 0 && (
                <div>
                  <h3 className="text-lg font-medium flex items-center">
                    <Maximize2 className="h-5 w-5 mr-2 text-purple-500" />
                    Hidden Strengths
                  </h3>
                  <div className="mt-2 space-y-3">
                    <div className="grid gap-3 md:grid-cols-2">
                      {selectedDocumentInsights.hiddenStrengths.map((strength: any, index: number) => {
                        // Handle different formats
                        const title = typeof strength === 'string' ? 
                          strength : 
                          (strength.competency || strength.title || strength.name || 'Unnamed Hidden Strength');
                        
                        const description = typeof strength === 'string' ? 
                          null : 
                          (strength.description || null);
                        
                        return (
                          <div key={index} className="border rounded-md p-3 bg-purple-50">
                            <h4 className="font-medium text-purple-700">{title}</h4>
                            {description && (
                              <p className="text-sm text-gray-600 mt-1">{description}</p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
              
              {/* Blind Spots Section */}
              {Array.isArray(selectedDocumentInsights.blindSpots) && selectedDocumentInsights.blindSpots.length > 0 && (
                <div>
                  <h3 className="text-lg font-medium flex items-center">
                    <AlertCircle className="h-5 w-5 mr-2 text-red-500" />
                    Blind Spots
                  </h3>
                  <div className="mt-2">
                    <ul className="space-y-3 bg-red-50 rounded-md p-4">
                      {selectedDocumentInsights.blindSpots.map((blindSpot: any, index: number) => {
                        // Handle different formats
                        const text = typeof blindSpot === 'string' ? 
                          blindSpot : 
                          (blindSpot.text || blindSpot.description || 'No blind spot text');
                        
                        return (
                          <li key={index} className="flex items-start">
                            <span className="inline-flex items-center justify-center h-6 w-6 rounded-full bg-red-200 text-red-800 text-xs mr-2 mt-0.5 flex-shrink-0">
                              {index + 1}
                            </span>
                            <span className="text-gray-700">{text}</span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </div>
              )}
              
              {/* Processing Details (for debugging) */}
              <div className="border-t pt-4 mt-6">
                <p className="text-xs text-gray-500">
                  Processing method: {selectedDocumentInsights.processingMethod || 'standard'} | 
                  Extraction: {selectedDocumentInsights.extractionMethod || 'unknown'} |
                  Text length: {selectedDocumentInsights.textLength || 'unknown'}
                </p>
              </div>
            </div>
          )}
          
          <DialogFooter>
            <Button variant="outline" onClick={handleCloseDialog}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </ModernDashboardLayout>
  );
}