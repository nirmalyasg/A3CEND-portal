import { useState } from "react";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Skill } from "@shared/schema";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, Target, FileText, Sparkles, BookOpen, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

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

  // First fetch the user's profile to get department and role
  const { data: profile, isLoading: loadingProfile } = useQuery({
    queryKey: [`/api/users/${user?.id}/profile`],
    enabled: !!user?.id,
  });

  // Then fetch skills based on department and role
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

  const handleResumeUpload = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);

    // Validate form data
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

    // Set document type as resume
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
      <div className="p-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold">My Skills Framework</h1>
          <p className="text-muted-foreground">
            Skills relevant to your role: {jobTitle} in {department}
          </p>
        </div>

        {/* Resume Upload Card */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="text-xl">Skills from Resume</CardTitle>
            <CardDescription>
              Extract skills automatically from your resume
            </CardDescription>
          </CardHeader>
          <CardContent>
            {resumeStatus?.hasResume ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <FileText className="h-5 w-5 text-muted-foreground" />
                    <span>Resume found: {resumeStatus.resumeDocument?.title}</span>
                  </div>
                  <Button
                    variant="outline"
                    onClick={() => extractSkillsMutation.mutate()}
                    disabled={extractSkillsMutation.isPending}
                  >
                    {extractSkillsMutation.isPending ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        Analyzing Resume...
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4 mr-2" />
                        Extract Skills
                      </>
                    )}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <p className="text-muted-foreground">
                  Upload your resume to automatically extract your skills
                </p>
                <form onSubmit={handleResumeUpload} className="space-y-4">
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="title">Document Title</Label>
                      <Input id="title" name="title" required placeholder="Enter resume title" />
                    </div>
                    <div>
                      <Label htmlFor="description">Description (Optional)</Label>
                      <Textarea
                        id="description"
                        name="description"
                        placeholder="Enter document description"
                      />
                    </div>
                    <div>
                      <Label htmlFor="document">Upload Resume</Label>
                      <Input id="document" name="document" type="file" accept=".pdf,.doc,.docx" />
                    </div>
                    <Button type="submit" disabled={uploadDocumentMutation.isPending}>
                      {uploadDocumentMutation.isPending ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin mr-2" />
                          Uploading...
                        </>
                      ) : (
                        <>
                          <FileText className="h-4 w-4 mr-2" />
                          Upload Resume
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Framework Skills */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 mb-8">
          {skills?.map((skill) => (
            <Card key={skill.id}>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  {skill.name}
                  <Badge variant="outline">Level {skill.level}</Badge>
                </CardTitle>
                <CardDescription className="flex items-center">
                  <Target className="h-4 w-4 mr-2" />
                  {skill.category}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">{skill.description}</p>
              </CardContent>
            </Card>
          ))}

          {(!skills || skills.length === 0) && (
            <div className="col-span-full text-center py-8 text-muted-foreground">
              No skills have been mapped to your current role.
            </div>
          )}
        </div>

        {/* Extracted Skills Display */}
        {extractedSkills && extractedSkills.length > 0 && (
          <div className="mt-8">
            <div className="flex items-center gap-2 mb-4">
              <Star className="h-5 w-5 text-primary" />
              <h2 className="text-xl font-semibold">Your Current Skills</h2>
            </div>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {extractedSkills.map((skill, index) => (
                <Card key={index} className="bg-card/50 hover:bg-card/75 transition-colors">
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-primary" />
                      {skill}
                    </CardTitle>
                    <CardDescription>
                      Extracted from Resume
                    </CardDescription>
                  </CardHeader>
                </Card>
              ))}
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}