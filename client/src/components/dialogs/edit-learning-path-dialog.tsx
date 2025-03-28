import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { MultiSelect, Option } from "@/components/ui/multi-select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useMutation, useQuery } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { LearningPath, updateLearningPathSchema } from "@shared/schema";
import * as z from "zod";
import { useEffect, useState } from "react";
import { Skill } from "@shared/schema";

type EditLearningPathFormValues = z.infer<typeof updateLearningPathSchema>;

export function EditLearningPathDialog({ 
  open, 
  onOpenChange,
  defaultValues,
}: { 
  open: boolean; 
  onOpenChange: (open: boolean) => void;
  defaultValues: LearningPath;
}) {
  const { toast } = useToast();
  const [selectedSkills, setSelectedSkills] = useState<Option[]>([]);
  
  // Get all skills to populate the skill selector
  const { data: skills = [] } = useQuery<Skill[]>({
    queryKey: ['/api/skills'],
    enabled: open,
  });

  // Create form with validation
  const form = useForm<EditLearningPathFormValues>({
    resolver: zodResolver(updateLearningPathSchema),
    defaultValues: {
      title: defaultValues.title,
      description: defaultValues.description,
      targetAudience: defaultValues.targetAudience,
      objectives: defaultValues.objectives || [],
      status: defaultValues.status as "draft" | "published" | "archived" | undefined,
      skillIds: defaultValues.skillIds || [],
    },
  });

  // Set up the initial selected skills when the component mounts or when skills data is loaded
  useEffect(() => {
    if (skills && skills.length > 0 && defaultValues.skillIds) {
      const initialSkills = defaultValues.skillIds.map(skillId => {
        const skill = skills.find(s => s.id === skillId);
        return skill ? { value: String(skill.id), label: skill.name } : null;
      }).filter((item): item is Option => item !== null);
      
      setSelectedSkills(initialSkills);
    }
  }, [skills, defaultValues.skillIds]);

  // Update learning path mutation
  const updateLearningPathMutation = useMutation({
    mutationFn: async (data: EditLearningPathFormValues) => {
      return apiRequest(`/api/learning-paths/${defaultValues.id}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
        headers: {
          'Content-Type': 'application/json',
        }
      });
    },
    onSuccess: () => {
      toast({
        title: "Learning path updated",
        description: "The learning path has been successfully updated.",
      });
      
      // Invalidate queries to refresh data
      queryClient.invalidateQueries({ queryKey: ['/api/learning-paths'] });
      queryClient.invalidateQueries({ queryKey: [`/api/learning-paths/${defaultValues.id}`] });
      
      // Close the dialog
      onOpenChange(false);
    },
    onError: (error: Error) => {
      toast({
        variant: "destructive",
        title: "Failed to update learning path",
        description: error.message || "An unexpected error occurred.",
      });
    },
  });

  // Handle form submission
  const onSubmit = (data: EditLearningPathFormValues) => {
    // Map selected skills to skill IDs
    const skillIds = selectedSkills.map(skill => parseInt(skill.value));
    
    // Add the skillIds to the form data
    updateLearningPathMutation.mutate({
      ...data,
      skillIds
    });
  };

  // Handle skill selection
  const handleSkillChange = (selected: Option[]) => {
    setSelectedSkills(selected);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Edit Learning Path</DialogTitle>
          <DialogDescription>
            Update the details of this learning path. Click save when you're done.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Title</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter learning path title" {...field} />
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
                    <Textarea 
                      placeholder="Provide a detailed description of the learning path" 
                      className="h-24"
                      {...field} 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="targetAudience"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Target Audience</FormLabel>
                  <FormControl>
                    <Input 
                      placeholder="Specify who this learning path is intended for" 
                      {...field} 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <div>
              <FormLabel className="block mb-2">Skills</FormLabel>
              {skills && skills.length > 0 ? (
                <MultiSelect
                  options={skills.map((skill: Skill) => ({
                    value: String(skill.id),
                    label: skill.name
                  }))}
                  selected={selectedSkills}
                  onChange={handleSkillChange}
                  placeholder="Select skills for this learning path"
                />
              ) : (
                <div className="text-sm text-muted-foreground">Loading skills...</div>
              )}
            </div>
            
            <DialogFooter className="pt-4">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={updateLearningPathMutation.isPending}
              >
                {updateLearningPathMutation.isPending ? "Saving..." : "Save Changes"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}