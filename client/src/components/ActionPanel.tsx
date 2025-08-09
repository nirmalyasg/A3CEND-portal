import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Calendar, Loader2, Save, X, Target, User } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import CourseBrowser from "./CourseBrowser";
import { SelectedResource } from "@/pages/coaching-session";
import { useAuth } from "@/hooks/use-auth";

interface DevelopmentPlan {
  id: number;
  title: string;
  description: string | null;
  status: "draft" | "in_progress" | "completed";
  userId: number;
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
}

interface ActionFormData {
  content: string;
  coacheeId: number;
  goalId: number;
  actionDueDate: string;
  isPrivate: boolean;
  resourceLink?: string;
}

interface ActionPanelProps {
  isOpen: boolean;
  onClose: () => void;
  selectedAction?: any;
  onRefresh?: () => void;
}

const ActionPanel: React.FC<ActionPanelProps> = ({
  isOpen,
  onClose,
  selectedAction,
  onRefresh,
}) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const isLearner = user?.userType === "learner";

  const [actionContent, setActionContent] = useState("");
  const [selectedCoacheeId, setSelectedCoacheeId] = useState<number | null>(
    null,
  );
  const [selectedPlanId, setSelectedPlanId] = useState<number | null>(null);
  const [selectedGoalId, setSelectedGoalId] = useState<number | null>(null);
  const [actionDueDate, setActionDueDate] = useState("");
  const [isPrivate, setIsPrivate] = useState(false);
  const [selectedResource, setSelectedResource] =
    useState<SelectedResource | null>(null);
  const [developmentPlans, setDevelopmentPlans] = useState<DevelopmentPlan[]>(
    [],
  );
  const [availableGoals, setAvailableGoals] = useState<DevelopmentGoal[]>([]);

  // Load existing action data when editing
  useEffect(() => {
    if (selectedAction) {
      setActionContent(selectedAction.content || "");
      setSelectedCoacheeId(selectedAction.learnerId || null);
      setSelectedGoalId(selectedAction.goalId || null);
      setActionDueDate(
        selectedAction.actionDueDate
          ? selectedAction.actionDueDate.split("T")[0]
          : "",
      );
      setIsPrivate(selectedAction.isPrivate || false);
      if (selectedAction.resourceLink) {
        setSelectedResource({
          id: 0,
          title: "Linked Resource",
          url: selectedAction.resourceLink,
          courseName: "Unknown Course",
          contentType: "unknown",
        });
      } else {
        setSelectedResource(null);
      }
    } else {
      // Reset form for new action
      setActionContent("");
      setSelectedCoacheeId(isLearner ? user.id :null);
      setSelectedPlanId(null);
      setSelectedGoalId(null);
      setActionDueDate("");
      setIsPrivate(false);
      setSelectedResource(null);
    }
  }, [selectedAction, isOpen]);

  // Fetch coachees
  const { data: coacheesData } = useQuery({
    queryKey: ["/api/coach-learner-assignments/my-learners"],
    queryFn: async () => {
      const response = await fetch(
        "/api/coach-learner-assignments/my-learners",
      );
      if (!response.ok) throw new Error("Failed to fetch coachees");
      return response.json();
    },
  });

  const coachees = coacheesData?.data || [];

  // Fetch development plans when coachee is selected
  useEffect(() => {
    if (selectedCoacheeId) {
      const fetchPlans = async () => {
        try {
          const response = await fetch("/api/development-plans/session", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              isSession: true,
              learnerId: selectedCoacheeId,
            }),
          });

          if (response.ok) {
            const plans = await response.json();
            setDevelopmentPlans(plans);
          }
        } catch (error) {
          console.error("Error fetching development plans:", error);
        }
      };

      fetchPlans();
    } else {
      setDevelopmentPlans([]);
      setAvailableGoals([]);
      setSelectedPlanId(null);
      setSelectedGoalId(null);
    }
  }, [selectedCoacheeId]);

  // Update available goals when plan is selected
  useEffect(() => {
    if (selectedPlanId) {
      const selectedPlan = developmentPlans.find(
        (plan) => plan.id === selectedPlanId,
      );
      if (selectedPlan) {
        setAvailableGoals(selectedPlan.goals || []);
      }
    } else {
      setAvailableGoals([]);
      setSelectedGoalId(null);
    }
  }, [selectedPlanId, developmentPlans]);

  const createActionMutation = useMutation({
    mutationFn: async (actionData: ActionFormData) => {
      const response = await fetch("/api/coach/notes", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          content: actionData.content,
          noteType: "action_item",
          isPrivate: actionData.isPrivate,
          learnerId: actionData.coacheeId,
          goalId: actionData.goalId,
          actionDueDate: actionData.actionDueDate,
          resourceLink: actionData.resourceLink,
          isAction: true,
        }),
      });
      if (!response.ok) throw new Error("Failed to create action");
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Action item created successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/coach/notes"] });
      queryClient.invalidateQueries({ queryKey: ["/api/direct-notes"] });
      onRefresh?.();
      onClose();
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to create action item",
        variant: "destructive",
      });
    },
  });

  const updateActionMutation = useMutation({
    mutationFn: async (actionData: ActionFormData & { id: number }) => {
      const response = await fetch(`/api/coach/notes/${actionData.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          content: actionData.content,
          noteType: "action_item",
          isPrivate: actionData.isPrivate,
          learnerId: actionData.coacheeId,
          goalId: actionData.goalId,
          actionDueDate: actionData.actionDueDate,
          resourceLink: actionData.resourceLink,
          isAction: true,
        }),
      });
      if (!response.ok) throw new Error("Failed to update action");
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Action item updated successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/coach/notes"] });
      queryClient.invalidateQueries({ queryKey: ["/api/direct-notes"] });
      onRefresh?.();
      onClose();
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to update action item",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = () => {
    if (!actionContent.trim()) {
      toast({
        title: "Error",
        description: "Please enter action content",
        variant: "destructive",
      });
      return;
    }

    if (!isLearner && !selectedCoacheeId) {
      toast({
        title: "Error",
        description: "Please select a coachee",
        variant: "destructive",
      });
      return;
    }

    if (!isLearner &&!selectedGoalId) {
      toast({
        title: "Error",
        description: "Please select a development goal",
        variant: "destructive",
      });
      return;
    }

    if (!actionDueDate) {
      toast({
        title: "Error",
        description: "Please set a due date",
        variant: "destructive",
      });
      return;
    }

    const actionData: ActionFormData = {
      content: actionContent,
      coacheeId: selectedCoacheeId || user.id,
      goalId: selectedGoalId,
      actionDueDate: actionDueDate,
      isPrivate,
      resourceLink: selectedResource?.url || undefined,
    };

    if (selectedAction?.id) {
      updateActionMutation.mutate({ ...actionData, id: selectedAction.id });
    } else {
      createActionMutation.mutate(actionData);
    }
  };

  const selectedGoal = availableGoals.find(
    (goal) => goal.id === selectedGoalId,
  );

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Target className="h-5 w-5" />
            {selectedAction ? "Edit Action Item" : "Create New Action Item"}
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 flex flex-col">
          <ScrollArea className="h-[50vh]">
            <div className="space-y-4 p-4">
              {/* Private checkbox */}
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="private"
                  checked={isPrivate}
                  onChange={(e) => setIsPrivate(e.target.checked)}
                  className="h-4 w-4"
                />
                <label htmlFor="private" className="text-sm">
                  Private Action
                </label>
              </div>

              {/* Coachee Selection */}
              {!isLearner && (
                <div className="space-y-2">
                  <Label htmlFor="coachee">Select Coachee *</Label>
                  <Select
                    value={selectedCoacheeId?.toString() || ""}
                    onValueChange={(value) =>
                      setSelectedCoacheeId(parseInt(value))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select a coachee" />
                    </SelectTrigger>
                    <SelectContent>
                      {coachees.map((coachee: any) => (
                        <SelectItem
                          key={coachee.id}
                          value={coachee.learnerId.toString()}
                        >
                          <div className="flex items-center gap-2">
                            <User className="h-4 w-4" />
                            {coachee.learner?.displayName ||
                              coachee.learner?.email ||
                              `Learner ${coachee.learnerId}`}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {/* Development Plan Selection */}
              {selectedCoacheeId && (
                <div className="space-y-2">
                  <Label htmlFor="plan">Select Development Plan *</Label>
                  <Select
                    value={selectedPlanId?.toString() || ""}
                    onValueChange={(value) =>
                      setSelectedPlanId(parseInt(value))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select a development plan" />
                    </SelectTrigger>
                    <SelectContent>
                      {developmentPlans.map((plan) => (
                        <SelectItem key={plan.id} value={plan.id.toString()}>
                          <div className="flex flex-col">
                            <span className="font-medium">{plan.title}</span>
                            {plan.description && (
                              <span className="text-xs text-muted-foreground">
                                {plan.description}
                              </span>
                            )}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {/* Development Goal Selection */}
              {selectedPlanId && (
                <div className="space-y-2">
                  <Label htmlFor="goal">Select Development Goal *</Label>
                  <Select
                    value={selectedGoalId?.toString() || ""}
                    onValueChange={(value) =>
                      setSelectedGoalId(parseInt(value))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select a development goal" />
                    </SelectTrigger>
                    <SelectContent>
                      {availableGoals.map((goal) => (
                        <SelectItem key={goal.id} value={goal.id.toString()}>
                          <div className="flex flex-col">
                            <span className="font-medium">{goal.title}</span>
                            {goal.description && (
                              <span className="text-xs text-muted-foreground">
                                {goal.description}
                              </span>
                            )}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {selectedGoal && (
                    <div className="mt-2 p-3 bg-blue-50 rounded-lg">
                      <div className="text-sm font-medium">
                        Selected Goal: {selectedGoal.title}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Priority: {selectedGoal.priority} | Status:{" "}
                        {selectedGoal.status}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Due Date */}
              <div className="space-y-2">
                <Label htmlFor="dueDate">Due Date *</Label>
                <Input
                  id="dueDate"
                  type="date"
                  value={actionDueDate}
                  onChange={(e) => setActionDueDate(e.target.value)}
                  className="w-full"
                />
              </div>

              {/* Resource Selection */}
              <div className="space-y-2">
                <Label>Course Resource (Optional)</Label>
                <CourseBrowser
                  onSelectResource={(resource) => setSelectedResource(resource)}
                  selectedResource={selectedResource}
                />
                {selectedResource && (
                  <div className="mt-2 p-3 bg-muted rounded-lg">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-sm">
                          {selectedResource.title}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          From: {selectedResource.courseName}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelectedResource(null)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </div>

              {/* Action Content */}
              <div className="space-y-2">
                <Label htmlFor="content">Action Item Description *</Label>
                <Textarea
                  id="content"
                  value={actionContent}
                  onChange={(e) => setActionContent(e.target.value)}
                  placeholder="Describe the action item, including specific steps and expected outcomes..."
                  className="min-h-[150px]"
                />
              </div>
            </div>
          </ScrollArea>

          {/* Submit Button */}
          <div className="flex justify-end gap-2 mt-4 pt-4 border-t">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={
                createActionMutation.isPending || updateActionMutation.isPending
              }
            >
              {createActionMutation.isPending ||
              updateActionMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  {selectedAction ? "Update Action" : "Create Action"}
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ActionPanel;
