import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Loader2, Target, Plus, ListTodo, FileCheck, 
  TrendingUp, TrendingDown, Lightbulb, GraduationCap, Eye,
  ArrowRight, Award, CheckCircle, X, Calendar, BookOpen, 
  Zap, Settings, Route as RouteIcon, FileText, Headphones
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogFooter, 
  DialogHeader, 
  DialogTitle 
} from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Link } from "react-router-dom";

// Interfaces for the development plan
interface DevelopmentPlan {
  id: number;
  userId: number;
  title: string;
  description?: string;
  status: 'draft' | 'in_progress' | 'completed';
  startDate?: string;
  targetCompletionDate?: string;
  createdAt: string;
  updatedAt: string;
  goals: DevelopmentGoal[];
}

interface DevelopmentGoal {
  id: number;
  planId: number;
  title: string;
  description?: string;
  relatedSkill?: string;
  relatedCompetency?: string;
  learningPathId?: number;
  status: 'not_started' | 'in_progress' | 'completed';
  priority: 'low' | 'medium' | 'high';
  progress: number;
  startDate?: string;
  targetDate?: string;
  completedDate?: string;
  createdAt: string;
  updatedAt: string;
}

// Interface for assessment insights used for recommendations
interface AssessmentInsights {
  topStrengths?: string[];
  topDevelopmentAreas?: string[];
  blindSpots?: string[];
  hiddenStrengths?: string[];
  recommendations?: string[];
  hasAssessmentReports?: boolean;
}

// Schema for form validation
const planFormSchema = z.object({
  title: z.string().min(2, "Title is required").max(100),
  description: z.string().optional(),
  status: z.enum(['draft', 'in_progress', 'completed']),
  startDate: z.string().optional(),
  targetCompletionDate: z.string().optional(),
});

const goalFormSchema = z.object({
  title: z.string().min(2, "Title is required").max(100),
  description: z.string().optional(),
  relatedSkill: z.string().optional(),
  relatedCompetency: z.string().optional(),
  learningPathId: z.number().optional(),
  status: z.enum(['not_started', 'in_progress', 'completed']),
  priority: z.enum(['low', 'medium', 'high']),
  progress: z.number().min(0).max(100),
  startDate: z.string().optional(),
  targetDate: z.string().optional(),
});

type PlanFormValues = z.infer<typeof planFormSchema>;
type GoalFormValues = z.infer<typeof goalFormSchema>;

// Priority badge component for visual distinction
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

// Status badge component
function StatusBadge({ status }: { status: string }) {
  let variant: "default" | "secondary" | "outline" | "destructive" = "default";
  let icon = CheckCircle;
  
  switch(status) {
    case "completed":
      variant = "default";
      icon = CheckCircle;
      break;
    case "in_progress":
      variant = "secondary";
      icon = Target;
      break;
    case "not_started":
    case "draft":
      variant = "outline";
      icon = ListTodo;
      break;
  }
  
  const IconComponent = icon;
  return (
    <Badge variant={variant} className="capitalize flex items-center gap-1">
      <IconComponent className="h-3 w-3" />
      <span>{status.replace('_', ' ')}</span>
    </Badge>
  );
}

// Individual goal card component
function GoalCard({ 
  goal, 
  onEdit, 
  onDelete, 
  learningPaths,
  isDeleting = false
}: { 
  goal: DevelopmentGoal; 
  onEdit: () => void;
  onDelete: () => void;
  learningPaths: any[];
  isDeleting?: boolean;
}) {
  // Find the learning path title if a learningPathId exists
  const learningPath = goal.learningPathId 
    ? learningPaths.find(path => path.id === goal.learningPathId) 
    : null;
  
  return (
    <Card className="border-l-4" style={{ borderLeftColor: 
      goal.status === 'completed' ? 'var(--primary)' : 
      goal.priority === 'high' ? 'var(--destructive)' :
      goal.priority === 'medium' ? 'var(--primary)' : 
      'var(--secondary)'
    }}>
      <CardContent className="p-4">
        <div className="flex justify-between items-start gap-4">
          <div className="space-y-1 flex-1">
            <div className="flex items-center gap-2">
              <h3 className="font-medium">{goal.title}</h3>
            </div>
            
            {goal.description && (
              <p className="text-sm text-muted-foreground">
                {goal.description}
              </p>
            )}
            
            <div className="flex flex-wrap gap-2 mt-2">
              <StatusBadge status={goal.status} />
              <PriorityBadge priority={goal.priority} />
              
              {goal.relatedCompetency && (
                <Badge variant="outline" className="border-amber-300 bg-amber-50 text-amber-700">
                  {goal.relatedCompetency}
                </Badge>
              )}
              
              {goal.relatedSkill && (
                <Badge variant="outline" className="border-blue-300 bg-blue-50 text-blue-700">
                  {goal.relatedSkill}
                </Badge>
              )}
            </div>
            
            {goal.progress > 0 && (
              <div className="mt-3 space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Progress</span>
                  <span className="font-medium">{goal.progress}%</span>
                </div>
                <Progress value={goal.progress} className="h-2" />
              </div>
            )}
          </div>
          
          <div className="flex items-start gap-2">
            <Button variant="ghost" size="sm" onClick={onEdit}>
              <Settings className="h-4 w-4" />
            </Button>
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={onDelete} 
              disabled={isDeleting}
              className="text-destructive hover:text-destructive hover:bg-destructive/10"
            >
              {isDeleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <X className="h-4 w-4" />}
            </Button>
          </div>
        </div>
        
        {learningPath && (
          <div className="mt-3 flex items-center gap-2 text-xs">
            <BookOpen className="h-3 w-3 text-blue-500" />
            <span className="text-muted-foreground">
              Related Learning Path: <Link to={`/learning-paths/${goal.learningPathId}`} className="text-blue-500 hover:underline">{learningPath.title}</Link>
            </span>
          </div>
        )}
        
        {(goal.startDate || goal.targetDate) && (
          <div className="mt-3 flex items-center gap-4 text-xs text-muted-foreground">
            {goal.startDate && (
              <div className="flex items-center gap-1">
                <Calendar className="h-3 w-3" />
                <span>Started: {new Date(goal.startDate).toLocaleDateString()}</span>
              </div>
            )}
            
            {goal.targetDate && (
              <div className="flex items-center gap-1">
                <Target className="h-3 w-3" />
                <span>Target: {new Date(goal.targetDate).toLocaleDateString()}</span>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// Development plan section component
function DevelopmentPlanSection({ 
  plan, 
  onEdit,
  onAddGoal,
  onEditGoal,
  onDeleteGoal,
  learningPaths,
  isDeletingGoal
}: { 
  plan: DevelopmentPlan;
  onEdit: () => void;
  onAddGoal: () => void;
  onEditGoal: (goal: DevelopmentGoal) => void;
  onDeleteGoal: (goalId: number) => void;
  learningPaths: any[];
  isDeletingGoal: boolean;
}) {
  const [activeTab, setActiveTab] = useState("current");
  
  // Filter goals by status based on active tab
  const filteredGoals = plan.goals.filter(goal => {
    if (activeTab === "current") {
      return goal.status === "not_started" || goal.status === "in_progress";
    } else if (activeTab === "completed") {
      return goal.status === "completed";
    } else {
      return true;
    }
  });
  
  // Calculate overall progress
  const overallProgress = plan.goals.length > 0 
    ? Math.round(plan.goals.reduce((sum, goal) => sum + goal.progress, 0) / plan.goals.length) 
    : 0;
  
  return (
    <Card className="mb-6">
      <CardHeader className="pb-2">
        <div className="flex justify-between items-start">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Target className="h-5 w-5 text-primary" />
              {plan.title}
            </CardTitle>
            {plan.description && (
              <CardDescription className="mt-1">
                {plan.description}
              </CardDescription>
            )}
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge status={plan.status} />
            <Button variant="outline" size="sm" onClick={onEdit}>
              <Settings className="h-4 w-4 mr-2" />
              Edit Plan
            </Button>
            <Button size="sm" onClick={onAddGoal}>
              <Plus className="h-4 w-4 mr-2" />
              Add Goal
            </Button>
          </div>
        </div>
        
        {overallProgress > 0 && (
          <div className="mt-4 space-y-1">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Overall Progress</span>
              <span className="font-medium">{overallProgress}%</span>
            </div>
            <Progress value={overallProgress} className="h-2" />
          </div>
        )}
        
        <div className="flex items-center gap-4 text-sm text-muted-foreground mt-4">
          {plan.startDate && (
            <div className="flex items-center gap-1">
              <Calendar className="h-4 w-4" />
              <span>Started: {new Date(plan.startDate).toLocaleDateString()}</span>
            </div>
          )}
          
          {plan.targetCompletionDate && (
            <div className="flex items-center gap-1">
              <Target className="h-4 w-4" />
              <span>Target: {new Date(plan.targetCompletionDate).toLocaleDateString()}</span>
            </div>
          )}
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
                  onEdit={() => onEditGoal(goal)} 
                  onDelete={() => onDeleteGoal(goal.id)}
                  isDeleting={isDeletingGoal}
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
                  onEdit={() => onEditGoal(goal)} 
                  onDelete={() => onDeleteGoal(goal.id)}
                  isDeleting={isDeletingGoal}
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
                  onEdit={() => onEditGoal(goal)} 
                  onDelete={() => onDeleteGoal(goal.id)}
                  isDeleting={isDeletingGoal}
                  learningPaths={learningPaths || []}
                />
              ))
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}

// Recommendations component based on assessment insights
function SkillRecommendations({ 
  insights, 
  onCreateGoal 
}: { 
  insights: AssessmentInsights; 
  onCreateGoal: (competency: string) => void;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Lightbulb className="h-5 w-5 text-amber-500" />
          Development Recommendations
        </CardTitle>
        <CardDescription>
          Based on your assessment results and skill gaps
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Development Areas */}
        {insights.topDevelopmentAreas && insights.topDevelopmentAreas.length > 0 && (
          <div>
            <h3 className="text-sm font-semibold mb-2 flex items-center">
              <TrendingDown className="h-4 w-4 mr-2 text-destructive" />
              Focus Areas for Development
            </h3>
            <div className="space-y-2">
              {insights.topDevelopmentAreas.map((area, index) => (
                <div key={index} className="flex justify-between items-center p-2 bg-destructive/5 rounded-md">
                  <span className="text-sm">{area}</span>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={() => onCreateGoal(area)}
                    className="text-xs"
                  >
                    <Plus className="h-3 w-3 mr-1" />
                    Add Goal
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}
        
        {/* Blind Spots */}
        {insights.blindSpots && insights.blindSpots.length > 0 && (
          <div>
            <h3 className="text-sm font-semibold mb-2 flex items-center">
              <Eye className="h-4 w-4 mr-2 text-amber-500" />
              Blind Spots to Address
            </h3>
            <div className="space-y-2">
              {insights.blindSpots.map((area, index) => (
                <div key={index} className="flex justify-between items-center p-2 bg-amber-50 rounded-md">
                  <span className="text-sm">{area}</span>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={() => onCreateGoal(area)}
                    className="text-xs"
                  >
                    <Plus className="h-3 w-3 mr-1" />
                    Add Goal
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}
        
        {/* Recommended Actions */}
        {insights.recommendations && insights.recommendations.length > 0 && (
          <div>
            <h3 className="text-sm font-semibold mb-2 flex items-center">
              <Zap className="h-4 w-4 mr-2 text-primary" />
              Recommended Actions
            </h3>
            <div className="space-y-2">
              {insights.recommendations.map((rec, index) => (
                <div key={index} className="p-2 bg-primary/5 rounded-md">
                  <p className="text-sm">{rec}</p>
                </div>
              ))}
            </div>
          </div>
        )}
        
        {/* Show if no recommendations available */}
        {!insights.hasAssessmentReports && (
          <div className="text-center py-4">
            <GraduationCap className="h-8 w-8 text-muted-foreground/50 mx-auto mb-2" />
            <p className="text-muted-foreground">Complete a 360° assessment to receive personalized development recommendations.</p>
            <Button variant="outline" className="mt-4" asChild>
              <Link to="/assessments">Take an Assessment</Link>
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function DevelopmentPlanPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // State for dialogs
  const [isPlanDialogOpen, setIsPlanDialogOpen] = useState(false);
  const [isGoalDialogOpen, setIsGoalDialogOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<DevelopmentPlan | null>(null);
  const [selectedGoal, setSelectedGoal] = useState<DevelopmentGoal | null>(null);
  
  // Fetch user's development plans
  const { data: developmentPlans, isLoading: isLoadingPlans } = useQuery<DevelopmentPlan[]>({
    queryKey: ["/api/development-plans"],
  });
  
  // Fetch user's assessment insights for recommendations
  const { data: assessmentInsights, isLoading: isLoadingInsights } = useQuery<AssessmentInsights>({
    queryKey: [`/api/enhanced-profile/${user?.id}`],
    enabled: !!user?.id
  });
  
  // Fetch learning paths for goal selection
  const { data: learningPaths } = useQuery<any[]>({
    queryKey: ["/api/learning-paths"],
  });
  
  // Forms for plan and goal
  const planForm = useForm<PlanFormValues>({
    resolver: zodResolver(planFormSchema),
    defaultValues: {
      title: "",
      description: "",
      status: "draft",
    },
  });
  
  const goalForm = useForm<GoalFormValues>({
    resolver: zodResolver(goalFormSchema),
    defaultValues: {
      title: "",
      description: "",
      status: "not_started",
      priority: "medium",
      progress: 0,
    },
  });
  
  // Mutations for CRUD operations
  const createPlanMutation = useMutation({
    mutationFn: async (data: PlanFormValues) => {
      const response = await fetch("/api/development-plans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to create development plan");
      }
      
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Development plan created successfully",
      });
      setIsPlanDialogOpen(false);
      queryClient.invalidateQueries({ queryKey: ["/api/development-plans"] });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create development plan",
        variant: "destructive",
      });
    },
  });
  
  const updatePlanMutation = useMutation({
    mutationFn: async (data: PlanFormValues & { id: number }) => {
      const { id, ...planData } = data;
      const response = await fetch(`/api/development-plans/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(planData),
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to update development plan");
      }
      
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Development plan updated successfully",
      });
      setIsPlanDialogOpen(false);
      queryClient.invalidateQueries({ queryKey: ["/api/development-plans"] });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update development plan",
        variant: "destructive",
      });
    },
  });
  
  const createGoalMutation = useMutation({
    mutationFn: async (data: GoalFormValues & { planId: number }) => {
      const response = await fetch("/api/development-goals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to create development goal");
      }
      
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Development goal created successfully",
      });
      setIsGoalDialogOpen(false);
      queryClient.invalidateQueries({ queryKey: ["/api/development-plans"] });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create development goal",
        variant: "destructive",
      });
    },
  });
  
  const updateGoalMutation = useMutation({
    mutationFn: async (data: GoalFormValues & { id: number, planId: number }) => {
      const { id, ...goalData } = data;
      const response = await fetch(`/api/development-goals/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(goalData),
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to update development goal");
      }
      
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Development goal updated successfully",
      });
      setIsGoalDialogOpen(false);
      queryClient.invalidateQueries({ queryKey: ["/api/development-plans"] });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update development goal",
        variant: "destructive",
      });
    },
  });
  
  const deleteGoalMutation = useMutation({
    mutationFn: async (goalId: number) => {
      const response = await fetch(`/api/development-goals/${goalId}`, {
        method: "DELETE",
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to delete development goal");
      }
      
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Development goal deleted successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/development-plans"] });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete development goal",
        variant: "destructive",
      });
    },
  });
  
  // Handler for creating a new plan
  const handleCreatePlan = () => {
    setSelectedPlan(null);
    planForm.reset({
      title: "",
      description: "",
      status: "draft",
      startDate: new Date().toISOString().slice(0, 10),
    });
    setIsPlanDialogOpen(true);
  };
  
  // Handler for editing an existing plan
  const handleEditPlan = (plan: DevelopmentPlan) => {
    setSelectedPlan(plan);
    planForm.reset({
      title: plan.title,
      description: plan.description || "",
      status: plan.status,
      startDate: plan.startDate ? new Date(plan.startDate).toISOString().slice(0, 10) : undefined,
      targetCompletionDate: plan.targetCompletionDate ? new Date(plan.targetCompletionDate).toISOString().slice(0, 10) : undefined,
    });
    setIsPlanDialogOpen(true);
  };
  
  // Handler for creating a new goal in a specific plan
  const handleCreateGoal = (planId: number, competency?: string) => {
    setSelectedGoal(null);
    goalForm.reset({
      title: competency ? `Improve ${competency}` : "",
      description: "",
      relatedCompetency: competency || undefined,
      status: "not_started",
      priority: "medium",
      progress: 0,
      startDate: new Date().toISOString().slice(0, 10),
    });
    setSelectedPlan(developmentPlans?.find(p => p.id === planId) || null);
    setIsGoalDialogOpen(true);
  };
  
  // Handler for editing an existing goal
  const handleEditGoal = (goal: DevelopmentGoal) => {
    setSelectedGoal(goal);
    goalForm.reset({
      title: goal.title,
      description: goal.description || "",
      relatedSkill: goal.relatedSkill || undefined,
      relatedCompetency: goal.relatedCompetency || undefined,
      learningPathId: goal.learningPathId,
      status: goal.status,
      priority: goal.priority,
      progress: goal.progress,
      startDate: goal.startDate ? new Date(goal.startDate).toISOString().slice(0, 10) : undefined,
      targetDate: goal.targetDate ? new Date(goal.targetDate).toISOString().slice(0, 10) : undefined,
    });
    setSelectedPlan(developmentPlans?.find(p => p.id === goal.planId) || null);
    setIsGoalDialogOpen(true);
  };
  
  // Handler for plan form submission
  const handlePlanSubmit = planForm.handleSubmit((data) => {
    if (selectedPlan) {
      updatePlanMutation.mutate({ id: selectedPlan.id, ...data });
    } else {
      createPlanMutation.mutate(data);
    }
  });
  
  // Handler for goal form submission
  const handleGoalSubmit = goalForm.handleSubmit((data) => {
    if (!selectedPlan) return;
    
    if (selectedGoal) {
      updateGoalMutation.mutate({ id: selectedGoal.id, planId: selectedPlan.id, ...data });
    } else {
      createGoalMutation.mutate({ planId: selectedPlan.id, ...data });
    }
  });
  
  // Loading state
  if (isLoadingPlans) {
    return (
      <DashboardLayout>
        <div className="flex h-96 items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </DashboardLayout>
    );
  }
  
  // Get the active plan or first plan
  const activePlans = developmentPlans?.filter(plan => plan.status === "in_progress") || [];
  const draftPlans = developmentPlans?.filter(plan => plan.status === "draft") || [];
  const completedPlans = developmentPlans?.filter(plan => plan.status === "completed") || [];
  
  return (
    <DashboardLayout>
      <div className="container mx-auto py-6 space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold">My Development Plan</h1>
            <p className="text-muted-foreground mt-1">
              Track your professional development goals and progress
            </p>
          </div>
          <Button onClick={handleCreatePlan}>
            <Plus className="h-4 w-4 mr-2" />
            Create New Plan
          </Button>
        </div>
        
        <div className="grid gap-6 md:grid-cols-3">
          {/* Main content - Plans and Goals */}
          <div className="md:col-span-2 space-y-6">
            {/* Active plans first */}
            {activePlans.length > 0 ? (
              <div className="space-y-6">
                {activePlans.map(plan => (
                  <DevelopmentPlanSection 
                    key={plan.id}
                    plan={plan}
                    onEdit={() => handleEditPlan(plan)}
                    onAddGoal={() => handleCreateGoal(plan.id)}
                    onEditGoal={handleEditGoal}
                    onDeleteGoal={(goalId) => deleteGoalMutation.mutate(goalId)}
                    learningPaths={learningPaths || []}
                    isDeletingGoal={deleteGoalMutation.isPending}
                  />
                ))}
              </div>
            ) : (
              <Card>
                <CardContent className="p-8 text-center">
                  <Target className="h-12 w-12 text-primary/30 mx-auto mb-4" />
                  <h3 className="text-xl font-medium mb-2">No Active Development Plan</h3>
                  <p className="text-muted-foreground mb-6">
                    Create a development plan to track your professional growth goals and align them with assessment insights.
                  </p>
                  <Button onClick={handleCreatePlan}>
                    <Plus className="h-4 w-4 mr-2" />
                    Create Development Plan
                  </Button>
                </CardContent>
              </Card>
            )}
            
            {/* Draft plans */}
            {draftPlans.length > 0 && (
              <div className="space-y-4">
                <h2 className="text-xl font-semibold flex items-center gap-2">
                  <ListTodo className="h-5 w-5 text-muted-foreground" />
                  Draft Plans
                </h2>
                {draftPlans.map(plan => (
                  <DevelopmentPlanSection 
                    key={plan.id}
                    plan={plan}
                    onEdit={() => handleEditPlan(plan)}
                    onAddGoal={() => handleCreateGoal(plan.id)}
                    onEditGoal={handleEditGoal}
                    onDeleteGoal={(goalId) => deleteGoalMutation.mutate(goalId)}
                    learningPaths={learningPaths || []}
                    isDeletingGoal={deleteGoalMutation.isPending}
                  />
                ))}
              </div>
            )}
            
            {/* Completed plans */}
            {completedPlans.length > 0 && (
              <div className="space-y-4">
                <h2 className="text-xl font-semibold flex items-center gap-2">
                  <CheckCircle className="h-5 w-5 text-green-500" />
                  Completed Plans
                </h2>
                {completedPlans.map(plan => (
                  <DevelopmentPlanSection 
                    key={plan.id}
                    plan={plan}
                    onEdit={() => handleEditPlan(plan)}
                    onAddGoal={() => handleCreateGoal(plan.id)}
                    onEditGoal={handleEditGoal}
                    onDeleteGoal={(goalId) => deleteGoalMutation.mutate(goalId)}
                    learningPaths={learningPaths || []}
                    isDeletingGoal={deleteGoalMutation.isPending}
                  />
                ))}
              </div>
            )}
          </div>
          
          {/* Sidebar - Recommendations and Links */}
          <div className="space-y-6">
            {/* Skills Recommendations based on assessment insights */}
            <SkillRecommendations 
              insights={assessmentInsights || {}}
              onCreateGoal={(competency) => {
                if (activePlans.length > 0) {
                  handleCreateGoal(activePlans[0].id, competency);
                } else if (draftPlans.length > 0) {
                  handleCreateGoal(draftPlans[0].id, competency);
                } else {
                  // If no plans exist, prompt to create one first
                  toast({
                    title: "Create a plan first",
                    description: "Please create a development plan first to add this goal",
                    variant: "default",
                  });
                  handleCreatePlan();
                }
              }}
            />
            
            {/* Quick links to learning resources */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BookOpen className="h-5 w-5 text-blue-500" />
                  Learning Resources
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button variant="outline" className="w-full justify-start" asChild>
                  <Link to="/learning-paths">
                    <RouteIcon className="h-4 w-4 mr-2 text-primary" />
                    Learning Paths
                  </Link>
                </Button>
                <Button variant="outline" className="w-full justify-start" asChild>
                  <Link to="/courses">
                    <GraduationCap className="h-4 w-4 mr-2 text-green-500" />
                    Available Courses
                  </Link>
                </Button>
                <Button variant="outline" className="w-full justify-start" asChild>
                  <Link to="/assessments">
                    <FileText className="h-4 w-4 mr-2 text-amber-500" />
                    Take an Assessment
                  </Link>
                </Button>
                <Button variant="outline" className="w-full justify-start" asChild>
                  <Link to="/coaching">
                    <Headphones className="h-4 w-4 mr-2 text-purple-500" />
                    Book a Coaching Session
                  </Link>
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
      
      {/* Dialog for creating/editing a plan */}
      <Dialog open={isPlanDialogOpen} onOpenChange={setIsPlanDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>
              {selectedPlan ? "Edit Development Plan" : "Create Development Plan"}
            </DialogTitle>
            <DialogDescription>
              {selectedPlan 
                ? "Update the details of your development plan."
                : "Create a new development plan to track your professional growth."}
            </DialogDescription>
          </DialogHeader>
          
          <form onSubmit={handlePlanSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="title">Title</Label>
              <Input 
                id="title" 
                placeholder="Enter plan title" 
                {...planForm.register("title")} 
              />
              {planForm.formState.errors.title && (
                <p className="text-destructive text-sm">{planForm.formState.errors.title.message}</p>
              )}
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="description">Description (Optional)</Label>
              <Textarea 
                id="description" 
                placeholder="Describe the purpose and goals of this plan" 
                {...planForm.register("description")} 
                rows={3}
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="startDate">Start Date</Label>
                <Input 
                  id="startDate" 
                  type="date" 
                  {...planForm.register("startDate")} 
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="targetCompletionDate">Target Completion Date</Label>
                <Input 
                  id="targetCompletionDate" 
                  type="date" 
                  {...planForm.register("targetCompletionDate")} 
                />
              </div>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="status">Status</Label>
              <Select 
                onValueChange={(value) => planForm.setValue("status", value as any)} 
                defaultValue={planForm.getValues("status")}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="in_progress">In Progress</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <DialogFooter className="mt-6">
              <Button type="button" variant="outline" onClick={() => setIsPlanDialogOpen(false)}>
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={planForm.formState.isSubmitting || createPlanMutation.isPending || updatePlanMutation.isPending}
              >
                {(planForm.formState.isSubmitting || createPlanMutation.isPending || updatePlanMutation.isPending) && (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                )}
                {selectedPlan ? "Update Plan" : "Create Plan"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      
      {/* Dialog for creating/editing a goal */}
      <Dialog open={isGoalDialogOpen} onOpenChange={setIsGoalDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>
              {selectedGoal ? "Edit Development Goal" : "Add Development Goal"}
            </DialogTitle>
            <DialogDescription>
              {selectedGoal 
                ? "Update the details of your development goal."
                : `Add a new goal to your ${selectedPlan?.title || "development plan"}.`}
            </DialogDescription>
          </DialogHeader>
          
          <form onSubmit={handleGoalSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="title">Goal Title</Label>
              <Input 
                id="title" 
                placeholder="Enter goal title" 
                {...goalForm.register("title")} 
              />
              {goalForm.formState.errors.title && (
                <p className="text-destructive text-sm">{goalForm.formState.errors.title.message}</p>
              )}
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="description">Description (Optional)</Label>
              <Textarea 
                id="description" 
                placeholder="Describe what you want to achieve with this goal" 
                {...goalForm.register("description")} 
                rows={2}
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="relatedCompetency">Related Competency (Optional)</Label>
                <Input 
                  id="relatedCompetency" 
                  placeholder="e.g., Leadership" 
                  {...goalForm.register("relatedCompetency")} 
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="relatedSkill">Related Skill (Optional)</Label>
                <Input 
                  id="relatedSkill" 
                  placeholder="e.g., Public Speaking" 
                  {...goalForm.register("relatedSkill")} 
                />
              </div>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="learningPathId">Related Learning Path (Optional)</Label>
              <Select 
                onValueChange={(value) => goalForm.setValue("learningPathId", parseInt(value))}
                value={goalForm.getValues("learningPathId")?.toString() || ""}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a learning path" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">None</SelectItem>
                  {learningPaths?.map(path => (
                    <SelectItem key={path.id} value={path.id.toString()}>
                      {path.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="priority">Priority</Label>
                <Select 
                  onValueChange={(value) => goalForm.setValue("priority", value as any)} 
                  defaultValue={goalForm.getValues("priority")}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select priority" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="status">Status</Label>
                <Select 
                  onValueChange={(value) => goalForm.setValue("status", value as any)} 
                  defaultValue={goalForm.getValues("status")}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="not_started">Not Started</SelectItem>
                    <SelectItem value="in_progress">In Progress</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            <div className="space-y-2">
              <div className="flex justify-between">
                <Label htmlFor="progress">Progress ({goalForm.getValues("progress")}%)</Label>
              </div>
              <Input 
                id="progress" 
                type="range" 
                min="0" 
                max="100" 
                step="5"
                {...goalForm.register("progress", { valueAsNumber: true })} 
                onChange={(e) => {
                  const value = parseInt(e.target.value);
                  goalForm.setValue("progress", value);
                }}
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="startDate">Start Date</Label>
                <Input 
                  id="startDate" 
                  type="date" 
                  {...goalForm.register("startDate")} 
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="targetDate">Target Completion Date</Label>
                <Input 
                  id="targetDate" 
                  type="date" 
                  {...goalForm.register("targetDate")} 
                />
              </div>
            </div>
            
            <DialogFooter className="mt-6">
              <Button type="button" variant="outline" onClick={() => setIsGoalDialogOpen(false)}>
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={goalForm.formState.isSubmitting || createGoalMutation.isPending || updateGoalMutation.isPending}
              >
                {(goalForm.formState.isSubmitting || createGoalMutation.isPending || updateGoalMutation.isPending) && (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                )}
                {selectedGoal ? "Update Goal" : "Add Goal"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}