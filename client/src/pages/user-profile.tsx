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
  AlertTriangle, ChevronDown, Info as InfoIcon, Trophy,
  Target, BarChart3, ArrowUpRight, ExternalLink, Star,
  ThumbsUp, Lightbulb
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { UserGoals } from "@/components/user-goals";
import { AssessmentInsightsCard } from "@/components/assessment-insights";
import { UserProfileAssessmentInsights } from "@/components/assessment-insights/UserProfileAssessmentInsights";

type CombinedProfile = {
  hrms: HrmsProfile & {
    department?: string;
    jobTitle?: string;
    email?: string;
    phone?: string;
  };
  tms: TmsProfile & {
    careerAspirations?: string;
    skills?: string[];
    certifications?: Array<{
      name: string;
      issueDate?: string;
      expiryDate?: string;
    }>;
  };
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
  
  // Get the profile ID from the URL if provided, otherwise use the logged-in user's ID
  const location = window.location.pathname;
  const profileId = location.startsWith('/profile/') 
    ? location.split('/profile/')[1]
    : user?.id;

  // Use enhanced profile endpoint which includes assessment data
  const { data: profile, isLoading } = useQuery<CombinedProfile & { assessmentData?: any }>({
    queryKey: [`/api/enhanced-profile/${profileId}`],
    enabled: !!profileId,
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
  
  if (Array.isArray(documents) && documents.length > 0) {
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
  const [currentAnalyzedDocumentId, setCurrentAnalyzedDocumentId] = useState<number | null>(null);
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
          description: "The assessment insights have been successfully saved. You can now review them in Step 2.",
        });
        
        // Refetch documents to update with new metadata
        queryClient.invalidateQueries({ queryKey: ['/api/documents'] });
        
        // Reset the advanced PDF processing UI
        resetForm();
        
        // Move to review insights step first, not directly to goal-setting
        setActiveStep(2);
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
    console.log('handleProcessFile called, file:', file?.name);
    if (!file) {
      setProcessingError('Please select a PDF file first');
      return;
    }

    setIsProcessing(true);
    setProcessingError(null);
    
    try {
      const formData = new FormData();
      formData.append('pdfFile', file);

      console.log('Sending request to test-pdf-processing endpoint');
      // Use the improved debug assessment route
      const response = await fetch('/api/debug-assessment-improved/test-pdf-processing', {
        method: 'POST',
        body: formData,
        credentials: 'include', // Add credentials for authentication
      });

      const data = await response.json();
      console.log('Processing response:', data);
      
      if (!response.ok) {
        throw new Error(data.error || 'Failed to process PDF file');
      }

      console.log('Setting processingResults:', data);
      setProcessingResults(data);
    } catch (err) {
      console.error('Error in handleProcessFile:', err);
      setProcessingError(err instanceof Error ? err.message : 'An unknown error occurred');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleAnalyzeFile = async () => {
    console.log('handleAnalyzeFile called, file:', file?.name, 'processingResults:', !!processingResults);
    if (!file) {
      setProcessingError('Please select a PDF file first');
      return;
    }

    setIsAnalyzing(true);
    setProcessingError(null);
    console.log('Analysis starting - set isAnalyzing to true');
    
    try {
      // Step 1: Upload the file as a document if we don't have an analyzed document ID
      if (!currentAnalyzedDocumentId) {
        console.log('No currentAnalyzedDocumentId, uploading file first');
        const uploadFormData = new FormData();
        uploadFormData.append('document', file);
        uploadFormData.append('title', file.name || 'Assessment Report');
        uploadFormData.append('documentType', 'assessment');
        uploadFormData.append('description', 'Uploaded for analysis');
        
        console.log('Upload form data prepared:', uploadFormData.get('document') ? 'File attached' : 'No file attached');
        
        const uploadResponse = await fetch('/api/documents/upload', {
          method: 'POST',
          credentials: 'include',
          body: uploadFormData,
        });
        
        console.log('Upload response status:', uploadResponse.status);
        
        if (!uploadResponse.ok) {
          // Early failure check
          const errorText = await uploadResponse.text();
          console.error('Document upload failed:', errorText);
          throw new Error(`Failed to upload document: ${uploadResponse.status} ${uploadResponse.statusText}`);
        }
        
        const uploadData = await uploadResponse.json();
        console.log('Upload response data:', uploadData);
        
        if (!uploadData.success || !uploadData.data?.id) {
          console.error('Document upload succeeded but invalid response format:', uploadData);
          throw new Error('Failed to get uploaded document ID');
        }
        
        // Store the document ID for later use
        const documentId = uploadData.data.id;
        setCurrentAnalyzedDocumentId(documentId);
        console.log('Uploaded document for analysis, ID set to:', documentId);
        
        // Add a confirmation to user
        toast({
          title: "Document Uploaded",
          description: "Your assessment document was uploaded successfully and is ready for analysis.",
        });
      } else {
        console.log('Using existing document ID:', currentAnalyzedDocumentId);
      }

      // Step 2: Analyze the file using our debug endpoint
      console.log('Preparing to analyze PDF file');
      const formData = new FormData();
      formData.append('pdfFile', file);
      console.log('Form data created, pdfFile attached:', file.name);

      // Use the improved debug assessment route for full analysis
      console.log('Sending analysis request to API: /api/debug-assessment-improved/test-pdf-analysis');
      const response = await fetch('/api/debug-assessment-improved/test-pdf-analysis', {
        method: 'POST',
        body: formData,
        credentials: 'include',
      });

      console.log('API response received, status:', response.status);
      
      // Check for HTTP errors first
      if (!response.ok) {
        const errorText = await response.text();
        console.error('API error response:', errorText);
        throw new Error(`Analysis failed with status ${response.status}: ${response.statusText}`);
      }
      
      // Parse the JSON response carefully
      let data;
      try {
        // Try to parse as JSON - use .json() which is more reliable than manual parsing
        data = await response.json();
      } catch (error) {
        // Type assertion for the caught error
        const jsonError = error as Error;
        console.error('JSON parse error:', jsonError);
        // Try to get raw text to help with debugging
        const rawText = await response.text().catch(() => "Could not read response text");
        throw new Error(`Failed to parse API response as JSON: ${jsonError.message}`);
      }
      
      console.log('Analysis response parsed:', data);
      
      // Check for API-level errors
      if (!data.success) {
        console.error('API returned error:', data.error);
        throw new Error(data.error || 'Analysis failed without specific error message');
      }

      // Store the analysis results
      setAnalysisResults(data.data || data);
      console.log('Analysis results set successfully:', data.data || data);
      
      // Show success notification
      toast({
        title: "Analysis Complete",
        description: "Your assessment document has been successfully analyzed. Review the results and click 'Save Analysis & Continue'.",
      });
    } catch (err) {
      console.error('Error in handleAnalyzeFile:', err);
      setProcessingError(err instanceof Error ? err.message : 'An unknown error occurred');
      
      // Show error notification
      toast({
        title: "Analysis Failed",
        description: err instanceof Error ? err.message : 'An unknown error occurred during analysis',
        variant: "destructive",
      });
    } finally {
      console.log('Analysis completed - setting isAnalyzing to false');
      setIsAnalyzing(false);
    }
  };

  const resetForm = () => {
    setFile(null);
    setProcessingResults(null);
    setAnalysisResults(null);
    setProcessingError(null);
    setCurrentAnalyzedDocumentId(null);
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
        <div className="text-center py-12">
          <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold mb-2">Profile Not Found</h2>
          <p className="text-gray-600">Your profile information is not available.</p>
        </div>
      </DashboardLayout>
    );
  }

  const { hrms, tms } = profile;
  
  // Find assessment document with insights for the insight card
  const assessmentWithInsights = Array.isArray(documents) 
    ? documents.find(doc => doc.documentType === 'assessment' && doc.metadata?.assessmentInsights)
    : undefined;

  return (
    <DashboardLayout>
      <div className="container mx-auto p-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Profile Column - 1/3 width on medium+ screens */}
          {/* Professional Growth Column - 1/3 width on medium+ screens */}
          <div className="md:col-span-1">
            {/* Assessment Insights Component - Always use profileId to ensure we show data for the viewed profile */}
            {profileId && (
              <UserProfileAssessmentInsights userId={Number(profileId)} />
            )}
            
            <Card className="shadow-md mb-6 mt-6">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center">
                  <BarChart3 className="h-5 w-5 mr-2 text-primary" />
                  Skills & Capabilities
                </CardTitle>
              </CardHeader>
              <CardContent>
                {/* Skills Section */}
                <div className="mb-6">
                  <h4 className="text-sm font-medium mb-3 flex items-center">
                    <Star className="h-4 w-4 text-amber-500 mr-2" />
                    Skills
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {Array.isArray(tms.skills) && tms.skills.length > 0 ? (
                      tms.skills.map((skill, index) => (
                        <Badge key={index} variant="secondary" className="bg-secondary/50 text-sm py-1">
                          {skill}
                        </Badge>
                      ))
                    ) : (
                      <p className="text-sm text-gray-600">No skills listed</p>
                    )}
                  </div>
                </div>
                
                {/* Career Aspirations */}
                <div className="mt-8">
                  <h4 className="text-sm font-medium mb-2 flex items-center">
                    <Trophy className="h-4 w-4 text-amber-500 mr-2" />
                    Career Aspirations
                  </h4>
                  <p className="text-sm text-gray-600 py-1">{tms.careerAspirations || "Not specified"}</p>
                </div>
              </CardContent>
            </Card>
          </div>
          
          {/* Main Content Column - 2/3 width on medium+ screens */}
          <div className="md:col-span-2">
            {/* Banner promoting new assessment analysis page */}
            <Card className="shadow-md mb-6 border-blue-200 bg-blue-50">
              <CardContent className="pt-6">
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <FileText className="h-5 w-5 text-blue-600 flex-shrink-0 mt-1" />
                    <div>
                      <h3 className="font-medium text-blue-800 mb-1">New Assessment Analysis Tool</h3>
                      <p className="text-sm text-blue-700">
                        We've improved our assessment analysis tool! Use our new dedicated page for better PDF processing and insights.
                      </p>
                    </div>
                  </div>
                  <Button 
                    onClick={() => window.location.href = '/assessment-analysis'}
                    className="shrink-0"
                  >
                    Go to Assessment Analysis
                  </Button>
                </div>
              </CardContent>
            </Card>
            
            <Card className="shadow-md mb-6">
              <CardHeader>
                <CardTitle>Assessment Insights Summary</CardTitle>
                <CardDescription>
                  Insights from your assessments to guide your development
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  {/* Display insights from PDF assessment documents */}
                  {assessmentWithInsights && (
                    <div className="bg-white rounded-md border p-3 mb-4">
                      <h4 className="font-medium text-gray-800 mb-2 flex items-center">
                        <FileText className="h-4 w-4 mr-2 text-primary" />
                        {assessmentWithInsights.title}
                      </h4>
                      <div className="space-y-3 text-sm">
                        {/* Strengths */}
                        {assessmentWithInsights.metadata?.assessmentInsights?.strengths && (
                          <div>
                            <h5 className="font-medium flex items-center">
                              <ThumbsUp className="h-4 w-4 mr-1.5 text-green-600" />
                              Key Strengths
                            </h5>
                            <ul className="space-y-1 pl-5 list-disc">
                              {assessmentWithInsights.metadata.assessmentInsights.strengths.slice(0, 3).map((strength, i) => (
                                <li key={i}>{typeof strength === 'string' ? strength : strength.competency || JSON.stringify(strength)}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                        
                        {/* Development Areas */}
                        {assessmentWithInsights.metadata?.assessmentInsights?.developmentAreas && (
                          <div>
                            <h5 className="font-medium flex items-center">
                              <Target className="h-4 w-4 mr-1.5 text-amber-600" />
                              Development Areas
                            </h5>
                            <ul className="space-y-1 pl-5 list-disc">
                              {assessmentWithInsights.metadata.assessmentInsights.developmentAreas.slice(0, 3).map((area, i) => (
                                <li key={i}>{typeof area === 'string' ? area : area.competency || JSON.stringify(area)}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                      <div className="mt-3">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => window.location.href = '/assessment-analysis'}
                        >
                          View Full Analysis
                        </Button>
                      </div>
                    </div>
                  )}
                  
                  {/* Go to Assessment Analysis button */}
                  <Button 
                    onClick={() => window.location.href = '/assessment-analysis'}
                    className="w-full"
                  >
                    <FileSearch className="mr-2 h-4 w-4" />
                    Manage Assessment Documents
                  </Button>
                  
                  {/* Show user goals for setting development goals */}
                  {assessmentWithInsights && (
                    <div className="mt-6">
                      <h4 className="font-medium text-gray-800 mb-3">Your Development Goals</h4>
                      <UserGoals />
                    </div>
                  )}
                </div>
                
                {!assessmentWithInsights && (
                  <div className="space-y-8">
                    {/* Step 1: Upload Assessment */}
                    <div className="mb-8">
                      <div className="flex items-center gap-3 mb-4">
                        <div className={`rounded-full w-8 h-8 flex items-center justify-center 
                          ${activeStep === 1 
                            ? 'bg-primary text-white' 
                            : activeStep > 1 
                              ? 'bg-green-500 text-white' 
                              : 'bg-gray-200 text-gray-500'}`}>
                          {activeStep > 1 ? <Check className="h-4 w-4" /> : 1}
                        </div>
                        <h3 className={`text-lg font-semibold ${activeStep !== 1 && activeStep < 3 ? 'text-gray-400' : ''}`}>
                          Step 1: Upload Assessment
                        </h3>
                      </div>
                      
                      {activeStep === 1 && (
                        <div className="ml-11">
                          {Array.isArray(documents) && documents.some(doc => doc.documentType === 'assessment') ? (
                            <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
                              <div className="flex items-start gap-3">
                                <CheckCircle className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
                                <div>
                                  <h4 className="font-medium text-green-800 mb-1">Assessment Uploaded</h4>
                                  <p className="text-sm text-green-700">
                                    You've successfully uploaded an assessment. Click the button below to continue to the next step.
                                  </p>
                                  <Button
                                    className="mt-3"
                                    onClick={() => setActiveStep(2)}
                                  >
                                    <ArrowRight className="mr-2 h-4 w-4" />
                                    Continue to Step 2
                                  </Button>
                                </div>
                              </div>
                            </div>
                          ) : (
                            <div className="space-y-6">
                              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                                <div className="flex gap-3">
                                  <FileSearch className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
                                  <div>
                                    <h4 className="font-medium text-blue-800 mb-1">Smart Assessment Analysis</h4>
                                    <p className="text-sm text-blue-700 mb-2">
                                      Upload your assessment report to generate insights about your strengths and development areas.
                                    </p>
                                    <div className="text-xs text-blue-600 flex items-start gap-1">
                                      <InfoIcon className="h-3 w-3 mt-0.5 flex-shrink-0" />
                                      <span>Our AI-powered analysis works with assessment reports of any length, automatically adjusting the processing method as needed.</span>
                                    </div>
                                  </div>
                                </div>
                              </div>
                              
                              <div className="border rounded-lg p-5 bg-white">
                                <div className="space-y-6">
                                  {/* Visual Step Progress */}
                                  <div className="flex items-center mb-3">
                                    <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-medium
                                      ${!file ? 'bg-primary text-white' : 'bg-green-500 text-white'}`}>
                                      {!file ? '1' : <Check className="h-5 w-5" />}
                                    </div>
                                    <div className={`h-1 flex-grow mx-2 ${processingResults ? 'bg-green-500' : 'bg-gray-200'}`}></div>
                                    <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-medium
                                      ${!processingResults ? (file ? 'bg-primary text-white' : 'bg-gray-200 text-gray-500') : 'bg-green-500 text-white'}`}>
                                      {!processingResults ? '2' : <Check className="h-5 w-5" />}
                                    </div>
                                    <div className={`h-1 flex-grow mx-2 ${analysisResults ? 'bg-green-500' : 'bg-gray-200'}`}></div>
                                    <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-medium
                                      ${!analysisResults ? (processingResults ? 'bg-primary text-white' : 'bg-gray-200 text-gray-500') : 'bg-green-500 text-white'}`}>
                                      {!analysisResults ? '3' : <Check className="h-5 w-5" />}
                                    </div>
                                  </div>
                                  
                                  <div className="flex text-xs text-gray-600 justify-between px-1 font-medium">
                                    <span>Upload PDF</span>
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
                                      onClick={() => {
                                        console.log("Analyze button clicked!");
                                        handleAnalyzeFile();
                                      }}
                                      disabled={!file || isAnalyzing}
                                      variant="default"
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
                                            <ScrollArea className="h-48 rounded-md border p-2">
                                              <div className="space-y-2 p-2">
                                                {processingResults.chunks?.map((chunk: any, index: number) => (
                                                  <div key={index} className="border rounded p-2 bg-white">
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
                                          if (analysisResults) {
                                            // Format the analysis results to match the expected format
                                            // The structure may be nested in data property from the improved API
                                            const insightsData = analysisResults.data || analysisResults;
                                            
                                            const formattedInsights = {
                                              summary: insightsData.summary || "Assessment analysis completed using advanced processing.",
                                              strengths: insightsData.strengths || [],
                                              developmentAreas: insightsData.developmentAreas || [],
                                              recommendations: insightsData.recommendations || [],
                                              blindSpots: insightsData.blindSpots || [],
                                              hiddenStrengths: insightsData.hiddenStrengths || [],
                                              processingMethod: insightsData.processingMethod || 'chunked',
                                              extractionMethod: insightsData.extractionMethod || 'advanced-openai-chunking',
                                              textLength: insightsData.textLength || processingResults?.textLength,
                                              chunkCount: insightsData.chunkCount || processingResults?.chunks?.length
                                            };
                                            
                                            console.log("Saving formatted insights:", formattedInsights);
                                            
                                            // Use the saveInsightsMutation with the uploaded document ID
                                            if (currentAnalyzedDocumentId) {
                                              saveInsightsMutation.mutate({
                                                documentId: currentAnalyzedDocumentId as number,
                                                insights: formattedInsights
                                              });
                                            } else {
                                              toast({
                                                title: "Error",
                                                description: "No document ID available for saving analysis.",
                                                variant: "destructive",
                                              });
                                            }
                                          } else {
                                            // Fallback if no document or analysis results
                                            toast({
                                              title: "Cannot Save Analysis",
                                              description: "No assessment document or analysis results found.",
                                              variant: "destructive",
                                            });
                                          }
                                        }}
                                        disabled={!analysisResults || !currentAnalyzedDocumentId || saveInsightsMutation.isPending}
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
                          )}
                        </div>
                      )}
                    </div>
                    
                    {/* Step 2: Review Insights */}
                    <div className="mb-8">
                      <div className="flex items-center gap-3 mb-4">
                        <div className={`rounded-full w-8 h-8 flex items-center justify-center 
                          ${activeStep === 2 
                            ? 'bg-primary text-white' 
                            : activeStep > 2 
                              ? 'bg-green-500 text-white' 
                              : 'bg-gray-200 text-gray-500'}`}>
                          {activeStep > 2 ? <Check className="h-4 w-4" /> : 2}
                        </div>
                        <h3 className={`text-lg font-semibold ${activeStep < 2 ? 'text-gray-400' : ''}`}>
                          Step 2: Review Insights
                        </h3>
                      </div>
                      
                      {activeStep === 2 && (
                        <div className="ml-11">
                          <div className="space-y-6">
                            {/* If we have a document with insights, display them */}
                            {Array.isArray(documents) && documents.some(doc => 
                              doc.documentType === 'assessment' && doc.metadata?.assessmentInsights
                            ) ? (
                              <div className="bg-green-50 border border-green-200 rounded-lg p-5">
                                <div className="flex items-start gap-3 mb-4">
                                  <Award className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
                                  <div>
                                    <h4 className="font-medium text-green-800 mb-1">Assessment Insights</h4>
                                    <p className="text-sm text-green-700">
                                      Your assessment has been analyzed. Review the insights below to understand your strengths and areas for development.
                                    </p>
                                  </div>
                                </div>
                                
                                {/* Display the actual insights */}
                                {documents.filter(doc => 
                                  doc.documentType === 'assessment' && doc.metadata?.assessmentInsights
                                ).map((doc, docIndex) => (
                                  <div key={docIndex} className="mt-4 space-y-4">
                                    {doc.metadata?.assessmentInsights?.summary && (
                                      <div className="mb-4">
                                        <h5 className="text-sm font-semibold text-gray-700 mb-2">Summary</h5>
                                        <p className="text-sm text-gray-600">{doc.metadata.assessmentInsights.summary}</p>
                                      </div>
                                    )}
                                    
                                    {doc.metadata?.assessmentInsights?.strengths && doc.metadata.assessmentInsights.strengths.length > 0 && (
                                      <div>
                                        <h5 className="text-sm font-semibold text-gray-700 mb-2 flex items-center">
                                          <ThumbsUp className="h-4 w-4 text-green-600 mr-2" />
                                          Strengths
                                        </h5>
                                        <ul className="text-sm space-y-1 pl-8 list-disc">
                                          {doc.metadata.assessmentInsights.strengths.map((strength, i) => (
                                            <li key={i} className="text-gray-600">{strength}</li>
                                          ))}
                                        </ul>
                                      </div>
                                    )}
                                    
                                    {doc.metadata?.assessmentInsights?.developmentAreas && doc.metadata.assessmentInsights.developmentAreas.length > 0 && (
                                      <div>
                                        <h5 className="text-sm font-semibold text-gray-700 mb-2 flex items-center">
                                          <Target className="h-4 w-4 text-amber-600 mr-2" />
                                          Development Areas
                                        </h5>
                                        <ul className="text-sm space-y-1 pl-8 list-disc">
                                          {doc.metadata.assessmentInsights.developmentAreas.map((area, i) => (
                                            <li key={i} className="text-gray-600">{area}</li>
                                          ))}
                                        </ul>
                                      </div>
                                    )}
                                    
                                    {doc.metadata?.assessmentInsights?.recommendations && doc.metadata.assessmentInsights.recommendations.length > 0 && (
                                      <div>
                                        <h5 className="text-sm font-semibold text-gray-700 mb-2 flex items-center">
                                          <Lightbulb className="h-4 w-4 text-blue-600 mr-2" />
                                          Recommendations
                                        </h5>
                                        <ul className="text-sm space-y-1 pl-8 list-disc">
                                          {doc.metadata.assessmentInsights.recommendations.map((rec, i) => (
                                            <li key={i} className="text-gray-600">{rec}</li>
                                          ))}
                                        </ul>
                                      </div>
                                    )}
                                  </div>
                                ))}
                                
                                <div className="mt-6">
                                  <Button
                                    onClick={() => setActiveStep(3)}
                                    className="w-full sm:w-auto"
                                  >
                                    <ArrowRight className="mr-2 h-4 w-4" />
                                    Continue to Goal Setting
                                  </Button>
                                </div>
                              </div>
                            ) : (
                              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-4">
                                <div className="flex gap-3">
                                  <Award className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
                                  <div>
                                    <h4 className="font-medium text-amber-800 mb-1">Analysis Needed</h4>
                                    <p className="text-sm text-amber-700 mb-2">
                                      You've uploaded an assessment, but it hasn't been analyzed yet. Use our new dedicated assessment analysis page for better results.
                                    </p>
                                    <div className="mb-4 text-xs text-amber-600">
                                      <InfoIcon className="h-3 w-3 inline-block mr-1" />
                                      Our new assessment analysis tool provides better insights and a more streamlined experience.
                                    </div>
                                    <Button
                                      onClick={() => window.location.href = '/assessment-analysis'}
                                      className="w-full"
                                    >
                                      <ArrowRight className="mr-2 h-4 w-4" />
                                      Go to Assessment Analysis
                                    </Button>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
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
      </div>
    </DashboardLayout>
  );
}