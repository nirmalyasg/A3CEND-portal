import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { HrmsProfile, TmsProfile } from "@shared/schema";
import { 
  Loader2, Building2, GraduationCap, Briefcase, Mail, Phone, 
  FileText, Upload, Trash2, Sparkles, Trophy, Award, Info,
  ArrowRight, CheckCircle2
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { UserGoals } from "@/components/user-goals";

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
      strengths?: string[];
      developmentAreas?: string[];
      summary?: string;
    };
  };
};

export default function UserProfilePage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: profile, isLoading } = useQuery<CombinedProfile>({
    queryKey: [`/api/users/${user?.id}/profile`],
    enabled: !!user?.id,
  });

  const { data: documents, isLoading: isLoadingDocuments } = useQuery<Document[]>({
    queryKey: ['/api/documents'],
    enabled: !!user?.id,
  });
  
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
  
  const [activeStep, setActiveStep] = useState<1 | 2 | 3>(initialStep);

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
        // Automatically move to analysis step
        setActiveStep(2);
        
        // Auto-analyze the assessment document
        extractAssessmentInsightsMutation.mutate(result.document.id);
      }
      
      toast({
        title: "Document Uploaded",
        description: "Your assessment report was uploaded successfully. Starting analysis...",
      });
    },
  });

  const deleteDocumentMutation = useMutation({
    mutationFn: async (documentId: number) => {
      const response = await apiRequest("DELETE", `/api/documents/${documentId}`);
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
  
  return (
    <DashboardLayout>
      <div className="container mx-auto py-8">
        <h1 className="text-2xl font-bold mb-6">Profile & Goals</h1>

        <div className="grid gap-6">
          {/* HRMS Profile Card - MOVED TO TOP */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="h-5 w-5" />
                Employee Information
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Employee ID</p>
                  <p className="font-medium">{profile.hrms.employeeId}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Full Name</p>
                  <p className="font-medium">{profile.hrms.firstName} {profile.hrms.lastName}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Department</p>
                  <p className="font-medium">{profile.hrms.department || 'Not assigned'}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Job Title</p>
                  <p className="font-medium">{profile.hrms.jobTitle || 'Not assigned'}</p>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  <p>{profile.hrms.email || 'No email provided'}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <p>{profile.hrms.phone || 'No phone provided'}</p>
                </div>
              </div>

              <div>
                <p className="text-sm text-muted-foreground mb-2">Employment Status</p>
                <Badge>{profile.hrms.employmentStatus || 'Active'}</Badge>
              </div>
            </CardContent>
          </Card>
          
          {/* Development Flow Card */}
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
                        <Info className="h-5 w-5 mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="font-medium">Why upload assessment reports?</p>
                          <p className="text-sm mt-1">
                            Assessment reports help us understand your strengths and development areas, 
                            which allows us to provide personalized goal recommendations and targeted learning paths.
                          </p>
                        </div>
                      </div>
                    </div>
                    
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
                  {/* Progress Steps */}
                  <div className="flex justify-between mb-6">
                    <div className="flex items-center gap-2">
                      <div className={`rounded-full w-7 h-7 flex items-center justify-center ${activeStep > 1 ? 'bg-green-500 text-white' : 'bg-primary text-white'}`}>
                        {activeStep > 1 ? <CheckCircle2 className="h-4 w-4" /> : "1"}
                      </div>
                      <span className={activeStep > 1 ? 'text-green-600 font-medium' : 'text-primary font-medium'}>Upload</span>
                    </div>
                    <div className="h-0.5 bg-gray-200 w-12 self-center" />
                    <div className="flex items-center gap-2">
                      <div className={`rounded-full w-7 h-7 flex items-center justify-center ${activeStep > 2 ? 'bg-green-500 text-white' : activeStep === 2 ? 'bg-primary text-white' : 'bg-gray-200 text-gray-500'}`}>
                        {activeStep > 2 ? <CheckCircle2 className="h-4 w-4" /> : "2"}
                      </div>
                      <span className={`font-medium ${activeStep > 2 ? 'text-green-600' : activeStep === 2 ? 'text-primary' : 'text-gray-400'}`}>Insights</span>
                    </div>
                    <div className="h-0.5 bg-gray-200 w-12 self-center" />
                    <div className="flex items-center gap-2">
                      <div className={`rounded-full w-7 h-7 flex items-center justify-center ${activeStep === 3 ? 'bg-primary text-white' : 'bg-gray-200 text-gray-500'}`}>
                        3
                      </div>
                      <span className={`font-medium ${activeStep === 3 ? 'text-primary' : 'text-gray-400'}`}>Goals</span>
                    </div>
                  </div>
                  
                  {/* Step 2: Assessment Insights */}
                  {(activeStep === 2 || activeStep === 3) && (
                    <div className="mb-6">
                      <h3 className="text-lg font-semibold mb-3">Your Assessment Insights</h3>
                      {mostRecentAssessment?.metadata?.assessmentInsights ? (
                        <div className="bg-primary/5 border border-primary/20 rounded-lg p-4 mb-4">
                          <div className="space-y-4">
                            <div>
                              <h4 className="font-medium text-primary mb-2">Summary</h4>
                              <p className="text-sm">{mostRecentAssessment.metadata.assessmentInsights.summary}</p>
                            </div>
                            
                            {mostRecentAssessment.metadata.assessmentInsights.strengths && (
                              <div>
                                <h4 className="font-medium text-green-700 mb-2">Key Strengths</h4>
                                <ul className="list-disc pl-5 space-y-1 text-sm">
                                  {mostRecentAssessment.metadata.assessmentInsights.strengths.map((strength, index) => (
                                    <li key={index}>{strength}</li>
                                  ))}
                                </ul>
                              </div>
                            )}
                            
                            {mostRecentAssessment.metadata.assessmentInsights.developmentAreas && (
                              <div>
                                <h4 className="font-medium text-amber-700 mb-2">Development Areas</h4>
                                <ul className="list-disc pl-5 space-y-1 text-sm">
                                  {mostRecentAssessment.metadata.assessmentInsights.developmentAreas.map((area, index) => (
                                    <li key={index}>{area}</li>
                                  ))}
                                </ul>
                              </div>
                            )}
                            
                            {activeStep === 2 && (
                              <div className="pt-4 flex justify-end">
                                <Button onClick={() => setActiveStep(3)}>
                                  Continue to Goals <ArrowRight className="ml-2 h-4 w-4" />
                                </Button>
                              </div>
                            )}
                          </div>
                        </div>
                      ) : (
                        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-4">
                          <div className="flex gap-3">
                            <Award className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
                            <div>
                              <h4 className="font-medium text-amber-800 mb-1">Analysis Needed</h4>
                              <p className="text-sm text-amber-700 mb-2">
                                You've uploaded an assessment, but it hasn't been analyzed yet. Click "Analyze Assessment" 
                                to extract personalized insights.
                              </p>
                              {mostRecentAssessment && (
                                <Button
                                  onClick={() => extractAssessmentInsightsMutation.mutate(mostRecentAssessment.id)}
                                  disabled={extractAssessmentInsightsMutation.isPending}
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
                        </div>
                      )}
                    </div>
                  )}
                  
                  {/* Step 3: Goals - Only show if on step 3 */}
                  {activeStep === 3 && (
                    <div>
                      <h3 className="text-lg font-semibold mb-3">Your Development Goals</h3>
                      <UserGoals />
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
          
          {/* HRMS Profile Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="h-5 w-5" />
                Employee Information
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Employee ID</p>
                  <p className="font-medium">{profile.hrms.employeeId}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Full Name</p>
                  <p className="font-medium">{profile.hrms.firstName} {profile.hrms.lastName}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Department</p>
                  <p className="font-medium">{profile.hrms.department || 'Not assigned'}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Job Title</p>
                  <p className="font-medium">{profile.hrms.jobTitle || 'Not assigned'}</p>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  <p>{profile.hrms.email || 'No email provided'}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <p>{profile.hrms.phone || 'No phone provided'}</p>
                </div>
              </div>

              <div>
                <p className="text-sm text-muted-foreground mb-2">Employment Status</p>
                <Badge>{profile.hrms.employmentStatus || 'Active'}</Badge>
              </div>
            </CardContent>
          </Card>

          {/* TMS Profile Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <GraduationCap className="h-5 w-5" />
                Training & Development
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-6">
              {/* Skills */}
              <div>
                <h3 className="font-semibold mb-3 flex items-center gap-2">
                  <Briefcase className="h-4 w-4" />
                  Skills
                </h3>
                <div className="flex flex-wrap gap-2">
                  {Array.isArray(profile.tms.skills) && profile.tms.skills.length > 0 ? (
                    profile.tms.skills.map((skill: any, index: number) => (
                      <Badge key={index} variant="secondary">
                        {typeof skill === 'string' ? skill : skill.name}
                      </Badge>
                    ))
                  ) : (
                    <div className="text-muted-foreground space-y-2">
                      <p>No skills listed</p>
                      {(!Array.isArray(documents) || documents.length === 0) && (
                        <p className="flex items-center gap-2">
                          <Sparkles className="h-4 w-4" />
                          Upload your resume to automatically extract your skills
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Career Aspirations */}
              <div>
                <h3 className="font-semibold mb-2">Career Aspirations</h3>
                <p className="text-sm">
                  {profile.tms.careerAspirations || 'No career aspirations specified'}
                </p>
              </div>

              {/* Certifications */}
              <div>
                <h3 className="font-semibold mb-3">Certifications</h3>
                <div className="grid gap-2">
                  {profile.tms.certifications ? (
                    (typeof profile.tms.certifications === 'string'
                      ? JSON.parse(profile.tms.certifications)
                      : profile.tms.certifications
                    ).map((cert: any, index: number) => (
                      <div key={index} className="flex items-center justify-between p-2 bg-muted rounded-lg">
                        <span>{cert.name}</span>
                        <Badge variant="outline">{cert.date}</Badge>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-muted-foreground">No certifications listed</p>
                  )}
                </div>
              </div>

              {/* Performance Rating */}
              {profile.tms.performanceRating && (
                <div>
                  <h3 className="font-semibold mb-2">Performance Rating</h3>
                  <Badge variant="outline">
                    {profile.tms.performanceRating} / 5
                  </Badge>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Documents Upload Card */}
          <Card>
            <CardHeader>
              <CardTitle>Documents & Certifications</CardTitle>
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
                        <SelectItem value="link">External Link</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="description">Description</Label>
                    <Textarea id="description" name="description" placeholder="Enter document description" />
                  </div>
                  <div>
                    <Label htmlFor="document">Upload Files</Label>
                    <Input id="document" name="document" type="file" multiple />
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
                ) : (Array.isArray(documents) && documents.length > 0) ? (
                  <div className="space-y-2">
                    {documents.map((doc: Document) => (
                      <div key={doc.id} className="flex items-center justify-between p-3 bg-secondary/20 rounded-lg">
                        <div className="flex items-center space-x-3">
                          <FileText className="h-5 w-5 text-muted-foreground" />
                          <div>
                            <p className="font-medium">{doc.title}</p>
                            <p className="text-sm text-muted-foreground">{doc.documentType}</p>
                            {doc.metadata?.description && (
                              <p className="text-sm text-muted-foreground">{doc.metadata.description}</p>
                            )}
                            {doc.metadata?.fileSize && (
                              <p className="text-sm text-muted-foreground">Size: {doc.metadata.fileSize} bytes</p>
                            )}
                            {doc.metadata?.mimeType && (
                              <p className="text-sm text-muted-foreground">Type: {doc.metadata.mimeType}</p>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Button
                            variant="outline"
                            size="sm"
                            asChild
                          >
                            <a
                              href={doc.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center space-x-1"
                            >
                              <FileText className="h-4 w-4" />
                              <span>View</span>
                            </a>
                          </Button>
                          {doc.documentType === 'resume' && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => extractSkillsMutation.mutate(doc.id)}
                              disabled={extractSkillsMutation.isPending}
                            >
                              {extractSkillsMutation.isPending ? (
                                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                              ) : (
                                <Sparkles className="h-4 w-4 mr-2" />
                              )}
                              Extract Skills
                            </Button>
                          )}
                          {doc.documentType === 'assessment' && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => extractAssessmentInsightsMutation.mutate(doc.id)}
                              disabled={extractAssessmentInsightsMutation.isPending}
                            >
                              {extractAssessmentInsightsMutation.isPending ? (
                                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                              ) : (
                                <Award className="h-4 w-4 mr-2" />
                              )}
                              Analyze Assessment
                            </Button>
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
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">No documents uploaded yet</p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}