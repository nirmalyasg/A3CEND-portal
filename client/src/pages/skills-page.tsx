import { useState, useEffect } from "react";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Skill } from "@shared/schema";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Loader2, Target, FileText, Sparkles, BookOpen,
  Star, ChevronRight, Upload, BrainCircuit,
  Briefcase, ArrowUpRight, Lightbulb, TrendingUp, LinkedinIcon
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Progress } from "@/components/ui/progress";
import { useLocation } from "wouter";
import queryString from "query-string";

interface UserProfile {
  id: number;
  employeeId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  jobTitle: string;
  department: string;
  employmentStatus: string;
  hireDate: string;
  userId: number;
  extractedSkills: string[];
  roleId?: number;
}

type ResumeStatus = {
  hasResume: boolean;
  resumeDocument?: {
    id: number;
    title: string;
  };
};

export default function SkillsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const location = useLocation();
  const searchParams = new URLSearchParams(location[0].split('?')[1] || '');
  const queryParams = queryString.parse(searchParams.toString() || '');


  useEffect(() => {
    const linkedinStatus = queryParams.linkedin;
    if (linkedinStatus === 'connected') {
      toast({
        title: "LinkedIn Connected",
        description: "Your LinkedIn account has been successfully connected.",
      });
    } else if (linkedinStatus === 'error') {
      toast({
        title: "LinkedIn Connection Failed",
        description: "Failed to connect your LinkedIn account. Please try again.",
        variant: "destructive",
      });
    }
  }, [queryParams, toast]);

  const { data: profile, isLoading: loadingProfile, error: profileError } = useQuery<UserProfile>({
    queryKey: [`/api/employee-profile/${user?.id}`],
    enabled: !!user?.id,
  });

  const { data: skills, isLoading: loadingSkills, error: skillsError } = useQuery<Skill[]>({
    queryKey: [`/api/skill-framework/users/${user?.id}/relevant-skills`],
    enabled: !!user?.id,
  });

  const { data: resumeStatus, isLoading: loadingResumeStatus, error: resumeError } = useQuery<ResumeStatus>({
    queryKey: ['/api/documents/check-resume'],
    enabled: !!user?.id,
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
      queryClient.invalidateQueries({ queryKey: ['/api/documents/check-resume'] });
      toast({
        title: "Resume Uploaded",
        description: "Your resume has been successfully uploaded.",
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

  const extractSkillsMutation = useMutation({
    mutationFn: async () => {
      if (!resumeStatus?.resumeDocument?.id) {
        throw new Error('No resume document found');
      }
      const response = await fetch(`/api/documents/${resumeStatus.resumeDocument.id}/extract-skills`, {
        method: 'POST',
        credentials: 'include',
      });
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
          description: `Successfully extracted ${result.data.skills.length} skills from your resume.`,
        });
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

  const importLinkedInSkillsMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch('/api/linkedin/import-skills', {
        method: 'POST',
        credentials: 'include',
      });
      if (!response.ok) {
        const error = await response.json();
        if (error.needsAuth) {
          window.location.href = '/api/linkedin/auth';
          return null;
        }
        throw new Error(error.message || 'Failed to import LinkedIn skills');
      }
      return response.json();
    },
    onSuccess: (result) => {
      if (result && result.success) {
        toast({
          title: "Skills Imported",
          description: `Successfully imported ${result.skills?.length || 0} skills from your LinkedIn profile.`,
        });
        queryClient.invalidateQueries({ queryKey: [`/api/employee-profile/${user?.id}`] });
      }
    },
    onError: (error: Error) => {
      toast({
        title: "Import Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleResumeUpload = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);

    const title = formData.get('title') as string;
    const files = (form.querySelector('#document') as HTMLInputElement).files;

    if (!title?.trim()) {
      toast({
        title: "Validation Error",
        description: "Please enter a document title",
        variant: "destructive",
      });
      return;
    }

    if (!files || files.length === 0) {
      toast({
        title: "Validation Error",
        description: "Please select a file to upload",
        variant: "destructive",
      });
      return;
    }

    formData.append('documentType', 'resume');

    try {
      await uploadDocumentMutation.mutateAsync(formData);
      form.reset();
    } catch (error) {
      console.error('Upload failed:', error);
    }
  };

  if (loadingProfile || loadingSkills || loadingResumeStatus) {
    return (
      <ModernDashboardLayout>
        <div className="flex justify-center items-center min-h-screen">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </ModernDashboardLayout>
    );
  }

  if (profileError || skillsError || resumeError) {
    return (
      <ModernDashboardLayout>
        <div className="container mx-auto p-6">
          <div className="text-center text-red-500">
            <h2 className="text-2xl font-bold">Error Loading Data</h2>
            <p>{profileError?.message || skillsError?.message || resumeError?.message}</p>
          </div>
        </div>
      </ModernDashboardLayout>
    );
  }

  if (!profile) {
    return (
      <ModernDashboardLayout>
        <div className="container mx-auto p-6">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-red-500">Profile Not Found</h2>
            <p className="text-muted-foreground">Unable to load your profile information</p>
          </div>
        </div>
      </ModernDashboardLayout>
    );
  }

  const jobTitle = profile.jobTitle || 'Unknown Role';
  const department = profile.department || 'Unknown Department';
  const extractedSkills = profile.extractedSkills || [];

  return (
    <ModernDashboardLayout>
      <div className="container mx-auto p-6 space-y-8">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold">My Skills Dashboard</h1>
          <p className="text-muted-foreground">
            Manage and track your skills development journey
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <Card className="bg-primary/5 border-primary/20">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Upload className="h-5 w-5 text-primary" />
                Resume Management
              </CardTitle>
              <CardDescription>
                {resumeStatus?.hasResume
                  ? "Your resume is uploaded. You can extract skills or upload a new version."
                  : "Upload your resume to automatically identify and track your skills"}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {resumeStatus?.hasResume ? (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">{resumeStatus.resumeDocument?.title}</p>
                        <p className="text-sm text-muted-foreground">Current Resume</p>
                      </div>
                      <Button
                        onClick={() => extractSkillsMutation.mutate()}
                        disabled={extractSkillsMutation.isPending}
                      >
                        {extractSkillsMutation.isPending ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin mr-2" />
                            Extracting Skills...
                          </>
                        ) : (
                          <>
                            <Sparkles className="h-4 w-4 mr-2" />
                            Extract Skills
                          </>
                        )}
                      </Button>
                    </div>
                    <div className="border-t pt-4">
                      <p className="text-sm font-medium mb-2">Upload New Version</p>
                      <form onSubmit={handleResumeUpload} className="space-y-4">
                        <Input
                          id="document"
                          name="document"
                          type="file"
                          accept=".pdf,.doc,.docx"
                          className="cursor-pointer"
                        />
                        <Button type="submit" disabled={uploadDocumentMutation.isPending} variant="secondary">
                          {uploadDocumentMutation.isPending ? "Uploading..." : "Upload New Version"}
                        </Button>
                      </form>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-lg border-2 border-dashed p-6">
                    <form onSubmit={handleResumeUpload} className="space-y-4">
                      <div className="space-y-4">
                        <div>
                          <Label htmlFor="title">Resume Title</Label>
                          <Input id="title" name="title" required placeholder="e.g., Current Professional Resume" />
                        </div>
                        <div>
                          <Label htmlFor="document">Upload Resume</Label>
                          <Input
                            id="document"
                            name="document"
                            type="file"
                            accept=".pdf,.doc,.docx"
                            className="cursor-pointer"
                          />
                          <p className="text-sm text-muted-foreground mt-1">
                            Supported formats: PDF, Word documents
                          </p>
                        </div>
                        <Button type="submit" disabled={uploadDocumentMutation.isPending} className="w-full">
                          {uploadDocumentMutation.isPending ? (
                            <>
                              <Loader2 className="h-4 w-4 animate-spin mr-2" />
                              Uploading...
                            </>
                          ) : (
                            <>
                              <Upload className="h-4 w-4 mr-2" />
                              Upload Resume
                            </>
                          )}
                        </Button>
                      </div>
                    </form>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-primary/5 border-primary/20">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <LinkedinIcon className="h-5 w-5 text-primary" />
                LinkedIn Integration
              </CardTitle>
              <CardDescription>
                Import your professional skills directly from LinkedIn
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <Button
                  onClick={() => importLinkedInSkillsMutation.mutate()}
                  disabled={importLinkedInSkillsMutation.isPending}
                  className="w-full"
                  variant="outline"
                >
                  {importLinkedInSkillsMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      Importing Skills...
                    </>
                  ) : (
                    <>
                      <LinkedinIcon className="h-4 w-4 mr-2" />
                      Connect & Import LinkedIn Skills
                    </>
                  )}
                </Button>
                <p className="text-sm text-muted-foreground">
                  Connect your LinkedIn profile to automatically import your professional skills and keep them in sync
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <Card className="hover:shadow-lg transition-all cursor-pointer"
                onClick={() => {
                  if (profile.roleId) {
                    setLocation(`/admin/roles/${profile.roleId}`);
                  } else {
                    toast({
                      title: "Error",
                      description: "Role information not available. Please contact your administrator.",
                      variant: "destructive"
                    });
                  }
                }}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Briefcase className="h-5 w-5 text-primary" />
                My Role
              </CardTitle>
              <CardDescription>
                {jobTitle} - {department}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  {skills?.slice(0, 5).map((skill) => (
                    <Badge key={skill.id} variant="secondary">
                      {skill.name}
                    </Badge>
                  ))}
                  {skills && skills.length > 5 && (
                    <Badge variant="outline">+{skills.length - 5} more</Badge>
                  )}
                </div>
                <Button variant="ghost" className="w-full">
                  View Role Details <ArrowUpRight className="h-4 w-4 ml-2" />
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Star className="h-5 w-5 text-primary" />
                My Current Skills
              </CardTitle>
              <CardDescription>
                Skills identified from your resume and other sources
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  {extractedSkills.length > 0 ? (
                    <>
                      {extractedSkills.slice(0, 5).map((skill, index) => (
                        <Badge key={index} variant="secondary">
                          {skill}
                        </Badge>
                      ))}
                      {extractedSkills.length > 5 && (
                        <Badge variant="outline">+{extractedSkills.length - 5} more</Badge>
                      )}
                    </>
                  ) : (
                    <p className="text-sm text-muted-foreground">No skills extracted yet</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="bg-primary/5 border-primary/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-primary" />
              Skill Gaps Analysis
            </CardTitle>
            <CardDescription>
              Areas for improvement based on your role requirements
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {skills?.map((skill) => {
                const hasSkill = extractedSkills.includes(skill.name);
                return (
                  <div key={skill.id} className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="font-medium">{skill.name}</span>
                      <Badge variant={hasSkill ? "default" : "destructive"}>
                        {hasSkill ? "Present" : "Gap"}
                      </Badge>
                    </div>
                    <Progress value={hasSkill ? 100 : 0} className="h-2" />
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>
    </ModernDashboardLayout>
  );
}