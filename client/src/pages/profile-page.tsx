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
         CheckCircle, AlertCircle, ArrowRight, FileType, AlertTriangle } from "lucide-react";
import { useState, useEffect } from "react";
import { HrmsProfile, TmsProfile, UserDocument } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { UserGoals } from "@/components/user-goals";
import { AssignedLearningPaths } from "@/components/assigned-learning-paths";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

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
  const { toast } = useToast();

  const { data: profile, isLoading } = useQuery<HrmsProfile & {
    skills: string[];
    careerAspirations: string;
    performanceRating: number;
    tmsProfile?: TmsProfile;
  }>({
    queryKey: [`/api/employee-profile/${user?.id}`],
    enabled: !!user?.id,
  });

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
  
  const analyzeAssessmentMutation = useMutation({
    mutationFn: async (documentId: number) => {
      const response = await fetch(`/api/documents/${documentId}/extract-assessment`);
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to analyze assessment');
      }
      return response.json();
    },
    onSuccess: (result) => {
      if (result.success && result.data.assessmentInsights) {
        toast({
          title: "Assessment Analyzed",
          description: "Your assessment report has been successfully analyzed.",
        });
        // Refetch documents to update with new assessment insights
        queryClient.invalidateQueries({ queryKey: ['/api/documents'] });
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

  const handleDocumentUpload = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    await uploadDocumentMutation.mutateAsync(formData);
    (event.target as HTMLFormElement).reset();
  };

  const [formData, setFormData] = useState({
    skills: profile?.skills?.join(', ') || '',
    careerAspirations: profile?.careerAspirations || '',
  });

  const handleSubmit = () => {
    const skills = formData.skills.split(',').map(skill => skill.trim());
    updateMutation.mutate({
      skills,
      careerAspirations: formData.careerAspirations,
    });
  };
  
  // Check document status and update journey steps
  useEffect(() => {
    if (!isLoadingDocuments && documents) {
      const hasAssessment = documents.some(doc => doc.documentType === 'assessment');
      const hasAnalyzedAssessment = documents.some(doc => 
        doc.documentType === 'assessment' && doc.metadata?.assessmentInsights);
        
      if (hasAnalyzedAssessment) {
        setActiveStep(3); // Move to goals step
      } else if (hasAssessment) {
        setActiveStep(2); // Move to learning paths step
      } else {
        setActiveStep(1); // Start with assessment upload
      }
      
      setInitialCheckDone(true);
    }
  }, [documents, isLoadingDocuments]);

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
            <CardTitle>Personal Information</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <Label>Full Name</Label>
                <div className="text-lg">{profile.firstName} {profile.lastName}</div>
              </div>
              <div>
                <Label>Employee ID</Label>
                <div className="text-lg">{profile.employeeId}</div>
              </div>
              <div>
                <Label>Email</Label>
                <div className="text-lg">{profile.email}</div>
              </div>
              <div>
                <Label>Phone</Label>
                <div className="text-lg">{profile.phone || 'Not provided'}</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Employment Details</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <Label>Job Title</Label>
                <div className="text-lg">{profile.jobTitle}</div>
              </div>
              <div>
                <Label>Department</Label>
                <div className="text-lg">{profile.department}</div>
              </div>
              <div>
                <Label>Employment Status</Label>
                <div className="text-lg">{profile.employmentStatus}</div>
              </div>
              <div>
                <Label>Hire Date</Label>
                <div className="text-lg">
                  {profile.hireDate ? new Date(profile.hireDate).toLocaleDateString() : 'Not specified'}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Skills & Career</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <Label>Skills</Label>
                {isEditing ? (
                  <Input
                    value={formData.skills}
                    onChange={(e) => setFormData(prev => ({ ...prev, skills: e.target.value }))}
                    placeholder="Enter skills separated by commas"
                  />
                ) : (
                  <div className="space-y-2">
                    <div className="flex flex-wrap gap-2 mt-2">
                      {profile.skills?.length > 0 ? (
                        profile.skills.map((skill, index) => (
                          <span
                            key={index}
                            className="px-3 py-1 bg-secondary text-secondary-foreground rounded-full text-sm"
                          >
                            {skill}
                          </span>
                        ))
                      ) : (
                        <div className="text-muted-foreground">
                          <p>No skills listed yet.</p>
                          {(!documents || documents.length === 0) && (
                            <p className="mt-2 flex items-center gap-2">
                              <Sparkles className="h-4 w-4" />
                              Upload your resume to automatically extract your skills
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
              <div>
                <Label>Career Aspirations</Label>
                {isEditing ? (
                  <Textarea
                    value={formData.careerAspirations}
                    onChange={(e) => setFormData(prev => ({ ...prev, careerAspirations: e.target.value }))}
                    placeholder="Describe your career goals and aspirations"
                    className="mt-2"
                  />
                ) : (
                  <div className="mt-2">{profile.careerAspirations || 'Not specified'}</div>
                )}
              </div>
              {profile.performanceRating && (
                <div>
                  <Label>Performance Rating</Label>
                  <div className="text-lg">{profile.performanceRating}</div>
                </div>
              )}
            </div>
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
      ) : documents?.length > 0 ? (
        <div className="space-y-4">
          {documents.map((doc) => (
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
                    {(doc.documentType === 'resume' || doc.documentType === 'assessment') && (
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
      {/* Progress bar */}
      <div className="relative mb-6">
        <Progress value={(activeStep / 3) * 100} className="h-2" />
        <div className="flex justify-between mt-2">
          <span className="text-xs text-muted-foreground">Assessment</span>
          <span className="text-xs text-muted-foreground">Learning Paths</span>
          <span className="text-xs text-muted-foreground">Goals</span>
        </div>
      </div>
      
      {/* Step 1: Assessment Documentation */}
      <div className={`relative ${activeStep > 1 ? 'opacity-70' : ''}`}>
        <div className="flex items-center mb-2">
          <div className={`flex items-center justify-center w-8 h-8 rounded-full ${activeStep > 1 ? 'bg-primary/50' : 'bg-primary'} text-primary-foreground font-bold mr-2`}>
            {activeStep > 1 ? <CheckIcon className="h-5 w-5" /> : '1'}
          </div>
          <h3 className="text-xl font-semibold">Assessment Documentation</h3>
          {activeStep > 1 && (
            <Badge variant="secondary" className="ml-2">Completed</Badge>
          )}
        </div>
        <div className="ml-10">
          {activeStep === 1 ? (
            <>
              <p className="text-muted-foreground mb-4">
                Upload your assessment report in the Documents section above. This will help identify your strengths and development areas.
              </p>
              
              {documents?.some(doc => doc.documentType === 'assessment') ? (
                <div className="my-2">
                  <Alert className="bg-amber-50 border-amber-200">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>Assessment document uploaded</AlertTitle>
                    <AlertDescription>
                      Now use the "Extract Insights" button next to your assessment document to analyze your strengths and development areas.
                    </AlertDescription>
                  </Alert>
                </div>
              ) : (
                <div className="my-2">
                  <Alert>
                    <AlertTriangle className="h-4 w-4" />
                    <AlertTitle>Assessment report needed</AlertTitle>
                    <AlertDescription>
                      Before proceeding to the next step, please upload your assessment report document.
                    </AlertDescription>
                  </Alert>
                </div>
              )}
            </>
          ) : (
            <p className="text-muted-foreground mb-4">
              Your assessment has been analyzed. You can view the results in the Documents section above.
            </p>
          )}
        </div>
      </div>
      
      {/* Step 2: View Assigned Learning Paths */}
      <div className={`relative ${activeStep < 2 ? 'opacity-50' : activeStep > 2 ? 'opacity-70' : ''}`}>
        <div className="flex items-center mb-2">
          <div className={`flex items-center justify-center w-8 h-8 rounded-full ${
            activeStep < 2 ? 'bg-secondary text-secondary-foreground' : 
            activeStep > 2 ? 'bg-primary/50 text-primary-foreground' : 
            'bg-primary text-primary-foreground'
          } font-bold mr-2`}>
            {activeStep > 2 ? <CheckIcon className="h-5 w-5" /> : '2'}
          </div>
          <h3 className="text-xl font-semibold">Learning Paths</h3>
          {activeStep > 2 && (
            <Badge variant="secondary" className="ml-2">Completed</Badge>
          )}
        </div>
        <div className="ml-10">
          {activeStep < 2 ? (
            <p className="text-muted-foreground mb-4">Complete the assessment documentation step first.</p>
          ) : (
            <div>
              <AssignedLearningPaths 
                hasUploadedAssessment={documents?.some(doc => doc.documentType === 'assessment') || false}
                hasExtractedInsights={documents?.some(doc => doc.documentType === 'assessment' && doc.metadata?.assessmentInsights) || false}
                onCreateGoalFromPath={(pathId, pathTitle) => {
                  setActiveStep(3); // Move to goal creation step
                  toast({
                    title: "Create Goal",
                    description: `Creating a goal for learning path: ${pathTitle}`,
                  });
                }}
              />
            </div>
          )}
        </div>
      </div>
      
      {/* Step 3: Set Development Goals */}
      <div className={`relative ${activeStep < 3 ? 'opacity-50' : ''}`}>
        <div className="flex items-center mb-2">
          <div className={`flex items-center justify-center w-8 h-8 rounded-full ${
            activeStep < 3 ? 'bg-secondary text-secondary-foreground' : 
            'bg-primary text-primary-foreground'
          } font-bold mr-2`}>
            3
          </div>
          <h3 className="text-xl font-semibold">Development Goals</h3>
        </div>
        <div className="ml-10">
          {activeStep < 3 ? (
            <p className="text-muted-foreground mb-4">Complete the learning paths step first before setting your development goals.</p>
          ) : (
            <UserGoals />
          )}
        </div>
      </div>
    </div>
  </div>
</div>
      </div>
    </div>
  );
}