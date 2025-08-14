import { useQuery, useMutation } from "@tanstack/react-query";
import { Loader2, Plus, Upload, Briefcase } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";
import { useLocation } from "wouter";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import { apiRequest, queryClient } from "@/lib/queryClient";

interface Role {
  id: number;
  name: string;
  description: string;
  departmentId: number;
}

interface Department {
  id: number;
  name: string;
  description: string;
  roles: Role[];
}

interface RoleSkills {
  skillCount: number;
  skills: {
    id: number;
    name: string;
    definition: string;
  }[];
}

interface ProjectRole extends Role {
  isProjectRole: boolean;
}

interface AnalyzedJobData {
  title: string;
  description: string;
  responsibilities: string[];
  qualifications: string[];
  skills: string[];
  department?: string;
  seniority?: string;
}

export default function RoleManagementPage() {
  const [, navigate] = useLocation();
  const [selectedDepartment, setSelectedDepartment] = useState<string>("all");
  const [isAddProjectRoleOpen, setIsAddProjectRoleOpen] = useState(false);
  const [analyzedData, setAnalyzedData] = useState<AnalyzedJobData | null>(null);
  const { toast } = useToast();

  const { data: departments, isLoading: loadingDepartments, error: departmentsError } = useQuery<Department[]>({
    queryKey: ['/api/departments/with-roles'],
  });

  const handleJobDescriptionSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const file = formData.get('jdFile') as File;

    if (!file) {
      toast({
        title: "Error",
        description: "Please select a file to upload",
        variant: "destructive",
      });
      return;
    }

    // Validate file size (5MB limit)
    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "Error",
        description: "File size must be less than 5MB",
        variant: "destructive",
      });
      return;
    }

    // Validate file type
    const allowedTypes = ['.pdf', '.doc', '.docx', '.txt'];
    const fileExtension = '.' + file.name.split('.').pop()?.toLowerCase();
    if (!allowedTypes.includes(fileExtension)) {
      toast({
        title: "Error",
        description: "Invalid file type. Please upload a PDF, DOC, DOCX, or TXT file",
        variant: "destructive",
      });
      return;
    }

    try {
      const uploadFormData = new FormData();
      uploadFormData.append('jdFile', file);

      toast({
        title: "Processing",
        description: "Uploading and analyzing job description...",
      });

      console.log('Attempting to upload file:', file.name);
      const response = await apiRequest('/api/roles/upload-jd', {
        method: 'POST',
        body: uploadFormData,
        // Don't set Content-Type header, let the browser set it with the boundary
      });

      console.log('Upload response:', response);

      if (!response || !response.success) {
        throw new Error(response?.error || 'Failed to upload file');
      }

      if (response.analysis) {
        setAnalyzedData(response.analysis);
        toast({
          title: "Success",
          description: "Job description uploaded and analyzed successfully",
        });
      } else {
        throw new Error('No analysis data received from server');
      }
    } catch (error) {
      console.error('Failed to process job description:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to process job description",
        variant: "destructive",
      });
    }
  };

  const analyzeJobDescriptionMutation = useMutation({
    mutationFn: async (description: string) => {
      const response = await apiRequest('/api/roles/analyze-job-description', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ jobDescription: description }),
      });

      if (!response || !response.success || response.error) {
        throw new Error(response?.error || 'Failed to analyze job description');
      }

      return response.data;
    },
    onSuccess: (response) => {
      const analysisData = response.data || response;
      setAnalyzedData(analysisData);
      console.log('Analyzed data:', analysisData);
      toast({
        title: "Job Description Analyzed",
        description: "The job description has been successfully analyzed. Review the extracted information below.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Analysis Failed",
        description: error.message || 'An error occurred while analyzing the job description',
        variant: "destructive",
      });
    },
  });

  const createProjectRoleMutation = useMutation({
    mutationFn: async (data: {
      name: string;
      description: string;
      departmentId: number;
      skills?: string[];
    }) => {
      return await apiRequest('/api/roles/project', {
        method: 'POST',
        body: JSON.stringify({ ...data, isProjectRole: true }),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/departments/with-roles'] });
      setIsAddProjectRoleOpen(false);
      setAnalyzedData(null);
      toast({
        title: "Success",
        description: "Project role created successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const { data: roleSkills, isLoading: loadingSkills, error: skillsError } = useQuery<Record<number, RoleSkills>>({
    queryKey: ['/api/skill-framework/role-skills'],
  });

  if (loadingDepartments || loadingSkills) {
    return (
      <ModernDashboardLayout>
        <div className="flex h-full items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </ModernDashboardLayout>
    );
  }

  if (departmentsError || skillsError) {
    return (
      <ModernDashboardLayout>
        <div className="container mx-auto py-6">
          <div className="text-center text-red-500">
            <h2 className="text-2xl font-bold">Error Loading Data</h2>
            <p>{departmentsError?.message || skillsError?.message}</p>
          </div>
        </div>
      </ModernDashboardLayout>
    );
  }

  const handleCreateProjectRole = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    const roleData = {
      name: formData.get('name') as string,
      description: formData.get('description') as string,
      departmentId: Number(formData.get('departmentId')),
      skills: analyzedData?.skills,
    };

    if (!roleData.name || !roleData.description || !roleData.departmentId) {
      toast({
        title: "Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    await createProjectRoleMutation.mutateAsync(roleData);
  };

  const filteredDepartments = selectedDepartment === "all"
    ? departments
    : departments?.filter(dept => dept.id === parseInt(selectedDepartment));

  return (
    <ModernDashboardLayout>
      <div className="container mx-auto py-6 space-y-8">
        <div>
          <h1 className="text-3xl font-bold">Role Management</h1>
          <p className="text-muted-foreground mt-2">
            View and manage roles across different departments
          </p>
        </div>

        <div className="flex items-center justify-between">
          <div className="w-[250px]">
            <Select
              value={selectedDepartment}
              onValueChange={setSelectedDepartment}
            >
              <SelectTrigger>
                <SelectValue placeholder="Filter by department" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Departments</SelectItem>
                {departments?.map((department) => (
                  <SelectItem key={department.id} value={department.id.toString()}>
                    {department.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Dialog open={isAddProjectRoleOpen} onOpenChange={setIsAddProjectRoleOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Add Project Role
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[600px]">
              <DialogHeader>
                <DialogTitle>Create New Project Role</DialogTitle>
              </DialogHeader>

              <div className="space-y-6">
                {!analyzedData ? (
                  <form onSubmit={handleJobDescriptionSubmit} className="space-y-4">
                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="jdFile">Upload Job Description</Label>
                        <div className="flex gap-2">
                          <Input
                            id="jdFile"
                            name="jdFile"
                            type="file"
                            accept=".pdf,.doc,.docx,.txt"
                          />
                          <Button type="submit">
                            <Upload className="h-4 w-4 mr-2" />
                            Upload & Analyze
                          </Button>
                        </div>
                        <p className="text-sm text-muted-foreground mt-2">
                          Upload a job description document. Supported formats: PDF, DOC, DOCX, TXT
                        </p>
                      </div>
                    </div>
                  </form>
                ) : (
                  <form onSubmit={handleCreateProjectRole} className="space-y-4">
                    <div>
                      <Label htmlFor="name">Role Name</Label>
                      <Input
                        id="name"
                        name="name"
                        placeholder="Enter role name"
                        defaultValue={analyzedData?.title || ''}
                      />
                    </div>
                    <div>
                      <Label htmlFor="description">Description</Label>
                      <Textarea
                        id="description"
                        name="description"
                        placeholder="Enter role description"
                        defaultValue={analyzedData?.description || ''}
                        className="h-24"
                      />
                    </div>
                    <div>
                      <Label htmlFor="departmentId">Department</Label>
                      <Select name="departmentId" defaultValue={departments?.find(d => d.name === analyzedData?.department)?.id.toString()}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select department" />
                        </SelectTrigger>
                        <SelectContent>
                          {departments?.map((department) => (
                            <SelectItem key={department.id} value={department.id.toString()}>
                              {department.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-4">
                      <div>
                        <Label>Key Responsibilities</Label>
                        <ul className="list-disc pl-4 space-y-1">
                          {analyzedData.responsibilities?.map((resp, idx) => (
                            <li key={idx} className="text-sm text-muted-foreground">{resp}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <Label>Required Qualifications</Label>
                        <ul className="list-disc pl-4 space-y-1">
                          {analyzedData.qualifications?.map((qual, idx) => (
                            <li key={idx} className="text-sm text-muted-foreground">{qual}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <Label>Required Skills</Label>
                        <div className="flex flex-wrap gap-2 mt-2">
                          {analyzedData.skills?.map((skill, idx) => (
                            <Badge key={idx} variant="secondary">
                              {skill}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-end">
                      <Button type="submit" disabled={createProjectRoleMutation.isPending}>
                        {createProjectRoleMutation.isPending ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Creating...
                          </>
                        ) : (
                          'Save Role'
                        )}
                      </Button>
                    </div>
                  </form>
                )}
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <ScrollArea className="h-[calc(100vh-12rem)]">
          {filteredDepartments?.map((department) => (
            <div key={department.id} className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">{department.name}</h2>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {department.roles.map((role) => {
                  const skills = roleSkills?.[role.id];
                  const isProject = (role as ProjectRole).isProjectRole;

                  return (
                    <Card
                      key={role.id}
                      className="p-6 cursor-pointer hover:shadow-lg transition-shadow"
                      onClick={() => setLocation(`/admin/roles/${role.id}`)}
                    >
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <h3 className="text-lg font-semibold">{role.name}</h3>
                          <div className="flex gap-2">
                            {isProject && (
                              <Badge variant="secondary">
                                <Briefcase className="h-3 w-3 mr-1" />
                                Project
                              </Badge>
                            )}
                            <Badge variant="secondary">
                              {skills?.skillCount || 0} Skills
                            </Badge>
                          </div>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {role.description}
                        </p>
                        {skills && skills.skills.length > 0 && (
                          <div className="flex flex-wrap gap-2">
                            {skills.skills.slice(0, 3).map((skill) => (
                              <Badge key={skill.id} variant="outline">
                                {skill.name}
                              </Badge>
                            ))}
                            {skills.skills.length > 3 && (
                              <Badge variant="outline">
                                +{skills.skills.length - 3} more
                              </Badge>
                            )}
                          </div>
                        )}
                      </div>
                    </Card>
                  );
                })}
              </div>
            </div>
          ))}
        </ScrollArea>
      </div>
    </ModernDashboardLayout>
  );
}