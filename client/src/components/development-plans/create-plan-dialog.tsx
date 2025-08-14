import { useState, useEffect } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { format } from "date-fns";
import { CalendarIcon, LayoutGrid } from "lucide-react";
import { cn } from "@/lib/utils";
import { MultiSelect, Option } from "@/components/ui/multi-select";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface LearningPath {
  id: number;
  title: string;
  description?: string;
  status?: string;
}

interface Skill {
  id: number;
  name: string;
  description?: string;
  competency_id?: number;
}

interface LearningPathsResponse {
  success?: boolean;
  learningPaths: LearningPath[];
  assignedLearningPathIds: number[];
}

interface SkillsResponse {
  success?: boolean;
  skills: Skill[];
}

const formSchema = z.object({
  title: z.string().min(2, {
    message: "Title must be at least 2 characters.",
  }),
  description: z.string().nullable().optional(),
  status: z.enum(["draft", "in_progress", "completed"]).default("draft"),
  startDate: z.date().nullable().optional(),
  targetCompletionDate: z.date().nullable().optional(),
  learningPathIds: z.array(z.number()).optional(),
  focusAreas: z.array(z.string()).optional(),
});

type FormData = z.infer<typeof formSchema>;

interface CreatePlanDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (values: FormData) => void;
}

export default function CreatePlanDialog({ open, onOpenChange, onSubmit }: CreatePlanDialogProps) {
  // Fetch assigned learning paths for the user
  const { 
    data: learningPathsResponse, 
    isLoading: isLoadingLearningPaths, 
    isError: isLearningPathsError, 
    error: learningPathsErrorDetails 
  } = useQuery<LearningPathsResponse>({
    queryKey: ['/api/minimal-development-plans/user-relevant-learning-paths'],
    enabled: open, // Only fetch when dialog is open
    retry: 2, // Retry failed requests up to 2 times
    networkMode: 'always' // Always attempt network requests even if browser is offline
  });
  
  // Fetch user relevant skills
  const { 
    data: skillsResponse, 
    isLoading: isLoadingSkills, 
    isError: isSkillsError, 
    error: skillsErrorDetails 
  } = useQuery<SkillsResponse>({
    queryKey: ['/api/minimal-development-plans/user-relevant-skills'],
    enabled: open, // Only fetch when dialog is open
    retry: 2, // Retry failed requests up to 2 times
    networkMode: 'always' // Always attempt network requests even if browser is offline
  });

  // Add error logging and more comprehensive debug output
  useEffect(() => {
    console.log('[Create Plan Dialog] Open state:', open);
    
    if (learningPathsResponse) {
      console.log('[Create Plan Dialog] Learning paths response:', learningPathsResponse);
      console.log('[Create Plan Dialog] Assigned learning paths count:', learningPathsResponse.learningPaths?.length || 0);
      console.log('[Create Plan Dialog] All assigned learning path IDs:', learningPathsResponse.assignedLearningPathIds || []);
      
      // Log each learning path to verify all paths are available
      if (learningPathsResponse.learningPaths?.length > 0) {
        learningPathsResponse.learningPaths.forEach((path: LearningPath, index: number) => {
          console.log(`[Create Plan Dialog] Learning path ${index + 1}:`, path);
        });
      }
    } else if (isLearningPathsError) {
      console.error('[Create Plan Dialog] Learning paths error:', learningPathsErrorDetails);
    } else if (!learningPathsResponse && open && !isLoadingLearningPaths) {
      console.warn('[Create Plan Dialog] Learning paths data not available but dialog is open');
    }

    if (skillsResponse) {
      console.log('[Create Plan Dialog] Skills response:', skillsResponse);
      console.log('[Create Plan Dialog] Skills count:', skillsResponse.skills?.length || 0);
      
      // Log each skill to verify all skills are available
      if (skillsResponse.skills?.length > 0) {
        console.log('[Create Plan Dialog] Skills sample:', skillsResponse.skills.slice(0, 3));
      }
    } else if (isSkillsError) {
      console.error('[Create Plan Dialog] Skills error:', skillsErrorDetails);
    }
  }, [learningPathsResponse, skillsResponse, isLearningPathsError, isSkillsError, learningPathsErrorDetails, skillsErrorDetails, open, isLoadingLearningPaths]);

  const learningPaths = learningPathsResponse?.learningPaths || [];
  const skills = skillsResponse?.skills || [];
  
  // Add debugging for empty paths/skills
  useEffect(() => {
    if (open) {
      console.log("[Create Plan Dialog] Dialog is open, skills and learning paths should be loaded");
      console.log("[Create Plan Dialog] Learning paths array:", learningPaths);
      console.log("[Create Plan Dialog] Skills array:", skills);
    }
  }, [open, learningPaths, skills]);

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "",
      description: "",
      status: "draft",
      startDate: null,
      targetCompletionDate: null,
      learningPathIds: [],
      focusAreas: [],
    },
  });

  const handleSubmit = (values: FormData) => {
    onSubmit(values);
    form.reset();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[650px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create Development Plan</DialogTitle>
          <DialogDescription>
            Create a new development plan to track your professional growth objectives.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Title</FormLabel>
                  <FormControl>
                    <Input placeholder="Leadership Development Plan" {...field} />
                  </FormControl>
                  <FormDescription>
                    Name your development plan.
                  </FormDescription>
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
                      placeholder="Focus on developing leadership skills and competencies..."
                      className="resize-none"
                      {...field}
                      value={field.value || ""}
                    />
                  </FormControl>
                  <FormDescription>
                    Describe the purpose and goals of this development plan.
                  </FormDescription>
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
                    defaultValue={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a status" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="draft">Draft</SelectItem>
                      <SelectItem value="in_progress">In Progress</SelectItem>
                      <SelectItem value="completed">Completed</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    The current status of your development plan.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="startDate"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Start Date</FormLabel>
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant={"outline"}
                            className={cn(
                              "w-full pl-3 text-left font-normal",
                              !field.value && "text-muted-foreground"
                            )}
                          >
                            {field.value ? (
                              format(field.value, "PPP")
                            ) : (
                              <span>Pick a date</span>
                            )}
                            <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={field.value || undefined}
                          onSelect={field.onChange}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="targetCompletionDate"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Target Completion</FormLabel>
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant={"outline"}
                            className={cn(
                              "w-full pl-3 text-left font-normal",
                              !field.value && "text-muted-foreground"
                            )}
                          >
                            {field.value ? (
                              format(field.value, "PPP")
                            ) : (
                              <span>Pick a date</span>
                            )}
                            <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={field.value || undefined}
                          onSelect={field.onChange}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            
            {/* Learning Paths Field */}
            <FormField
              control={form.control}
              name="learningPathIds"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Learning Paths</FormLabel>
                  {isLoadingLearningPaths ? (
                    <div className="h-9 w-full bg-muted animate-pulse rounded-md"></div>
                  ) : isLearningPathsError ? (
                    <Alert variant="destructive" className="p-3">
                      <AlertCircle className="h-4 w-4" />
                      <AlertTitle>Error</AlertTitle>
                      <AlertDescription>
                        Failed to load learning paths.
                      </AlertDescription>
                    </Alert>
                  ) : (
                    <>
                      {learningPaths.length > 0 ? (
                        <FormControl>
                          <MultiSelect
                            options={learningPaths.map((path: LearningPath) => ({
                              value: path.id.toString(),
                              label: path.title
                            }))}
                            selected={field.value?.map(id => ({
                              value: id.toString(),
                              label: learningPaths.find((p: LearningPath) => p.id === id)?.title || id.toString()
                            })) || []}
                            onChange={(selected) => {
                              field.onChange(selected.map(option => parseInt(option.value)));
                            }}
                            placeholder="Select learning paths"
                            className="w-full"
                          />
                        </FormControl>
                      ) : (
                        <div className="text-sm text-muted-foreground border rounded-md p-2">
                          No learning paths available. Create or assign learning paths first.
                        </div>
                      )}
                    </>
                  )}
                  <FormDescription>
                    Link your development plan to specific learning paths for integrated tracking.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            {/* Focus Areas Field - Using User Skills */}
            <FormField
              control={form.control}
              name="focusAreas"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Focus Areas</FormLabel>
                  {isLoadingSkills ? (
                    <div className="h-9 w-full bg-muted animate-pulse rounded-md"></div>
                  ) : isSkillsError ? (
                    <Alert variant="destructive" className="p-3">
                      <AlertCircle className="h-4 w-4" />
                      <AlertTitle>Error</AlertTitle>
                      <AlertDescription>
                        Failed to load skills for focus areas.
                      </AlertDescription>
                    </Alert>
                  ) : (
                    <>
                      <div className="flex flex-wrap gap-2 mb-2">
                        {field.value?.map((area, index) => (
                          <Badge key={index} variant="secondary" className="text-xs py-1">
                            {area}
                            <button
                              type="button"
                              className="ml-1 hover:text-destructive rounded-full"
                              onClick={() => {
                                const newAreas = [...(field.value || [])];
                                newAreas.splice(index, 1);
                                field.onChange(newAreas);
                              }}
                            >
                              ×
                            </button>
                          </Badge>
                        ))}
                      </div>
                      
                      {skills.length > 0 ? (
                        <FormControl>
                          <MultiSelect
                            options={skills.map((skill: Skill) => ({
                              value: skill.name,
                              label: skill.name
                            }))}
                            selected={field.value?.map(area => ({
                              value: area,
                              label: area
                            })) || []}
                            onChange={(selected) => {
                              field.onChange(selected.map(option => option.value));
                            }}
                            placeholder="Select or add skills as focus areas"
                            className="w-full"
                            allowCustomValue={true}
                            onCustomValueAdd={(value) => {
                              if (value.trim()) {
                                field.onChange([...(field.value || []), value.trim()]);
                              }
                            }}
                          />
                        </FormControl>
                      ) : (
                        <div className="text-sm border rounded-md p-2 mb-2">
                          <div className="text-muted-foreground mb-2">No predefined skills available. Add custom focus areas:</div>
                          <Input
                            placeholder="Add a custom focus area..."
                            className="w-full"
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                const input = e.currentTarget;
                                const value = input.value.trim();
                                if (value) {
                                  field.onChange([...(field.value || []), value]);
                                  input.value = '';
                                }
                              }
                            }}
                          />
                        </div>
                      )}
                    </>
                  )}
                  <FormDescription>
                    Select skills or add custom focus areas for your development plan.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <DialogFooter>
              <Button type="submit">Create Plan</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}