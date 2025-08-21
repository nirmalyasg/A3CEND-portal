import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MultiSelect } from "@/components/ui/multi-select";
import { EnhancedComponentSequenceBuilder } from "@/components/learning-paths/EnhancedComponentSequenceBuilder";
import { PhasesManager } from "@/components/learning-paths/PhasesManager";
import { TimelineManager } from "@/components/learning-paths/TimelineManager";
import { MilestonesManager } from "@/components/learning-paths/MilestonesManager";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { insertLearningPathSchema } from "@shared/schema";
import type { UseFormReturn } from "react-hook-form";
import type { z } from "zod";

type FormData = z.infer<typeof insertLearningPathSchema>;

interface LearningPathFormProps {
  form: UseFormReturn<FormData>;
  onSubmit: (data: FormData) => void;
  isPending: boolean;
  isEditing?: boolean;
}

export function LearningPathForm({ form, onSubmit, isPending, isEditing = false }: LearningPathFormProps) {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("basic");

  // Fetch employee cohorts for target audience selection
  const { data: employeeCohorts } = useQuery<any[]>({
    queryKey: ["/api/employee-cohorts"],
  });

  // Fetch skills for skill mapping
  const { data: skills } = useQuery<any[]>({
    queryKey: ["/api/skills"],
  });

  // Fetch components for sequence builder
  const { data: courses } = useQuery<any[]>({
    queryKey: ["/api/courses"],
  });

  const { data: webinars } = useQuery<any[]>({
    queryKey: ["/api/webinars"],
  });

  const { data: assessments } = useQuery<any[]>({
    queryKey: ["/api/assessments"],
  });

  const { data: coachCohorts } = useQuery<any[]>({
    queryKey: ["/api/coach-cohorts"],
  });

  const validateBasicInfo = () => {
    const basicFields = ['title', 'description', 'targetAudience'] as const;
    const result = basicFields.every(field => !form.formState.errors[field]);
    if (!result) {
      form.trigger(basicFields);
    }
    return result;
  };

  const handleTabChange = (value: string) => {
    if (value === "components" && !validateBasicInfo()) {
      toast({
        title: "Required Fields Missing",
        description: "Please fill in all required fields in Basic Information",
        variant: "destructive"
      });
      return;
    }
    setActiveTab(value);
  };

  // Convert skills to options format for MultiSelect
  const skillOptions = skills?.map(skill => ({
    value: skill.id.toString(),
    label: skill.name
  })) || [];

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
        <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-6">
          <TabsList className="grid w-full grid-cols-6">
            <TabsTrigger value="basic">Basic Info</TabsTrigger>
            <TabsTrigger value="phases">Phases</TabsTrigger>
            <TabsTrigger value="timeline">Timeline</TabsTrigger>
            <TabsTrigger value="components">Components</TabsTrigger>
            <TabsTrigger value="milestones">Milestones</TabsTrigger>
            <TabsTrigger value="skills">Skills</TabsTrigger>
          </TabsList>

          <TabsContent value="basic">
            <Card>
              <CardHeader>
                <CardTitle>{isEditing ? "Edit" : "Create"} Learning Path</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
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
                          placeholder="Enter learning path description" 
                          {...field} 
                          className="min-h-[100px]"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="objectives"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Learning Objectives</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Enter learning objectives (one per line)" 
                          value={field.value?.join('\n') || ''}
                          onChange={(e) => {
                            const objectives = e.target.value
                              .split('\n')
                              .map(item => item.trim())
                              .filter(Boolean);
                            field.onChange(objectives);
                          }}
                          className="min-h-[100px]"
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
                        <Textarea 
                          placeholder="Specify who this learning path is intended for" 
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="status"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Status</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        value={field.value}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select status" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="draft">Draft</SelectItem>
                          <SelectItem value="published">Published</SelectItem>
                          <SelectItem value="archived">Archived</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="flex justify-end mt-6">
                  <Button
                    type="button"
                    onClick={() => handleTabChange("skills")}
                  >
                    Next: Map Skills
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="skills">
            <Card>
              <CardHeader>
                <CardTitle>Map Skills to Learning Path</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="skillIds"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Skills covered by this learning path</FormLabel>
                      <FormControl>
                        <MultiSelect
                          options={skillOptions}
                          selected={field.value.map(id => ({
                            value: id.toString(),
                            label: skillOptions.find(opt => opt.value === id.toString())?.label || id.toString()
                          }))}
                          onChange={selected => field.onChange(selected.map(s => parseInt(s.value)))}
                          placeholder="Select skills..."
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="flex justify-between mt-6">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleTabChange("basic")}
                  >
                    Back
                  </Button>
                  <Button
                    type="button"
                    onClick={() => handleTabChange("components")}
                  >
                    Next: Add Components
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="phases">
            <Card>
              <CardHeader>
                <CardTitle>Learning Plan Phases</CardTitle>
              </CardHeader>
              <CardContent>
                <PhasesManager
                  phases={form.watch("phases") || []}
                  onPhasesChange={(phases) => form.setValue("phases", phases)}
                  disabled={isPending}
                />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="timeline">
            <Card>
              <CardHeader>
                <CardTitle>Timeline & Scheduling</CardTitle>
              </CardHeader>
              <CardContent>
                <TimelineManager
                  timeline={form.watch("timeline")}
                  onTimelineChange={(timeline) => form.setValue("timeline", timeline)}
                  estimatedDuration={
                    (form.watch("phases") || []).reduce((sum: number, phase: any) => sum + phase.estimatedDuration, 0)
                  }
                  disabled={isPending}
                />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="components">
            <Card>
              <CardHeader>
                <CardTitle>Learning Components</CardTitle>
              </CardHeader>
              <CardContent>
                <EnhancedComponentSequenceBuilder
                  components={form.watch("components") || { sequence: [] }}
                  onComponentsChange={(components) => form.setValue("components", components)}
                  availableComponents={{
                    courses,
                    webinars,
                    assessments,
                    coachCohorts
                  }}
                  phases={(form.watch("phases") || []).map((phase: any) => ({
                    id: phase.id,
                    title: phase.title
                  }))}
                  disabled={isPending}
                />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="milestones">
            <Card>
              <CardHeader>
                <CardTitle>Achievement Milestones</CardTitle>
              </CardHeader>
              <CardContent>
                <MilestonesManager
                  milestones={form.watch("milestones") || []}
                  onMilestonesChange={(milestones) => form.setValue("milestones", milestones)}
                  components={(form.watch("components")?.sequence || []).map((comp: any) => ({
                    type: comp.type,
                    componentId: comp.componentId,
                    componentTitle: comp.componentTitle,
                  }))}
                  disabled={isPending}
                />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <div className="flex justify-end gap-4">
          <Button type="button" variant="outline" onClick={() => window.history.back()}>
            Cancel
          </Button>
          <Button type="submit" disabled={isPending}>
            {isPending ? "Saving..." : isEditing ? "Update Learning Path" : "Create Learning Path"}
          </Button>
        </div>
      </form>
    </Form>
  );
}