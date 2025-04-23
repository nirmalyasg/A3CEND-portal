import { useEffect, useMemo, useState } from "react";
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
import { format, isBefore, isAfter, isSameDay, startOfDay } from "date-fns";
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
  startDate: z.date().nullable().optional(),
  targetCompletionDate: z.date().nullable().optional(),
  // SMART goal fields
  specificObjective: z.string().min(2, {
    message: "Specific objective is required for a SMART goal."
  }),
  measurableOutcome: z.string().min(2, {
    message: "Measurable outcome is required for a SMART goal."
  }),
  achievableSteps: z.string().min(2, {
    message: "Achievable steps are required for a SMART goal."
  }),
  relevanceExplanation: z.string().min(2, {
    message: "Relevance explanation is required for a SMART goal."
  }),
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

// Import DevelopmentPlan type from schema
import { DevelopmentPlan } from "../../../../shared/schema";

// Add extension for plan data in the component type
interface ExtendedDevelopmentPlan {
  id?: number;
  userId?: number;
  title?: string;
  description?: string;
  learningPathIds?: number[];
  status?: "draft" | "in_progress" | "completed";
  startDate?: Date | string | null;
  targetCompletionDate?: Date | string | null;
  duration?: number;
  focusAreas?: string[];
  createdAt?: Date | string | null;
  updatedAt?: Date | string | null;
}

// API response types
// Import type from debug-focus-areas.tsx
import { FocusAreasResponse } from "./debug-focus-areas";

interface LearningPathsResponse {
  success: boolean;
  learningPaths: LearningPath[];
  hasAssignedLearningPath?: boolean;
  assignedLearningPathId?: number | null;
}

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
  // Fetch the current plan to get its date constraints and focus areas
  const { data: planData } = useQuery<ExtendedDevelopmentPlan>({
    queryKey: ['/api/development-plans', planId],
    enabled: open && !!planId, // Only fetch when dialog is open and planId exists
  });

  // Extract plan start and end dates with debugging
  const planStartDate = planData?.startDate ? new Date(planData.startDate) : null;
  const planEndDate = planData?.targetCompletionDate ? new Date(planData.targetCompletionDate) : null;
  
  // Log the plan's date constraints
  useEffect(() => {
    if (planStartDate && planEndDate) {
      // Plan date constraints loaded
    }
  }, [planStartDate, planEndDate, planId]);
  


  // Utilize useState to create a unique timestamp each time the dialog opens
  const [timestamp, setTimestamp] = useState(() => Date.now());
  
  // Update the timestamp whenever the dialog opens or the plan ID changes
  useEffect(() => {
    if (open) {
      const newTimestamp = Date.now();
      console.log(`🕒 Dialog opened for plan ${planId} - generating new timestamp: ${newTimestamp}`);
      setTimestamp(newTimestamp);
    }
  }, [open, planId]);
  
  // Create the query key array with the timestamp
  const focusAreasQueryKey = [`/api/minimal-development-plans/plan-focus-areas/${planId}`, planId, timestamp];
  console.log(`📣 Using focus areas query for Plan ID: ${planId} with timestamp: ${timestamp}`);
  
  // Fetch focus areas with unique timestamp to avoid caching
  const { data: focusAreasResponse, isLoading: isLoadingFocusAreas, isError: isFocusAreasError, error: focusAreasError } = useQuery<FocusAreasResponse>({
    queryKey: focusAreasQueryKey,
    enabled: open && !!planId, // Only fetch when dialog is open and planId exists
    retry: 3, // Retry failed requests up to 3 times
    refetchOnWindowFocus: false, // Don't refetch when window regains focus
    refetchOnMount: true, // Force refresh when component mounts
    staleTime: 0, // Always consider data stale
    gcTime: 0, // Don't keep the cache (React Query v5 uses gcTime instead of cacheTime)
    refetchOnReconnect: true, // Fetch fresh data when reconnecting
  });
  
  // Add debug logging for focus areas response
  useEffect(() => {
    console.log("DEBUG FOCUS AREAS - Request:", {
      planId,
      queryKey: focusAreasQueryKey,
      isLoading: isLoadingFocusAreas,
      isError: isFocusAreasError,
      error: focusAreasError,
    });
    console.log("DEBUG FOCUS AREAS - Response:", focusAreasResponse);
  }, [planId, focusAreasResponse, isLoadingFocusAreas, isFocusAreasError, focusAreasError]);
  
  // No longer need to fetch learning paths as we'll use the plan's learning path
  // All learning path references have been removed to prevent unused variable errors
  
  // Extract focus areas from the response with explicit debugging
  // Extract focus areas and ensure we're not getting empty strings
  const rawFocusAreas = focusAreasResponse?.focusAreas || [];
  
  // Make sure we handle all possible cases of focus areas
  let focusAreas: string[] = [];
  if (Array.isArray(rawFocusAreas)) {
    // Filter out any empty strings, undefined, or null values
    focusAreas = rawFocusAreas
      .filter(area => area && typeof area === 'string' && area.trim() !== '')
      .map(area => area.trim()); // Trim any whitespace
  } else if (rawFocusAreas && typeof rawFocusAreas === 'string') {
    // Handle case where rawFocusAreas might be a string instead of array
    focusAreas = [rawFocusAreas.trim()];
  }
  
  console.log("DEBUG FOCUS AREAS - Raw array:", rawFocusAreas);
  console.log("DEBUG FOCUS AREAS - Raw array type:", rawFocusAreas ? typeof rawFocusAreas : 'null/undefined');
  console.log("DEBUG FOCUS AREAS - Filtered array:", focusAreas);
  console.log("DEBUG FOCUS AREAS - Plan ID:", planId);
  console.log("DEBUG FOCUS AREAS - Plan data:", planData);
  console.log("DEBUG FOCUS AREAS - Response success:", focusAreasResponse?.success);

  // Transform focus areas into skill options for the dropdown
  const skillOptions = focusAreas.map((skill: string, index: number) => {
    return {
      id: index + 1, // Generate temporary IDs for the dropdown
      name: skill
    };
  });
  
  // Check if plan has an assigned learning path
  const hasAssignedLearningPath = planData?.learningPathIds && planData.learningPathIds.length > 0;
  const assignedLearningPathId = hasAssignedLearningPath && planData?.learningPathIds ? planData.learningPathIds[0] : null;
  
  // Removed debug logging effect
  
  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "",
      description: "",
      status: "not_started",
      planId,
      skillId: null,
      learningPathId: null,
      startDate: null,
      targetCompletionDate: null,
      // SMART goal fields
      specificObjective: "",
      measurableOutcome: "",
      achievableSteps: "",
      relevanceExplanation: "",
      isLinkedToCoachingSessions: false,
    },
  });
  
  // Reset form when dialog is opened/closed or when data is loaded
  // Note: we're forcing a re-render with the timestamp in the dependency array
  // This ensures that we get fresh focus areas each time the dialog opens
  useEffect(() => {
    if (open) {
      console.log(`🔄 Dialog opened for plan ID: ${planId} - Resetting form with timestamp ${timestamp}`);
      
      // Extract dates from focusAreasResponse if available
      const focusAreaStartDate = focusAreasResponse?.startDate ? new Date(focusAreasResponse.startDate) : null;
      const focusAreaEndDate = focusAreasResponse?.endDate ? new Date(focusAreasResponse.endDate) : null;
      
      // Prefer focusAreasResponse dates first (since they are specific to this plan)
      // Then fall back to general plan dates, and finally null if neither is available
      const startDate = focusAreaStartDate || planStartDate || null;
      const targetDate = focusAreaEndDate || planEndDate || null;
      
      // Log the focus areas we're working with
      console.log(`🔄 Reset form with focus areas:`, focusAreas);
      
      // Set dates using focusAreasResponse or plan dates
      // If user has an assigned learning path, pre-select it in the form
      form.reset({
        title: "",
        description: "",
        status: "not_started",
        planId,
        skillId: null,
        learningPathId: hasAssignedLearningPath ? assignedLearningPathId : null,
        startDate: startDate,
        targetCompletionDate: targetDate,
        // SMART goal fields
        specificObjective: "",
        measurableOutcome: "",
        achievableSteps: "",
        relevanceExplanation: "",
        isLinkedToCoachingSessions: false,
      });
    }
  }, [open, planId, form, hasAssignedLearningPath, assignedLearningPathId, 
      focusAreasResponse, planStartDate, planEndDate, timestamp, focusAreas]);
  
  // Watch for skill changes to update the title field
  const selectedSkillId = form.watch("skillId");
  
  // Update title field when a skill is selected
  useEffect(() => {
    if (selectedSkillId) {
      const selectedSkill = skillOptions.find((skill: Skill) => skill.id === selectedSkillId);
      if (selectedSkill) {
        form.setValue("title", `Develop ${selectedSkill.name} competency`);
      }
    }
  }, [selectedSkillId, skillOptions, form]);
  
  // Create a date constraint checker function that will be used by both calendars
  // This is defined after form to prevent "variable used before declaration" error
  const isDateDisabled = useMemo(() => {
    return (date: Date, calendarType: 'start' | 'end'): boolean => {
      // Always make clean copies of dates to avoid modifying the originals
      const dateToCheck = startOfDay(new Date(date));
      
      // Get selected start date from form if this is the end date calendar
      let selectedStartDate = null;
      if (calendarType === 'end') {
        const formStartDate = form.watch("startDate");
        if (formStartDate) {
          selectedStartDate = startOfDay(new Date(formStartDate));
        }
      }
      
      // Clone plan dates for safe comparison
      const planStart = planStartDate ? startOfDay(new Date(planStartDate)) : null;
      const planEnd = planEndDate ? startOfDay(new Date(planEndDate)) : null;
      
      // Debug logging to help diagnose any issues
      console.log(`📅 Checking ${calendarType} date:`, {
        dateToCheck: dateToCheck.toISOString(),
        planStart: planStart?.toISOString() || 'null',
        planEnd: planEnd?.toISOString() || 'null',
        selectedStartDate: selectedStartDate?.toISOString() || 'null',
      });
      
      // Disable dates before plan start date
      if (planStart && (isBefore(dateToCheck, planStart) && !isSameDay(dateToCheck, planStart))) {
        console.log(`📅 DISABLED: ${date.toLocaleDateString()} - Before plan start date`);
        return true;
      }
      
      // Disable dates after plan end date
      if (planEnd && (isAfter(dateToCheck, planEnd) && !isSameDay(dateToCheck, planEnd))) {
        console.log(`📅 DISABLED: ${date.toLocaleDateString()} - After plan end date`);
        return true;
      }
      
      // For end date calendar, disable dates before the selected start date
      if (calendarType === 'end' && selectedStartDate && 
          (isBefore(dateToCheck, selectedStartDate) && !isSameDay(dateToCheck, selectedStartDate))) {
        console.log(`📅 DISABLED: ${date.toLocaleDateString()} - End date before selected start date`);
        return true;
      }
      
      return false;
    };
  }, [planStartDate, planEndDate, form]);

  const handleSubmit = (values: FormData) => {
    // Map form field names to backend field names for SMART goals
    const transformedValues = {
      ...values,
      // Map SMART goal fields to the names expected by the API
      specific: values.specificObjective,
      measurable: values.measurableOutcome,
      achievable: values.achievableSteps,
      relevant: values.relevanceExplanation,
      timeBound: values.targetCompletionDate ? `Goal to be completed by ${format(values.targetCompletionDate, 'PPP')}` : null,
    };
    
    console.log('Submitting goal with fields:', {
      title: values.title,
      skillId: values.skillId,
      focusAreas: focusAreas,
      allValues: transformedValues
    });
    
    // Submit the transformed values
    onSubmit(transformedValues);
    
    // Reset the form
    form.reset({
      title: "",
      description: "",
      status: "not_started",
      planId,
      skillId: null,
      learningPathId: null,
      startDate: null,
      targetCompletionDate: null,
      // SMART goal fields
      specificObjective: "",
      measurableOutcome: "",
      achievableSteps: "",
      relevanceExplanation: "",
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
                  <FormLabel>Select Focus Area</FormLabel>
                  <Select 
                    onValueChange={(value) => {
                      // Find the selected skill from focus areas
                      const selectedIndex = parseInt(value);
                      const selectedSkill = selectedIndex >= 0 ? focusAreas[selectedIndex] : null;
                      
                      console.log('Selected focus area index:', selectedIndex, 'value:', selectedSkill);
                      
                      if (selectedSkill) {
                        // Set the title based on the selected skill
                        field.onChange(`Develop ${selectedSkill} competency`);
                        
                        // Use the skill name directly instead of an ID
                        // This ensures the correct focus area is associated with the goal
                        form.setValue("skillId", selectedIndex + 1);
                        
                        console.log('Setting title to:', `Develop ${selectedSkill} competency`);
                        console.log('Setting skillId to:', selectedIndex + 1);
                      } else {
                        field.onChange("");
                        form.setValue("skillId", null);
                      }
                    }}
                    value={
                      // If we have a title and focusAreas is not empty, try to find the matching focus area
                      field.value && focusAreas && focusAreas.length > 0
                        ? focusAreas.findIndex(skill => 
                            field.value.includes(skill)).toString()
                        : ""
                    }
                    disabled={isLoadingFocusAreas}
                  >
                    <FormControl>
                      <SelectTrigger className="border-primary/50">
                        <SelectValue placeholder="Select focus area from development plan" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {isLoadingFocusAreas ? (
                        <SelectItem value="-1" disabled>
                          Loading focus areas...
                        </SelectItem>
                      ) : !focusAreas || focusAreas.length === 0 ? (
                        <SelectItem value="-1" disabled>
                          No focus areas available for this plan. Please add focus areas to your development plan first.
                        </SelectItem>
                      ) : (
                        // Render focus areas if available
                        <>
                          {console.log("🛑 Rendering SELECT items with focusAreas:", focusAreas)}
                          {/* Show message when response successful but empty focus areas */}
                          {focusAreasResponse?.success === true && (!focusAreas || focusAreas.length === 0) ? (
                            <SelectItem value="-1" disabled>
                              No focus areas defined in this development plan. Please edit your plan to add focus areas.
                            </SelectItem>
                          ) : (
                            // Map available focus areas to SelectItems
                            focusAreas.map((skill: string, index: number) => {
                              console.log(`🛑 Rendering SELECT item ${index}:`, skill);
                              return (
                                <SelectItem key={index} value={index.toString()}>
                                  {skill}
                                </SelectItem>
                              );
                            })
                          )}
                        </>
                      )}
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    Choose a focus area from your development plan to create a goal for.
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
            {/* Hidden status field - we'll set it to not_started by default */}
            <input type="hidden" name="status" value="not_started" />
            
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
                          disabled={(date) => isDateDisabled(date, 'start')}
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
                          disabled={(date) => isDateDisabled(date, 'end')}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            
            {/* Hidden learning path field - will use the plan's learning path */}
            <input 
              type="hidden" 
              name="learningPathId" 
              id="learningPathId" 
              value={hasAssignedLearningPath && assignedLearningPathId ? assignedLearningPathId.toString() : ""}
            />
            
            {/* Hidden skillId field - we'll set it based on the selected title */}
            <input 
              type="hidden" 
              name="skillId" 
              id="skillId" 
              value={form.watch("skillId")?.toString() || "0"}
            />
            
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