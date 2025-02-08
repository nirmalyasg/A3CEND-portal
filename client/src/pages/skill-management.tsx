import { useQuery } from "@tanstack/react-query";
import { Loader2, Plus } from "lucide-react";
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

const skillFormSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().min(1, "Description is required"),
  definition: z.string().min(1, "Definition is required"),
  departmentId: z.string().optional(),
  roleId: z.string().optional(),
  competencyAreaId: z.string().optional(),
});

type SkillFormValues = z.infer<typeof skillFormSchema>;

export default function SkillManagementPage() {
  const [isAddSkillOpen, setIsAddSkillOpen] = useState(false);
  const [editingSkill, setEditingSkill] = useState<any>(null);
  const { toast } = useToast();

  const form = useForm<SkillFormValues>({
    resolver: zodResolver(skillFormSchema),
    defaultValues: {
      name: "",
      description: "",
      definition: "",
    },
  });

  const { data: skills, isLoading: loadingSkills } = useQuery({
    queryKey: ['/api/skills'],
  });

  const { data: departments } = useQuery({
    queryKey: ['/api/skill-framework/departments'],
  });

  const { data: roles, isLoading: loadingRoles } = useQuery({
    queryKey: editingSkill
      ? ['/api/skill-framework/departments', editingSkill?.departmentId, 'roles']
      : null,
    enabled: !!editingSkill?.departmentId,
  });

  if (loadingSkills) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  const onSubmit = async (data: SkillFormValues) => {
    try {
      if (editingSkill) {
        await apiRequest(`/api/skill-framework/skills/${editingSkill.id}`, {
          method: 'PATCH',
          body: data,
        });
        toast({
          title: "Success",
          description: "Skill updated successfully",
        });
      } else {
        await apiRequest('/api/skill-framework/skills', {
          method: 'POST',
          body: data,
        });
        toast({
          title: "Success",
          description: "Skill created successfully",
        });
      }
      queryClient.invalidateQueries({ queryKey: ['/api/skills'] });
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

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Skill Management</h1>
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
                <FormField
                  control={form.control}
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
                          {departments?.map((dept: any) => (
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
                {form.watch("departmentId") && (
                  <FormField
                    control={form.control}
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
                            {roles?.map((role: any) => (
                              <SelectItem key={role.id} value={role.id.toString()}>
                                {role.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}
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

      <ScrollArea className="h-[calc(100vh-14rem)]">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {skills?.map((skill: any) => (
            <Card key={skill.id} className="p-4">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-semibold">{skill.name}</h3>
                  <p className="text-sm text-muted-foreground mt-1">
                    {skill.description}
                  </p>
                  <p className="text-sm mt-2">
                    <span className="font-medium">Definition:</span> {skill.definition}
                  </p>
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
                      departmentId: skill.departmentId?.toString(),
                      roleId: skill.roleId?.toString(),
                    });
                    setIsAddSkillOpen(true);
                  }}
                >
                  Edit
                </Button>
              </div>
              {skill.departments?.map((dept: any) => (
                <Badge key={dept.id} variant="secondary" className="mt-2">
                  {dept.name}
                </Badge>
              ))}
            </Card>
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}