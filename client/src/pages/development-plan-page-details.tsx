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
  ChevronRight,
  Clock,
  Edit,
  ExternalLink,
  Eye,
  Plus,
  Trash2,Target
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
import { useNavigate, useParams } from "react-router-dom";
import { Link } from "wouter";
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
// Import shared UI utilities
import { getStatusColor, getPriorityColor, CircularProgress } from "@/lib/ui-utils";

export default function DevelopmentPlanDetailsPage() {
  const { toast } = useToast();
  const { id } = useParams();
  const planId = parseInt(id as string, 10);
  console.log({ planId });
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
  const navigate =  useNavigate()

  // Fetch single development plan
  const {
    data: plan,
    isLoading,
    isError,
    error,
  } = useQuery<DevelopmentPlan>({
    queryKey: [`/api/development-plans/${planId}`],
    retry: 1,
  });
  console.log("Fetched development plan:", plan);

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
      queryClient.invalidateQueries({
        queryKey: [`/api/development-plans/${planId}`],
      });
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
      queryClient.invalidateQueries({
        queryKey: [`/api/development-plans/${planId}`],
      });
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
      queryClient.removeQueries({
        queryKey: [`/api/development-plans/${planId}`],
      });
      queryClient.removeQueries({
        queryKey: ["/api/minimal-development-plans"],
      });

      // Force both endpoints to be refetched
      setTimeout(() => {
        // Using a small timeout to ensure the cache is fully cleared before refetching
        queryClient.refetchQueries({
          queryKey: [`/api/development-plans/${planId}`],
        });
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
        queryClient.setQueryData(
          [`/api/development-plans/${planId}`],
          updatedPlans,
        );
        
      }
      navigate('/development-plan')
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
      queryClient.invalidateQueries({
        queryKey: [`/api/development-plans/${planId}`],
      });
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
      queryClient.invalidateQueries({
        queryKey: [`/api/development-plans/${planId}`],
      });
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
      queryClient.removeQueries({
        queryKey: [`/api/development-plans/${planId}`],
      });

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
        queryClient.refetchQueries({
          queryKey: [`/api/development-plans/${planId}`],
        });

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
        queryClient.setQueryData(
          [`/api/development-plans/${planId}`],
          updatedPlans,
        );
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

  // No need to filter since we're working with a single plan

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

  console.log("Selected plan:", plan);

  if (isLoading) {
    return (
      <ModernDashboardLayout>
        <div className="container mx-auto py-6">
          <div className="flex justify-center items-center h-64">
            <Spinner size="lg" />
          </div>
        </div>
      </ModernDashboardLayout>
    );
  } else if (isError) {
    return (
      <ModernDashboardLayout>
        <div className="container mx-auto py-6">
          <Alert variant="destructive" className="mb-6">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>
              {(error as any)?.message ||
                "Failed to load development plans. Please try again."}
            </AlertDescription>
          </Alert>
        </div>
      </ModernDashboardLayout>
    );
  } 

  if (!plan) {
    return (
      <ModernDashboardLayout>
        <div className="container mx-auto py-6">
          <Alert className="mb-6">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>No development plan found</AlertTitle>
            <AlertDescription>
              The plan you're looking for doesn't exist or you don't have permission to view it.
            </AlertDescription>
          </Alert>
        </div>
      </ModernDashboardLayout>
    );
  }
  // Plan is already available from the query
  // if (!plan){
  //   return (
  //     <DashboardLayout>
  //       <div className="container mx-auto py-6">
  //         <Alert className="mb-6">
  //           <AlertCircle className="h-4 w-4" />
  //           <AlertTitle>No development plans found</AlertTitle>
  //           <AlertDescription>
  //             You don't have any development plans yet. Create one to get
  //             started with your professional development journey.
  //           </AlertDescription>
  //         </Alert>
  //       </div>
  //     </DashboardLayout>
  //   )
  // }

  return (
    <ModernDashboardLayout>
      <div className="container mx-auto py-6">
        <div className="mb-4">
          <nav className="flex mb-6 text-sm" aria-label="Breadcrumb">
            <ol className="inline-flex items-center space-x-1 md:space-x-3">
              <li className="inline-flex items-center">
                <Button variant="link" className="p-0 h-auto text-gray-700 hover:text-primary" onClick={() => navigate("/dashboard")}>
                  Dashboard
                </Button>
              </li>
              <li>
                <div className="flex items-center">
                  <ChevronRight className="h-4 w-4 text-gray-400" />
                  <Button variant="link" className="p-0 ml-1 h-auto text-gray-700 hover:text-primary" onClick={() => navigate("/development-plan")}>
                    Development Plans
                  </Button>
                </div>
              </li>
              <li aria-current="page">
                <div className="flex items-center">
                  <ChevronRight className="h-4 w-4 text-gray-400" />
                  <span className="ml-1 text-gray-500 md:ml-2 font-medium">
                    {plan.title}
                  </span>
                </div>
              </li>
            </ol>
          </nav>
        </div>
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold">My Development Plan</h1>
          {/* <Button onClick={() => setIsCreatePlanOpen(true)}>
            <Plus className="mr-2 h-4 w-4" /> Create New Plan
          </Button> */}
        </div>

        {/* Modern Multi-Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Plan Overview */}
          <div className="lg:col-span-4">
            <Card className="h-fit bg-gradient-to-br from-blue-50 to-indigo-50 border-l-4 border-blue-500">
              <CardHeader className="pb-4">
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-xl text-gray-900">{plan.title}</CardTitle>
                    <CardDescription className="text-gray-600 mt-1">{plan.description}</CardDescription>
                  </div>
                  <div className="flex space-x-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setSelectedPlan(plan);
                        setIsEditPlanOpen(true);
                      }}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setSelectedPlan(plan);
                        setIsDeletePlanOpen(true);
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-center">
                  <Badge className={`${getStatusColor(plan.status)} px-3 py-1`}>
                    {plan.status === "in_progress"
                      ? "In Progress"
                      : plan.status && plan.status.charAt(0).toUpperCase() + plan.status.slice(1)}
                  </Badge>
                </div>
                
                {/* Plan Timeline */}
                <div className="space-y-2">
                  {plan.startDate && (
                    <div className="flex items-center text-sm text-gray-600">
                      <Calendar className="mr-2 h-4 w-4 text-blue-500" />
                      <span className="font-medium">Start:</span>
                      <span className="ml-1">{format(new Date(plan.startDate), "MMM d, yyyy")}</span>
                    </div>
                  )}
                  {plan.targetCompletionDate && (
                    <div className="flex items-center text-sm text-gray-600">
                      <Clock className="mr-2 h-4 w-4 text-orange-500" />
                      <span className="font-medium">Target:</span>
                      <span className="ml-1">{format(new Date(plan.targetCompletionDate), "MMM d, yyyy")}</span>
                    </div>
                  )}
                </div>

                {/* Focus Areas */}
                {plan.focusAreas && plan.focusAreas.length > 0 && (
                  <div>
                    <h4 className="text-sm font-semibold text-gray-900 mb-2">Focus Areas</h4>
                    <div className="flex flex-wrap gap-1">
                      {plan.focusAreas.map((area) => (
                        <Badge key={area} variant="secondary" className="text-xs px-2 py-1">
                          {area}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
              <CardFooter className="border-t bg-gray-50/50 pt-3">
                <p className="text-xs text-gray-500 w-full text-center">
                  Created: {plan.createdAt ? format(new Date(plan.createdAt), "MMM d, yyyy") : "N/A"}
                  {plan.updatedAt && plan.createdAt !== plan.updatedAt && (
                    <span className="block">Updated: {format(new Date(plan.updatedAt), "MMM d, yyyy")}</span>
                  )}
                </p>
              </CardFooter>
            </Card>
          </div>

          {/* Right Column: Goals Section */}
          <div className="lg:col-span-8">
     
          <div className="mt-4">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold">
              Goals ({plan?.goals?.length||0})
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
            <div className="mt-4">
            {plan?.goals?.length === 0 ? (
              <Card className="p-6 text-center bg-gray-50 border-dashed border-2">
                <Target className="mx-auto h-10 w-10 text-gray-400 mb-3" />
                <h4 className="text-md font-medium text-gray-900 mb-2">No goals added yet</h4>
                <p className="text-sm text-gray-500 mb-4">Start building your development plan by adding your first goal.</p>
                <Button
                  onClick={() => {
                    setSelectedPlan(plan);
                    setIsCreateGoalOpen(true);
                  }}
                  variant="outline"
                  size="sm"
                  className="border-blue-300 text-blue-600 hover:bg-blue-50"
                >
                  <Plus className="mr-2 h-4 w-4" /> Add Your First Goal
                </Button>
              </Card>
            ) : (
              <div className="space-y-4">
                {plan?.goals?.map((goal) => (
                  <Card
                    key={goal.id}
                    id={`goal-${goal.id}`}
                    className="border-l-4 scroll-mt-20"
                    style={{
                      borderLeftColor:
                        goal.status === "completed" ? "#10b981" : "#3b82f6",
                    }}
                  >
                    <CardContent className="p-4">
                      <div className="flex justify-between items-start">
                        <div>
                          <div className="flex items-center gap-2">
                            {goal.status === "completed" && (
                              <CheckCircle2 className="h-4 w-4 text-green-500" />
                            )}
                            <h4 className="font-medium">{goal.title}</h4>
                          </div>
                          {goal.description && (
                            <p className="text-sm text-muted-foreground mt-1">
                              {goal.description}
                            </p>
                          )}
                        </div>
                        <div className="flex space-x-2 items-center">
                          <Badge className={`${getStatusColor(goal.status)} text-white border-0 mr-2`}>
                            {goal.status === "in_progress"
                              ? "In Progress"
                              : goal.status === "not_started"
                                ? "Not Started"
                                : "Completed"}
                          </Badge>
                          <Badge className={getPriorityColor(goal.priority)}>
                            {goal.priority && goal.priority.charAt(0).toUpperCase() +
                              goal.priority.slice(1)}
                          </Badge>
                          <Link href={`/goal/${goal.id}`}>
                            <Button
                              variant="ghost"
                              size="icon"
                              title="View Goal Details"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          </Link>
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
                            {format(new Date(goal.startDate), "MMM d, yyyy")}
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
                      </div>
                      <div className="w-full">
                        {goal.progress !== null && (
                          <div className="my-3">
                            <div className="flex items-center justify-between mb-3">
                              <div className="flex items-center space-x-4">
                                <CircularProgress 
                                  progress={goal.progress} 
                                  size={60}
                                  status={goal.status}
                                />
                                <div className="flex flex-col">
                                  <p className="text-sm font-medium text-slate-700">
                                    Progress: {goal.progress}%
                                  </p>
                                  <Badge 
                                    className={`text-xs ${getStatusColor(goal.status)} text-white border-0 w-fit`}
                                    variant="secondary"
                                  >
                                    {goal.status === "in_progress"
                                      ? "In Progress"
                                      : goal.status === "not_started"
                                        ? "Not Started"
                                        : "Completed"}
                                  </Badge>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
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
                                        note.author?.profileImage || undefined
                                      }
                                      alt={note.author?.displayName || "User"}
                                    />
                                    <AvatarFallback className="text-xs">
                                      {getInitials(
                                        note.author?.displayName || "User",
                                      )}
                                    </AvatarFallback>
                                  </Avatar>
                                  <span className="text-xs font-medium">
                                    {note.author?.displayName || "Unknown"}
                                  </span>

                                  {note.isPrivate && (
                                    <span className="ml-1.5 text-xs px-1 py-0 bg-yellow-100 text-yellow-800 rounded text-[10px]">
                                      Private
                                    </span>
                                  )}

                                  {/* Action item badges */}
                                  {note.noteType === "action_item" && (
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
                                    note.noteType !== "action_item" &&
                                    note.noteType !== "note" && (
                                      <span
                                        className={`ml-1.5 text-xs px-1 py-0 
                                                ${
                                                  note.noteType === "feedback"
                                                    ? "bg-purple-100 text-purple-800"
                                                    : note.noteType === "goal"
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
                                        {note.noteType === "feedback"
                                          ? "Feedback"
                                          : note.noteType === "goal"
                                            ? "Goal"
                                            : note.noteType === "progress"
                                              ? "Progress"
                                              : note.noteType === "action_plan"
                                                ? "Action Plan"
                                                : note.noteType === "review"
                                                  ? "Review"
                                                  : String(note.noteType)}
                                      </span>
                                    )}

                                  {/* Stage number badge */}
                                  {note.progressStage &&
                                    note.progressStage !== "none" && (
                                      <span className="ml-1.5 text-xs px-1 py-0 bg-gray-100 text-gray-800 rounded text-[10px]">
                                        Stage {note.progressStage}
                                      </span>
                                    )}
                                </div>
                                <span className="text-[10px] text-muted-foreground">
                                  {format(
                                    new Date(note?.timestamp || undefined),
                                    "MMM d, HH:mm",
                                  )}
                                </span>
                              </div>

                              {note.noteType === "action_item" && (
                                <div className="flex flex-wrap items-center text-[10px] text-muted-foreground mb-1">
                                  {note.actionDueDate && (
                                    <span className="mr-3">
                                      Due:{" "}
                                      {format(
                                        new Date(note.actionDueDate),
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
                                    note.noteType === "action_item" &&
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
            )}
            </div>
          </div>
          </div>
        </div>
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
