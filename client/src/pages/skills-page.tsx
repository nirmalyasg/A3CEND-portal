import { useState } from "react";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Skill } from "@shared/schema";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Loader2, Target, FileText, Sparkles, BookOpen,
  Star, ChevronRight, Upload, BrainCircuit,
  Briefcase, ArrowUpRight, Lightbulb, TrendingUp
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

  // Fetch user's profile data
  const { data: profile, isLoading: loadingProfile } = useQuery<UserProfile>({
    queryKey: [`/api/employee-profile/${user?.id}`],
    enabled: !!user?.id,
  });

  // Fetch skills based on department and role
  const { data: skills, isLoading: loadingSkills } = useQuery<Skill[]>({
    queryKey: [`/api/skill-framework/users/${user?.id}/relevant-skills`],
    enabled: !!user?.id,
  });

  // Check if user has a resume in S3
  const { data: resumeStatus, isLoading: loadingResumeStatus } = useQuery<ResumeStatus>({
    queryKey: ['/api/documents/check-resume'],
    enabled: !!user?.id,
  });

  // Upload document mutation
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

  // Extract skills mutation
  const extractSkillsMutation = useMutation({
    mutationFn: async () => {
      if (!resumeStatus?.resumeDocument?.id) {
        throw new Error('No resume document found');
      }
      const response = await fetch(`/api/documents/${resumeStatus.resumeDocument.id}/extract-skills`);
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
      <DashboardLayout>
        <div className="flex justify-center items-center min-h-screen">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </DashboardLayout>
    );
  }

  if (!profile) {
    return (
      <DashboardLayout>
        <div className="container mx-auto p-6">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-red-500">Profile Not Found</h2>
            <p className="text-muted-foreground">Unable to load your profile information</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  const jobTitle = profile.jobTitle || 'Unknown Role';
  const department = profile.department || 'Unknown Department';
  const extractedSkills = profile.extractedSkills || [];

  return (
    <DashboardLayout>
      <div className="container mx-auto p-6 space-y-8">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold">My Skills Dashboard</h1>
          <p className="text-muted-foreground">
            Manage and track your skills development journey
          </p>
        </div>

        {/* Resume Upload Section - Moving this to top for better visibility */}
        {!resumeStatus?.hasResume && (
          <Card className="bg-primary/5 border-primary/20">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Upload className="h-5 w-5 text-primary" />
                Resume Upload
              </CardTitle>
              <CardDescription>
                Upload your resume to automatically identify and track your skills
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="rounded-lg border-2 border-dashed p-6">
                  <form onSubmit={handleResumeUpload} className="space-y-4">
                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="title">Resume Title</Label>
                        <Input id="title" name="title" required placeholder="e.g., Current Professional Resume" />
                      </div>
                      <div>
                        <Label htmlFor="description">Description (Optional)</Label>
                        <Textarea
                          id="description"
                          name="description"
                          placeholder="Brief description of your resume"
                        />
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
              </div>
            </CardContent>
          </Card>
        )}

        {/* Show Extract Skills button if resume exists */}
        {resumeStatus?.hasResume && !profile?.extractedSkills?.length && (
          <Card className="bg-primary/5 border-primary/20">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-primary" />
                Extract Skills
              </CardTitle>
              <CardDescription>
                Extract skills from your uploaded resume to update your profile
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button
                onClick={() => extractSkillsMutation.mutate()}
                disabled={extractSkillsMutation.isPending}
                className="w-full"
              >
                {extractSkillsMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    Extracting Skills...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4 mr-2" />
                    Extract Skills from Resume
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        )}

        {/* My Role Card */}
        <div className="grid gap-6 md:grid-cols-2">
          <Card className="hover:shadow-lg transition-all cursor-pointer"
                onClick={() => {
                  // Use the roleId from profile to navigate
                  if (profile.roleId) {
                    navigate(`/admin/roles/${profile.roleId}`);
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
                {profile.jobTitle || 'Unknown Role'} - {profile.department || 'Unknown Department'}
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
                <Button variant="ghost" className="w-full mt-4">
                  View Role Details <ArrowUpRight className="h-4 w-4 ml-2" />
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Current Skills Card */}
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
                {!resumeStatus?.hasResume && (
                  <Button variant="outline" className="w-full" onClick={() => document.getElementById('resumeUploadForm')?.scrollIntoView({ behavior: 'smooth' })}>
                    <Upload className="h-4 w-4 mr-2" />
                    Upload Resume to Extract Skills
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Skill Gaps Section */}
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

        {/* Recommendations Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lightbulb className="h-5 w-5 text-primary" />
              Personalized Recommendations
            </CardTitle>
            <CardDescription>
              Suggested learning paths and courses based on your skill gaps
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {/* Add recommendations based on skill gaps */}
              {skills?.filter(skill => !extractedSkills.includes(skill.name))
                .map((skill) => (
                  <Card key={skill.id} className="p-4">
                    <h3 className="font-semibold flex items-center gap-2">
                      <BookOpen className="h-4 w-4 text-primary" />
                      Master {skill.name}
                    </h3>
                    <p className="text-sm text-muted-foreground mt-2">
                      Develop expertise in {skill.name} through our curated learning paths
                    </p>
                    <Button variant="link" className="px-0 mt-2">
                      View Learning Path <ChevronRight className="h-4 w-4 ml-1" />
                    </Button>
                  </Card>
                ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}