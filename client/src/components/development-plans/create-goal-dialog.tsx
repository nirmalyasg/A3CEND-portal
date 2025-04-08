import { useEffect } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { Checkbox } from "@/components/ui/checkbox";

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
  // SMART goal fields
  specificObjective: z.string().nullable().optional(),
  measurableOutcome: z.string().nullable().optional(),
  achievableSteps: z.string().nullable().optional(),
  relevanceExplanation: z.string().nullable().optional(),
  isLinkedToCoachingSessions: z.boolean().default(false),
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
  
  // Extract data from responses with proper type handling
  const skills = skillsResponse && 'skills' in skillsResponse ? skillsResponse.skills : [];
  const learningPaths = learningPathsResponse && 'learningPaths' in learningPathsResponse ? learningPathsResponse.learningPaths : [];
  const hasAssignedLearningPath = skillsResponse && 'hasAssignedLearningPath' in skillsResponse ? skillsResponse.hasAssignedLearningPath : false;
  const assignedLearningPathId = skillsResponse && 'assignedLearningPathId' in skillsResponse ? skillsResponse.assignedLearningPathId : null;
  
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
      // SMART goal fields
      specificObjective: null,
      measurableOutcome: null,
      achievableSteps: null,
      relevanceExplanation: null,
      isLinkedToCoachingSessions: false,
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
        // SMART goal fields
        specificObjective: null,
        measurableOutcome: null,
        achievableSteps: null,
        relevanceExplanation: null,
        isLinkedToCoachingSessions: false,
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
      // SMART goal fields
      specificObjective: null,
      measurableOutcome: null,
      achievableSteps: null,
      relevanceExplanation: null,
      isLinkedToCoachingSessions: false,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[650px] md:max-w-[750px] max-h-[90vh] overflow-y-auto">
        <DialogHeader className="sticky top-0 bg-background z-10 pb-3 mb-2 border-b">
          <DialogTitle className="text-xl font-bold">Add Development Goal</DialogTitle>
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
            
            {/* SMART Goal Framework Fields */}
            <div className="space-y-4 mt-6 p-4 border rounded-lg bg-muted/20">
              <div className="mb-2">
                <h3 className="text-lg font-medium">SMART Goal Framework</h3>
                <p className="text-sm text-muted-foreground">
                  Define your goal using the SMART criteria: Specific, Measurable, Achievable, Relevant, and Time-bound
                </p>
              </div>
              
              <FormField
                control={form.control}
                name="specificObjective"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Specific Objective</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="What exactly do you want to accomplish?"
                        className="resize-none"
                        {...field}
                        value={field.value || ""}
                      />
                    </FormControl>
                    <FormDescription>
                      Clear, detailed description of what you want to achieve
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="measurableOutcome"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Measurable Outcome</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="How will you measure progress and success?"
                        className="resize-none"
                        {...field}
                        value={field.value || ""}
                      />
                    </FormControl>
                    <FormDescription>
                      Metrics, criteria, or indicators to track progress
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="achievableSteps"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Achievable Steps</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="What steps will you take to achieve this goal?"
                        className="resize-none"
                        {...field}
                        value={field.value || ""}
                      />
                    </FormControl>
                    <FormDescription>
                      Realistic actions and resources needed
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="relevanceExplanation"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Relevance to Career</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Why is this goal important to your career development?"
                        className="resize-none"
                        {...field}
                        value={field.value || ""}
                      />
                    </FormControl>
                    <FormDescription>
                      How this goal aligns with your career aspirations
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="isLinkedToCoachingSessions"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4 shadow">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                    <div className="space-y-1 leading-none">
                      <FormLabel>Link to Coaching Sessions</FormLabel>
                      <FormDescription>
                        Track this goal in your coaching sessions for accountability and support
                      </FormDescription>
                    </div>
                  </FormItem>
                )}
              />
            </div>
            
            <DialogFooter className="sticky bottom-0 bg-background z-10 pt-4 mt-2 border-t">
              <div className="flex flex-col sm:flex-row gap-2 items-center w-full sm:w-auto sm:justify-end">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => onOpenChange(false)}
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  className="w-full sm:w-auto"
                >
                  Create Goal
                </Button>
              </div>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}