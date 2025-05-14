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
  Plus,
  Trash2,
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

interface DevelopmentGoal {
  id: number;
  title: string;
  description: string | null;
  status: "not_started" | "in_progress" | "completed";
  planId: number;
  competencyId: number | null;
  skillId: number | null;
  progress: number | null;
  priority: "low" | "medium" | "high";
  startDate: string | null;
  targetCompletionDate: string | null;
  completedDate: string | null;
  learningPathId: number | null;
  createdAt: string | null;
  updatedAt: string | null;
}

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

  console.log("Fetched development plans:", plans)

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

  // Status badge color mapping
  const getStatusColor = (status: string) => {
    switch (status) {
      case "draft":
        return "bg-slate-500";
      case "in_progress":
        return "bg-blue-500";
      case "completed":
        return "bg-green-500";
      case "not_started":
        return "bg-slate-500";
      default:
        return "bg-slate-500";
    }
  };

  // Priority badge color mapping
  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "low":
        return "bg-slate-500";
      case "medium":
        return "bg-yellow-500";
      case "high":
        return "bg-red-500";
      default:
        return "bg-slate-500";
    }
  };

  return (
    <DashboardLayout>
      <div className="container mx-auto py-6">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold">My Development Plan</h1>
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
                  <div className="grid grid-cols-1 gap-6">
                    {filteredPlans?.map((plan) => (
                      <Card key={plan.id} className="overflow-hidden">
                        <CardHeader className="bg-slate-50">
                          <div className="flex justify-between items-start">
                            <div>
                              <CardTitle>{plan.title}</CardTitle>
                              <CardDescription>
                                {plan.description}
                              </CardDescription>
                            </div>
                            <div className="flex space-x-2">
                              <Badge className={getStatusColor(plan.status)}>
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
                        <CardContent className="pt-4">
                          <div className="flex justify-between items-center mb-4">
                            <h3 className="text-lg font-semibold">
                              Goals ({plan.goals.length})
                            </h3>
                            <Button
                              size="sm"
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
                            <div className="space-y-4">
                              {plan.goals.map((goal) => (
                                <Card
                                  key={goal.id}
                                  className="border-l-4"
                                  style={{
                                    borderLeftColor:
                                      goal.status === "completed"
                                        ? "#10b981"
                                        : "#3b82f6",
                                  }}
                                >
                                  <CardContent className="p-4">
                                    <div className="flex justify-between items-start">
                                      <div>
                                        <div className="flex items-center gap-2">
                                          {goal.status === "completed" && (
                                            <CheckCircle2 className="h-4 w-4 text-green-500" />
                                          )}
                                          <h4 className="font-medium">
                                            {goal.title}
                                          </h4>
                                        </div>
                                        {goal.description && (
                                          <p className="text-sm text-muted-foreground mt-1">
                                            {goal.description}
                                          </p>
                                        )}
                                      </div>
                                      <div className="flex space-x-2 items-center">
                                        <Badge
                                          className={getStatusColor(
                                            goal.status,
                                          )}
                                        >
                                          {goal.status === "in_progress"
                                            ? "In Progress"
                                            : goal.status === "not_started"
                                              ? "Not Started"
                                              : "Completed"}
                                        </Badge>
                                        <Badge
                                          className={getPriorityColor(
                                            goal.priority,
                                          )}
                                        >
                                          {goal.priority
                                            .charAt(0)
                                            .toUpperCase() +
                                            goal.priority.slice(1)}
                                        </Badge>
                                        <Button
                                          variant="ghost"
                                          size="icon"
                                          onClick={() => {
                                            setSelectedGoal(goal);
                                            setIsEditGoalOpen(true);
                                          }}
                                        >
                                          <Edit className="h-4 w-4" />
                                        </Button>
                                        <Button
                                          variant="ghost"
                                          size="icon"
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
                                            new Date(goal.targetCompletionDate),
                                            "MMM d, yyyy",
                                          )}
                                        </div>
                                      )}
                                      {goal.progress !== null && (
                                        <div className="flex items-center">
                                          Progress: {goal.progress}%
                                        </div>
                                      )}
                                    </div>
                                  </CardContent>
                                </Card>
                              ))}
                            </div>
                          )}
                        </CardContent>
                        <CardFooter className="bg-slate-50 border-t">
                          <div className="text-xs text-muted-foreground">
                            Created:{" "}
                            {plan.createdAt
                              ? format(new Date(plan.createdAt), "MMM d, yyyy")
                              : "N/A"}
                            {plan.updatedAt &&
                              plan.createdAt !== plan.updatedAt &&
                              ` • Updated: ${format(new Date(plan.updatedAt), "MMM d, yyyy")}`}
                          </div>
                        </CardFooter>
                      </Card>
                    ))}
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
    </DashboardLayout>
  );
}
