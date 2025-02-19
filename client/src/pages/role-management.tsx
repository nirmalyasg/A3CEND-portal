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
import DashboardLayout from "@/components/layout/dashboard-layout";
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
  department?: string;
  seniority?: string;
}

export default function RoleManagementPage() {
  const [, navigate] = useLocation();
  const [selectedDepartment, setSelectedDepartment] = useState<string>("all");
  const [isAddProjectRoleOpen, setIsAddProjectRoleOpen] = useState(false);
  const [analyzedData, setAnalyzedData] = useState<AnalyzedJobData | null>(null);
  const { toast } = useToast();

  const { data: departments = [], isLoading: loadingDepartments, error: departmentsError } = useQuery<Department[]>({
    queryKey: ['/api/departments/with-roles'],
  });

  const analyzeJobDescriptionMutation = useMutation({
    mutationFn: async (description: string) => {
      const response = await apiRequest<AnalyzedJobData>('/api/roles/analyze-job-description', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ jobDescription: description }),
      });

      if (!response || 'error' in response) {
        throw new Error(response?.error || 'Failed to analyze job description');
      }

      return response;
    },
    onSuccess: (data) => {
      setAnalyzedData(data);
      toast({
        title: "Job Description Analyzed",
        description: "The job description has been successfully analyzed. Review the extracted information below.",
      });
    },
    onError: (error: Error) => {
      console.error('Error in mutation:', error);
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
    }) => {
      const response = await apiRequest('/api/roles/project', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });

      if (!response || 'error' in response) {
        throw new Error(response?.error || 'Failed to create project role');
      }

      return response;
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
        description: error.message || 'Failed to create project role',
        variant: "destructive",
      });
    },
  });

  const { data: roleSkills = {}, isLoading: loadingSkills, error: skillsError } = useQuery<Record<number, RoleSkills>>({
    queryKey: ['/api/skill-framework/role-skills'],
  });

  if (loadingDepartments || loadingSkills) {
    return (
      <DashboardLayout>
        <div className="flex h-full items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </DashboardLayout>
    );
  }

  if (departmentsError || skillsError) {
    return (
      <DashboardLayout>
        <div className="container mx-auto py-6">
          <div className="text-center text-red-500">
            <h2 className="text-2xl font-bold">Error Loading Data</h2>
            <p>{(departmentsError as Error)?.message || (skillsError as Error)?.message}</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  const handleJobDescriptionSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const description = formData.get('jobDescription');

    if (!description || typeof description !== 'string') {
      toast({
        title: "Error",
        description: "Please provide a valid job description",
        variant: "destructive",
      });
      return;
    }

    try {
      await analyzeJobDescriptionMutation.mutateAsync(description);
    } catch (error) {
      console.error('Failed to analyze job description:', error);
    }
  };

  const handleCreateProjectRole = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    const roleData = {
      name: formData.get('name') as string,
      description: formData.get('description') as string,
      departmentId: Number(formData.get('departmentId')),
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
    : departments.filter(dept => dept.id === parseInt(selectedDepartment));

  return (
    <DashboardLayout>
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
                {departments.map((department) => (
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
            <DialogContent className="sm:max-w-[800px]">
              <DialogHeader>
                <DialogTitle>Create New Project Role</DialogTitle>
              </DialogHeader>

              <div className="space-y-6">
                {!analyzedData ? (
                  <form onSubmit={handleJobDescriptionSubmit} className="space-y-4">
                    <div>
                      <Label htmlFor="jobDescription">Job Description</Label>
                      <Textarea
                        id="jobDescription"
                        name="jobDescription"
                        placeholder="Paste the job description here..."
                        className="h-48"
                      />
                    </div>
                    <Button type="submit" disabled={analyzeJobDescriptionMutation.isPending}>
                      {analyzeJobDescriptionMutation.isPending ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Analyzing...
                        </>
                      ) : (
                        <>
                          <Upload className="mr-2 h-4 w-4" />
                          Analyze Description
                        </>
                      )}
                    </Button>
                  </form>
                ) : (
                  <form onSubmit={handleCreateProjectRole} className="space-y-6">
                    <div className="grid gap-4">
                      <div>
                        <Label htmlFor="name">Role Name</Label>
                        <Input
                          id="name"
                          name="name"
                          placeholder="Enter role name"
                          defaultValue={analyzedData?.title}
                        />
                      </div>
                      <div>
                        <Label htmlFor="description">Description</Label>
                        <Textarea
                          id="description"
                          name="description"
                          placeholder="Enter role description"
                          defaultValue={analyzedData?.description}
                          className="h-24"
                        />
                      </div>
                      <div>
                        <Label htmlFor="departmentId">Department</Label>
                        <Select name="departmentId" defaultValue={
                          departments.find(d => d.name === analyzedData?.department)?.id?.toString()
                        }>
                          <SelectTrigger>
                            <SelectValue placeholder="Select department" />
                          </SelectTrigger>
                          <SelectContent>
                            {departments.map((department) => (
                              <SelectItem key={department.id} value={department.id.toString()}>
                                {department.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    {analyzedData && (
                      <div className="grid gap-6">
                        <div>
                          <div className="flex items-center gap-2 mb-2">
                            <Label>Role Details</Label>
                            {analyzedData.seniority && (
                              <Badge variant="secondary">{analyzedData.seniority}</Badge>
                            )}
                            {analyzedData.department && (
                              <Badge variant="secondary">{analyzedData.department}</Badge>
                            )}
                          </div>
                          <div className="grid md:grid-cols-2 gap-4">
                            <Card className="p-4">
                              <h4 className="font-semibold mb-2">Key Responsibilities</h4>
                              <ScrollArea className="h-[300px]">
                                <ul className="list-disc pl-4 space-y-2">
                                  {analyzedData.responsibilities?.map((resp, idx) => (
                                    <li key={idx} className="text-sm text-muted-foreground">{resp}</li>
                                  ))}
                                </ul>
                              </ScrollArea>
                            </Card>
                            <Card className="p-4">
                              <h4 className="font-semibold mb-2">Required Qualifications</h4>
                              <ScrollArea className="h-[300px]">
                                <ul className="list-disc pl-4 space-y-2">
                                  {analyzedData.qualifications?.map((qual, idx) => (
                                    <li key={idx} className="text-sm text-muted-foreground">{qual}</li>
                                  ))}
                                </ul>
                              </ScrollArea>
                            </Card>
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="flex justify-end gap-2">
                      <Button 
                        type="button" 
                        variant="outline" 
                        onClick={() => setAnalyzedData(null)}
                      >
                        Start Over
                      </Button>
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
          {filteredDepartments.map((department) => (
            <div key={department.id} className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">{department.name}</h2>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {department.roles.map((role) => {
                  const roleSkillCount = roleSkills[role.id]?.skills?.length || 0;
                  const isProject = (role as ProjectRole).isProjectRole;

                  return (
                    <Card
                      key={role.id}
                      className="p-6 cursor-pointer hover:shadow-lg transition-shadow"
                      onClick={() => navigate(`/admin/roles/${role.id}`)}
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
                              {roleSkillCount} Skills
                            </Badge>
                          </div>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {role.description}
                        </p>
                        {roleSkills[role.id]?.skills?.length > 0 && (
                          <div className="flex flex-wrap gap-2">
                            {roleSkills[role.id].skills.slice(0, 3).map((skill) => (
                              <Badge key={skill.id} variant="outline">
                                {skill.name}
                              </Badge>
                            ))}
                            {roleSkills[role.id].skills.length > 3 && (
                              <Badge variant="outline">
                                +{roleSkills[role.id].skills.length - 3} more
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
    </DashboardLayout>
  );
}