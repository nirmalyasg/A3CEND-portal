import { useState, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { 
  Loader2, ArrowRight, ThumbsUp, Award, Lightbulb, Target,
  CheckCircle, AlertCircle, Save, FileSearch, Info as InfoIcon, 
  FileText, Download, ChevronDown, ChevronUp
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
      strengths: string[];
      developmentAreas: string[];
      summary: string;
      recommendations: string[];
      blindSpots?: string[];
      hiddenStrengths?: string[];
      processingMethod?: 'standard' | 'chunked';
      extractionMethod?: string;
      textLength?: number;
    };
  };
};

export default function AssessmentAnalysisPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [activeTab, setActiveTab] = useState<string>("upload");
  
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
  const { data: documents, isLoading: isLoadingDocuments } = useQuery<Document[]>({
    queryKey: ['/api/documents'],
  });
  
  // Find assessments with insights for the insights tab
  const assessmentsWithInsights = Array.isArray(documents) 
    ? documents.filter(doc => doc.documentType === 'assessment' && doc.metadata?.assessmentInsights)
    : [];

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
        toast({
          title: "Insights Saved",
          description: "The assessment insights have been successfully saved. You can view them in the Insights tab.",
        });
        
        // Refetch documents to update with new metadata
        queryClient.invalidateQueries({ queryKey: ['/api/documents'] });
        
        // Reset the advanced PDF processing UI
        resetForm();
        
        // Move to insights tab
        setActiveTab("insights");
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
      setFile(e.target.files[0]);
      setProcessingResults(null);
      setAnalysisResults(null);
      setProcessingError(null);
    }
  };

  // Process PDF file to extract text
  const handleProcessFile = async () => {
    console.log('Processing file:', file?.name);
    if (!file) {
      setProcessingError('Please select a PDF file first');
      return;
    }

    setIsProcessing(true);
    setProcessingError(null);
    
    try {
      const formData = new FormData();
      formData.append('pdfFile', file);

      // Use the improved debug assessment route
      const response = await fetch('/api/debug-assessment-improved/test-pdf-processing', {
        method: 'POST',
        body: formData,
        credentials: 'include',
      });

      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Failed to process PDF file');
      }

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
      // Step 1: Upload the file as a document if we don't have a document ID yet
      if (!currentDocumentId) {
        const uploadFormData = new FormData();
        uploadFormData.append('document', file);
        uploadFormData.append('title', file.name || 'Assessment Report');
        uploadFormData.append('documentType', 'assessment');
        uploadFormData.append('description', 'Uploaded for analysis');
        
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
        description: err instanceof Error ? err.message : 'An unknown error occurred during analysis',
        variant: "destructive",
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Reset the form and processing state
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

  // Handle saving the analysis results
  const handleSaveAnalysis = () => {
    if (!currentDocumentId || !analysisResults) {
      toast({
        title: "Cannot Save Analysis",
        description: "No document or analysis results available to save.",
        variant: "destructive",
      });
      return;
    }
    
    // Prepare the insights data from the analysis results
    const insights = {
      summary: analysisResults.summary || "",
      strengths: analysisResults.strengths || [],
      developmentAreas: analysisResults.developmentAreas || [],
      recommendations: analysisResults.recommendations || [],
      blindSpots: analysisResults.blindSpots || [],
      hiddenStrengths: analysisResults.hiddenStrengths || [],
      processingMethod: analysisResults.processingMethod || "standard",
      textLength: analysisResults.textLength,
    };
    
    // Save the insights
    saveInsightsMutation.mutate({ 
      documentId: currentDocumentId, 
      insights: insights 
    });
  };

  // Toggle section expansion
  const toggleSection = (section: string) => {
    setIsExpanded(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  // Loading state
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
        <Card className="shadow-md mb-6">
          <CardHeader>
            <CardTitle>Assessment Analysis</CardTitle>
            <CardDescription>
              Upload and analyze assessment reports to gain insights about strengths and development areas
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="upload">Upload & Analyze</TabsTrigger>
                <TabsTrigger value="insights">Assessment Insights</TabsTrigger>
                <TabsTrigger value="history">History</TabsTrigger>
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
                  
                  {/* Analysis Results Section */}
                  {analysisResults && (
                    <div className="space-y-6 border-t pt-6 mt-6">
                      <div className="flex items-center justify-between">
                        <h3 className="text-lg font-semibold">Analysis Results</h3>
                        <Button 
                          onClick={handleSaveAnalysis}
                          className="flex items-center"
                        >
                          <Save className="mr-2 h-4 w-4" />
                          Save Analysis & Continue
                        </Button>
                      </div>
                      
                      <div className="space-y-4">
                        {/* Summary Section */}
                        <Collapsible 
                          open={isExpanded.summary} 
                          className="border rounded-lg"
                        >
                          <CollapsibleTrigger className="flex items-center justify-between w-full p-4 text-left">
                            <div className="flex items-center">
                              <Badge className="mr-2 bg-blue-100 text-blue-800 hover:bg-blue-100">Summary</Badge>
                              <span className="font-medium">Assessment Overview</span>
                            </div>
                            {isExpanded.summary ? 
                              <ChevronUp className="h-5 w-5" /> : 
                              <ChevronDown className="h-5 w-5" />
                            }
                          </CollapsibleTrigger>
                          <CollapsibleContent className="p-4 pt-0 border-t">
                            <p className="text-gray-700">
                              {analysisResults.summary || "No summary available"}
                            </p>
                          </CollapsibleContent>
                        </Collapsible>
                        
                        {/* Strengths Section */}
                        <Collapsible 
                          open={isExpanded.strengths} 
                          className="border rounded-lg"
                        >
                          <CollapsibleTrigger className="flex items-center justify-between w-full p-4 text-left">
                            <div className="flex items-center">
                              <Badge className="mr-2 bg-green-100 text-green-800 hover:bg-green-100">Strengths</Badge>
                              <span className="font-medium">Key Strengths Identified</span>
                            </div>
                            {isExpanded.strengths ? 
                              <ChevronUp className="h-5 w-5" /> : 
                              <ChevronDown className="h-5 w-5" />
                            }
                          </CollapsibleTrigger>
                          <CollapsibleContent className="p-4 pt-0 border-t">
                            {analysisResults.strengths && analysisResults.strengths.length > 0 ? (
                              <ul className="space-y-2 list-disc pl-5">
                                {analysisResults.strengths.map((strength: any, index: number) => (
                                  <li key={index} className="text-gray-700">
                                    {typeof strength === 'string' 
                                      ? strength 
                                      : strength.competency 
                                        ? <><strong>{strength.competency}:</strong> {strength.description}</>
                                        : JSON.stringify(strength)
                                    }
                                  </li>
                                ))}
                              </ul>
                            ) : (
                              <p className="text-gray-500 italic">No strengths identified</p>
                            )}
                          </CollapsibleContent>
                        </Collapsible>
                        
                        {/* Development Areas Section */}
                        <Collapsible 
                          open={isExpanded.developmentAreas} 
                          className="border rounded-lg"
                        >
                          <CollapsibleTrigger className="flex items-center justify-between w-full p-4 text-left">
                            <div className="flex items-center">
                              <Badge className="mr-2 bg-amber-100 text-amber-800 hover:bg-amber-100">Development</Badge>
                              <span className="font-medium">Development Areas</span>
                            </div>
                            {isExpanded.developmentAreas ? 
                              <ChevronUp className="h-5 w-5" /> : 
                              <ChevronDown className="h-5 w-5" />
                            }
                          </CollapsibleTrigger>
                          <CollapsibleContent className="p-4 pt-0 border-t">
                            {analysisResults.developmentAreas && analysisResults.developmentAreas.length > 0 ? (
                              <ul className="space-y-2 list-disc pl-5">
                                {analysisResults.developmentAreas.map((area: any, index: number) => (
                                  <li key={index} className="text-gray-700">
                                    {typeof area === 'string'
                                      ? area
                                      : area.competency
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
                            ) : (
                              <p className="text-gray-500 italic">No development areas identified</p>
                            )}
                          </CollapsibleContent>
                        </Collapsible>
                        
                        {/* Recommendations Section */}
                        <Collapsible 
                          open={isExpanded.recommendations} 
                          className="border rounded-lg"
                        >
                          <CollapsibleTrigger className="flex items-center justify-between w-full p-4 text-left">
                            <div className="flex items-center">
                              <Badge className="mr-2 bg-purple-100 text-purple-800 hover:bg-purple-100">Recommendations</Badge>
                              <span className="font-medium">Action Recommendations</span>
                            </div>
                            {isExpanded.recommendations ? 
                              <ChevronUp className="h-5 w-5" /> : 
                              <ChevronDown className="h-5 w-5" />
                            }
                          </CollapsibleTrigger>
                          <CollapsibleContent className="p-4 pt-0 border-t">
                            {analysisResults.recommendations && analysisResults.recommendations.length > 0 ? (
                              <ul className="space-y-2 list-disc pl-5">
                                {analysisResults.recommendations.map((rec: any, index: number) => (
                                  <li key={index} className="text-gray-700">
                                    {typeof rec === 'string' 
                                      ? rec 
                                      : rec.text || JSON.stringify(rec)}
                                  </li>
                                ))}
                              </ul>
                            ) : (
                              <p className="text-gray-500 italic">No recommendations identified</p>
                            )}
                          </CollapsibleContent>
                        </Collapsible>
                        
                        {/* Blind Spots Section */}
                        {analysisResults.blindSpots && analysisResults.blindSpots.length > 0 && (
                          <Collapsible 
                            open={isExpanded.blindSpots} 
                            className="border rounded-lg"
                          >
                            <CollapsibleTrigger className="flex items-center justify-between w-full p-4 text-left">
                              <div className="flex items-center">
                                <Badge className="mr-2 bg-red-100 text-red-800 hover:bg-red-100">Blind Spots</Badge>
                                <span className="font-medium">Potential Blind Spots</span>
                              </div>
                              {isExpanded.blindSpots ? 
                                <ChevronUp className="h-5 w-5" /> : 
                                <ChevronDown className="h-5 w-5" />
                              }
                            </CollapsibleTrigger>
                            <CollapsibleContent className="p-4 pt-0 border-t">
                              <ul className="space-y-2 list-disc pl-5">
                                {analysisResults.blindSpots.map((spot: any, index: number) => (
                                  <li key={index} className="text-gray-700">
                                    {typeof spot === 'string' 
                                      ? spot 
                                      : spot.text || JSON.stringify(spot)}
                                  </li>
                                ))}
                              </ul>
                            </CollapsibleContent>
                          </Collapsible>
                        )}
                        
                        {/* Hidden Strengths Section */}
                        {analysisResults.hiddenStrengths && analysisResults.hiddenStrengths.length > 0 && (
                          <Collapsible 
                            open={isExpanded.hiddenStrengths} 
                            className="border rounded-lg"
                          >
                            <CollapsibleTrigger className="flex items-center justify-between w-full p-4 text-left">
                              <div className="flex items-center">
                                <Badge className="mr-2 bg-indigo-100 text-indigo-800 hover:bg-indigo-100">Hidden Strengths</Badge>
                                <span className="font-medium">Underutilized Strengths</span>
                              </div>
                              {isExpanded.hiddenStrengths ? 
                                <ChevronUp className="h-5 w-5" /> : 
                                <ChevronDown className="h-5 w-5" />
                              }
                            </CollapsibleTrigger>
                            <CollapsibleContent className="p-4 pt-0 border-t">
                              <ul className="space-y-2 list-disc pl-5">
                                {analysisResults.hiddenStrengths.map((strength: any, index: number) => (
                                  <li key={index} className="text-gray-700">
                                    {typeof strength === 'string' 
                                      ? strength 
                                      : strength.competency 
                                        ? <><strong>{strength.competency}:</strong> {strength.description}</>
                                        : strength.text || JSON.stringify(strength)}
                                  </li>
                                ))}
                              </ul>
                            </CollapsibleContent>
                          </Collapsible>
                        )}
                        
                        {/* Processing Debug Info */}
                        <Collapsible 
                          open={isExpanded.debug} 
                          className="border rounded-lg"
                        >
                          <CollapsibleTrigger className="flex items-center justify-between w-full p-4 text-left">
                            <div className="flex items-center">
                              <Badge className="mr-2 bg-gray-100 text-gray-800 hover:bg-gray-100">Debug</Badge>
                              <span className="font-medium">Processing Information</span>
                            </div>
                            {isExpanded.debug ? 
                              <ChevronUp className="h-5 w-5" /> : 
                              <ChevronDown className="h-5 w-5" />
                            }
                          </CollapsibleTrigger>
                          <CollapsibleContent className="p-4 pt-0 border-t">
                            <div className="space-y-2 text-sm text-gray-600">
                              <p><strong>Processing Method:</strong> {analysisResults.processingMethod || "Standard"}</p>
                              {analysisResults.textLength && <p><strong>Text Length:</strong> {analysisResults.textLength} characters</p>}
                              {analysisResults.chunkCount && <p><strong>Chunk Count:</strong> {analysisResults.chunkCount}</p>}
                              {analysisResults.model && <p><strong>AI Model:</strong> {analysisResults.model}</p>}
                            </div>
                          </CollapsibleContent>
                        </Collapsible>
                      </div>
                    </div>
                  )}
                </div>
              </TabsContent>
              
              {/* Assessment Insights Tab */}
              <TabsContent value="insights" className="space-y-6 mt-6">
                <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
                  <div className="flex items-start gap-3">
                    <CheckCircle className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-medium text-green-800 mb-1">Assessment Insights</h4>
                      <p className="text-sm text-green-700">
                        Review your saved assessment insights and use them to plan your development goals.
                      </p>
                    </div>
                  </div>
                </div>
                
                {assessmentsWithInsights.length > 0 ? (
                  <div className="space-y-8">
                    {assessmentsWithInsights.map((doc) => (
                      <Card key={doc.id} className="shadow-sm">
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
                                  {doc.metadata.assessmentInsights.strengths.map((strength, i) => (
                                    <li key={i} className="text-gray-600">{strength}</li>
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
                                  {doc.metadata.assessmentInsights.developmentAreas.map((area, i) => (
                                    <li key={i} className="text-gray-600">{area}</li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>
                          
                          {/* Recommendations */}
                          {doc.metadata?.assessmentInsights?.recommendations && doc.metadata.assessmentInsights.recommendations.length > 0 && (
                            <div className="bg-purple-50 rounded-lg p-4 mt-4">
                              <h5 className="text-sm font-semibold text-gray-700 mb-2 flex items-center">
                                <Lightbulb className="h-4 w-4 text-purple-600 mr-2" />
                                Recommendations
                              </h5>
                              <ul className="text-sm space-y-1 pl-4 list-disc">
                                {doc.metadata.assessmentInsights.recommendations.map((rec, i) => (
                                  <li key={i} className="text-gray-600">{rec}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                          
                          <div className="flex justify-end mt-6">
                            <Button
                              onClick={() => window.location.href = '/skills-objectives'}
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
                  <div className="text-center py-10 border rounded-lg">
                    <Award className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-600 mb-1">No Assessment Insights Yet</h3>
                    <p className="text-gray-500 mb-6 max-w-md mx-auto">
                      You haven't analyzed any assessment reports yet. Upload and analyze an assessment to see insights here.
                    </p>
                    <Button
                      onClick={() => setActiveTab("upload")}
                      variant="outline"
                    >
                      Upload an Assessment
                    </Button>
                  </div>
                )}
              </TabsContent>
              
              {/* History Tab */}
              <TabsContent value="history" className="space-y-6 mt-6">
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                  <div className="flex items-start gap-3">
                    <FileText className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-medium text-blue-800 mb-1">Assessment Document History</h4>
                      <p className="text-sm text-blue-700">
                        View all your uploaded assessment documents, including those that haven't been analyzed yet.
                      </p>
                    </div>
                  </div>
                </div>
                
                {Array.isArray(documents) && documents.filter(doc => doc.documentType === 'assessment').length > 0 ? (
                  <div className="space-y-4">
                    {documents
                      .filter(doc => doc.documentType === 'assessment')
                      .map((doc) => (
                        <div 
                          key={doc.id} 
                          className="flex items-center justify-between border p-4 rounded-lg hover:bg-gray-50"
                        >
                          <div className="flex items-center">
                            <FileText className={`h-5 w-5 mr-3 ${doc.metadata?.assessmentInsights ? 'text-green-500' : 'text-gray-400'}`} />
                            <div>
                              <h5 className="font-medium">{doc.title}</h5>
                              <div className="flex items-center space-x-3 text-sm text-gray-500">
                                {doc.metadata?.uploadDate && (
                                  <span>Uploaded: {new Date(doc.metadata.uploadDate).toLocaleDateString()}</span>
                                )}
                                {doc.metadata?.assessmentInsights ? (
                                  <Badge variant="outline" className="bg-green-50 text-green-700 hover:bg-green-50">
                                    Analyzed
                                  </Badge>
                                ) : (
                                  <Badge variant="outline" className="bg-amber-50 text-amber-700 hover:bg-amber-50">
                                    Not Analyzed
                                  </Badge>
                                )}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center space-x-2">
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-8"
                              onClick={() => window.open(doc.url, '_blank')}
                            >
                              <Download className="h-4 w-4 mr-1" />
                              Download
                            </Button>
                            {!doc.metadata?.assessmentInsights && (
                              <Button
                                size="sm"
                                className="h-8"
                                onClick={() => {
                                  // Reset the form first
                                  resetForm();
                                  
                                  // Set active tab to upload
                                  setActiveTab("upload");
                                  
                                  // Show a toast with instructions
                                  toast({
                                    title: "Document Selected",
                                    description: "Please upload this document again for analysis."
                                  });
                                }}
                              >
                                Analyze
                              </Button>
                            )}
                          </div>
                        </div>
                      ))
                    }
                  </div>
                ) : (
                  <div className="text-center py-10 border rounded-lg">
                    <FileText className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-600 mb-1">No Assessment Documents</h3>
                    <p className="text-gray-500 mb-6">
                      You haven't uploaded any assessment documents yet.
                    </p>
                    <Button
                      onClick={() => setActiveTab("upload")}
                      variant="outline"
                    >
                      Upload an Assessment
                    </Button>
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}