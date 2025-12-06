import { useAuth } from "@/hooks/use-auth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Loader2, PencilIcon, CheckIcon, XIcon, FileText, Upload, Trash2, Sparkles, 
         CheckCircle, AlertCircle, ArrowRight, FileType, AlertTriangle, 
         Lightbulb, Info, PlusCircle, FileSearch, BarChart3, ArrowUpRight, Check,
         Target, ExternalLink, EyeOff, Gem } from "lucide-react";
import { Link } from "wouter";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { useState, useEffect } from "react";
import { HrmsProfile, TmsProfile, UserDocument } from "../../../shared/schema";
import { useToast } from "@/hooks/use-toast";
import { UserGoals } from "@/components/user-goals";
import { AssignedLearningPaths } from "@/components/assigned-learning-paths";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { AssessmentInsightsCard, AssessmentInsightsDashboard } from "@/components/assessment-insights";

interface DocumentResponse {
  id: number;
  title: string;
  documentType: string;
  url?: string | null;
  metadata?: {
    description?: string;
    fileSize?: number;
    mimeType?: string;
    assessmentInsights?: {
      summary: string;
      strengths: string[];
      developmentAreas: string[];
      recommendations: string[];
    };
    analyzedAt?: string;
  };
}

export default function ProfilePage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [isEditing, setIsEditing] = useState(false);
  const [activeStep, setActiveStep] = useState(1);
  const [initialCheckDone, setInitialCheckDone] = useState(false);
  const [hasAssessmentReports, setHasAssessmentReports] = useState(false);
  // Type definition for text extraction result
  interface TextExtractionResult {
    document: { 
      id: number; 
      title: string; 
      documentType: string; 
      mimeType?: string 
    };
    textExtraction: {
      method: string;
      contentLength: number;
      excerpt: string;
      characterCount: number;
      wordCount: number;
      lineCount: number;
    };
  }
  
  const [textExtractionResult, setTextExtractionResult] = useState<TextExtractionResult | null>(null);
  const [showTextExtractionDialog, setShowTextExtractionDialog] = useState(false);
  const { toast } = useToast();

  interface EnhancedProfile {
    hrms: HrmsProfile;
    tms: TmsProfile;
    assessmentData?: {
      hasAssessmentReports: boolean;
      topStrengths: string[];
      topDevelopmentAreas: string[];
      blindSpots?: string[];
      hiddenStrengths?: string[];
      recommendations?: string[];
      reportsCount: number;
    };
  }

  const { data: enhancedProfile, isLoading: isLoadingEnhancedProfile } = useQuery<EnhancedProfile>({
    queryKey: [`/api/enhanced-profile/${user?.id}`],
    enabled: !!user?.id,
  });
  
  // Compatibility with existing code - extract the profile from the enhanced response
  const profile = enhancedProfile ? {
    ...enhancedProfile.hrms,
    skills: Array.isArray(enhancedProfile.tms?.skills) ? enhancedProfile.tms.skills : [],
    careerAspirations: enhancedProfile.tms?.careerAspirations || '',
    performanceRating: enhancedProfile.tms?.performanceRating || 0,
    tmsProfile: enhancedProfile.tms
  } : undefined;
  
  const isLoading = isLoadingEnhancedProfile;

  const { data: documents, isLoading: isLoadingDocuments } = useQuery<DocumentResponse[]>({
    queryKey: ['/api/documents'],
    enabled: !!user?.id,
  });

  const updateMutation = useMutation({
    mutationFn: async (data: Partial<TmsProfile>) => {
      const response = await fetch('/api/employee-profile/update', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error('Failed to update profile');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/employee-profile/${user?.id}`] });
      toast({
        title: "Profile Updated",
        description: "Your profile has been successfully updated.",
      });
      setIsEditing(false);
    },
  });

  const uploadDocumentMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      const response = await fetch('/api/documents/upload', {
        method: 'POST',
        credentials: 'include',
        body: formData,
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to upload document');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/documents'] });
      toast({
        title: "Document Uploaded",
        description: "Your document has been successfully uploaded.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Upload Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const deleteDocumentMutation = useMutation({
    mutationFn: async (documentId: number) => {
      const response = await fetch(`/api/documents/${documentId}`, {
        method: 'DELETE',
        credentials: 'include',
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
        queryClient.invalidateQueries({ queryKey: [`/api/employee-profile/${user?.id}`] });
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
  
  // Add a text extraction mutation for debugging document parsing
  const extractTextMutation = useMutation({
    mutationFn: async (documentId: number) => {
      try {
        console.log(`Starting text extraction for document ID: ${documentId}`);
        
        // For large documents, we need to show a loading toast
        toast({
          title: "Extracting Document Text",
          description: "Please wait while we extract text from your document. This may take some time for large files.",
        });
        
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 120000); // 2 minute timeout
        
        const response = await fetch(`/api/documents/${documentId}/extract-text`, {
          signal: controller.signal
        });
        
        clearTimeout(timeoutId);
        
        // Get the raw response for debugging
        const responseText = await response.text();
        console.log(`Response status: ${response.status}, response text sample:`, 
          responseText.substring(0, 150) + (responseText.length > 150 ? "..." : ""));
        
        // Parse the response text back to JSON
        let responseData;
        try {
          responseData = JSON.parse(responseText);
        } catch (parseError) {
          console.error("Failed to parse response as JSON:", parseError);
          throw new Error(`Server returned invalid JSON: ${responseText.substring(0, 100)}...`);
        }
        
        if (!response.ok) {
          throw new Error(responseData.message || 'Failed to extract text from document');
        }
        
        return responseData;
      } catch (error: any) {
        if (error?.name === 'AbortError') {
          console.error("Document extraction timed out");
          throw new Error("Document extraction timed out after 2 minutes. The file may be too large for immediate processing.");
        }
        console.error("Error in text extraction mutation:", error);
        throw error;
      }
    },
    onSuccess: (result) => {
      console.log("Text extraction result:", result);
      if (result.success) {
        setTextExtractionResult(result);
        setShowTextExtractionDialog(true);
        
        // Format file size for display
        const formatFileSize = (size: number) => {
          if (size < 1024) return `${size} bytes`;
          if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
          return `${(size / (1024 * 1024)).toFixed(1)} MB`;
        };
        
        const fileSize = result.document.fileSize ? formatFileSize(result.document.fileSize) : 'Unknown';
        
        toast({
          title: "Document Text Extracted",
          description: `Successfully extracted ${result.textExtraction.characterCount.toLocaleString()} characters using ${result.textExtraction.method}. Document size: ${fileSize}`,
        });
      }
    },
    onError: (error: Error) => {
      console.error("Text extraction error:", error);
      toast({
        title: "Text Extraction Failed",
        description: `Error: ${error.message}`,
        variant: "destructive",
      });
    },
  });
  
  // Add state for tracking analysis stages
  const [analysisStage, setAnalysisStage] = useState<string | null>(null);
  const [analysisProgress, setAnalysisProgress] = useState<number>(0);
  
  const analyzeAssessmentMutation = useMutation({
    mutationFn: async (documentId: number) => {
      try {
        console.log(`Starting assessment extraction for document ID: ${documentId}`);
        
        // Set up polling for analysis status updates
        setAnalysisStage("Preparing document");
        setAnalysisProgress(10);
        
        // Create an AbortController for the fetch request
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 300000); // 5 minute timeout for very large documents
        
        // Show toast for large document processing
        toast({
          title: "Processing Assessment",
          description: "Your assessment document is being analyzed. This may take a few minutes for large documents.",
        });
        
        // First, verify text extraction works
        setAnalysisStage("Extracting text");
        setAnalysisProgress(20);
        
        // Now request the actual assessment analysis
        setAnalysisStage("Analyzing assessment content");
        setAnalysisProgress(40);
        
        const response = await fetch(`/api/documents/${documentId}/extract-assessment`, {
          signal: controller.signal
        });
        
        clearTimeout(timeoutId);
        
        // Update progress as we process the response
        setAnalysisStage("Processing results");
        setAnalysisProgress(80);
        
        // Get the raw response for debugging
        const responseText = await response.text();
        console.log(`Response status: ${response.status}, response text sample:`, 
          responseText.substring(0, 150) + (responseText.length > 150 ? "..." : ""));
        
        // Parse the response text back to JSON
        let responseData;
        try {
          responseData = JSON.parse(responseText);
        } catch (parseError) {
          console.error("Failed to parse response as JSON:", parseError);
          throw new Error(`Server returned invalid JSON: ${responseText.substring(0, 100)}...`);
        }
        
        if (!response.ok) {
          throw new Error(responseData.message || 'Failed to analyze assessment');
        }
        
        // Analysis complete
        setAnalysisProgress(100);
        setAnalysisStage("Analysis complete");
        
        return responseData;
      } catch (error: any) {
        setAnalysisProgress(0);
        setAnalysisStage(null);
        
        if (error?.name === 'AbortError') {
          console.error("Assessment analysis timed out");
          throw new Error("Assessment analysis timed out after 5 minutes. The file may be too large or complex. Try using the 'Verify Text' option first.");
        }
        
        console.error("Error in assessment analysis mutation:", error);
        throw error;
      }
    },
    onSuccess: (result) => {
      // Reset analysis progress state
      setAnalysisProgress(0);
      setAnalysisStage(null);
      
      if (result.success && result.data.assessmentInsights) {
        toast({
          title: "Assessment Analyzed",
          description: "Your assessment report has been successfully analyzed. View the results in the Documents section.",
        });
        // Refetch documents to update with new assessment insights
        queryClient.invalidateQueries({ queryKey: ['/api/documents'] });
      } else {
        // Handle case where analysis completed but may have partial results
        toast({
          title: "Assessment Processing Complete",
          description: "Your assessment was processed, but may contain limited insights due to document complexity.",
          variant: "default",
        });
        queryClient.invalidateQueries({ queryKey: ['/api/documents'] });
      }
    },
    onError: (error: Error) => {
      // Reset analysis progress state
      setAnalysisProgress(0);
      setAnalysisStage(null);
      
      console.error("Assessment analysis error:", error);
      toast({
        title: "Analysis Failed",
        description: `Error: ${error.message}`,
        variant: "destructive",
      });
    },
  });

  const handleDocumentUpload = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    await uploadDocumentMutation.mutateAsync(formData);
    (event.target as HTMLFormElement).reset();
  };

  const [formData, setFormData] = useState({
    skills: Array.isArray(profile?.skills) ? profile.skills.join(', ') : '',
    careerAspirations: profile?.careerAspirations || '',
  });

  const handleSubmit = () => {
    const skills = formData.skills.split(',').map(skill => skill.trim());
    updateMutation.mutate({
      skills,
      careerAspirations: formData.careerAspirations,
    });
  };
  
  // Set up automatic analysis of newly uploaded assessment documents
  useEffect(() => {
    if (uploadDocumentMutation.isSuccess && uploadDocumentMutation.data?.data.document?.documentType === 'assessment') {
      const newDocId = uploadDocumentMutation.data.data.document.id;
      if (newDocId) {
        // Show toast notification for document upload success and analysis started
        toast({
          title: "Document Uploaded",
          description: "Your assessment report was uploaded successfully. Starting analysis...",
        });
        // Automatically start analysis
        setTimeout(() => {
          analyzeAssessmentMutation.mutate(newDocId);
        }, 500);
      }
    }
  }, [uploadDocumentMutation.isSuccess, uploadDocumentMutation.data]);
  
  // Determine step progress based on available documents and insights
  useEffect(() => {
    if (!documents || isLoadingDocuments || !initialCheckDone) {
      return;
    }
    
    console.log("Checking documents for step progression...");
    
    // Check if user has assessment documents
    const assessmentDocs = documents.filter(doc => doc.documentType === 'assessment');
    setHasAssessmentReports(assessmentDocs.length > 0);
    
    // Check if any assessment has insights
    const hasInsights = assessmentDocs.some(doc => doc.metadata?.assessmentInsights);
    
    // Set the active step based on document state
    if (assessmentDocs.length === 0) {
      console.log("No assessment documents - setting active step to 1");
      setActiveStep(1); // Step 1: Upload assessment
    } else if (!hasInsights) {
      console.log("Has assessment documents but no insights - setting active step to 2");
      setActiveStep(2); // Move to Step 2: Extract insights
    } else {
      // User has assessment with insights - move to Step 3
      console.log("Has assessment with insights - setting active step to 3");
      setActiveStep(3);
    }
    
    setInitialCheckDone(true);
  }, [documents, isLoadingDocuments, initialCheckDone]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!profile) {
    return <div>No profile data found.</div>;
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">My Profile</h1>
        {!isEditing ? (
          <Button onClick={() => setIsEditing(true)}>
            <PencilIcon className="h-4 w-4 mr-2" />
            Edit Profile
          </Button>
        ) : (
          <div className="space-x-2">
            <Button variant="outline" onClick={() => setIsEditing(false)}>
              <XIcon className="h-4 w-4 mr-2" />
              Cancel
            </Button>
            <Button onClick={handleSubmit}>
              <CheckIcon className="h-4 w-4 mr-2" />
              Save Changes
            </Button>
          </div>
        )}
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Lightbulb className="h-5 w-5 mr-2 text-primary" />
              Professional Growth Profile
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {/* Skills Section */}
              <div>
                <h3 className="text-lg font-semibold mb-2 flex items-center">
                  <Sparkles className="h-5 w-5 mr-2 text-amber-500" />
                  Technical Skills
                </h3>
                {isEditing ? (
                  <div className="mb-3">
                    <Input
                      value={formData.skills}
                      onChange={(e) => setFormData(prev => ({ ...prev, skills: e.target.value }))}
                      placeholder="Enter skills separated by commas"
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Enter skills separated by commas (e.g., Data Analysis, Python, Project Management)
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2 mt-2">
                    {Array.isArray(profile.skills) && profile.skills.length > 0 ? (
                      profile.skills.map((skill: string, index: number) => (
                        <span
                          key={index}
                          className="px-3 py-1 bg-secondary text-secondary-foreground rounded-full text-sm"
                        >
                          {skill}
                        </span>
                      ))
                    ) : (
                      <div className="text-muted-foreground">
                        <p>No skills listed yet. Click the "Edit Profile" button to add your technical skills.</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
              
              {/* Career Aspirations - Just in edit mode */}
              {isEditing && (
                <div>
                  <h3 className="text-lg font-semibold mb-2 flex items-center">
                    <Target className="h-5 w-5 mr-2 text-blue-500" />
                    Career Aspirations
                  </h3>
                  <Textarea
                    value={formData.careerAspirations}
                    onChange={(e) => setFormData(prev => ({ ...prev, careerAspirations: e.target.value }))}
                    placeholder="Describe your career goals and aspirations"
                    className="mt-2"
                  />
                </div>
              )}
              
              {/* Assessment Insights Card */}
              <div>
                <h3 className="text-lg font-semibold mb-2 flex items-center">
                  <BarChart3 className="h-5 w-5 mr-2 text-emerald-500" />
                  360° Assessment Insights
                </h3>
                
                {enhancedProfile?.assessmentData?.hasAssessmentReports ? (
                  <div className="space-y-4">
                    <div>
                      <h4 className="text-sm font-medium mb-2 text-muted-foreground">Top Strengths</h4>
                      <ul className="space-y-1">
                        {enhancedProfile.assessmentData.topStrengths.map((strength, index) => (
                          <li key={index} className="flex items-start gap-2">
                            <Badge className="bg-emerald-100 text-emerald-800 hover:bg-emerald-200">
                              <Check className="h-3 w-3 mr-1" /> {strength}
                            </Badge>
                          </li>
                        ))}
                      </ul>
                    </div>
                    
                    <div>
                      <h4 className="text-sm font-medium mb-2 text-muted-foreground">Development Areas</h4>
                      <ul className="space-y-1">
                        {enhancedProfile.assessmentData.topDevelopmentAreas.map((area, index) => (
                          <li key={index} className="flex items-start gap-2">
                            <Badge variant="outline" className="border-amber-300 text-amber-800 hover:bg-amber-50">
                              <ArrowUpRight className="h-3 w-3 mr-1" /> {area}
                            </Badge>
                          </li>
                        ))}
                      </ul>
                    </div>
                    
                    {enhancedProfile.assessmentData.blindSpots && enhancedProfile.assessmentData.blindSpots.length > 0 && (
                      <div>
                        <h4 className="text-sm font-medium mb-2 text-muted-foreground">Blind Spots</h4>
                        <ul className="space-y-1">
                          {enhancedProfile.assessmentData.blindSpots.map((spot, index) => (
                            <li key={index} className="flex items-start gap-2">
                              <Badge variant="outline" className="border-blue-300 text-blue-800 hover:bg-blue-50">
                                <EyeOff className="h-3 w-3 mr-1" /> {spot}
                              </Badge>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    
                    {enhancedProfile.assessmentData.hiddenStrengths && enhancedProfile.assessmentData.hiddenStrengths.length > 0 && (
                      <div>
                        <h4 className="text-sm font-medium mb-2 text-muted-foreground">Hidden Strengths</h4>
                        <ul className="space-y-1">
                          {enhancedProfile.assessmentData.hiddenStrengths.map((strength, index) => (
                            <li key={index} className="flex items-start gap-2">
                              <Badge variant="outline" className="border-purple-300 text-purple-800 hover:bg-purple-50">
                                <Gem className="h-3 w-3 mr-1" /> {strength}
                              </Badge>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    
                    {enhancedProfile.assessmentData.recommendations && enhancedProfile.assessmentData.recommendations.length > 0 && (
                      <div>
                        <h4 className="text-sm font-medium mb-2 text-muted-foreground">Recommendations</h4>
                        <ul className="space-y-1">
                          {enhancedProfile.assessmentData.recommendations.map((rec, index) => (
                            <li key={index} className="flex items-start gap-2">
                              <Badge variant="outline" className="border-green-300 text-green-800 hover:bg-green-50">
                                <Lightbulb className="h-3 w-3 mr-1" /> {rec}
                              </Badge>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    
                    <Button variant="link" className="p-0 h-auto text-primary text-sm" asChild>
                      <Link to="/assessments/insights">
                        View Full Assessment Report
                        <ExternalLink className="h-3 w-3 ml-1" />
                      </Link>
                    </Button>
                  </div>
                ) : (
                  <div className="bg-muted/50 rounded-lg p-4 text-sm text-muted-foreground">
                    <div className="flex items-center mb-2">
                      <Info className="h-5 w-5 mr-2 text-blue-500" />
                      <h3 className="font-medium">No Assessment Data</h3>
                    </div>
                    <p>Complete a 360-degree assessment to see your strengths and development areas here.</p>
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <BarChart3 className="h-5 w-5 mr-2 text-primary" />
              Development Journey
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {/* Progress indicators and journey steps remain here */}
              <div className="w-full">
                <Progress value={(activeStep / 3) * 100} className="h-2" />
                <div className="flex justify-between mt-2 text-xs text-muted-foreground">
                  <span>Upload Assessment</span>
                  <span>Review Insights</span>
                  <span>Set Goals</span>
                </div>
              </div>
              
              {/* Step 1 */}
              <div className={`rounded-lg border p-4 ${activeStep === 1 ? 'border-primary bg-secondary/20' : 'border-border'}`}>
                <h3 className="text-base font-medium flex items-center">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs mr-2">
                    1
                  </span>
                  Upload Your Assessment Report
                </h3>
                <p className="text-sm text-muted-foreground mt-2">
                  Start by uploading your assessment report to get personalized insights
                </p>
              </div>
              
              {/* Step 2 */}
              <div className={`rounded-lg border p-4 ${activeStep === 2 ? 'border-primary bg-secondary/20' : 'border-border'}`}>
                <h3 className="text-base font-medium flex items-center">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/20 text-primary text-xs mr-2">
                    2
                  </span>
                  Review Your Assessment Insights
                </h3>
                <p className="text-sm text-muted-foreground mt-2">
                  Explore your strengths and development areas to guide your growth
                </p>
              </div>
              
              {/* Step 3 */}
              <div className={`rounded-lg border p-4 ${activeStep === 3 ? 'border-primary bg-secondary/20' : 'border-border'}`}>
                <h3 className="text-base font-medium flex items-center">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/20 text-primary text-xs mr-2">
                    3
                  </span>
                  Set Your Development Goals
                </h3>
                <p className="text-sm text-muted-foreground mt-2">
                  Create achievable goals based on your assessment results
                </p>
                
                {activeStep >= 3 && (
                  <Button variant="default" size="sm" className="mt-3">
                    <PlusCircle className="h-4 w-4 mr-2" />
                    Create a New Goal
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Document Upload Section */}
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center">
              <Upload className="h-5 w-5 mr-2 text-primary" />
              Upload Assessment Report
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleDocumentUpload} className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <Label htmlFor="title">Document Title</Label>
                  <Input id="title" name="title" required placeholder="Enter document title" />
                </div>
                <div>
                  <Label htmlFor="documentType">Document Type</Label>
                  <Select name="documentType" required defaultValue="assessment">
                    <SelectTrigger>
                      <SelectValue placeholder="Select document type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="assessment">Assessment Report</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="md:col-span-2">
                  <Label htmlFor="document">Upload File</Label>
                  <Input id="document" name="document" type="file" required />
                </div>
                <div className="md:col-span-2">
                  <Button type="submit" disabled={uploadDocumentMutation.isPending} className="w-full">
                    {uploadDocumentMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    ) : (
                      <Upload className="h-4 w-4 mr-2" />
                    )}
                    Upload Assessment Report
                  </Button>
                </div>
              </div>
            </form>
            
            {uploadDocumentMutation.isSuccess && uploadDocumentMutation.data?.data.document?.documentType === 'assessment' && (
              <div className="mt-4 bg-green-50 p-3 rounded-md border border-green-200">
                <p className="text-sm text-green-700 flex items-center">
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Document Uploaded! Analysis will start automatically...
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Documents Section */}
<Card className="md:col-span-2">
  <CardHeader>
    <CardTitle>Documents</CardTitle>
  </CardHeader>
  <CardContent>
    <form onSubmit={handleDocumentUpload} className="space-y-4">
      <div className="grid gap-4">
        <div>
          <Label htmlFor="title">Document Title</Label>
          <Input id="title" name="title" required placeholder="Enter document title" />
        </div>
        <div>
          <Label htmlFor="documentType">Document Type</Label>
          <Select name="documentType" required>
            <SelectTrigger>
              <SelectValue placeholder="Select document type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="resume">Resume</SelectItem>
              <SelectItem value="certification">Certification</SelectItem>
              <SelectItem value="assessment">Assessment Report</SelectItem>
              <SelectItem value="link">External Link</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="description">Description</Label>
          <Textarea id="description" name="description" placeholder="Enter document description" />
        </div>
        <div>
          <Label htmlFor="document">Upload File</Label>
          <Input id="document" name="document" type="file" />
        </div>
        <Button type="submit" disabled={uploadDocumentMutation.isPending}>
          {uploadDocumentMutation.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin mr-2" />
          ) : (
            <Upload className="h-4 w-4 mr-2" />
          )}
          Upload Document
        </Button>
      </div>
    </form>

    <div className="mt-6 space-y-4">
      <h3 className="font-semibold">Uploaded Documents</h3>
      {isLoadingDocuments ? (
        <div className="flex justify-center">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
      ) : documents && documents.length > 0 ? (
        <div className="space-y-4">
          {documents?.map((doc) => (
            <div key={doc.id}>
              <Tabs defaultValue="details" className="w-full">
                <div className="flex items-center justify-between p-3 bg-secondary/20 rounded-t-lg">
                  <div className="flex items-center space-x-3">
                    <FileText className="h-5 w-5 text-muted-foreground" />
                    <div>
                      <p className="font-medium">{doc.title}</p>
                      <p className="text-sm text-muted-foreground">{doc.documentType}</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <TabsList>
                      <TabsTrigger value="details">Details</TabsTrigger>
                      {doc.documentType === 'assessment' && doc.metadata?.assessmentInsights && (
                        <TabsTrigger value="insights">Assessment Insights</TabsTrigger>
                      )}
                    </TabsList>
                    
                    <Button
                      variant="outline"
                      size="sm"
                      asChild
                    >
                      <a href={doc.url || `/api/documents/${doc.id}/download`} target="_blank" rel="noopener noreferrer">
                        Download
                      </a>
                    </Button>
                    {/* Verify Text Button - for debugging document extraction */}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => extractTextMutation.mutate(doc.id)}
                      disabled={extractTextMutation.isPending}
                      title="Verify document text extraction"
                    >
                      {extractTextMutation.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      ) : (
                        <FileSearch className="h-4 w-4 mr-2" />
                      )}
                      Verify Text
                    </Button>
                    {(doc.documentType === 'resume' || doc.documentType === 'assessment') && (
                      <div className="space-y-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            if (doc.documentType === 'resume') {
                              extractSkillsMutation.mutate(doc.id);
                            } else if (doc.documentType === 'assessment') {
                              // Extract insights from assessment
                              toast({
                                title: "Extracting Insights",
                                description: "Analyzing your assessment to identify strengths and development areas..."
                              });
                              analyzeAssessmentMutation.mutate(doc.id);
                            }
                          }}
                          disabled={extractSkillsMutation.isPending || analyzeAssessmentMutation.isPending}
                        >
                          {(extractSkillsMutation.isPending || analyzeAssessmentMutation.isPending) ? (
                            <Loader2 className="h-4 w-4 animate-spin mr-2" />
                          ) : (
                            <Sparkles className="h-4 w-4 mr-2" />
                          )}
                          {doc.documentType === 'resume' ? 'Extract Skills' : 'Extract Insights'}
                        </Button>
                        
                        {/* Show analysis progress for large assessment documents */}
                        {doc.documentType === 'assessment' && analyzeAssessmentMutation.isPending && analysisStage && (
                          <div className="mt-2">
                            <div className="flex justify-between text-xs text-muted-foreground">
                              <span>{analysisStage}</span>
                              <span>{analysisProgress}%</span>
                            </div>
                            <Progress value={analysisProgress} className="h-1 mt-1" />
                          </div>
                        )}
                      </div>
                    )}
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => deleteDocumentMutation.mutate(doc.id)}
                      disabled={deleteDocumentMutation.isPending}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                
                <div className="border rounded-b-lg bg-card">
                  <TabsContent value="details" className="p-4">
                    <div className="space-y-2">
                      {doc.metadata?.description && (
                        <div>
                          <h4 className="text-sm font-medium">Description</h4>
                          <p className="text-sm text-muted-foreground">{doc.metadata.description}</p>
                        </div>
                      )}
                      <div className="flex flex-wrap gap-4 text-sm">
                        {doc.metadata?.fileSize && (
                          <div>
                            <span className="font-medium">Size:</span>{' '}
                            {Math.round(doc.metadata.fileSize / 1024)} KB
                          </div>
                        )}
                        {doc.metadata?.mimeType && (
                          <div>
                            <span className="font-medium">Type:</span>{' '}
                            {doc.metadata.mimeType}
                          </div>
                        )}
                        {doc.metadata?.analyzedAt && (
                          <div>
                            <span className="font-medium">Analyzed:</span>{' '}
                            {new Date(doc.metadata.analyzedAt).toLocaleDateString()}
                          </div>
                        )}
                      </div>
                    </div>
                  </TabsContent>
                  
                  {doc.documentType === 'assessment' && doc.metadata?.assessmentInsights && (
                    <TabsContent value="insights" className="p-4">
                      <div className="space-y-4">
                        {/* Summary */}
                        <div>
                          <h4 className="text-sm font-medium mb-2">Summary</h4>
                          <p className="text-sm text-muted-foreground">{doc.metadata.assessmentInsights.summary}</p>
                        </div>
                        
                        {/* Strengths */}
                        <div>
                          <h4 className="text-sm font-medium mb-2 flex items-center">
                            <CheckCircle className="h-4 w-4 text-green-500 mr-1" />
                            Strengths
                          </h4>
                          <ul className="list-disc list-inside text-sm text-muted-foreground pl-1 space-y-1">
                            {doc.metadata.assessmentInsights.strengths.map((strength, idx) => (
                              <li key={idx}>{strength}</li>
                            ))}
                          </ul>
                        </div>
                        
                        {/* Development Areas */}
                        <div>
                          <h4 className="text-sm font-medium mb-2 flex items-center">
                            <AlertTriangle className="h-4 w-4 text-amber-500 mr-1" />
                            Development Areas
                          </h4>
                          <ul className="list-disc list-inside text-sm text-muted-foreground pl-1 space-y-1">
                            {doc.metadata.assessmentInsights.developmentAreas.map((area, idx) => (
                              <li key={idx}>{area}</li>
                            ))}
                          </ul>
                        </div>
                        
                        {/* Recommendations */}
                        {doc.metadata.assessmentInsights.recommendations && doc.metadata.assessmentInsights.recommendations.length > 0 && (
                          <div>
                            <h4 className="text-sm font-medium mb-2 flex items-center">
                              <ArrowRight className="h-4 w-4 text-blue-500 mr-1" />
                              Recommendations
                            </h4>
                            <ul className="list-disc list-inside text-sm text-muted-foreground pl-1 space-y-1">
                              {doc.metadata.assessmentInsights.recommendations.map((rec, idx) => (
                                <li key={idx}>{rec}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    </TabsContent>
                  )}
                </div>
              </Tabs>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">No documents uploaded yet</p>
      )}
    </div>
  </CardContent>
</Card>

        {/* Learning Paths & Development Section */}
        <div className="md:col-span-2 mt-6">
          <div className="mb-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-bold">My Development Journey</h2>
            </div>
            
            <div className="grid grid-cols-1 gap-6">
              {/* Step 1: Assessment Documentation */}
              <div className="relative">
                <div className="flex items-center mb-2">
                  <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary text-primary-foreground font-bold mr-2">
                    1
                  </div>
                  <h3 className="text-xl font-semibold">Assessment Documentation</h3>
                </div>
                <p className="text-muted-foreground mb-4 ml-10">
                  Upload your assessment report in the Documents section above. This will help identify your strengths and development areas.
                </p>
              </div>
              
              {/* Step 2: View Assigned Learning Paths */}
              <div className="relative">
                <div className="flex items-center mb-2">
                  <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary text-primary-foreground font-bold mr-2">
                    2
                  </div>
                  <h3 className="text-xl font-semibold">Learning Paths</h3>
                </div>
                <div className="ml-10">
                  <AssignedLearningPaths 
                    hasUploadedAssessment={documents?.some(doc => doc.documentType === 'assessment') || false}
                    hasExtractedInsights={profile?.skills?.length > 0 || false}
                    onCreateGoalFromPath={(pathId, pathTitle) => {
                      // This would typically navigate to goal creation with preset values
                      toast({
                        title: "Create Goal",
                        description: `Creating a goal for learning path: ${pathTitle}`,
                      });
                    }}
                  />
                </div>
              </div>
              
              {/* Step 3: Set Development Goals */}
              <div className="relative">
                <div className="flex items-center mb-2">
                  <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary text-primary-foreground font-bold mr-2">
                    3
                  </div>
                  <h3 className="text-xl font-semibold">Development Goals</h3>
                </div>
                <div className="ml-10">
                  <UserGoals />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      {/* Text Extraction Dialog */}
    <Dialog open={showTextExtractionDialog} onOpenChange={setShowTextExtractionDialog}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Document Text Extraction Results</DialogTitle>
          <DialogDescription>
            This is the raw text extracted from the document for debugging purposes.
          </DialogDescription>
        </DialogHeader>
        
        {textExtractionResult && textExtractionResult?.document && textExtractionResult?.textExtraction && (
          <div className="space-y-4">
            <div className="bg-muted p-3 rounded-md">
              <h3 className="font-semibold mb-2">Document Information</h3>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div><span className="font-medium">Document ID:</span> {textExtractionResult?.document?.id}</div>
                <div><span className="font-medium">Title:</span> {textExtractionResult?.document?.title}</div>
                <div><span className="font-medium">Type:</span> {textExtractionResult?.document?.documentType}</div>
                <div><span className="font-medium">MIME Type:</span> {textExtractionResult?.document?.mimeType || 'Unknown'}</div>
              </div>
            </div>
            
            <div className="bg-muted p-3 rounded-md">
              <h3 className="font-semibold mb-2">Extraction Statistics</h3>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div><span className="font-medium">Extraction Method:</span> {textExtractionResult?.textExtraction?.method}</div>
                <div><span className="font-medium">Character Count:</span> {textExtractionResult?.textExtraction?.characterCount?.toLocaleString()}</div>
                <div><span className="font-medium">Word Count:</span> {textExtractionResult?.textExtraction?.wordCount?.toLocaleString()}</div>
                <div><span className="font-medium">Line Count:</span> {textExtractionResult?.textExtraction?.lineCount?.toLocaleString()}</div>
              </div>
            </div>
            
            <div>
              <h3 className="font-semibold mb-2">Text Content Preview</h3>
              <div className="bg-secondary/20 border rounded-md p-3 text-sm font-mono whitespace-pre-wrap h-[300px] overflow-y-auto">
                {textExtractionResult?.textExtraction?.excerpt}
              </div>
            </div>
          </div>
        )}
        
        <DialogFooter>
          <Button onClick={() => setShowTextExtractionDialog(false)}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    </div>
  );
}