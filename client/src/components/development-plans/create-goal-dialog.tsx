import { useEffect } from "react";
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
import { Slider } from "@/components/ui/slider";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { format } from "date-fns";
import { CalendarIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const formSchema = z.object({
  title: z.string().min(2, {
    message: "Title must be at least 2 characters.",
  }),
  description: z.string().nullable().optional(),
  status: z.enum(["not_started", "in_progress", "completed"]).default("not_started"),
  planId: z.number(),
  skillId: z.number().nullable().optional(),
  learningPathId: z.number().nullable().optional(),
  progress: z.number().min(0).max(100).nullable().optional(),
  priority: z.enum(["low", "medium", "high"]).default("medium"),
  startDate: z.date().nullable().optional(),
  targetCompletionDate: z.date().nullable().optional(),
});

type FormData = z.infer<typeof formSchema>;

interface CreateGoalDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  planId: number;
  onSubmit: (values: FormData) => void;
}

// Interface types for the skills and learning paths

interface Skill {
  id: number;
  name: string;
  description?: string;
}

interface LearningPath {
  id: number;
  title: string;
  description?: string;
}

export default function CreateGoalDialog({ 
  open, 
  onOpenChange, 
  planId,
  onSubmit 
}: CreateGoalDialogProps) {
  // Fetch skills relevant to the user
  const { data: skillsResponse, isLoading: isLoadingSkills, isError: isSkillsError, error: skillsError } = useQuery({
    queryKey: ['/api/minimal-development-plans/user-relevant-skills'],
    enabled: open, // Only fetch when dialog is open
  });
  
  // Fetch learning paths relevant to the user
  const { data: learningPathsResponse, isLoading: isLoadingLearningPaths, isError: isLearningPathsError, error: learningPathsError } = useQuery({
    queryKey: ['/api/minimal-development-plans/user-relevant-learning-paths'],
    enabled: open, // Only fetch when dialog is open
  });
  
  // Extract data from responses
  const skills = skillsResponse?.success ? skillsResponse?.skills || [] : [];
  const learningPaths = learningPathsResponse?.success ? learningPathsResponse?.learningPaths || [] : [];
  const hasAssignedLearningPath = skillsResponse?.success ? skillsResponse?.hasAssignedLearningPath || false : false;
  const assignedLearningPathId = skillsResponse?.success ? skillsResponse?.assignedLearningPathId || null : null;
  
  // Debug data in console
  useEffect(() => {
    if (open) {
      console.log('Skills Response:', skillsResponse);
      console.log('Skills data:', JSON.stringify(skills));
      console.log('Skills loading:', isLoadingSkills);
      console.log('Skills error:', isSkillsError, skillsError);
      
      console.log('Learning paths Response:', learningPathsResponse);
      console.log('Learning paths data:', JSON.stringify(learningPaths));
      console.log('Learning paths loading:', isLoadingLearningPaths);
      console.log('Learning paths error:', isLearningPathsError, learningPathsError);
      
      // Check for assigned learning path
      console.log('Has assigned learning path:', hasAssignedLearningPath);
      console.log('Assigned learning path ID:', assignedLearningPathId);
      
      // Try testing with sample data if API isn't returning correctly
      console.log('Skills data type:', typeof skills, Array.isArray(skills));
      console.log('Learning paths data type:', typeof learningPaths, Array.isArray(learningPaths));
    }
  }, [open, skillsResponse, skills, isLoadingSkills, isSkillsError, skillsError, 
      learningPathsResponse, learningPaths, isLoadingLearningPaths, isLearningPathsError, learningPathsError,
      hasAssignedLearningPath, assignedLearningPathId]);
  
  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "",
      description: "",
      status: "not_started",
      planId,
      skillId: null,
      learningPathId: null,
      progress: 0,
      priority: "medium",
      startDate: null,
      targetCompletionDate: null,
    },
  });
  
  // Reset form when dialog is opened/closed or when assigned learning path changes
  useEffect(() => {
    if (open) {
      // If user has an assigned learning path, pre-select it in the form
      form.reset({
        title: "",
        description: "",
        status: "not_started",
        planId,
        skillId: null,
        learningPathId: hasAssignedLearningPath ? assignedLearningPathId : null,
        progress: 0,
        priority: "medium",
        startDate: null,
        targetCompletionDate: null,
      });
    }
  }, [open, planId, form, hasAssignedLearningPath, assignedLearningPathId]);

  const handleSubmit = (values: FormData) => {
    onSubmit(values);
    form.reset({
      title: "",
      description: "",
      status: "not_started",
      planId,
      skillId: null,
      learningPathId: null,
      progress: 0,
      priority: "medium",
      startDate: null,
      targetCompletionDate: null,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[525px]">
        <DialogHeader>
          <DialogTitle>Add Development Goal</DialogTitle>
          <DialogDescription>
            Create a new goal for your development plan.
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
                    <Input placeholder="Improve leadership skills" {...field} />
                  </FormControl>
                  <FormDescription>
                    Name your development goal.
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
                      placeholder="Focus on developing specific leadership capabilities..."
                      className="resize-none"
                      {...field}
                      value={field.value || ""}
                    />
                  </FormControl>
                  <FormDescription>
                    Describe what you want to achieve with this goal.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-2 gap-4">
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
                        <SelectItem value="not_started">Not Started</SelectItem>
                        <SelectItem value="in_progress">In Progress</SelectItem>
                        <SelectItem value="completed">Completed</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="priority"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Priority</FormLabel>
                    <Select 
                      onValueChange={field.onChange} 
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select priority" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="low">Low</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="high">High</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            
            <FormField
              control={form.control}
              name="progress"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Progress ({field.value || 0}%)</FormLabel>
                  <FormControl>
                    <Slider
                      min={0}
                      max={100}
                      step={5}
                      defaultValue={[field.value || 0]}
                      onValueChange={(vals) => field.onChange(vals[0])}
                    />
                  </FormControl>
                  <FormDescription>
                    Track your progress towards this goal.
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
            
            {/* Skills and learning paths based on user relevance */}
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="skillId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Skill</FormLabel>
                    <Select 
                      onValueChange={(value) => field.onChange(value === "0" ? null : Number(value))} 
                      value={field.value?.toString() || "0"}
                      disabled={isLoadingSkills}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select skill" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="0">None</SelectItem>
                        {Array.isArray(skills) && skills.map((skill: any) => (
                          <SelectItem key={skill.id} value={skill.id.toString()}>
                            {skill.name || "Unknown skill"}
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
                name="learningPathId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Learning Path {hasAssignedLearningPath && "(Assigned)"}</FormLabel>
                    <Select 
                      onValueChange={(value) => field.onChange(value === "0" ? null : Number(value))} 
                      value={field.value?.toString() || "0"}
                      disabled={isLoadingLearningPaths || hasAssignedLearningPath}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select path" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="0">None</SelectItem>
                        {Array.isArray(learningPaths) && learningPaths.map((path: any) => (
                          <SelectItem key={path.id} value={path.id.toString()}>
                            {path.title || "Unknown path"}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {hasAssignedLearningPath && (
                      <FormDescription>
                        You have been assigned to this learning path.
                      </FormDescription>
                    )}
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            
            <DialogFooter>
              <Button type="submit">Create Goal</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}