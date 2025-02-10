import { useState } from "react";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Skill } from "@shared/schema";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, Target, FileText, Sparkles, BookOpen, Star, ChevronRight, Upload, BrainCircuit } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Progress } from "@/components/ui/progress";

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

  // Fetch user's profile to get department and role
  const { data: profile, isLoading: loadingProfile } = useQuery({
    queryKey: [`/api/users/${user?.id}/profile`],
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

  const jobTitle = profile?.hrms?.jobTitle || 'Unknown Role';
  const department = profile?.hrms?.department || 'Unknown Department';
  const extractedSkills = profile?.hrms?.extractedSkills || [];

  return (
    <DashboardLayout>
      <div className="container mx-auto p-6 space-y-8">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold">My Skills Dashboard</h1>
          <p className="text-muted-foreground">
            Manage and track your skills development journey as a {jobTitle} in {department}
          </p>
        </div>

        {/* Resume Upload Section */}
        <Card className="bg-primary/5 border-primary/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Upload className="h-5 w-5 text-primary" />
              Resume Analysis
            </CardTitle>
            <CardDescription>
              Upload your resume to automatically identify and track your skills
            </CardDescription>
          </CardHeader>
          <CardContent>
            {resumeStatus?.hasResume ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 rounded-lg bg-background/50">
                  <div className="flex items-center gap-3">
                    <FileText className="h-5 w-5 text-primary" />
                    <div>
                      <p className="font-medium">{resumeStatus.resumeDocument?.title}</p>
                      <p className="text-sm text-muted-foreground">Your current resume</p>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    onClick={() => extractSkillsMutation.mutate()}
                    disabled={extractSkillsMutation.isPending}
                  >
                    {extractSkillsMutation.isPending ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        Analyzing...
                      </>
                    ) : (
                      <>
                        <BrainCircuit className="h-4 w-4 mr-2" />
                        Analyze Skills
                      </>
                    )}
                  </Button>
                </div>
              </div>
            ) : (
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
                        <Input id="document" name="document" type="file" accept=".pdf,.doc,.docx" />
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
            )}
          </CardContent>
        </Card>

        {/* Framework Skills Section */}
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Target className="h-6 w-6 text-primary" />
            <h2 className="text-2xl font-semibold">Role-Based Skills Framework</h2>
          </div>
          <p className="text-muted-foreground">
            Key skills and competencies required for your current role
          </p>

          <ScrollArea className="h-[400px]">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {skills?.map((skill) => (
                <Card key={skill.id} className="relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-24 h-24 -mr-8 -mt-8 bg-primary/5 rounded-full" />
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">{skill.name}</CardTitle>
                      <Badge variant="outline" className="ml-2">Level {skill.level}</Badge>
                    </div>
                    <CardDescription className="flex items-center gap-2">
                      <Target className="h-4 w-4" />
                      {skill.category}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground mb-4">{skill.description}</p>
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>Proficiency</span>
                        <span>Level {skill.level}/4</span>
                      </div>
                      <Progress value={(skill.level / 4) * 100} className="h-2" />
                    </div>
                  </CardContent>
                </Card>
              ))}

              {(!skills || skills.length === 0) && (
                <div className="col-span-full text-center py-8 text-muted-foreground">
                  No skills have been mapped to your current role.
                </div>
              )}
            </div>
          </ScrollArea>
        </div>

        {/* Current Skills Section */}
        {extractedSkills && extractedSkills.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Star className="h-6 w-6 text-primary" />
              <h2 className="text-2xl font-semibold">Your Current Skills</h2>
            </div>
            <p className="text-muted-foreground">
              Skills extracted from your resume and professional experience
            </p>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {extractedSkills.map((skill, index) => (
                <Card key={index} className="group hover:shadow-md transition-all">
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-primary" />
                      {skill}
                    </CardTitle>
                    <CardDescription>
                      Identified from your resume
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between text-sm text-muted-foreground">
                      <span>Skill verified</span>
                      <ChevronRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}