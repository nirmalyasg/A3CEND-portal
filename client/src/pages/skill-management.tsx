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
import { Form } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface SkillForm {
  name: string;
  description: string;
  definition: string;
  level: number;
  departmentId?: number;
  roleId?: number;
  competencyAreaId?: number;
}

export default function SkillManagementPage() {
  const [isAddSkillOpen, setIsAddSkillOpen] = useState(false);
  const [editingSkill, setEditingSkill] = useState<any>(null);
  const { toast } = useToast();

  const { data: skills, isLoading: loadingSkills } = useQuery({
    queryKey: ['/api/skills'],
  });

  const { data: departments } = useQuery({
    queryKey: ['/api/skill-framework/departments'],
  });

  if (loadingSkills) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  const handleSubmit = async (data: SkillForm) => {
    try {
      if (editingSkill) {
        await apiRequest(`/api/skills/${editingSkill.id}`, {
          method: 'PATCH',
          body: data,
        });
        toast({
          title: "Success",
          description: "Skill updated successfully",
        });
      } else {
        await apiRequest('/api/skills', {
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
        <Dialog open={isAddSkillOpen} onOpenChange={setIsAddSkillOpen}>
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
            <Form onSubmit={handleSubmit}>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <label>Skill Name</label>
                  <Input
                    name="name"
                    defaultValue={editingSkill?.name}
                    placeholder="Enter skill name"
                  />
                </div>
                <div className="grid gap-2">
                  <label>Description</label>
                  <Textarea
                    name="description"
                    defaultValue={editingSkill?.description}
                    placeholder="Enter skill description"
                  />
                </div>
                <div className="grid gap-2">
                  <label>Definition</label>
                  <Textarea
                    name="definition"
                    defaultValue={editingSkill?.definition}
                    placeholder="Enter skill definition"
                  />
                </div>
                <div className="grid gap-2">
                  <label>Department</label>
                  <Select name="departmentId">
                    <SelectTrigger>
                      <SelectValue placeholder="Select department" />
                    </SelectTrigger>
                    <SelectContent>
                      {departments?.map((dept: any) => (
                        <SelectItem key={dept.id} value={dept.id.toString()}>
                          {dept.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="flex justify-end">
                <Button type="submit">
                  {editingSkill ? 'Update' : 'Create'} Skill
                </Button>
              </div>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {skills?.map((skill: any) => (
          <Card key={skill.id} className="p-4">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="font-semibold">{skill.name}</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  {skill.description}
                </p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setEditingSkill(skill);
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
    </div>
  );
}
