import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Edit,
  ExternalLink,
  Eye,
  Plus,
  Trash2,
  Target,
  TrendingUp,
  Star,
  Award,
} from "lucide-react";
import { format } from "date-fns";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { Spinner } from "@/components/ui/spinner";
import CreatePlanDialog from "@/components/development-plans/create-plan-dialog";
import CreateGoalDialog from "@/components/development-plans/create-goal-dialog";
import EditPlanDialog from "@/components/development-plans/edit-plan-dialog";
import EditGoalDialog from "@/components/development-plans/edit-goal-dialog";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { SessionNote } from "@shared/schema";
import { getInitials } from "@/lib/utils";
import { Link, useNavigate } from "react-router-dom";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Progress } from "@/components/ui/progress";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
// Type definitions based on shared schema
interface DevelopmentPlan {
  id: number;
  title: string;
  description: string | null;
  status: "draft" | "in_progress" | "completed";
  userId: number;
  startDate: string | null;
  targetCompletionDate: string | null;
  learningPathIds: number[] | null;
  focusAreas: string[] | null;
  duration: number | null;
  createdAt: string | null;
  updatedAt: string | null;
  goals: DevelopmentGoal[];
}
interface SessionWithAuthor extends SessionNote {
  author: {
    id: number;
    displayName: string;
    profileImage: string | null;
  };
}
interface DevelopmentGoal {
  id: number;
  title: string;
  description: string | null;
  planId: number;
  competencyId: number | null;
  skillId: number | null;
  progress: number | null;
  status: "not_started" | "in_progress" | "completed";
  priority: "low" | "medium" | "high";
  startDate: string | null;
  targetCompletionDate: string | null;
  completedDate: string | null;
  learningPathId: number | null;
  createdAt: string | null;
  updatedAt: string | null;
  sessionNotes: SessionWithAuthor[];
}
// Status badge color mapping with gradients
export const getStatusColor = (status: string) => {
  switch (status) {
    case "draft":
      return "bg-gradient-to-r from-slate-500 to-slate-600";
    case "in_progress":
      return "bg-gradient-to-r from-blue-500 to-indigo-600";
    case "completed":
      return "bg-gradient-to-r from-green-500 to-emerald-600";
    case "not_started":
      return "bg-gradient-to-r from-slate-400 to-slate-500";
    default:
      return "bg-gradient-to-r from-slate-400 to-slate-500";
  }
};

// Priority badge color mapping with gradients
export const getPriorityColor = (priority: string) => {
  switch (priority) {
    case "low":
      return "bg-gradient-to-r from-slate-500 to-slate-600";
    case "medium":
      return "bg-gradient-to-r from-amber-500 to-orange-600";
    case "high":
      return "bg-gradient-to-r from-red-500 to-rose-600";
    default:
      return "bg-gradient-to-r from-slate-400 to-slate-500";
  }
};
export default function DevelopmentPlanPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isCreatePlanOpen, setIsCreatePlanOpen] = useState(false);
  const [isCreateGoalOpen, setIsCreateGoalOpen] = useState(false);
  const [isEditPlanOpen, setIsEditPlanOpen] = useState(false);
  const [isEditGoalOpen, setIsEditGoalOpen] = useState(false);
  const [isDeletePlanOpen, setIsDeletePlanOpen] = useState(false);
  const [isDeleteGoalOpen, setIsDeleteGoalOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<DevelopmentPlan | null>(
    null,
  );
  const [selectedGoal, setSelectedGoal] = useState<DevelopmentGoal | null>(
    null,
  );
  const [activeTab, setActiveTab] = useState("all");

  // Fetch development plans
  const {
    data: plans,
    isLoading,
    isError,
    error,
  } = useQuery<DevelopmentPlan[]>({
    queryKey: ["/api/development-plans"],
    retry: 1,
  });

  console.log("Fetched development plans:", plans);

  // Create a new plan
  const createPlanMutation = useMutation({
    mutationFn: (planData: any) => {
      console.log("Submitting plan data:", planData);

      return apiRequest("/api/development-plans", {
        method: "POST",
        body: JSON.stringify(planData),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/development-plans"] });
      setIsCreatePlanOpen(false);
      toast({
        title: "Success",
        description: "Development plan created successfully",
      });
    },
    onError: (err: any) => {
      console.error("Plan creation error:", err);
      toast({
        title: "Error",
        description: err.message || "Failed to create development plan",
        variant: "destructive",
      });
    },
  });

  // Update a plan
  const updatePlanMutation = useMutation({
    mutationFn: (updatedPlan: any) => {
      const { id, ...planData } = updatedPlan;

      console.log("Updating plan data:", planData);

      return apiRequest(`/api/development-plans/${id}`, {
        method: "PATCH",
        body: JSON.stringify(planData),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/development-plans"] });
      setIsEditPlanOpen(false);
      toast({
        title: "Success",
        description: "Development plan updated successfully",
      });
    },
    onError: (err: any) => {
      console.error("Plan update error:", err);
      toast({
        title: "Error",
        description: err.message || "Failed to update development plan",
        variant: "destructive",
      });
    },
  });

  // Delete a plan
  const deletePlanMutation = useMutation({
    mutationFn: async (planId: number) => {
      console.log(`[DELETE] Attempting to delete plan ${planId}`);

      try {
        // First try the minimal endpoint for more robust error handling
        const response = await apiRequest(
          `/api/minimal-development-plans/${planId}`,
          {
            method: "DELETE",
            headers: {
              // Explicitly request no caching
              "Cache-Control": "no-cache, no-store, must-revalidate",
              Pragma: "no-cache",
            },
          },
        );
        console.log(`[DELETE] Minimal endpoint response:`, response);
        return response;
      } catch (error) {
        console.error(
          `[DELETE] Minimal endpoint failed, trying standard endpoint:`,
          error,
        );
        // Fall back to the standard endpoint
        return apiRequest(`/api/development-plans/${planId}`, {
          method: "DELETE",
          headers: {
            // Explicitly request no caching
            "Cache-Control": "no-cache, no-store, must-revalidate",
            Pragma: "no-cache",
          },
        });
      }
    },
    onSuccess: (data) => {
      console.log(`[DELETE] Delete operation successful:`, data);

      // Aggressively clear any cached data to force refetching
      queryClient.removeQueries({ queryKey: ["/api/development-plans"] });
      queryClient.removeQueries({
        queryKey: ["/api/minimal-development-plans"],
      });

      // Force both endpoints to be refetched
      setTimeout(() => {
        // Using a small timeout to ensure the cache is fully cleared before refetching
        queryClient.refetchQueries({ queryKey: ["/api/development-plans"] });
        queryClient.refetchQueries({
          queryKey: ["/api/minimal-development-plans"],
        });
      }, 100);

      // Clear the UI state
      setIsDeletePlanOpen(false);
      setSelectedPlan(null);

      // Notify the user
      toast({
        title: "Success",
        description: "Development plan deleted successfully",
      });

      // Update the filtered plans in our local state to ensure UI is consistent
      if (plans && selectedPlan) {
        const updatedPlans = plans.filter((p) => p.id !== selectedPlan.id);
        queryClient.setQueryData(["/api/development-plans"], updatedPlans);
      }
    },
    onError: (err: any) => {
      console.error(`[DELETE] Error deleting plan:`, err);
      toast({
        title: "Error",
        description: err.message || "Failed to delete development plan",
        variant: "destructive",
      });
    },
  });

  // Create a new goal
  const createGoalMutation = useMutation({
    mutationFn: (goalData: any) => {
      console.log("Submitting goal data:", goalData);

      // First try to use the minimal-development-plans endpoint for improved error handling
      return apiRequest(
        `/api/minimal-development-plans/${goalData.planId}/goals`,
        {
          method: "POST",
          body: JSON.stringify(goalData),
        },
      ).catch((err) => {
        console.error(
          "Error with minimal endpoint, trying standard endpoint:",
          err,
        );
        // Fall back to the standard endpoint if the minimal one fails
        return apiRequest(`/api/development-plans/${goalData.planId}/goals`, {
          method: "POST",
          body: JSON.stringify(goalData),
        });
      });
    },
    onSuccess: (data) => {
      console.log("Goal created successfully:", data);

      // Force refetch both the minimal and standard endpoints to ensure the UI updates
      queryClient.invalidateQueries({ queryKey: ["/api/development-plans"] });
      // Also invalidate any plan-specific queries to refresh goals for the current plan
      queryClient.invalidateQueries({
        queryKey: [`/api/development-plans/${selectedPlan?.id}`],
      });
      // Also invalidate the specific goals endpoint for this plan
      queryClient.invalidateQueries({
        queryKey: [`/api/development-plans/${selectedPlan?.id}/goals`],
      });
      // Also invalidate the minimal endpoint
      queryClient.invalidateQueries({
        queryKey: [`/api/minimal-development-plans/${selectedPlan?.id}/goals`],
      });

      setIsCreateGoalOpen(false);
      toast({
        title: "Success",
        description: "Goal created successfully",
      });
    },
    onError: (err: any) => {
      console.error("Goal creation error:", err);
      toast({
        title: "Error",
        description: err.message || "Failed to create goal",
        variant: "destructive",
      });
    },
  });

  // Update a goal
  const updateGoalMutation = useMutation({
    mutationFn: (updatedGoal: any) => {
      const { id, ...goalData } = updatedGoal;

      console.log("Updating goal data:", goalData);

      return apiRequest(`/api/development-plans/goals/${id}`, {
        method: "PATCH",
        body: JSON.stringify(goalData),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/development-plans"] });
      setIsEditGoalOpen(false);
      toast({
        title: "Success",
        description: "Goal updated successfully",
      });
    },
    onError: (err: any) => {
      console.error("Goal update error:", err);
      toast({
        title: "Error",
        description: err.message || "Failed to update goal",
        variant: "destructive",
      });
    },
  });

  // Delete a goal
  const deleteGoalMutation = useMutation({
    mutationFn: async (goalId: number) => {
      console.log(`[DELETE GOAL] Attempting to delete goal ${goalId}`);

      try {
        // First try the minimal endpoint for more robust error handling
        const response = await apiRequest(
          `/api/minimal-development-plans/goals/${goalId}`,
          {
            method: "DELETE",
            headers: {
              // Explicitly request no caching
              "Cache-Control": "no-cache, no-store, must-revalidate",
              Pragma: "no-cache",
            },
          },
        );
        console.log(`[DELETE GOAL] Minimal endpoint response:`, response);
        return response;
      } catch (error) {
        console.error(
          `[DELETE GOAL] Minimal endpoint failed, trying standard endpoint:`,
          error,
        );
        // Fall back to the standard endpoint
        return apiRequest(`/api/development-plans/goals/${goalId}`, {
          method: "DELETE",
          headers: {
            // Explicitly request no caching
            "Cache-Control": "no-cache, no-store, must-revalidate",
            Pragma: "no-cache",
          },
        });
      }
    },
    onSuccess: (data) => {
      console.log(`[DELETE GOAL] Delete operation successful:`, data);

      // Get the plan ID - either from the response or from our selected goal
      const planId = data?.planId || selectedGoal?.planId || null;

      // Aggressively clear any cached data to force refetching
      queryClient.removeQueries({ queryKey: ["/api/development-plans"] });

      // Clear any plan-specific queries as well
      if (planId) {
        queryClient.removeQueries({
          queryKey: [`/api/development-plans/${planId}`],
        });
        queryClient.removeQueries({
          queryKey: [`/api/minimal-development-plans/${planId}/goals`],
        });
      }

      // Force endpoints to be refetched with a small delay to ensure cache is cleared
      setTimeout(() => {
        queryClient.refetchQueries({ queryKey: ["/api/development-plans"] });

        if (planId) {
          queryClient.refetchQueries({
            queryKey: [`/api/development-plans/${planId}`],
          });
          queryClient.refetchQueries({
            queryKey: [`/api/minimal-development-plans/${planId}/goals`],
          });
        }
      }, 100);

      // Update local state for immediate UI feedback
      if (plans && selectedGoal) {
        const updatedPlans = plans.map((plan) => {
          if (plan.id === selectedGoal.planId) {
            return {
              ...plan,
              goals: plan.goals.filter((goal) => goal.id !== selectedGoal.id),
            };
          }
          return plan;
        });
        queryClient.setQueryData(["/api/development-plans"], updatedPlans);
      }

      // Clear the UI state
      setIsDeleteGoalOpen(false);
      setSelectedGoal(null);

      // Notify the user
      toast({
        title: "Success",
        description: "Goal deleted successfully",
      });
    },
    onError: (err: any) => {
      console.error(`[DELETE GOAL] Error deleting goal:`, err);
      toast({
        title: "Error",
        description: err.message || "Failed to delete goal",
        variant: "destructive",
      });
    },
  });

  // Filter plans based on active tab
  const filteredPlans = plans?.filter((plan) => {
    if (activeTab === "all") return true;
    return plan.status === activeTab;
  });

  // Helper function to ensure we properly handle form data from dialog components
  // The form components use Date objects, but our API expects string | null
  function formatPlanDates(plan: any) {
    return {
      ...plan,
      startDate:
        plan.startDate instanceof Date
          ? plan.startDate.toISOString()
          : plan.startDate,
      targetCompletionDate:
        plan.targetCompletionDate instanceof Date
          ? plan.targetCompletionDate.toISOString()
          : plan.targetCompletionDate,
    };
  }

  function formatGoalDates(goal: any) {
    return {
      ...goal,
      startDate:
        goal.startDate instanceof Date
          ? goal.startDate.toISOString()
          : goal.startDate,
      targetCompletionDate:
        goal.targetCompletionDate instanceof Date
          ? goal.targetCompletionDate.toISOString()
          : goal.targetCompletionDate,
      completedDate:
        goal.completedDate instanceof Date
          ? goal.completedDate.toISOString()
          : goal.completedDate,
    };
  }

  function handleCreatePlan(plan: any) {
    createPlanMutation.mutate(formatPlanDates(plan));
  }

  function handleUpdatePlan(plan: any) {
    updatePlanMutation.mutate(formatPlanDates(plan));
  }

  function handleDeletePlan() {
    if (selectedPlan) {
      deletePlanMutation.mutate(selectedPlan.id);
    }
  }

  function handleCreateGoal(goal: any) {
    createGoalMutation.mutate(formatGoalDates(goal));
  }

  function handleUpdateGoal(goal: any) {
    updateGoalMutation.mutate(formatGoalDates(goal));
  }

  function handleDeleteGoal() {
    if (selectedGoal) {
      deleteGoalMutation.mutate(selectedGoal.id);
    }
  }

  return (
    <ModernDashboardLayout>
      <div className="p-6">
        {" "}
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold">My Development Plans</h1>
          <Button onClick={() => setIsCreatePlanOpen(true)}>
            <Plus className="mr-2 h-4 w-4" /> Create New Plan
          </Button>
        </div>
        {isLoading ? (
          <div className="flex justify-center items-center h-64">
            <Spinner size="lg" />
          </div>
        ) : isError ? (
          <Alert variant="destructive" className="mb-6">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>
              {(error as any)?.message ||
                "Failed to load development plans. Please try again."}
            </AlertDescription>
          </Alert>
        ) : (
          <>
            {!plans || plans.length === 0 ? (
              <Alert className="mb-6">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>No development plans found</AlertTitle>
                <AlertDescription>
                  You don't have any development plans yet. Create one to get
                  started with your professional development journey.
                </AlertDescription>
              </Alert>
            ) : (
              <Tabs
                defaultValue="all"
                className="mb-6"
                onValueChange={setActiveTab}
              >
                <TabsList>
                  <TabsTrigger value="all">All Plans</TabsTrigger>
                  <TabsTrigger value="draft">Draft</TabsTrigger>
                  <TabsTrigger value="in_progress">In Progress</TabsTrigger>
                  <TabsTrigger value="completed">Completed</TabsTrigger>
                </TabsList>
                <TabsContent value={activeTab} className="mt-4">
                  <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-8">
                    {filteredPlans?.map((plan) => {
                      const completedGoals = plan.goals.filter(g => g.status === 'completed').length;
                      const totalGoals = plan.goals.length;
                      const progressPercentage = totalGoals > 0 ? Math.round((completedGoals / totalGoals) * 100) : 0;
                      
                      return (
                      <Card
                        key={plan.id}
                        className="group relative overflow-hidden flex-col flex h-full bg-gradient-to-br from-white via-white to-slate-50/30 border-0 shadow-md hover:shadow-xl transition-all duration-300 hover:-translate-y-1"
                      >
                        {/* Gradient border */}
                        <div className={`absolute inset-0 bg-gradient-to-r ${
                          plan.status === 'completed' ? 'from-green-400 via-emerald-500 to-teal-500' :
                          plan.status === 'in_progress' ? 'from-blue-400 via-indigo-500 to-purple-500' :
                          'from-slate-400 via-gray-500 to-slate-500'
                        } p-[2px] rounded-xl`}>
                          <div className="bg-white h-full w-full rounded-[10px]" />
                        </div>
                        <div className="relative z-10 flex flex-col h-full">
                        <CardHeader className="bg-gradient-to-r from-slate-50/80 to-white/40 backdrop-blur-sm border-b border-slate-100/50">
                          <div className="flex justify-between items-start">
                            <div>
                              <CardTitle>{plan.title}</CardTitle>
                              <CardDescription>
                                {plan.description}
                              </CardDescription>
                            </div>
                            <div className="flex space-x-2">
                              <Badge className={`${getStatusColor(plan.status)} text-white font-medium px-3 py-1 rounded-full flex items-center gap-1.5 shadow-sm`}>
                                {plan.status === 'completed' && <Award className="w-3.5 h-3.5" />}
                                {plan.status === 'in_progress' && <TrendingUp className="w-3.5 h-3.5" />}
                                {plan.status === 'draft' && <Star className="w-3.5 h-3.5" />}
                                {plan.status === "in_progress"
                                  ? "In Progress"
                                  : plan.status.charAt(0).toUpperCase() +
                                    plan.status.slice(1)}
                              </Badge>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => {
                                  setSelectedPlan(plan);
                                  setIsEditPlanOpen(true);
                                }}
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => {
                                  setSelectedPlan(plan);
                                  setIsDeletePlanOpen(true);
                                }}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                          <div className="flex gap-4 mt-2 text-sm text-muted-foreground">
                            {plan.startDate && (
                              <div className="flex items-center">
                                <Calendar className="mr-1 h-4 w-4" />
                                Start:{" "}
                                {format(
                                  new Date(plan.startDate),
                                  "MMM d, yyyy",
                                )}
                              </div>
                            )}
                            {plan.targetCompletionDate && (
                              <div className="flex items-center">
                                <Clock className="mr-1 h-4 w-4" />
                                Target:{" "}
                                {format(
                                  new Date(plan.targetCompletionDate),
                                  "MMM d, yyyy",
                                )}
                              </div>
                            )}
                          </div>
                        </CardHeader>
                        <CardContent className="pt-6 pb-6 flex-1">
                          {/* Progress Summary */}
                          <div className="mb-6">
                            <div className="flex items-center justify-between mb-3">
                              <h3 className="text-lg font-semibold text-slate-800">
                                Goals ({plan.goals.length})
                              </h3>
                              <div className="text-sm text-slate-600 font-medium">
                                {progressPercentage}% Complete
                              </div>
                            </div>
                            <div className="w-full bg-slate-100 rounded-full h-3 shadow-inner">
                              <div 
                                className={`h-3 rounded-full transition-all duration-500 ${
                                  plan.status === 'completed' ? 'bg-gradient-to-r from-green-400 to-emerald-500' :
                                  plan.status === 'in_progress' ? 'bg-gradient-to-r from-blue-400 to-indigo-500' :
                                  'bg-gradient-to-r from-slate-300 to-slate-400'
                                } shadow-sm`}
                                style={{ width: `${progressPercentage}%` }}
                              />
                            </div>
                            <div className="flex items-center gap-4 mt-3 text-sm text-slate-600">
                              <span className="flex items-center gap-1">
                                <Target className="w-4 h-4" />
                                {completedGoals} of {totalGoals} completed
                              </span>
                            </div>
                          </div>
                          
                          <div className="flex justify-between items-center mb-4">
                            <Button
                              size="sm"
                              className="bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white shadow-md hover:shadow-lg transition-all duration-200"
                              onClick={() => {
                                setSelectedPlan(plan);
                                setIsCreateGoalOpen(true);
                              }}
                            >
                              <Plus className="mr-2 h-4 w-4" /> Add Goal
                            </Button>
                          </div>

                          {plan.goals.length === 0 ? (
                            <p className="text-muted-foreground">
                              No goals added to this plan yet.
                            </p>
                          ) : (
                            <ScrollArea className="max-h-[70vh] overflow-scroll">
                              <div className="space-y-4">
                                {plan.goals.map((goal) => (
                                  <Card
                                    key={goal.id}
                                    className="relative bg-gradient-to-r from-white to-slate-50/50 border border-slate-200/60 hover:border-slate-300/80 hover:shadow-md transition-all duration-200 rounded-xl overflow-hidden"
                                  >
                                    {/* Goal status indicator */}
                                    <div className={`absolute left-0 top-0 bottom-0 w-1 ${
                                      goal.status === 'completed' ? 'bg-gradient-to-b from-green-400 to-emerald-500' :
                                      goal.status === 'in_progress' ? 'bg-gradient-to-b from-blue-400 to-indigo-500' :
                                      'bg-gradient-to-b from-slate-300 to-slate-400'
                                    }`} />
                                    <CardContent className="p-5">
                                      <div className="flex justify-between items-start">
                                        <div className="flex-1">
                                          <div className="flex items-center gap-3 mb-2">
                                            {goal.status === "completed" && (
                                              <div className="flex items-center justify-center w-6 h-6 bg-green-100 rounded-full">
                                                <CheckCircle2 className="h-4 w-4 text-green-600" />
                                              </div>
                                            )}
                                            {goal.status === "in_progress" && (
                                              <div className="flex items-center justify-center w-6 h-6 bg-blue-100 rounded-full">
                                                <TrendingUp className="h-4 w-4 text-blue-600" />
                                              </div>
                                            )}
                                            <h4 className="font-semibold text-slate-800 text-base">
                                              {goal.title}
                                            </h4>
                                          </div>
                                          {goal.description && (
                                            <p className="text-sm text-slate-600 leading-relaxed mb-3">
                                              {goal.description}
                                            </p>
                                          )}
                                        </div>
                                        <div className="flex space-x-2 items-start ml-4">
                                          <Badge
                                            className={`${getPriorityColor(goal.priority)} text-white font-medium px-3 py-1 rounded-full text-xs shadow-sm`}
                                          >
                                            {goal.priority.charAt(0).toUpperCase() +
                                              goal.priority.slice(1)}
                                          </Badge>
                                          <Button
                                            variant="ghost"
                                            size="icon"
                                            className="h-8 w-8 hover:bg-slate-100 rounded-full transition-colors"
                                            onClick={() => {
                                              setSelectedGoal(goal);
                                              setIsEditGoalOpen(true);
                                            }}
                                          >
                                            <Edit className="h-4 w-4 text-slate-500" />
                                          </Button>
                                          <Button
                                            variant="ghost"
                                            size="icon"
                                            className="h-8 w-8 hover:bg-red-50 hover:text-red-600 rounded-full transition-colors"
                                            onClick={() => {
                                              setSelectedGoal(goal);
                                              setIsDeleteGoalOpen(true);
                                            }}
                                          >
                                            <Trash2 className="h-4 w-4" />
                                          </Button>
                                        </div>
                                      </div>
                                      <div className="flex gap-4 mt-2 text-xs text-muted-foreground">
                                        {goal.startDate && (
                                          <div className="flex items-center">
                                            <Calendar className="mr-1 h-3 w-3" />
                                            Start:{" "}
                                            {format(
                                              new Date(goal.startDate),
                                              "MMM d, yyyy",
                                            )}
                                          </div>
                                        )}
                                        {goal.targetCompletionDate && (
                                          <div className="flex items-center">
                                            <Clock className="mr-1 h-3 w-3" />
                                            Target:{" "}
                                            {format(
                                              new Date(
                                                goal.targetCompletionDate,
                                              ),
                                              "MMM d, yyyy",
                                            )}
                                          </div>
                                        )}
                                        {/* {goal.progress !== null && (
                                        <div className="flex items-center">
                                          Progress: {goal.progress}%
                                        </div>
                                      )} */}
                                      </div>
                                      {/* Progress bar for individual goals */}
                                      {goal.progress !== null && (
                                        <div className="mt-4">
                                          <div className="flex items-center justify-between mb-2">
                                            <span className="text-xs font-medium text-slate-600">
                                              Progress
                                            </span>
                                            <span className="text-xs font-bold text-slate-700">
                                              {goal.progress}%
                                            </span>
                                          </div>
                                          <div className="w-full bg-slate-100 rounded-full h-2 shadow-inner">
                                            <div 
                                              className={`h-2 rounded-full transition-all duration-300 ${
                                                goal.status === 'completed' ? 'bg-gradient-to-r from-green-400 to-emerald-500' :
                                                goal.status === 'in_progress' ? 'bg-gradient-to-r from-blue-400 to-indigo-500' :
                                                'bg-gradient-to-r from-slate-300 to-slate-400'
                                              }`}
                                              style={{ width: `${goal.progress}%` }}
                                            />
                                          </div>
                                        </div>
                                      )}
                                      {/* action items and notes */}
                                      {goal?.sessionNotes?.length ? (
                                        <div className="mt-6 flex flex-col gap-4">
                                          {goal?.sessionNotes?.map((note) => (
                                            <div
                                              key={note.id}
                                              className={`p-3 rounded-md shadow-sm ${
                                                note.noteType === "action_item"
                                                  ? note.actionCompleted
                                                    ? "bg-green-50 border border-green-100"
                                                    : "bg-blue-50 border border-blue-100"
                                                  : note.isPrivate
                                                    ? "bg-yellow-50 border border-yellow-100"
                                                    : "bg-white border border-gray-100"
                                              }`}
                                            >
                                              <div className="flex items-center justify-between mb-1">
                                                <div className="flex items-center flex-wrap">
                                                  <Avatar className="h-5 w-5 mr-1.5">
                                                    <AvatarImage
                                                      src={
                                                        note.author
                                                          ?.profileImage ||
                                                        undefined
                                                      }
                                                      alt={
                                                        note.author
                                                          ?.displayName ||
                                                        "User"
                                                      }
                                                    />
                                                    <AvatarFallback className="text-xs">
                                                      {getInitials(
                                                        note.author
                                                          ?.displayName ||
                                                          "User",
                                                      )}
                                                    </AvatarFallback>
                                                  </Avatar>
                                                  <span className="text-xs font-medium">
                                                    {note.author?.displayName ||
                                                      "Unknown"}
                                                  </span>

                                                  {note.isPrivate && (
                                                    <span className="ml-1.5 text-xs px-1 py-0 bg-yellow-100 text-yellow-800 rounded text-[10px]">
                                                      Private
                                                    </span>
                                                  )}

                                                  {/* Action item badges */}
                                                  {note.noteType ===
                                                    "action_item" && (
                                                    <>
                                                      <span className="ml-1.5 text-xs px-1 py-0 bg-blue-100 text-blue-800 rounded text-[10px]">
                                                        Action
                                                      </span>
                                                      <span
                                                        className={`ml-1.5 text-xs px-1 py-0 ${
                                                          note.actionCompleted
                                                            ? "bg-green-100 text-green-800"
                                                            : "bg-amber-100 text-amber-800"
                                                        } rounded text-[10px]`}
                                                      >
                                                        {note.actionCompleted
                                                          ? "Completed"
                                                          : "Pending"}
                                                      </span>
                                                    </>
                                                  )}

                                                  {/* Progress Stage badges for structured notes */}
                                                  {note.noteType &&
                                                    note.noteType !==
                                                      "action_item" &&
                                                    note.noteType !==
                                                      "note" && (
                                                      <span
                                                        className={`ml-1.5 text-xs px-1 py-0 
                                                    ${
                                                      note.noteType ===
                                                      "feedback"
                                                        ? "bg-purple-100 text-purple-800"
                                                        : note.noteType ===
                                                            "goal"
                                                          ? "bg-blue-100 text-blue-800"
                                                          : note.noteType ===
                                                              "progress"
                                                            ? "bg-indigo-100 text-indigo-800"
                                                            : note.noteType ===
                                                                "action_plan"
                                                              ? "bg-cyan-100 text-cyan-800"
                                                              : note.noteType ===
                                                                  "review"
                                                                ? "bg-green-100 text-green-800"
                                                                : "bg-gray-100 text-gray-800"
                                                    } rounded text-[10px]`}
                                                      >
                                                        {note.noteType ===
                                                        "feedback"
                                                          ? "Feedback"
                                                          : note.noteType ===
                                                              "goal"
                                                            ? "Goal"
                                                            : note.noteType ===
                                                                "progress"
                                                              ? "Progress"
                                                              : note.noteType ===
                                                                  "action_plan"
                                                                ? "Action Plan"
                                                                : note.noteType ===
                                                                    "review"
                                                                  ? "Review"
                                                                  : String(
                                                                      note.noteType,
                                                                    )}
                                                      </span>
                                                    )}

                                                  {/* Stage number badge */}
                                                  {note.progressStage &&
                                                    note.progressStage !==
                                                      "none" && (
                                                      <span className="ml-1.5 text-xs px-1 py-0 bg-gray-100 text-gray-800 rounded text-[10px]">
                                                        Stage{" "}
                                                        {note.progressStage}
                                                      </span>
                                                    )}
                                                </div>
                                                <span className="text-[10px] text-muted-foreground">
                                                  {format(
                                                    new Date(
                                                      note?.timestamp ||
                                                        undefined,
                                                    ),
                                                    "MMM d, HH:mm",
                                                  )}
                                                </span>
                                              </div>

                                              {note.noteType ===
                                                "action_item" && (
                                                <div className="flex flex-wrap items-center text-[10px] text-muted-foreground mb-1">
                                                  {note.actionDueDate && (
                                                    <span className="mr-3">
                                                      Due:{" "}
                                                      {format(
                                                        new Date(
                                                          note.actionDueDate,
                                                        ),
                                                        "PPP",
                                                      )}
                                                    </span>
                                                  )}
                                                  {note.resourceLink && (
                                                    <div className="flex items-center mt-1">
                                                      <ExternalLink className="h-3 w-3 mr-1 text-primary" />
                                                      <a
                                                        href={note.resourceLink}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="text-primary hover:underline truncate max-w-[200px]"
                                                      >
                                                        {note.resourceLink}
                                                      </a>
                                                    </div>
                                                  )}
                                                </div>
                                              )}

                                              <div className="flex flex-col gap-2 items-start">
                                                <p
                                                  className={`text-xs font-semibold whitespace-pre-wrap ${
                                                    note.noteType ===
                                                      "action_item" &&
                                                    note.actionCompleted
                                                      ? "line-through opacity-70"
                                                      : ""
                                                  }`}
                                                >
                                                  {note.content}
                                                </p>
                                              </div>
                                            </div>
                                          ))}
                                        </div>
                                      ) : null}
                                    </CardContent>
                                  </Card>
                                ))}
                              </div>
                            </ScrollArea>
                          )}
                        </CardContent>
                        <CardFooter className="bg-slate-50 border-t mt-auto flex items-center justify-between pt-4">
                          <p className="text-xs text-muted-foreground">
                            Created:{" "}
                            {plan.createdAt
                              ? format(new Date(plan.createdAt), "MMM d, yyyy")
                              : "N/A"}
                            {plan.updatedAt &&
                              plan.createdAt !== plan.updatedAt &&
                              ` • Updated: ${format(new Date(plan.updatedAt), "MMM d, yyyy")}`}
                          </p>

                          <Button
                            variant="secondary"
                            size="sm"
                            asChild
                            className="h-8 px-3 py-1 text-xs"
                          >
                            <Link to={`/development-plan/${plan.id}`}>
                              <span className="flex items-center gap-1">
                                <Eye className="h-3.5 w-3.5" />
                                View Details
                              </span>
                            </Link>
                          </Button>
                        </CardFooter>
                        </div>
                      </Card>
                      )
                    })}
                  </div>
                </TabsContent>
              </Tabs>
            )}
          </>
        )}
      </div>

      {/* Dialogs */}
      <CreatePlanDialog
        open={isCreatePlanOpen}
        onOpenChange={setIsCreatePlanOpen}
        onSubmit={handleCreatePlan}
      />

      {selectedPlan && (
        <EditPlanDialog
          open={isEditPlanOpen}
          onOpenChange={setIsEditPlanOpen}
          plan={selectedPlan}
          onSubmit={handleUpdatePlan}
        />
      )}

      {selectedPlan && (
        <CreateGoalDialog
          open={isCreateGoalOpen}
          onOpenChange={setIsCreateGoalOpen}
          planId={selectedPlan.id}
          onSubmit={handleCreateGoal}
        />
      )}

      {selectedGoal && (
        <EditGoalDialog
          open={isEditGoalOpen}
          onOpenChange={setIsEditGoalOpen}
          goal={selectedGoal}
          onSubmit={handleUpdateGoal}
        />
      )}

      <ConfirmDialog
        open={isDeletePlanOpen}
        onOpenChange={setIsDeletePlanOpen}
        title="Delete Development Plan"
        description="Are you sure you want to delete this development plan? This will also delete all goals associated with this plan. This action cannot be undone."
        onConfirm={handleDeletePlan}
      />

      <ConfirmDialog
        open={isDeleteGoalOpen}
        onOpenChange={setIsDeleteGoalOpen}
        title="Delete Goal"
        description="Are you sure you want to delete this goal? This action cannot be undone."
        onConfirm={handleDeleteGoal}
      />
    </ModernDashboardLayout>
  );
}
