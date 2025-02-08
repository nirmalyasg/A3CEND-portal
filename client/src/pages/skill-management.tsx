import { useQuery, useMutation } from "@tanstack/react-query";
import { Loader2, Plus, Filter, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

const COMPETENCY_AREAS = ['Technical', 'People', 'Leadership'] as const;

const skillFormSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().min(1, "Description is required"),
  definition: z.string().min(1, "Definition is required"),
  competencyArea: z.enum(['Technical', 'People', 'Leadership']),
  departmentId: z.string().optional(),
  roleId: z.string().optional(),
});

type SkillFormValues = z.infer<typeof skillFormSchema>;

const assignmentFormSchema = z.object({
  departmentId: z.string().min(1, "Department is required"),
  roleId: z.string().min(1, "Role is required"),
});

type AssignmentFormValues = z.infer<typeof assignmentFormSchema>;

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
}

function SkillManagementPage() {
  const [isAddSkillOpen, setIsAddSkillOpen] = useState(false);
  const [isAssignRoleOpen, setIsAssignRoleOpen] = useState(false);
  const [editingSkill, setEditingSkill] = useState<any>(null);
  const [selectedArea, setSelectedArea] = useState<string | null>(null);
  const { toast } = useToast();

  const form = useForm<SkillFormValues>({
    resolver: zodResolver(skillFormSchema),
    defaultValues: {
      name: "",
      description: "",
      definition: "",
      competencyArea: 'Technical',
    },
  });

  const assignmentForm = useForm<AssignmentFormValues>({
    resolver: zodResolver(assignmentFormSchema),
  });

  const { data: skills, isLoading: loadingSkills } = useQuery({
    queryKey: ['/api/skill-framework/skills'],
  });

  const { data: departments } = useQuery<Department[]>({
    queryKey: ['/api/skill-framework/departments'],
  });

  const selectedDepartmentId = assignmentForm.watch('departmentId');

  const { data: departmentRoles, isLoading: loadingRoles } = useQuery<Role[]>({
    queryKey: ['/api/skill-framework/departments', selectedDepartmentId, 'roles'],
    queryFn: async () => {
      if (!selectedDepartmentId) return [];
      try {
        const roles = await apiRequest(`/api/skill-framework/departments/${selectedDepartmentId}/roles`);
        if (!Array.isArray(roles)) {
          console.error('Invalid response format:', roles);
          return [];
        }
        return roles;
      } catch (error) {
        console.error('Error fetching roles:', error);
        return [];
      }
    },
    enabled: !!selectedDepartmentId,
  });

  const addAssignmentMutation = useMutation({
    mutationFn: async (data: AssignmentFormValues) => {
      if (!editingSkill) {
        throw new Error('No skill selected for assignment');
      }

      const payload = {
        ...data,
        competencyArea: editingSkill.competencyArea || 'Technical',
      };

      console.log('Assignment payload:', payload);
      return await apiRequest(`/api/skill-framework/skills/${editingSkill.id}/assignments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/skill-framework/skills'] });
      toast({
        title: "Success",
        description: "Role assignment added successfully",
      });
      setIsAssignRoleOpen(false);
      assignmentForm.reset();
      setEditingSkill(null);
    },
    onError: (error) => {
      console.error('Assignment error:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to add role assignment",
        variant: "destructive",
      });
    },
  });

  const onSubmit = async (data: SkillFormValues) => {
    try {
      if (editingSkill) {
        await apiRequest(`/api/skill-framework/skills/${editingSkill.id}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(data),
        });
        toast({
          title: "Success",
          description: "Skill updated successfully",
        });
      } else {
        await apiRequest('/api/skill-framework/skills', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(data),
        });
        toast({
          title: "Success",
          description: "Skill created successfully",
        });
      }
      queryClient.invalidateQueries({ queryKey: ['/api/skill-framework/skills'] });
      setIsAddSkillOpen(false);
      setEditingSkill(null);
      form.reset();
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to save skill",
        variant: "destructive",
      });
    }
  };

  const onAssignmentSubmit = (data: AssignmentFormValues) => {
    addAssignmentMutation.mutate(data);
  };

  const handleSkillClick = (skill: any) => {
    console.log('Selected skill for assignment:', skill);
    // Always ensure competencyArea is present
    const competencyArea = skill.competencyArea || 'Technical';
    setEditingSkill({
      ...skill,
      competencyArea,
    });
    setIsAssignRoleOpen(true);
  };

  const filteredSkills = selectedArea
    ? skills?.filter((skill: any) => skill.competencyArea === selectedArea)
    : skills;

  if (loadingSkills) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex h-screen">
      {/* Sidebar */}
      <div className="w-64 border-r bg-background">
        <div className="p-4 space-y-4">
          <h2 className="text-lg font-semibold">Competency Areas</h2>
          <div className="space-y-1">
            <button
              onClick={() => setSelectedArea(null)}
              className={cn(
                "w-full flex items-center justify-between px-2 py-2 text-sm font-medium rounded-lg hover:bg-accent",
                !selectedArea && "bg-accent"
              )}
            >
              <span>All Areas</span>
              <ChevronRight className="h-4 w-4" />
            </button>
            {COMPETENCY_AREAS.map((area) => (
              <button
                key={area}
                onClick={() => setSelectedArea(area)}
                className={cn(
                  "w-full flex items-center justify-between px-2 py-2 text-sm font-medium rounded-lg hover:bg-accent",
                  selectedArea === area && "bg-accent"
                )}
              >
                <span>{area}</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-hidden">
        <div className="container py-6 space-y-6">
          <div className="flex justify-between items-center">
            <div className="space-y-1">
              <h1 className="text-3xl font-bold">Skill Management</h1>
              <p className="text-sm text-muted-foreground">
                Manage and organize skills across different competency areas
              </p>
            </div>
            <Dialog open={isAddSkillOpen} onOpenChange={(open) => {
              setIsAddSkillOpen(open);
              if (!open) {
                setEditingSkill(null);
                form.reset();
              }
            }}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  Add Skill
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                  <DialogTitle>{editingSkill ? 'Edit Skill' : 'Add New Skill'}</DialogTitle>
                </DialogHeader>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Name</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="Enter skill name" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="competencyArea"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Competency Area</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select area" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {COMPETENCY_AREAS.map((area) => (
                                <SelectItem key={area} value={area}>
                                  {area}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="description"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Description</FormLabel>
                          <FormControl>
                            <Textarea {...field} placeholder="Enter skill description" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="definition"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Definition</FormLabel>
                          <FormControl>
                            <Textarea {...field} placeholder="Enter skill definition" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="flex justify-end">
                      <Button type="submit">
                        {editingSkill ? 'Update' : 'Create'} Skill
                      </Button>
                    </div>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
          </div>

          <Dialog open={isAssignRoleOpen} onOpenChange={setIsAssignRoleOpen}>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>Assign Role to Skill</DialogTitle>
              </DialogHeader>
              <Form {...assignmentForm}>
                <form onSubmit={assignmentForm.handleSubmit(onAssignmentSubmit)} className="space-y-4">
                  <FormField
                    control={assignmentForm.control}
                    name="departmentId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Department</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select department" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {departments?.map((dept) => (
                              <SelectItem key={dept.id} value={dept.id.toString()}>
                                {dept.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  {selectedDepartmentId && (
                    <FormField
                      control={assignmentForm.control}
                      name="roleId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Role</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select role" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {loadingRoles ? (
                                <SelectItem value="loading" disabled>Loading roles...</SelectItem>
                              ) : !departmentRoles || departmentRoles.length === 0 ? (
                                <SelectItem value="no-roles" disabled>No roles found for this department</SelectItem>
                              ) : (
                                departmentRoles.map((role) => (
                                  <SelectItem key={role.id} value={role.id.toString()}>
                                    {role.name}
                                  </SelectItem>
                                ))
                              )}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}
                  <div className="flex justify-end">
                    <Button type="submit" disabled={addAssignmentMutation.isPending}>
                      {addAssignmentMutation.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      ) : null}
                      Assign Role
                    </Button>
                  </div>
                </form>
              </Form>
            </DialogContent>
          </Dialog>

          <ScrollArea className="h-[calc(100vh-10rem)]">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 pr-4">
              {filteredSkills?.map((skill: any) => (
                <Card key={skill.id} className="p-4">
                  <div className="flex justify-between items-start">
                    <div className="space-y-2 flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold">{skill.name}</h3>
                        <Badge variant="outline">{skill.competencyArea}</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {skill.description}
                      </p>
                      <div className="text-sm">
                        <p className="font-medium mb-1">Definition:</p>
                        <p className="text-muted-foreground">{skill.definition}</p>
                      </div>
                      <div className="pt-2">
                        <div className="flex items-center justify-between mb-2">
                          <p className="text-sm font-medium">Assigned Roles:</p>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleSkillClick(skill)}
                          >
                            Add Role
                          </Button>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {skill.assignments?.map((assignment: any) => (
                            <Badge
                              key={`${assignment.departmentId}-${assignment.roleId}`}
                              variant="secondary"
                            >
                              {assignment.department.name} - {assignment.role.name}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setEditingSkill(skill);
                        form.reset({
                          name: skill.name,
                          description: skill.description,
                          definition: skill.definition,
                          competencyArea: skill.competencyArea,
                        });
                        setIsAddSkillOpen(true);
                      }}
                    >
                      Edit
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          </ScrollArea>
        </div>
      </div>
    </div>
  );
}

export default SkillManagementPage;