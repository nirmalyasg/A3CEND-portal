import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { 
  Loader2, ArrowRight, ThumbsUp, Award, Lightbulb, Target,
  CheckCircle, AlertCircle, Save, FileSearch, Info as InfoIcon, 
  FileText, Download, ChevronDown, ChevronUp, Library as LibraryIcon
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Progress } from "@/components/ui/progress";
import { UserProfileAssessmentInsights } from "@/components/assessment-insights/UserProfileAssessmentInsights";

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
  const [activeTab, setActiveTab] = useState<string>("upload");
  
  // Get navigation function from react-router
  const navigate = useNavigate();
  const location = useLocation();
  
  // UI State
  const [isExpanded, setIsExpanded] = useState<{[key: string]: boolean}>({
    summary: true,
    strengths: true,
    developmentAreas: true,
    recommendations: true,
    blindSpots: false,
    hiddenStrengths: false,
    debug: false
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
  
  // More detailed debugging of document structure
  console.log("Documents response:", documentsResponse);
  console.log("Documents array:", Array.isArray(documents));
  
  if (Array.isArray(documents) && documents.length > 0) {
    console.log("First document structure:", documents[0]);
    console.log("First document metadata:", documents[0]?.metadata);
    console.log("Assessment insights exists?", !!documents[0]?.metadata?.assessmentInsights);
  }
  
  // Find assessments with insights for the insights tab, avoiding duplicates
  const assessmentsWithInsights = Array.isArray(documents) 
    ? (() => {
        // First filter to just assessment documents with insights
        const allAssessments = documents.filter(doc => {
          // More detailed logging with full metadata
          console.log(`Document ${doc.id} - Type: ${doc.documentType}`);
          console.log(`Document ${doc.id} - Has metadata:`, !!doc.metadata);
          if (doc.metadata) {
            console.log(`Document ${doc.id} - Metadata:`, doc.metadata);
            console.log(`Document ${doc.id} - Has assessmentInsights:`, !!doc.metadata.assessmentInsights);
          }
          
          return doc.documentType === 'assessment' && !!doc.metadata?.assessmentInsights;
        });
        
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
    
  console.log("Filtered assessments with insights:", assessmentsWithInsights);
  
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
  const handleSaveAnalysis = () => {
    if (!currentDocumentId || !analysisResults) {
      console.error("Cannot save insights: missing document ID or analysis results");
      toast({
        title: "Cannot Save Insights",
        description: "Missing required data to save insights. Try reanalyzing the document.",
        variant: "destructive",
      });
      return;
    }
    
    // Format the insights for saving
    const insights = {
      strengths: analysisResults.strengths || [],
      developmentAreas: analysisResults.developmentAreas || [],
      summary: analysisResults.summary || "Assessment analysis complete.",
      recommendations: analysisResults.recommendations || [],
      blindSpots: analysisResults.blindSpots || [],
      hiddenStrengths: analysisResults.hiddenStrengths || [],
      processingMethod: 'improved',
      extractionMethod: 'openai',
      textLength: processingResults?.text?.length || 0,
    };
    
    // Call the mutation to save insights
    saveInsightsMutation.mutate({ 
      documentId: currentDocumentId, 
      insights 
    });
  };
  
  // Effect to handle tab change to insights
  useEffect(() => {
    // When switching to the insights tab, ensure data is fresh
    if (activeTab === "insights" && assessmentsWithInsights.length === 0) {
      // Refetch documents data when switching to insights tab but no data is available
      console.log("Insights tab active but no insights found, refetching data");
      refetchDocuments();
    }
    
    if (activeTab === "insights") {
      console.log("Insights tab active, found", assessmentsWithInsights.length, "documents with insights");
    }
  }, [activeTab, assessmentsWithInsights.length, refetchDocuments]);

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
        // Log the success event
        console.log("Analysis saved successfully, beginning navigation process");
        
        // First reset forms to clear state
        resetForm();
        
        // Then invalidate queries to refresh data
        queryClient.invalidateQueries({ queryKey: ['/api/documents'] });
        
        // Show loading toast
        toast({
          title: "Analysis Complete",
          description: "Analysis saved! Loading insights now...",
        });
        
        // Execute a series of steps with delays to ensure everything is loaded
        setTimeout(async () => {
          try {
            // First invalidate the cache
            console.log("Invalidating query cache");
            queryClient.invalidateQueries({ queryKey: ['/api/documents'] });
            
            // Then explicitly refetch with force option
            console.log("Forcing document data refetch");
            const refreshedData = await refetchDocuments();
            
            console.log("Refetch complete, data:", refreshedData);
            
            // Direct fetch as a backup to ensure we have the latest data
            console.log("Making direct fetch as backup");
            const directResponse = await fetch('/api/documents');
            if (directResponse.ok) {
              const directData = await directResponse.json();
              console.log("Direct fetch results:", directData);
            }
            
            // Set the new document ID for highlighting
            console.log("Setting new document ID for highlighting:", currentDocumentId);
            setNewInsightId(currentDocumentId);
            
            // Now navigate to insights tab
            console.log("Setting active tab to insights");
            setActiveTab("insights");
            
            // After a delay, show success message
            setTimeout(() => {
              // Do one more refetch to be absolutely sure
              console.log("Final data refresh");
              refetchDocuments();
              
              toast({
                title: "Insights Ready",
                description: "Your assessment insights are now available for review.",
              });
              
              // Log for debugging
              console.log("Navigation complete, insights should be visible");
              
              // Clear the highlight effect after 3 seconds
              setTimeout(() => {
                setNewInsightId(null);
              }, 3000);
            }, 1000);
          } catch (error) {
            console.error("Error during refetch process:", error);
            toast({
              title: "Error Loading Insights",
              description: "There was a problem loading your insights. Please try refreshing the page.",
              variant: "destructive"
            });
          }
        }, 800);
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
    console.log('Processing file:', file?.name, file?.size, file?.type);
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
      
      if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
        console.warn('File may not be a PDF:', file.type, file.name);
        // We'll still try to process it, but show a warning
        toast({
          title: "Warning: Not a PDF?",
          description: "The selected file doesn't appear to be a PDF. Processing may fail.",
          variant: "destructive"
        });
      }
      
      // Create form data with the file
      const formData = new FormData();
      formData.append('pdfFile', file);
      
      console.log('Uploading file:', {
        name: file.name,
        size: file.size,
        type: file.type
      });

      // Use the improved debug assessment route with proper content-type header
      // Note: DO NOT set Content-Type manually, let the browser set it with the boundary
      console.log('Sending request to /api/debug-assessment-improved/test-pdf-processing');
      const response = await fetch('/api/debug-assessment-improved/test-pdf-processing', {
        method: 'POST',
        body: formData,
        credentials: 'include',
      });

      // Log response status
      console.log('Response status:', response.status, response.statusText);
      
      // Check content type
      const contentType = response.headers.get('content-type');
      console.log('Response content type:', contentType);
      
      // Try to get response as text first for debugging
      let responseText = '';
      try {
        responseText = await response.text();
        console.log('Response text (first 100 chars):', responseText.substring(0, 100));
      } catch (textError) {
        console.error('Error getting response text:', textError);
      }
      
      // Parse JSON from text
      let data;
      try {
        if (responseText) {
          data = JSON.parse(responseText);
        } else {
          throw new Error('Empty response received from server');
        }
      } catch (jsonError) {
        console.error('Error parsing JSON response:', jsonError);
        throw new Error(`Server returned invalid JSON: ${responseText.substring(0, 100) || '(empty response)'}...`);
      }
      
      if (!response.ok) {
        throw new Error(data.error || `Failed to process PDF file: ${response.status} ${response.statusText}`);
      }

      console.log('Process results:', data);
      setProcessingResults(data);
      toast({
        title: "Processing Complete",
        description: "Your assessment document has been processed. You can now analyze it for insights.",
      });
    } catch (err) {
      console.error('Error processing file:', err);
      setProcessingError(err instanceof Error ? err.message : 'An unknown error occurred');
      toast({
        title: "Processing Failed",
        description: err instanceof Error ? err.message : 'An unknown error occurred',
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  // Analyze the PDF to extract insights
  const handleAnalyzeFile = async () => {
    if (!file) {
      setProcessingError('Please select a PDF file first');
      return;
    }

    setIsAnalyzing(true);
    setProcessingError(null);
    
    try {
      // First, check if this file has already been analyzed by searching for existing documents
      if (Array.isArray(documents)) {
        const existingAnalyzedDoc = documents.find(doc => 
          doc.documentType === 'assessment' && 
          doc.title === file.name && 
          doc.metadata?.assessmentInsights
        );
        
        if (existingAnalyzedDoc) {
          toast({
            title: "Already Analyzed",
            description: "This document has already been analyzed. Viewing existing insights.",
          });
          
          // Navigate to the insights tab and highlight this document
          setNewInsightId(existingAnalyzedDoc.id);
          setActiveTab("insights");
          
          // Clean up the analysis UI
          resetForm();
          
          // Stop the analysis process
          setIsAnalyzing(false);
          return;
        }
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
          console.log(`Using existing document ID ${existingDoc.id} for analysis`);
          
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
        
        // Note: DO NOT set Content-Type header manually, let the browser set it with boundary parameter
        const uploadResponse = await fetch('/api/documents/upload', {
          method: 'POST',
          credentials: 'include',
          body: uploadFormData,
        });
        
        if (!uploadResponse.ok) {
          const errorText = await uploadResponse.text();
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

      // Step 2: Analyze the file using our improved debug endpoint
      const formData = new FormData();
      formData.append('pdfFile', file);

      // Note: Critical - DO NOT set Content-Type manually, let the browser set it with boundary
      const response = await fetch('/api/debug-assessment-improved/test-pdf-analysis', {
        method: 'POST',
        body: formData,
        credentials: 'include',
      });
      
      // Check for HTTP errors first
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Analysis failed with status ${response.status}: ${response.statusText}`);
      }
      
      // Parse the JSON response carefully
      let data;
      try {
        data = await response.json();
      } catch (error) {
        const jsonError = error as Error;
        throw new Error(`Failed to parse API response as JSON: ${jsonError.message}`);
      }
      
      // Check for API-level errors
      if (!data.success) {
        throw new Error(data.error || 'Analysis failed without specific error message');
      }

      // Store the analysis results
      setAnalysisResults(data.data || data);
      
      toast({
        title: "Analysis Complete",
        description: "Your assessment document has been successfully analyzed. Review the results and save them to continue.",
      });
    } catch (err) {
      console.error('Error analyzing file:', err);
      setProcessingError(err instanceof Error ? err.message : 'An unknown error occurred');
      
      toast({
        title: "Analysis Failed",
        description: err instanceof Error ? err.message : 'An unknown error occurred',
        variant: "destructive",
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Show loading state while documents are loading
  if (isLoadingDocuments) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-96">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="container mx-auto p-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: 360-Degree Assessment Analysis - 5 columns */}
          <div className="lg:col-span-5">
            <Card className="h-full shadow-md">
              <CardHeader>
                <CardTitle>360-Degree Feedback Analysis</CardTitle>
                <CardDescription>
                  Compare your self-assessment with feedback from others
                </CardDescription>
              </CardHeader>
              <CardContent>
                {/* Display UserProfileAssessmentInsights component here */}
                {user?.id && (
                  <div className="-mt-4">
                    <UserProfileAssessmentInsights userId={user.id} />
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
          
          {/* Right Column: Document Analysis - 7 columns */}
          <div className="lg:col-span-7">
            <Card className="shadow-md mb-6">
              <CardHeader>
                <CardTitle>Document Analysis</CardTitle>
                <CardDescription>
                  Upload and analyze assessment reports to gain insights about strengths and development areas
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                  <TabsList className="grid w-full grid-cols-3">
                    <TabsTrigger value="upload">Upload & Analyze</TabsTrigger>
                    <TabsTrigger value="insights">Document Insights</TabsTrigger>
                    <TabsTrigger value="history">Report Library</TabsTrigger>
                  </TabsList>
                
                {/* Upload & Analyze Tab */}
                <TabsContent value="upload" className="space-y-6 mt-6">
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                    <div className="flex gap-3">
                      <FileSearch className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
                      <div>
                        <h4 className="font-medium text-blue-800 mb-1">Smart Assessment Analysis</h4>
                        <p className="text-sm text-blue-700 mb-2">
                          Upload your assessment report to generate insights about your strengths and development areas.
                        </p>
                        <div className="text-xs text-blue-600 flex items-start gap-1">
                          <InfoIcon className="h-3 w-3 flex-shrink-0 mt-0.5" />
                          <span>For best results, upload a PDF assessment report from a professional assessment provider.</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="grid gap-6 p-4 border rounded-lg">
                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="pdf-file" className="text-base font-medium">
                          Upload Assessment PDF
                        </Label>
                        <div className="mt-2">
                          <Input
                            ref={fileInputRef}
                            id="pdf-file"
                            type="file"
                            accept=".pdf"
                            onChange={handleFileChange}
                            className="cursor-pointer"
                          />
                        </div>
                        {file && (
                          <div className="mt-2 text-sm text-gray-600">
                            Selected file: {file.name} ({(file.size / 1024 / 1024).toFixed(2)} MB)
                          </div>
                        )}
                      </div>
                      
                      <div className="flex flex-wrap gap-3">
                        <Button
                          onClick={handleProcessFile}
                          disabled={!file || isProcessing}
                          className="flex items-center"
                        >
                          {isProcessing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                          {isProcessing ? 'Processing...' : 'Process PDF'}
                        </Button>
                        
                        <Button
                          onClick={handleAnalyzeFile}
                          disabled={!file || isAnalyzing}
                          variant="secondary"
                          className="flex items-center"
                        >
                          {isAnalyzing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                          {isAnalyzing ? 'Analyzing...' : 'Analyze with AI'}
                        </Button>
                        
                        <Button
                          onClick={resetForm}
                          variant="outline"
                          className="flex items-center"
                        >
                          Reset
                        </Button>
                      </div>
                      
                      {processingError && (
                        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mt-4">
                          <div className="flex items-start gap-3">
                            <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
                            <div>
                              <h4 className="font-medium text-red-800 mb-1">Error</h4>
                              <p className="text-sm text-red-700">{processingError}</p>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                    
                    {/* Analysis Results Section - Show Save button when results are available */}
                    {analysisResults && (
                      <div className="mt-6 flex justify-center">
                        <div className="bg-green-50 border border-green-200 rounded-lg p-4 w-full max-w-md text-center">
                          <CheckCircle className="h-8 w-8 text-green-600 mx-auto mb-2" />
                          <h3 className="text-lg font-semibold text-green-800 mb-2">Analysis Complete</h3>
                          <p className="text-sm text-green-700 mb-4">
                            Your assessment has been successfully analyzed. Click the button below to save and view insights.
                          </p>
                          <Button 
                            onClick={handleSaveAnalysis}
                            className="flex items-center mx-auto"
                          >
                            <Save className="mr-2 h-4 w-4" />
                            Save Analysis & Continue
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                </TabsContent>
                
                {/* Assessment Insights Tab */}
                <TabsContent value="insights" className="space-y-6 mt-6" id="insights-tab" data-testid="insights-tab">
                  <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
                    <div className="flex items-start gap-3">
                      <CheckCircle className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
                      <div>
                        <h4 className="font-medium text-green-800 mb-1">Document Insights</h4>
                        <p className="text-sm text-green-700">
                          Review your saved assessment insights and use them to plan your development goals.
                        </p>
                      </div>
                    </div>
                  </div>
                  
                  {assessmentsWithInsights.length > 0 ? (
                    <div className="space-y-8">
                      {assessmentsWithInsights.map((doc) => (
                        <Card 
                          key={doc.id} 
                          className={`shadow-sm ${newInsightId === doc.id ? 'animate-pulse border-2 border-green-500 shadow-lg' : ''}`}
                        >
                          <CardHeader className="pb-2">
                            <div className="flex justify-between items-center">
                              <CardTitle className="text-lg flex items-center">
                                <FileText className="h-5 w-5 mr-2 text-primary" />
                                {doc.title}
                              </CardTitle>
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-8"
                                onClick={() => window.open(doc.url, '_blank')}
                              >
                                <Download className="h-4 w-4 mr-1" />
                                Download
                              </Button>
                            </div>
                            {doc.metadata?.uploadDate && (
                              <CardDescription>
                                Analyzed on {new Date(doc.metadata.uploadDate).toLocaleDateString()}
                              </CardDescription>
                            )}
                          </CardHeader>
                          <CardContent className="space-y-4">
                            {/* Summary */}
                            {doc.metadata?.assessmentInsights?.summary && (
                              <div className="mb-4">
                                <h5 className="text-sm font-semibold text-gray-700 mb-2">Summary</h5>
                                <p className="text-sm text-gray-600">{doc.metadata.assessmentInsights.summary}</p>
                              </div>
                            )}
                            
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                              {/* Strengths */}
                              {doc.metadata?.assessmentInsights?.strengths && doc.metadata.assessmentInsights.strengths.length > 0 && (
                                <div className="bg-green-50 rounded-lg p-4">
                                  <h5 className="text-sm font-semibold text-gray-700 mb-2 flex items-center">
                                    <ThumbsUp className="h-4 w-4 text-green-600 mr-2" />
                                    Key Strengths
                                  </h5>
                                  <ul className="text-sm space-y-1 pl-4 list-disc">
                                    {Array.isArray(doc.metadata.assessmentInsights.strengths) && 
                                      doc.metadata.assessmentInsights.strengths.map((strength: string | CompetencyItem, i: number) => (
                                      <li key={i} className="text-gray-600">
                                        {typeof strength === 'string'
                                          ? strength
                                          : 'competency' in strength 
                                            ? <><strong>{strength.competency}:</strong> {strength.description}</>
                                            : JSON.stringify(strength)
                                        }
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              )}
                              
                              {/* Development Areas */}
                              {doc.metadata?.assessmentInsights?.developmentAreas && doc.metadata.assessmentInsights.developmentAreas.length > 0 && (
                                <div className="bg-amber-50 rounded-lg p-4">
                                  <h5 className="text-sm font-semibold text-gray-700 mb-2 flex items-center">
                                    <Target className="h-4 w-4 text-amber-600 mr-2" />
                                    Development Areas
                                  </h5>
                                  <ul className="text-sm space-y-1 pl-4 list-disc">
                                    {Array.isArray(doc.metadata.assessmentInsights.developmentAreas) && 
                                      doc.metadata.assessmentInsights.developmentAreas.map((area: string | CompetencyItem, i: number) => (
                                      <li key={i} className="text-gray-600">
                                        {typeof area === 'string'
                                          ? area
                                          : 'competency' in area
                                            ? (
                                              <>
                                                <strong>{area.competency}:</strong> {area.description}
                                                {area.advice && <div className="mt-1 text-sm text-blue-600 italic">Advice: {area.advice}</div>}
                                              </>
                                            )
                                            : JSON.stringify(area)
                                        }
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              )}
                            </div>
                            
                            {/* Recommendations */}
                            {doc.metadata?.assessmentInsights?.recommendations && (
                              Array.isArray(doc.metadata.assessmentInsights.recommendations) ? 
                              doc.metadata.assessmentInsights.recommendations.length > 0 : 
                              doc.metadata.assessmentInsights.recommendations
                            ) && (
                              <div className="bg-purple-50 rounded-lg p-4 mt-4">
                                <h5 className="text-sm font-semibold text-gray-700 mb-2 flex items-center">
                                  <Lightbulb className="h-4 w-4 text-purple-600 mr-2" />
                                  Recommendations
                                </h5>
                                <ul className="text-sm space-y-1 pl-4 list-disc">
                                  {Array.isArray(doc.metadata.assessmentInsights.recommendations) ? (
                                    doc.metadata.assessmentInsights.recommendations.map((rec: string | RecommendationItem, i: number) => (
                                      <li key={i} className="text-gray-600">
                                        {typeof rec === 'string' 
                                          ? rec 
                                          : 'text' in rec ? rec.text : JSON.stringify(rec)
                                        }
                                      </li>
                                    ))
                                  ) : (
                                    <li className="text-gray-600">{doc.metadata.assessmentInsights.recommendations}</li>
                                  )}
                                </ul>
                              </div>
                            )}
                            
                            <div className="flex justify-end mt-6">
                              <Button
                                onClick={() => navigate('/skills-objectives')}
                                className="flex items-center"
                              >
                                <ArrowRight className="mr-2 h-4 w-4" />
                                Set Development Goals
                              </Button>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-10 border rounded-lg bg-gray-50">
                      <div className="flex flex-col items-center">
                        <FileSearch className="h-12 w-12 text-gray-400 mb-3" />
                        <h3 className="text-lg font-semibold text-gray-700 mb-2">No Assessment Reports</h3>
                        <p className="text-sm text-gray-500 max-w-md mx-auto mb-6">
                          You haven't analyzed any assessment documents yet. Upload a document in the "Upload & Analyze" tab to get started.
                        </p>
                        <Button onClick={() => setActiveTab("upload")} variant="outline">
                          Go to Upload
                        </Button>
                      </div>
                    </div>
                  )}
                </TabsContent>
                
                {/* Report Library Tab */}
                <TabsContent value="history" className="mt-6">
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                    <div className="flex items-start gap-3">
                      <LibraryIcon className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
                      <div>
                        <h4 className="font-medium text-blue-800 mb-1">Assessment Report Library</h4>
                        <p className="text-sm text-blue-700">
                          Browse and manage all your uploaded assessment documents.
                        </p>
                      </div>
                    </div>
                  </div>
                  
                  {documents.filter(doc => doc.documentType === 'assessment').length > 0 ? (
                    <div className="space-y-4">
                      {/* All assessment documents */}
                      {documents
                        .filter(doc => doc.documentType === 'assessment')
                        .sort((a, b) => b.id - a.id) // Sort by newest first
                        .map((doc) => (
                        <div key={doc.id} className="border rounded-lg p-4 flex flex-col md:flex-row gap-4 items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-start gap-3">
                              <FileText className="h-5 w-5 text-primary flex-shrink-0 mt-1" />
                              <div>
                                <h4 className="font-medium text-gray-800">{doc.title}</h4>
                                {doc.metadata?.uploadDate && (
                                  <p className="text-xs text-gray-500">
                                    Uploaded on {new Date(doc.metadata.uploadDate).toLocaleDateString()}
                                  </p>
                                )}
                                <div className="mt-2 flex flex-wrap gap-2">
                                  <Badge variant={doc.metadata?.assessmentInsights ? "default" : "outline"}>
                                    {doc.metadata?.assessmentInsights ? "Analyzed" : "Not Analyzed"}
                                  </Badge>
                                  {doc.metadata?.fileSize && (
                                    <Badge variant="outline" className="text-xs">
                                      {(doc.metadata.fileSize / 1024 / 1024).toFixed(2)} MB
                                    </Badge>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                          
                          <div className="flex gap-2 self-end md:self-center">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => window.open(doc.url, '_blank')}
                            >
                              <Download className="h-4 w-4 mr-1" />
                              Download
                            </Button>
                            
                            {doc.metadata?.assessmentInsights ? (
                              <Button
                                size="sm"
                                onClick={() => {
                                  setNewInsightId(doc.id);
                                  setActiveTab("insights");
                                  setTimeout(() => setNewInsightId(null), 3000);
                                }}
                              >
                                <FileSearch className="h-4 w-4 mr-1" />
                                View Insights
                              </Button>
                            ) : (
                              <Button
                                size="sm"
                                variant="secondary"
                                onClick={() => {
                                  // Set this document as the active one for analysis
                                  if (fileInputRef.current) {
                                    fileInputRef.current.value = '';
                                  }
                                  setFile(null);
                                  setCurrentDocumentId(doc.id);
                                  setActiveTab("upload");
                                  toast({
                                    title: "Ready for Analysis",
                                    description: `Selected "${doc.title}" for analysis. Upload the file again to continue.`
                                  });
                                }}
                              >
                                <ArrowRight className="h-4 w-4 mr-1" />
                                Analyze
                              </Button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-10 border rounded-lg bg-gray-50">
                      <div className="flex flex-col items-center">
                        <FileText className="h-12 w-12 text-gray-400 mb-3" />
                        <h3 className="text-lg font-semibold text-gray-700 mb-2">No Documents</h3>
                        <p className="text-sm text-gray-500 max-w-md mx-auto mb-6">
                          You haven't uploaded any assessment documents yet. Upload a document in the "Upload & Analyze" tab to get started.
                        </p>
                        <Button onClick={() => setActiveTab("upload")} variant="outline">
                          Go to Upload
                        </Button>
                      </div>
                    </div>
                  )}
                </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}