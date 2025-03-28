import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { CalendarIcon, Clock, Edit, FileCheck, ListTodo, Loader2, Plus, Trash2 } from "lucide-react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { UserGoal } from "../../../shared/schema";
import { apiRequest } from "@/lib/queryClient";

// Form schema for creating/updating goals
const goalFormSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  status: z.enum(["not_started", "in_progress", "completed", "deferred"]).default("not_started"),
  priority: z.enum(["low", "medium", "high"]).default("medium"),
  startDate: z.string().optional(),
  targetDate: z.string().optional(),
  learningPathId: z.number().optional().nullable(),
  progress: z.number().min(0).max(100).default(0),
});

type GoalFormValues = z.infer<typeof goalFormSchema>;

// Helper function to format date
function formatDate(date: string | Date | null | undefined) {
  if (!date) return "";
  return new Date(date).toLocaleDateString();
}

// Status badge component with appropriate colors
function StatusBadge({ status }: { status: string }) {
  let variant: "default" | "secondary" | "destructive" | "outline" = "default";
  
  switch(status) {
    case "completed":
      variant = "default";
      break;
    case "in_progress":
      variant = "secondary";
      break;
    case "not_started":
      variant = "outline";
      break;
    case "deferred":
      variant = "destructive";
      break;
  }
  
  const label = status.replace('_', ' ').replace(/\b\w/g, char => char.toUpperCase());
  
  return <Badge variant={variant}>{label}</Badge>;
}

// Priority badge with appropriate colors
function PriorityBadge({ priority }: { priority: string }) {
  let variant: "default" | "secondary" | "destructive" | "outline" = "default";
  
  switch(priority) {
    case "high":
      variant = "destructive";
      break;
    case "medium":
      variant = "default";
      break;
    case "low":
      variant = "secondary";
      break;
  }
  
  return <Badge variant={variant} className="capitalize">{priority}</Badge>;
}

export function UserGoals() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedGoal, setSelectedGoal] = useState<UserGoal | null>(null);
  const [activeTab, setActiveTab] = useState("current");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch user goals
  const { data: goalsResponse, isLoading } = useQuery<{ success: boolean, data: UserGoal[] }>({
    queryKey: ["/api/goals"],
  });
  
  // Extract goals array from the response
  const userGoals = goalsResponse?.data || [];

  // Fetch learning paths for dropdown
  const { data: learningPathsResponse } = useQuery<any[]>({
    queryKey: ["/api/learning-paths"],
  });
  
  // Extract learning paths array from the response
  const learningPaths = learningPathsResponse || [];

  // Form for creating/editing goals
  const form = useForm<GoalFormValues>({
    resolver: zodResolver(goalFormSchema),
    defaultValues: {
      title: "",
      description: "",
      status: "not_started",
      priority: "medium",
      progress: 0,
    },
  });

  // Create goal mutation
  const createGoalMutation = useMutation({
    mutationFn: (data: GoalFormValues) => {
      return fetch("/api/goals", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      }).then(res => {
        if (!res.ok) throw new Error("Failed to create goal");
        return res.json();
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/goals"] });
      setIsDialogOpen(false);
      form.reset();
      toast({
        title: "Goal Created",
        description: "Your goal has been created successfully.",
      });
    },
  });

  // Update goal mutation
  const updateGoalMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: GoalFormValues }) => {
      return fetch(`/api/goals/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      }).then(res => {
        if (!res.ok) throw new Error("Failed to update goal");
        return res.json();
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/goals"] });
      setIsDialogOpen(false);
      setSelectedGoal(null);
      toast({
        title: "Goal Updated",
        description: "Your goal has been updated successfully.",
      });
    },
  });

  // Delete goal mutation
  const deleteGoalMutation = useMutation({
    mutationFn: (id: number) => {
      return fetch(`/api/goals/${id}`, {
        method: "DELETE",
      }).then(res => {
        if (!res.ok) throw new Error("Failed to delete goal");
        return res.json();
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/goals"] });
      toast({
        title: "Goal Deleted",
        description: "Your goal has been deleted successfully.",
      });
    },
  });

  // Handle form submission
  const onSubmit = (data: GoalFormValues) => {
    // We don't need to convert dates since the API expects ISO strings
    if (selectedGoal) {
      updateGoalMutation.mutate({ id: selectedGoal.id, data });
    } else {
      createGoalMutation.mutate(data);
    }
  };

  // Open dialog for editing a goal
  const handleEditGoal = (goal: UserGoal) => {
    setSelectedGoal(goal);
    form.reset({
      title: goal.title,
      description: goal.description || "",
      status: goal.status,
      priority: goal.priority,
      progress: goal.progress,
      startDate: goal.startDate ? new Date(goal.startDate).toISOString().split('T')[0] : undefined,
      targetDate: goal.targetDate ? new Date(goal.targetDate).toISOString().split('T')[0] : undefined,
      learningPathId: goal.learningPathId || undefined,
    });
    setIsDialogOpen(true);
  };

  // Open dialog for creating a new goal
  const handleAddGoal = () => {
    setSelectedGoal(null);
    form.reset({
      title: "",
      description: "",
      status: "not_started",
      priority: "medium",
      progress: 0,
      startDate: undefined,
      targetDate: undefined,
      learningPathId: undefined,
    });
    setIsDialogOpen(true);
  };

  // Filter goals by status based on active tab
  const filteredGoals = userGoals?.filter(goal => {
    if (activeTab === "current") {
      return goal.status === "not_started" || goal.status === "in_progress";
    } else if (activeTab === "completed") {
      return goal.status === "completed";
    } else {
      return true;
    }
  });

  if (isLoading) {
    return (
      <div className="flex justify-center py-8">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex justify-between items-center">
          <div>
            <CardTitle>Goals & Objectives</CardTitle>
            <CardDescription>
              Track your development goals and objectives
            </CardDescription>
          </div>
          <Button onClick={handleAddGoal}>
            <Plus className="h-4 w-4 mr-2" />
            Add Goal
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <Tabs 
          defaultValue="current" 
          className="w-full" 
          onValueChange={setActiveTab}
          value={activeTab}
        >
          <TabsList className="mb-4">
            <TabsTrigger value="current">Current Goals</TabsTrigger>
            <TabsTrigger value="completed">Completed</TabsTrigger>
            <TabsTrigger value="all">All Goals</TabsTrigger>
          </TabsList>
          
          <TabsContent value="current" className="space-y-4">
            {filteredGoals?.length === 0 ? (
              <div className="p-4 text-center text-muted-foreground">
                <ListTodo className="mx-auto h-8 w-8 mb-2" />
                <p>No current goals found. Click "Add Goal" to create one.</p>
              </div>
            ) : (
              filteredGoals?.map((goal) => (
                <GoalCard 
                  key={goal.id} 
                  goal={goal} 
                  onEdit={() => handleEditGoal(goal)} 
                  onDelete={() => deleteGoalMutation.mutate(goal.id)}
                  isDeleting={deleteGoalMutation.isPending}
                  learningPaths={learningPaths || []}
                />
              ))
            )}
          </TabsContent>
          
          <TabsContent value="completed" className="space-y-4">
            {filteredGoals?.length === 0 ? (
              <div className="p-4 text-center text-muted-foreground">
                <FileCheck className="mx-auto h-8 w-8 mb-2" />
                <p>No completed goals found.</p>
              </div>
            ) : (
              filteredGoals?.map((goal) => (
                <GoalCard 
                  key={goal.id} 
                  goal={goal} 
                  onEdit={() => handleEditGoal(goal)} 
                  onDelete={() => deleteGoalMutation.mutate(goal.id)}
                  isDeleting={deleteGoalMutation.isPending}
                  learningPaths={learningPaths || []}
                />
              ))
            )}
          </TabsContent>
          
          <TabsContent value="all" className="space-y-4">
            {filteredGoals?.length === 0 ? (
              <div className="p-4 text-center text-muted-foreground">
                <ListTodo className="mx-auto h-8 w-8 mb-2" />
                <p>No goals found. Click "Add Goal" to create one.</p>
              </div>
            ) : (
              filteredGoals?.map((goal) => (
                <GoalCard 
                  key={goal.id} 
                  goal={goal} 
                  onEdit={() => handleEditGoal(goal)} 
                  onDelete={() => deleteGoalMutation.mutate(goal.id)}
                  isDeleting={deleteGoalMutation.isPending}
                  learningPaths={learningPaths || []}
                />
              ))
            )}
          </TabsContent>
        </Tabs>
      </CardContent>

      {/* Create/Edit Goal Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>{selectedGoal ? 'Edit Goal' : 'Create New Goal'}</DialogTitle>
            <DialogDescription>
              {selectedGoal 
                ? 'Update your development goal details below.' 
                : 'Fill in the details to create a new development goal.'}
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
                      <Input placeholder="Goal title" {...field} />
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
                        placeholder="Describe your goal" 
                        className="resize-none"
                        {...field} 
                      />
                    </FormControl>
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
                            <SelectValue placeholder="Select status" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="not_started">Not Started</SelectItem>
                          <SelectItem value="in_progress">In Progress</SelectItem>
                          <SelectItem value="completed">Completed</SelectItem>
                          <SelectItem value="deferred">Deferred</SelectItem>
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
              
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="startDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Start Date</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="targetDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Target Date</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <FormField
                control={form.control}
                name="learningPathId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Related Learning Path</FormLabel>
                    <Select
                      onValueChange={(value) => field.onChange(value ? parseInt(value) : null)}
                      value={field.value?.toString() || ""}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a learning path (optional)" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="">None</SelectItem>
                        {learningPaths?.map((path) => (
                          <SelectItem key={path.id} value={path.id.toString()}>
                            {path.title}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormDescription>
                      Link this goal to a learning path
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="progress"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Progress: {field.value}%</FormLabel>
                    <FormControl>
                      <Input 
                        type="range" 
                        min="0" 
                        max="100" 
                        step="5"
                        {...field}
                        onChange={(e) => field.onChange(parseInt(e.target.value))}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            
              <DialogFooter>
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setIsDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={createGoalMutation.isPending || updateGoalMutation.isPending}
                >
                  {(createGoalMutation.isPending || updateGoalMutation.isPending) && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  {selectedGoal ? 'Update Goal' : 'Create Goal'}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

// Individual goal card component
function GoalCard({ 
  goal, 
  onEdit, 
  onDelete, 
  isDeleting,
  learningPaths = []
}: { 
  goal: UserGoal; 
  onEdit: () => void; 
  onDelete: () => void;
  isDeleting: boolean;
  learningPaths: any[];
}) {
  // Find the associated learning path if it exists
  const learningPath = goal.learningPathId 
    ? learningPaths.find(path => path.id === goal.learningPathId)
    : null;

  return (
    <Card className="overflow-hidden">
      <div className={`h-2 ${
        goal.priority === 'high' 
          ? 'bg-destructive' 
          : goal.priority === 'medium' 
            ? 'bg-primary' 
            : 'bg-secondary'
      }`} />
      <CardHeader className="pb-2">
        <div className="flex justify-between">
          <div className="space-y-1">
            <CardTitle className="text-lg">{goal.title}</CardTitle>
            <div className="flex flex-wrap gap-2">
              <StatusBadge status={goal.status} />
              <PriorityBadge priority={goal.priority} />
            </div>
          </div>
          <div className="flex space-x-1">
            <Button variant="ghost" size="icon" onClick={onEdit}>
              <Edit className="h-4 w-4" />
            </Button>
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={onDelete} 
              disabled={isDeleting}
            >
              {isDeleting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Trash2 className="h-4 w-4" />
              )}
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="pb-2">
        {goal.description && (
          <p className="text-sm text-muted-foreground mb-3">{goal.description}</p>
        )}
        
        <div className="space-y-2">
          {(goal.startDate || goal.targetDate) && (
            <div className="flex items-center text-xs text-muted-foreground">
              <CalendarIcon className="h-3 w-3 mr-1" />
              <span>
                {goal.startDate ? formatDate(goal.startDate) : 'Unspecified'} 
                {' → '} 
                {goal.targetDate ? formatDate(goal.targetDate) : 'No target date'}
              </span>
            </div>
          )}
          
          {learningPath && (
            <div className="flex items-center text-xs">
              <Badge variant="outline" className="font-normal">
                Learning Path: {learningPath.title}
              </Badge>
            </div>
          )}
          
          <div className="space-y-1">
            <div className="flex justify-between items-center text-xs">
              <span>Progress</span>
              <span>{goal.progress}%</span>
            </div>
            <Progress value={goal.progress} className="h-2" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}