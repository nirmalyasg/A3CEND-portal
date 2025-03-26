import { useState, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { HrmsProfile, TmsProfile } from "@shared/schema";
import { 
  Loader2, Building2, GraduationCap, Briefcase, Mail, Phone, 
  FileText, Upload, Trash2, Award, ArrowRight, 
  CheckCircle, Save, FileSearch, Check, AlertCircle,
  AlertTriangle, ChevronDown, Info as InfoIcon, Trophy
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { UserGoals } from "@/components/user-goals";
import { AssessmentInsightsCard } from "@/components/assessment-insights";

type CombinedProfile = {
  hrms: HrmsProfile;
  tms: TmsProfile;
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

export default function UserProfilePage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [uploadedDocumentId, setUploadedDocumentId] = useState<number | null>(null);

  const { data: profile, isLoading } = useQuery<CombinedProfile>({
    queryKey: [`/api/users/${user?.id}/profile`],
    enabled: !!user?.id,
  });

  const { data: documents, isLoading: isLoadingDocuments, refetch: refetchDocuments } = useQuery<Document[]>({
    queryKey: ['/api/documents'],
    enabled: !!user?.id,
  });
  
  // Fetch user's 360 assessment assignments
  const { data: assessmentAssignmentsData, isLoading: isLoadingAssessments } = useQuery<{ success: boolean, data: any[] }>({
    queryKey: ['/api/assessments-360/user/assignments'],
    enabled: !!user?.id,
  });
  
  // Get the most recent completed assessment assignment
  const mostRecentAssignment = assessmentAssignmentsData?.data && assessmentAssignmentsData.data.length > 0 
    ? [...assessmentAssignmentsData.data]
      .filter(assignment => assignment.status === "completed" && assignment.report)
      .sort((a, b) => {
        const dateA = a.completedAt ? new Date(a.completedAt) : new Date(0);
        const dateB = b.completedAt ? new Date(b.completedAt) : new Date(0);
        return dateB.getTime() - dateA.getTime();
      })[0]
    : undefined;
  
  // Determine active step without useEffect
  let initialStep: 1 | 2 | 3 = 1;
  
  if (documents?.length) {
    const hasAssessment = documents.some(doc => doc.documentType === 'assessment');
    if (hasAssessment) {
      const assessmentWithInsights = documents.find(
        doc => doc.documentType === 'assessment' && doc.metadata?.assessmentInsights
      );
      
      if (assessmentWithInsights) {
        initialStep = 3; // Has assessment with insights -> show goals
      } else {
        initialStep = 2; // Has assessment but no insights -> show analysis step
      }
    }
  }
  
  // Determine if we just uploaded a document (to show success message)
  const justUploaded = !!uploadedDocumentId;
  
  const [activeStep, setActiveStep] = useState<1 | 2 | 3>(initialStep);
  
  // Advanced PDF processing state
  const [file, setFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [processingResults, setProcessingResults] = useState<any>(null);
  const [analysisResults, setAnalysisResults] = useState<any>(null);
  const [processingError, setProcessingError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const uploadDocumentMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      try {
        const response = await fetch('/api/documents/upload', {
          method: 'POST',
          credentials: 'include',
          body: formData,
        });

        const data = await response.json();
        if (!response.ok) {
          return { error: data.message || 'Failed to upload document' };
        }
        return data;
      } catch (error) {
        console.error("Upload error:", error);
        return { error: 'Failed to upload document' };
      }
    },
    onSuccess: (result) => {
      if ('error' in result) {
        toast({
          title: "Upload Failed",
          description: result.error,
          variant: "destructive",
        });
        return;
      }

      queryClient.invalidateQueries({ queryKey: ['/api/documents'] });
      
      // Set document ID for automatic analysis
      if (result.document?.id) {
        // We'll show a success message but won't automatically advance to the next step
        // This gives users time to see the upload confirmation
        
        // Store the document ID for later analysis
        setUploadedDocumentId(result.document.id);
        
        // Show a success toast with clearer instructions
        toast({
          title: "Document Uploaded Successfully",
          description: "Your assessment report is ready for analysis. Click 'Continue to Step 2' to proceed.",
        });
        
        // Refresh the document list to show the uploaded file
        queryClient.invalidateQueries({ queryKey: ['/api/documents'] });
      } else {
        toast({
          title: "Document Uploaded",
          description: "Your assessment report was uploaded successfully, but couldn't be prepared for analysis.",
          variant: "destructive",
        });
      }
    },
  });

  const deleteDocumentMutation = useMutation({
    mutationFn: async (documentId: number) => {
      const response = await fetch(`/api/documents/${documentId}`, {
        method: "DELETE", 
        credentials: 'include'
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to delete document');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/documents'] });
      toast({
        title: "Document Deleted",
        description: "The document has been successfully deleted.",
      });
    },
  });

  const extractSkillsMutation = useMutation({
    mutationFn: async (documentId: number) => {
      const response = await fetch(`/api/documents/${documentId}/extract-skills`);
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to extract skills');
      }
      return response.json();
    },
    onSuccess: (result) => {
      if (result.success && result.data.skills) {
        toast({
          title: "Skills Extracted",
          description: "Skills have been successfully extracted from your resume.",
        });
        // Refetch profile to update skills
        queryClient.invalidateQueries({ queryKey: [`/api/users/${user?.id}/profile`] });
      }
    },
    onError: (error: Error) => {
      toast({
        title: "Extraction Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });
  
  // Extract assessment insights mutation
  const extractAssessmentInsightsMutation = useMutation({
    mutationFn: async (documentId: number) => {
      const response = await fetch(`/api/documents/${documentId}/extract-assessment`);
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to extract assessment insights');
      }
      return response.json();
    },
    onSuccess: (result) => {
      if (result.success) {
        toast({
          title: "Assessment Analyzed",
          description: "The assessment has been successfully analyzed.",
        });
        // Refetch documents to update with new metadata
        queryClient.invalidateQueries({ queryKey: ['/api/documents'] });
        
        // Automatically move to the goal-setting step
        setActiveStep(3);
      }
    },
    onError: (error: Error) => {
      toast({
        title: "Analysis Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });
  
  // Save insights from advanced PDF processing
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
          description: "The assessment insights have been successfully saved.",
        });
        
        // Refetch documents to update with new metadata
        queryClient.invalidateQueries({ queryKey: ['/api/documents'] });
        
        // Reset the advanced PDF processing UI
        resetForm();
        
        // Move to goal-setting step
        setActiveStep(3);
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


  // Advanced PDF processing functions
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFile(e.target.files[0]);
      setProcessingResults(null);
      setAnalysisResults(null);
      setProcessingError(null);
    }
  };

  const handleProcessFile = async () => {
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
        credentials: 'include', // Add credentials for authentication
      });

      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Failed to process PDF file');
      }

      setProcessingResults(data);
    } catch (err) {
      setProcessingError(err instanceof Error ? err.message : 'An unknown error occurred');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleAnalyzeFile = async () => {
    if (!file) {
      setProcessingError('Please select a PDF file first');
      return;
    }

    setIsAnalyzing(true);
    setProcessingError(null);
    
    try {
      const formData = new FormData();
      formData.append('pdfFile', file);

      // Use the improved debug assessment route for full analysis
      const response = await fetch('/api/debug-assessment-improved/test-pdf-analysis', {
        method: 'POST',
        body: formData,
        credentials: 'include', // Add credentials for authentication
      });

      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Failed to analyze PDF file');
      }

      setAnalysisResults(data);
    } catch (err) {
      setProcessingError(err instanceof Error ? err.message : 'An unknown error occurred');
    } finally {
      setIsAnalyzing(false);
    }
  };
  
  // Function to save analysis results for the most recent assessment document
  const saveAnalysisResults = async (results: any) => {
    try {
      if (!mostRecentAssessment) {
        toast({
          title: "Error",
          description: "No assessment document found to save insights to.",
          variant: "destructive",
        });
        return;
      }
      
      // Save the analysis results to the most recent assessment document
      const response = await fetch(`/api/documents/${mostRecentAssessment.id}/update-insights`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          assessmentInsights: results
        })
      });
      
      if (!response.ok) {
        throw new Error(`Error saving assessment insights: ${response.statusText}`);
      }
      
      // Refetch documents to get the updated assessment document
      refetchDocuments();
      
      // Show success message
      toast({
        title: "Insights Saved",
        description: "Your assessment insights have been saved successfully.",
        variant: "default",
      });
      
      // Move to step 2
      setActiveStep(2);
      
    } catch (error) {
      console.error('Error saving analysis results:', error);
      toast({
        title: "Save Failed",
        description: `${error instanceof Error ? error.message : String(error)}`,
        variant: "destructive",
      });
    }
  };

  const resetForm = () => {
    setFile(null);
    setProcessingResults(null);
    setAnalysisResults(null);
    setProcessingError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleDocumentUpload = async (event: React.ChangeEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.target);

    // Basic validation before upload
    const title = formData.get('title') as string;
    const documentType = formData.get('documentType') as string;
    const files = event.target.document.files;

    if (!title?.trim()) {
      toast({
        title: "Validation Error",
        description: "Please enter a document title",
        variant: "destructive",
      });
      return;
    }

    if (!documentType) {
      toast({
        title: "Validation Error",
        description: "Please select a document type",
        variant: "destructive",
      });
      return;
    }

    if (!files || files.length === 0) {
      toast({
        title: "Validation Error",
        description: "Please select at least one file to upload",
        variant: "destructive",
      });
      return;
    }

    // Upload each file
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const fileFormData = new FormData();
      fileFormData.append('document', file);
      fileFormData.append('title', `${title}${files.length > 1 ? ` (${i + 1})` : ''}`);
      fileFormData.append('documentType', documentType);
      fileFormData.append('description', formData.get('description') as string || '');

      await uploadDocumentMutation.mutateAsync(fileFormData);
    }

    event.target.reset();
  };

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-96">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </DashboardLayout>
    );
  }

  if (!profile) {
    return (
      <DashboardLayout>
        <div className="text-center py-8">
          Profile not found
        </div>
      </DashboardLayout>
    );
  }

  // Check if the user has any assessment reports
  const hasAssessmentReports = Array.isArray(documents) && documents.some(doc => doc.documentType === 'assessment');
  
  // Find the most recent assessment report
  const mostRecentAssessment = Array.isArray(documents) 
    ? documents.filter(doc => doc.documentType === 'assessment')
      .sort((a, b) => {
        const dateA = a.metadata?.uploadDate ? new Date(a.metadata.uploadDate) : new Date(0);
        const dateB = b.metadata?.uploadDate ? new Date(b.metadata.uploadDate) : new Date(0);
        return dateB.getTime() - dateA.getTime();
      })[0]
    : undefined;
  
  // Render loading state
  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-96">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </DashboardLayout>
    );
  }

  // Render error state if profile not found
  if (!profile) {
    return (
      <DashboardLayout>
        <div className="text-center py-8">
          <AlertCircle className="mx-auto h-12 w-12 text-destructive mb-4" />
          <h2 className="text-xl font-semibold mb-2">Profile Not Found</h2>
          <p className="text-muted-foreground">
            We couldn't load your profile information. Please try again later.
          </p>
        </div>
      </DashboardLayout>
    );
  }
  
  return (
    <DashboardLayout>
      <div className="container mx-auto py-8">
        <h1 className="text-2xl font-bold mb-6">Profile & Goals</h1>

        {/* 360-Degree Assessment Results at the top */}
        {mostRecentAssignment && (
          <div className="mb-8">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Award className="h-5 w-5 text-primary" />
                  Your 360-Degree Assessment Results
                </CardTitle>
                <CardDescription>
                  Analysis of your most recent 360-degree assessment completed on {' '}
                  {mostRecentAssignment.completedAt 
                    ? new Date(mostRecentAssignment.completedAt).toLocaleDateString() 
                    : 'N/A'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isLoadingAssessments ? (
                  <div className="flex justify-center py-8">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                  </div>
                ) : (
                  <AssessmentInsightsCard assessmentId={mostRecentAssignment.id} />
                )}
              </CardContent>
            </Card>
          </div>
        )}

        <div className="grid gap-6">
          {/* Development Journey Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Trophy className="h-5 w-5" />
                Your Development Journey
              </CardTitle>
            </CardHeader>
            <CardContent>
              {!hasAssessmentReports ? (
                <div className="space-y-6">
                  {/* Step 1: Upload Assessment */}
                  <div className="rounded-lg border p-6 bg-muted/30">
                    <h3 className="text-lg font-semibold mb-2">Step 1: Upload Your Assessment Report</h3>
                    <p className="text-muted-foreground mb-4">
                      Before setting your goals, please upload your assessment report to get personalized insights and suggestions.
                    </p>
                    
                    <div className="p-4 bg-amber-50 border border-amber-200 rounded-md text-amber-800 mb-4">
                      <div className="flex items-start gap-3">
                        <InfoIcon className="h-5 w-5 mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="font-medium">Why upload assessment reports?</p>
                          <p className="text-sm mt-1">
                            Assessment reports help us understand your strengths and development areas, 
                            which allows us to provide personalized goal recommendations and targeted learning paths.
                          </p>
                        </div>
                      </div>
                    </div>
                    
                    <Tabs defaultValue="standard" className="w-full mb-4">
                      <TabsList className="mb-4 grid grid-cols-2">
                        <TabsTrigger value="standard">Standard Upload</TabsTrigger>
                        <TabsTrigger value="advanced">Advanced PDF Processing</TabsTrigger>
                      </TabsList>
                                
                      <TabsContent value="standard">
                        <form onSubmit={handleDocumentUpload} className="space-y-4">
                          <div className="grid gap-4">
                            <div>
                              <Label htmlFor="title">Assessment Title</Label>
                              <Input id="title" name="title" required placeholder="e.g., Leadership Assessment 2025" />
                            </div>
                            <div>
                              <Label htmlFor="documentType">Document Type</Label>
                              <Select name="documentType" defaultValue="assessment">
                                <SelectTrigger>
                                  <SelectValue placeholder="Select document type" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="assessment">Assessment Report</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                            <div>
                              <Label htmlFor="description">Description</Label>
                              <Textarea id="description" name="description" placeholder="Brief description of the assessment" />
                            </div>
                            <div>
                              <Label htmlFor="document">Upload Assessment Report (PDF)</Label>
                              <Input id="document" name="document" type="file" accept=".pdf" />
                            </div>
                            <Button type="submit" disabled={uploadDocumentMutation.isPending}>
                              {uploadDocumentMutation.isPending ? (
                                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                              ) : (
                                <Upload className="h-4 w-4 mr-2" />
                              )}
                              Upload Assessment Report
                            </Button>
                          </div>
                        </form>
                      </TabsContent>
                      
                      <TabsContent value="advanced">
                        <div className="space-y-4">
                          <div className="p-4 border border-gray-200 rounded-lg bg-gray-50">
                            <h5 className="font-medium mb-2">Advanced PDF Processing</h5>
                            <p className="text-sm text-gray-600 mb-4">
                              For longer or complex assessment reports (15+ pages), our advanced 
                              processing divides the document into meaningful sections and analyzes
                              each separately for more accurate insights.
                            </p>
                            <div className="bg-blue-50 border border-blue-100 rounded-md p-3 text-sm text-blue-700 mb-3">
                              <div className="flex items-start gap-2">
                                <InfoIcon className="h-4 w-4 mt-0.5 flex-shrink-0" />
                                <div>
                                  <p className="font-medium">How to use:</p>
                                  <ol className="list-decimal list-inside space-y-1 mt-1">
                                    <li>Upload a PDF assessment report</li>
                                    <li>Click "Process PDF" to extract and divide text</li>
                                    <li>Review chunks and click "Analyze PDF"</li>
                                    <li>Review insights and save results</li>
                                  </ol>
                                </div>
                              </div>
                            </div>
                            
                            <div className="space-y-6">
                              {/* Visual Step Progress */}
                              <div className="flex items-center mb-2">
                                <div className={`w-8 h-8 rounded-full flex items-center justify-center 
                                  ${!file ? 'bg-primary text-white' : 'bg-green-500 text-white'}`}>
                                  {!file ? '1' : <Check className="h-4 w-4" />}
                                </div>
                                <div className={`h-0.5 flex-grow mx-1 ${processingResults ? 'bg-green-500' : 'bg-gray-200'}`}></div>
                                <div className={`w-8 h-8 rounded-full flex items-center justify-center 
                                  ${!processingResults ? (file ? 'bg-primary text-white' : 'bg-gray-200 text-gray-500') : 'bg-green-500 text-white'}`}>
                                  {!processingResults ? '2' : <Check className="h-4 w-4" />}
                                </div>
                                <div className={`h-0.5 flex-grow mx-1 ${analysisResults ? 'bg-green-500' : 'bg-gray-200'}`}></div>
                                <div className={`w-8 h-8 rounded-full flex items-center justify-center 
                                  ${!analysisResults ? (processingResults ? 'bg-primary text-white' : 'bg-gray-200 text-gray-500') : 'bg-green-500 text-white'}`}>
                                  {!analysisResults ? '3' : <Check className="h-4 w-4" />}
                                </div>
                              </div>
                              
                              <div className="flex text-xs text-gray-500 justify-between px-1">
                                <span>Upload</span>
                                <span>Process</span>
                                <span>Analyze</span>
                              </div>
                              
                              <div>
                                <Label htmlFor="advanced-pdf-upload">Upload Assessment PDF</Label>
                                <Input 
                                  id="advanced-pdf-upload" 
                                  type="file" 
                                  accept=".pdf" 
                                  ref={fileInputRef}
                                  onChange={handleFileChange}
                                  className="mb-2"
                                />
                                {file && (
                                  <div className="text-xs text-gray-500 mb-2">
                                    Selected file: {file.name} ({Math.round(file.size / 1024)} KB)
                                  </div>
                                )}
                              </div>
                              
                              <div className="grid grid-cols-2 gap-2">
                                <Button 
                                  onClick={handleProcessFile} 
                                  disabled={!file || isProcessing}
                                  variant="outline"
                                >
                                  {isProcessing ? (
                                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                                  ) : (
                                    <FileText className="h-4 w-4 mr-2" />
                                  )}
                                  Process PDF
                                </Button>
                                
                                <Button 
                                  onClick={handleAnalyzeFile} 
                                  disabled={!processingResults || isAnalyzing}
                                  variant={processingResults ? "default" : "outline"}
                                >
                                  {isAnalyzing ? (
                                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                                  ) : (
                                    <Award className="h-4 w-4 mr-2" />
                                  )}
                                  Analyze PDF
                                </Button>
                              </div>
                              
                              {processingError && (
                                <div className="text-sm p-3 bg-red-50 border border-red-200 rounded text-red-700">
                                  <AlertTriangle className="h-4 w-4 inline mr-1" /> {processingError}
                                </div>
                              )}
                              
                              {/* Display Processing Results */}
                              {processingResults && (
                                <div className="mt-4 space-y-4">
                                  <div className="p-3 bg-green-50 border border-green-100 rounded-md text-green-700 text-sm">
                                    <CheckCircle className="h-4 w-4 inline mr-1" /> 
                                    PDF processed successfully! {processingResults.chunks?.length || 0} chunks identified.
                                  </div>
                                  
                                  <div className="border rounded-md">
                                    <div className="bg-muted p-2 flex justify-between items-center">
                                      <h5 className="text-sm font-medium">Document Chunks</h5>
                                      <Badge variant="outline">{processingResults.chunks?.length || 0} chunks</Badge>
                                    </div>
                                    <ScrollArea className="h-52 rounded-b-md">
                                      <div className="p-3 space-y-3">
                                        {processingResults.chunks?.map((chunk: any, index: number) => (
                                          <div key={index} className="text-xs border rounded p-2 bg-muted/30">
                                            <div className="flex justify-between items-center mb-1">
                                              <span className="font-semibold">
                                                {chunk.sectionTitle ? 
                                                  chunk.sectionTitle : 
                                                  `Chunk ${index + 1}`}
                                              </span>
                                              <Badge variant="outline" className="text-xs">
                                                {Math.round(chunk.text.length / 10) / 100}k chars
                                              </Badge>
                                            </div>
                                            <p className="truncate">{chunk.text}</p>
                                          </div>
                                        ))}
                                      </div>
                                    </ScrollArea>
                                  </div>
                                </div>
                              )}
                              
                              {/* Display Analysis Results */}
                              {analysisResults && (
                                <div className="mt-4 space-y-4">
                                  <div className="p-3 bg-blue-50 border border-blue-100 rounded-md text-blue-700 text-sm">
                                    <CheckCircle className="h-4 w-4 inline mr-1" /> 
                                    Analysis complete! Your assessment has been processed successfully.
                                  </div>
                                  
                                  <Button 
                                    onClick={() => {
                                      // Save analysis results and move to step 2
                                      if (analysisResults) {
                                        // Update assessment insights
                                        saveAnalysisResults(analysisResults);
                                      }
                                    }}
                                    className="w-full"
                                  >
                                    <Save className="h-4 w-4 mr-2" />
                                    Save Analysis Results
                                  </Button>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </TabsContent>
                    </Tabs>
                  </div>
                  
                  {/* Step 2: Review Insights - Disabled */}
                  <div className="rounded-lg border p-6 bg-muted/10">
                    <h3 className="text-lg font-semibold mb-2 text-muted-foreground">Step 2: Review Your Assessment Insights</h3>
                    <p className="text-muted-foreground">
                      After uploading, you'll get AI-powered insights from your assessment to guide your development.
                    </p>
                  </div>
                  
                  {/* Step 3: Set Goals - Disabled */}
                  <div className="rounded-lg border p-6 bg-muted/10">
                    <h3 className="text-lg font-semibold mb-2 text-muted-foreground">Step 3: Set Your Development Goals</h3>
                    <p className="text-muted-foreground">
                      Based on your assessment, you'll be able to set meaningful goals aligned with your learning paths.
                    </p>
                  </div>
                </div>
              ) : (
                // User has assessment - Manage steps based on activeStep
                <div className="space-y-6">
                  {/* Sequential Development Steps */}
                  
                  {/* Step 1: Upload Assessment */}
                  <div className="mb-8">
                    <div className="flex items-center gap-3 mb-4">
                      <div className={`rounded-full w-8 h-8 flex items-center justify-center 
                        ${activeStep > 1 ? 'bg-green-500 text-white' : 'bg-primary text-white'}`}>
                        {activeStep > 1 ? <CheckCircle className="h-5 w-5" /> : "1"}
                      </div>
                      <h3 className="text-lg font-semibold">
                        Step 1: Upload Assessment Report
                      </h3>
                    </div>
                    
                    {activeStep === 1 ? (
                      <div className="ml-11">
                        <div className="space-y-4">
                          <p className="text-muted-foreground mb-2">
                            Upload your assessment report to get personalized insights about your strengths and development areas.
                          </p>
                          
                          <div className="flex items-center gap-2 mb-4">
                            {hasAssessmentReports ? (
                              <div className="flex items-center gap-2 text-green-600">
                                <CheckCircle className="h-5 w-5" />
                                <span>Assessment report uploaded</span>
                              </div>
                            ) : (
                              <div className="flex items-center gap-2 text-amber-600">
                                <AlertCircle className="h-5 w-5" />
                                <span>No assessment report found</span>
                              </div>
                            )}
                          </div>
                          
                          {!hasAssessmentReports && (
                            <form onSubmit={handleDocumentUpload} className="space-y-4">
                              <div className="grid gap-4">
                                <div>
                                  <Label htmlFor="title">Assessment Title</Label>
                                  <Input id="title" name="title" required placeholder="e.g., Leadership Assessment 2025" />
                                </div>
                                <div>
                                  <Label htmlFor="documentType">Document Type</Label>
                                  <Select name="documentType" defaultValue="assessment">
                                    <SelectTrigger>
                                      <SelectValue placeholder="Select document type" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="assessment">Assessment Report</SelectItem>
                                    </SelectContent>
                                  </Select>
                                </div>
                                <div>
                                  <Label htmlFor="description">Description</Label>
                                  <Textarea id="description" name="description" placeholder="Brief description of the assessment" />
                                </div>
                                <div>
                                  <Label htmlFor="document">Upload Assessment Report (PDF)</Label>
                                  <Input id="document" name="document" type="file" accept=".pdf" />
                                </div>
                                <Button type="submit" disabled={uploadDocumentMutation.isPending}>
                                  {uploadDocumentMutation.isPending ? (
                                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                                  ) : (
                                    <Upload className="h-4 w-4 mr-2" />
                                  )}
                                  Upload Assessment Report
                                </Button>
                              </div>
                            </form>
                          )}
                          
                          {hasAssessmentReports && (
                            <>
                              {justUploaded && (
                                <div className="p-4 bg-green-50 border border-green-200 rounded-md text-green-800 mb-4">
                                  <div className="flex items-start gap-3">
                                    <CheckCircle className="h-5 w-5 mt-0.5 flex-shrink-0 text-green-600" />
                                    <div>
                                      <p className="font-medium">Assessment Report Uploaded Successfully!</p>
                                      <p className="text-sm mt-1">
                                        Your assessment report is now ready for analysis. Click the "Continue to Step 2" button below to 
                                        get AI-powered insights about your strengths and development areas.
                                      </p>
                                    </div>
                                  </div>
                                </div>
                              )}
                              <Button 
                                onClick={() => {
                                  // Move to step 2
                                  setActiveStep(2);
                                  
                                  // If we have an uploaded document ID and no insights yet, 
                                  // automatically start analysis
                                  if (uploadedDocumentId && mostRecentAssessment && !mostRecentAssessment?.metadata?.assessmentInsights) {
                                    extractAssessmentInsightsMutation.mutate(uploadedDocumentId);
                                  }
                                  
                                  // Clear the uploaded document ID after proceeding to next step
                                  // This ensures the success message only shows right after upload
                                  setTimeout(() => setUploadedDocumentId(null), 500);
                                }} 
                                className={`mt-2 ${justUploaded ? 'bg-green-600 hover:bg-green-700' : ''}`}
                                size={justUploaded ? "lg" : "default"}
                              >
                                Continue to Step 2 <ArrowRight className="ml-2 h-4 w-4" />
                              </Button>
                            </>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="ml-11">
                        <p className="text-sm text-muted-foreground">
                          {hasAssessmentReports ? "Assessment report uploaded successfully." : "No assessment report uploaded."}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Step 2: Review Insights */}
                  <div className="mb-8">
                    <div className="flex items-center gap-3 mb-4">
                      <div className={`rounded-full w-8 h-8 flex items-center justify-center 
                        ${activeStep > 2 
                          ? 'bg-green-500 text-white' 
                          : activeStep === 2 
                            ? 'bg-primary text-white' 
                            : 'bg-gray-200 text-gray-500'}`}>
                        {activeStep > 2 ? <CheckCircle className="h-5 w-5" /> : "2"}
                      </div>
                      <h3 className={`text-lg font-semibold ${activeStep < 2 ? 'text-gray-400' : ''}`}>
                        Step 2: Review Assessment Insights
                      </h3>
                    </div>
                    
                    {activeStep >= 2 && (
                      <div className="ml-11">
                        {mostRecentAssessment?.metadata?.assessmentInsights ? (
                          <div className="space-y-4">
                            {/* New Assessment Insights Card component */}
                            <AssessmentInsightsCard 
                              insights={mostRecentAssessment?.metadata?.assessmentInsights} 
                            />
                            
                            {activeStep === 2 && (
                              <div className="pt-4 flex justify-end">
                                <Button onClick={() => setActiveStep(3)}>
                                  Continue to Step 3 <ArrowRight className="ml-2 h-4 w-4" />
                                </Button>
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="space-y-6">
                            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-4">
                              <div className="flex gap-3">
                                <Award className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
                                <div>
                                  <h4 className="font-medium text-amber-800 mb-1">Analysis Needed</h4>
                                  <p className="text-sm text-amber-700 mb-2">
                                    You've uploaded an assessment, but it hasn't been analyzed yet. Choose an analysis option below.
                                  </p>
                                  <div className="mb-2 text-xs text-amber-600">
                                    <InfoIcon className="h-3 w-3 inline-block mr-1" />
                                    For larger assessment reports, we recommend using the advanced processing option.
                                  </div>
                                </div>
                              </div>
                            </div>
                            
                            <div className="border rounded-lg p-4">
                              <Tabs defaultValue="standard" className="w-full">
                                <TabsList className="mb-4 grid grid-cols-2">
                                  <TabsTrigger value="standard">Standard Analysis</TabsTrigger>
                                  <TabsTrigger value="advanced">Advanced PDF Processing</TabsTrigger>
                                </TabsList>
                                
                                <TabsContent value="standard">
                                  <div className="space-y-4">
                                    <div className="p-4 border border-gray-200 rounded-lg bg-gray-50">
                                      <h5 className="font-medium mb-2">Standard Analysis</h5>
                                      <p className="text-sm text-gray-600 mb-4">
                                        Our standard analysis works best with shorter assessment reports 
                                        (under 15 pages). The system processes the document in a single pass.
                                      </p>
                                      {mostRecentAssessment && (
                                        <Button
                                          onClick={() => extractAssessmentInsightsMutation.mutate(mostRecentAssessment.id)}
                                          disabled={extractAssessmentInsightsMutation.isPending}
                                          className="w-full"
                                        >
                                          {extractAssessmentInsightsMutation.isPending ? (
                                            <Loader2 className="h-4 w-4 animate-spin mr-2" />
                                          ) : (
                                            <Award className="h-4 w-4 mr-2" />
                                          )}
                                          Analyze Assessment
                                        </Button>
                                      )}
                                    </div>
                                  </div>
                                </TabsContent>
                                
                                <TabsContent value="advanced">
                                  <div className="space-y-4">
                                    <div className="p-4 border border-gray-200 rounded-lg bg-gray-50">
                                      <h5 className="font-medium mb-2">Advanced PDF Processing</h5>
                                      <p className="text-sm text-gray-600 mb-4">
                                        For longer or complex assessment reports (15+ pages), our advanced 
                                        processing divides the document into meaningful sections and analyzes
                                        each separately for more accurate insights.
                                      </p>
                                      <div className="bg-blue-50 border border-blue-100 rounded-md p-3 text-sm text-blue-700 mb-3">
                                        <div className="flex items-start gap-2">
                                          <InfoIcon className="h-4 w-4 mt-0.5 flex-shrink-0" />
                                          <div>
                                            <p className="font-medium">How to use:</p>
                                            <ol className="list-decimal list-inside space-y-1 mt-1">
                                              <li>Upload a PDF assessment report</li>
                                              <li>Click "Process PDF" to extract and divide text</li>
                                              <li>Review chunks and click "Analyze PDF"</li>
                                              <li>Review insights and save results</li>
                                            </ol>
                                          </div>
                                        </div>
                                      </div>
                                      
                                      <div className="space-y-6">
                                        {/* Visual Step Progress */}
                                        <div className="flex items-center mb-2">
                                          <div className={`w-8 h-8 rounded-full flex items-center justify-center 
                                            ${!file ? 'bg-primary text-white' : 'bg-green-500 text-white'}`}>
                                            {!file ? '1' : <Check className="h-4 w-4" />}
                                          </div>
                                          <div className={`h-0.5 flex-grow mx-1 ${processingResults ? 'bg-green-500' : 'bg-gray-200'}`}></div>
                                          <div className={`w-8 h-8 rounded-full flex items-center justify-center 
                                            ${!processingResults ? (file ? 'bg-primary text-white' : 'bg-gray-200 text-gray-500') : 'bg-green-500 text-white'}`}>
                                            {!processingResults ? '2' : <Check className="h-4 w-4" />}
                                          </div>
                                          <div className={`h-0.5 flex-grow mx-1 ${analysisResults ? 'bg-green-500' : 'bg-gray-200'}`}></div>
                                          <div className={`w-8 h-8 rounded-full flex items-center justify-center 
                                            ${!analysisResults ? (processingResults ? 'bg-primary text-white' : 'bg-gray-200 text-gray-500') : 'bg-green-500 text-white'}`}>
                                            {!analysisResults ? '3' : <Check className="h-4 w-4" />}
                                          </div>
                                        </div>
                                        
                                        <div className="flex text-xs text-gray-500 justify-between px-1">
                                          <span>Upload</span>
                                          <span>Process</span>
                                          <span>Analyze</span>
                                        </div>
                                        
                                        <div>
                                          <Label htmlFor="advanced-pdf-upload">Upload Assessment PDF</Label>
                                          <Input 
                                            id="advanced-pdf-upload" 
                                            type="file" 
                                            accept=".pdf" 
                                            ref={fileInputRef}
                                            onChange={handleFileChange}
                                            className="mb-2"
                                          />
                                          {file && (
                                            <div className="text-xs text-gray-500 mb-2">
                                              Selected file: {file.name} ({Math.round(file.size / 1024)} KB)
                                            </div>
                                          )}
                                        </div>
                                        
                                        <div className="grid grid-cols-2 gap-2">
                                          <Button 
                                            onClick={handleProcessFile} 
                                            disabled={!file || isProcessing}
                                            variant="outline"
                                          >
                                            {isProcessing ? (
                                              <Loader2 className="h-4 w-4 animate-spin mr-2" />
                                            ) : (
                                              <FileText className="h-4 w-4 mr-2" />
                                            )}
                                            Process PDF
                                          </Button>
                                          
                                          <Button 
                                            onClick={handleAnalyzeFile} 
                                            disabled={!processingResults || isAnalyzing}
                                            variant={processingResults ? "default" : "outline"}
                                          >
                                            {isAnalyzing ? (
                                              <Loader2 className="h-4 w-4 animate-spin mr-2" />
                                            ) : (
                                              <Award className="h-4 w-4 mr-2" />
                                            )}
                                            Analyze PDF
                                          </Button>
                                        </div>
                                        
                                        {processingError && (
                                          <div className="text-sm p-3 bg-red-50 border border-red-200 rounded text-red-700">
                                            <AlertTriangle className="h-4 w-4 inline mr-1" /> {processingError}
                                          </div>
                                        )}
                                        
                                        {processingResults && (
                                          <div className="border border-green-200 rounded-lg p-3 bg-green-50">
                                            <h6 className="font-medium text-green-800 flex items-center">
                                              <CheckCircle className="h-4 w-4 mr-2" /> PDF Processing Results
                                            </h6>
                                            <div className="text-sm text-green-700 mt-2">
                                              <p>Successfully processed {file?.name}</p>
                                              <p className="mt-1">Found {processingResults.chunks?.length || 0} document sections</p>
                                              <p className="mt-1">Document contains {processingResults.textLength} characters</p>
                                            </div>
                                            
                                            <div className="mt-3">
                                              <Collapsible>
                                                <CollapsibleTrigger asChild>
                                                  <Button variant="ghost" size="sm" className="w-full flex justify-between text-xs">
                                                    <span>View Document Sections</span>
                                                    <ChevronDown className="h-4 w-4" />
                                                  </Button>
                                                </CollapsibleTrigger>
                                                <CollapsibleContent>
                                                  <div className="mt-2 max-h-64 overflow-y-auto border border-green-100 rounded-md bg-green-50 p-2">
                                                    <ul className="space-y-2 text-xs">
                                                      {processingResults.chunks?.map((chunk: any, index: number) => (
                                                        <li key={index} className="border-b border-green-100 pb-2 last:border-0">
                                                          <div className="font-medium">Section {index + 1}</div>
                                                          {chunk.sectionTitle && (
                                                            <div className="text-green-800">{chunk.sectionTitle}</div>
                                                          )}
                                                          <div className="text-green-700 mt-1 line-clamp-2">
                                                            {chunk.text.substring(0, 100)}...
                                                          </div>
                                                        </li>
                                                      ))}
                                                    </ul>
                                                  </div>
                                                </CollapsibleContent>
                                              </Collapsible>
                                            </div>
                                          </div>
                                        )}
                                        
                                        {analysisResults && (
                                          <div className="border border-blue-200 rounded-lg p-3 bg-blue-50">
                                            <h6 className="font-medium text-blue-800 flex items-center">
                                              <CheckCircle className="h-4 w-4 mr-2" /> PDF Analysis Complete
                                            </h6>
                                            <div className="text-sm text-blue-700 mt-2">
                                              <p>Successfully analyzed {file?.name}</p>
                                              <p className="mt-1">Analysis available - click button below to continue</p>
                                            </div>
                                            <Button 
                                              className="mt-3 w-full" 
                                              onClick={() => {
                                                // Save the analysis results to the document
                                                if (mostRecentAssessment && analysisResults) {
                                                  // Format the analysis results to match the expected format
                                                  const formattedInsights = {
                                                    summary: analysisResults.summary || "Assessment analysis completed using advanced processing.",
                                                    strengths: analysisResults.strengths || [],
                                                    developmentAreas: analysisResults.developmentAreas || [],
                                                    recommendations: analysisResults.recommendations || [],
                                                    blindSpots: analysisResults.blindSpots || [],
                                                    hiddenStrengths: analysisResults.hiddenStrengths || [],
                                                    processingMethod: 'chunked',
                                                    extractionMethod: 'advanced-openai-chunking',
                                                    textLength: processingResults?.textLength,
                                                    chunkCount: processingResults?.chunks?.length
                                                  };
                                                  
                                                  // Use the saveInsightsMutation
                                                  saveInsightsMutation.mutate({
                                                    documentId: mostRecentAssessment.id,
                                                    insights: formattedInsights
                                                  });
                                                } else {
                                                  // Fallback if no document or analysis results
                                                  toast({
                                                    title: "Cannot Save Analysis",
                                                    description: "No assessment document or analysis results found.",
                                                    variant: "destructive",
                                                  });
                                                }
                                              }}
                                              disabled={!analysisResults || !mostRecentAssessment || saveInsightsMutation.isPending}
                                            >
                                              {saveInsightsMutation.isPending ? (
                                                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                              ) : (
                                                <Save className="h-4 w-4 mr-2" />
                                              )}
                                              Save Analysis & Continue
                                            </Button>
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                </TabsContent>
                              </Tabs>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                  
                  {/* Step 3: Set Goals */}
                  <div className="mb-8">
                    <div className="flex items-center gap-3 mb-4">
                      <div className={`rounded-full w-8 h-8 flex items-center justify-center 
                        ${activeStep === 3 
                          ? 'bg-primary text-white' 
                          : 'bg-gray-200 text-gray-500'}`}>
                        3
                      </div>
                      <h3 className={`text-lg font-semibold ${activeStep < 3 ? 'text-gray-400' : ''}`}>
                        Step 3: Set Development Goals
                      </h3>
                    </div>
                    
                    {activeStep === 3 && (
                      <div className="ml-11">
                        <UserGoals />
                      </div>
                    )}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
          

        </div>
      </div>
    </DashboardLayout>
  );
}