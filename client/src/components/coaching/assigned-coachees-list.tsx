import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Target, Calendar, Clock, Brain } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { User } from "@shared/schema";
import { UserProfileCard } from "@/pages/user-profile";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  goals?: T;
  message?: string;
}

export interface CoachLearnerAssignment {
  id: number;
  coachId: number;
  learnerId: number;
  assignedById: number;
  status: string;
  createdAt: string;
  updatedAt: string;
  learner?: User;
}

interface AssignedCoacheesListProps {
  coachId: number;
  onSelectLearner?: (learnerId: number) => void;
  selectedLearnerId?: number;
}

interface Goal {
  id: number;
  title: string;
  description: string;
  status: string;
  progress: number;
  startDate?: string;
  targetCompletionDate?: string;
  planId: number;
  planTitle: string;
  dueDate?: string;
}

export default function AssignedCoacheesList({
  coachId,
  onSelectLearner,
  selectedLearnerId,
}: AssignedCoacheesListProps) {
  const navigate = useNavigate();
  const [selectedLearnerForGoals, setSelectedLearnerForGoals] = useState<
    number | null
  >(null); 
  const [goalsDialogOpen, setGoalsDialogOpen] = useState(false);
  console.log({ selectedLearnerId })
  // Fetch the coach's assigned learners with user details
  console.log(`[AssignedCoacheesList] Initializing for coach ID: ${coachId}`);
  const {
    data: assignmentsResponse,
    isLoading,
    error,
    refetch,
  } = useQuery<ApiResponse<CoachLearnerAssignment[]>>({
    // Use the same endpoint that assign-learners-dialog.tsx uses
    queryKey: [`/api/coach-learner-assignments/coach/${coachId}`],
    enabled: !!coachId,
  });
 

 
  // Handle errors gracefully
  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Assigned Coachees</CardTitle>
          <CardDescription>Manage your assigned coachees</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-destructive">
            Error loading assigned coachees: {(error as Error).message}
            <Button
              variant="secondary"
              size="sm"
              className="ml-2"
              onClick={() => refetch()}
            >
              Retry
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Format date for display
  const formatDate = (dateString: string | null | undefined) => {
    if (!dateString) return "No due date";
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  // Status badge color mapping
  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case "completed":
        return "bg-green-100 text-green-800";
      case "in progress":
        return "bg-blue-100 text-blue-800";
      case "not started":
        return "bg-gray-100 text-gray-800";
      case "overdue":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  // Progress indicator component
  const ProgressIndicator = ({ progress }: { progress: number }) => (
    <div className="w-full bg-gray-200 rounded-full h-2.5 mt-2">
      <div
        className="bg-primary h-2.5 rounded-full"
        style={{ width: `${progress}%` }}
      ></div>
    </div>
  );

  // Handle opening the linked goals dialog
  const handleViewLinkedGoals = (e: React.MouseEvent, learnerId: number) => {
    e.stopPropagation(); // Prevent selecting the learner
    setSelectedLearnerForGoals(learnerId);
    setGoalsDialogOpen(true);
    onSelectLearner && onSelectLearner(learnerId)  
  };

  // Handle AI Insights navigation
  const handleViewAIInsights = (e: React.MouseEvent, learnerId: number) => {
    e.stopPropagation(); // Prevent selecting the learner
    navigate(`/simple-ai-coach?coachee=${learnerId}`);
  };

  

  // Extract the assignments data
  const assignments = assignmentsResponse?.success
    ? assignmentsResponse.data || []
    : [];
 

   return (
    <>
      <Card className="h-full">
        <CardHeader className="pb-3">
          <CardTitle className="text-xl">Assigned Coachees</CardTitle>
          <CardDescription>
            You have {assignments?.length || 0} assigned coachees
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {" "}
          {/* Remove padding from card content for cleaner look */}
          {isLoading ? (
            // Loading skeleton
            <div className="p-4 space-y-4">
              {Array(3)
                .fill(0)
                .map((_, i) => (
                  <div key={i} className="flex items-center space-x-4">
                    <Skeleton className="h-12 w-12 rounded-full" />
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-[150px]" />
                      <Skeleton className="h-4 w-[100px]" />
                    </div>
                  </div>
                ))}
            </div>
          ) : assignments && assignments.length > 0 ? (
            // Display assigned coachees - use a table-like layout for better alignment
            <div className="divide-y divide-border">
              {assignments.map((assignment: CoachLearnerAssignment) => (
                <div
                  key={assignment.id}
                  className={`flex flex-row items-center justify-between px-4 py-3 hover:bg-muted/50 transition-colors ${
                    selectedLearnerId === assignment.learnerId ? "bg-muted" : ""
                  }`}
                >
                  <div
                    className="flex items-center gap-3 min-w-0 flex-1 cursor-pointer"
                    onClick={() =>
                      onSelectLearner && onSelectLearner(assignment.learnerId)
                    }
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onSelectLearner &&
                          onSelectLearner(assignment.learnerId);
                      }
                    }}
                    aria-pressed={selectedLearnerId === assignment.learnerId}
                  >
                    <Avatar className="h-10 w-10 flex-shrink-0">
                      <AvatarImage
                        src={assignment.learner?.profileImage || ""}
                        alt={assignment.learner?.displayName || "Coachee"}
                      />
                      <AvatarFallback className="text-sm">
                        {(assignment.learner?.displayName || "C").substring(
                          0,
                          1,
                        )}
                      </AvatarFallback>
                    </Avatar>

                    <div className="min-w-0 flex-1">
                      {" "}
                      {/* Use flex-1 to take remaining space */}
                      <div className="font-medium text-sm sm:text-base truncate">
                        {assignment.learner?.displayName || "Unknown Coachee"}
                      </div>
                      {/* Email with tooltip */}
                      {assignment.learner?.email && (
                        <TooltipProvider>
                          <Tooltip delayDuration={300}>
                            <TooltipTrigger asChild>
                              <div className="text-xs sm:text-sm text-muted-foreground truncate max-w-full">
                                {assignment.learner.email}
                              </div>
                            </TooltipTrigger>
                            <TooltipContent
                              side="bottom"
                              className="max-w-[300px]"
                            >
                              <p className="text-sm">
                                {assignment.learner.email}
                              </p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      )}
                    </div>
                  </div>

                  {/* Action buttons */}
                  <div className="flex gap-2 ml-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="whitespace-nowrap"
                      onClick={(e) =>
                        handleViewAIInsights(e, assignment.learnerId)
                      }
                    >
                      <Brain className="h-4 w-4 mr-1" />
                      AI Insights
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="whitespace-nowrap"
                      onClick={(e) =>
                        handleViewLinkedGoals(e, assignment.learnerId)
                      }
                    >
                      View Details
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            // No assigned coachees
            <div className="text-center py-8 text-muted-foreground">
              <p>You don't have any assigned coachees yet.</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Linked Goals Dialog */}
      <Dialog open={goalsDialogOpen} onOpenChange={setGoalsDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-scroll">
          <CoacheeDetails
            coachId={coachId}
            selectedLearnerId={selectedLearnerId}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}

export const CoacheeDetails = ({
  coachId,
  selectedLearnerId,}: {
  coachId: number;
  selectedLearnerId: number;
}) => {
  // const [selectedLearnerForGoals, setSelectedLearnerForGoals] = useState<
  //   number | null
  // >(null);
 
  // Fetch the coach's assigned learners with user details
  console.log(`[AssignedCoacheesList] Initializing for coach ID: ${coachId}`,{selectedLearnerId});
 
  // Fetch linked goals for the selected learner
  const { data: goalsResponse, isLoading: isLoadingGoals } = useQuery<
    ApiResponse<Goal[]>
  >({
    queryKey: [`/api/coach-linked-goals/learner/${selectedLearnerId}`],
    enabled: !!selectedLearnerId ,
  });

  // Format date for display
  const formatDate = (dateString: string | null | undefined) => {
    if (!dateString) return "No due date";
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  // Status badge color mapping
  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case "completed":
        return "bg-green-100 text-green-800";
      case "in progress":
        return "bg-blue-100 text-blue-800";
      case "not started":
        return "bg-gray-100 text-gray-800";
      case "overdue":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  // Progress indicator component
  const ProgressIndicator = ({ progress }: { progress: number }) => (
    <div className="w-full bg-gray-200 rounded-full h-2.5 mt-2">
      <div
        className="bg-primary h-2.5 rounded-full"
        style={{ width: `${progress}%` }}
      ></div>
    </div>
  );

   
 
 

  // Extract the goals data
  const goals = goalsResponse?.success ? goalsResponse.goals || [] : [];
 

  console.log({ selectedLearnerId, });
  return (
    <div>
      <Tabs defaultValue="profile" className="w-full">
        <TabsList className="grid grid-cols-2 my-4">
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="goals">Goals</TabsTrigger>
        </TabsList>
        <TabsContent value="profile">
          {selectedLearnerId && (
            <UserProfileCard
              userId={selectedLearnerId}
              showAction={false}
            />
          )}
        </TabsContent>
        <TabsContent value="goals">
          <div className="my-2">
            {/* <h3 className="text-xl font-semibold mb-2">
              Linked Goals for {getSelectedLearnerName()}
            </h3>
            <p className="text-muted-foreground text-sm">
              Goals that this coachee has linked to coaching sessions
            </p> */}
          </div>

          {isLoadingGoals ? (
            // Loading skeleton for goals
            <div className="space-y-4 py-4">
              {Array(2)
                .fill(0)
                .map((_, i) => (
                  <div key={i} className="space-y-2">
                    <Skeleton className="h-5 w-[200px]" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-[70%]" />
                  </div>
                ))}
            </div>
          ) : goals.length > 0 ? (
            // Display goals
            <div className="space-y-4 max-h-[60vh] overflow-y-auto py-2">
              {goals.map((goal: Goal) => (
                <div
                  key={goal.id}
                  className="border rounded-lg p-3 hover:bg-muted/30 transition-colors"
                >
                  <div className="flex justify-between items-start mb-2">
                    <h4 className="font-medium">{goal.title}</h4>
                    <Badge className={getStatusColor(goal.status)}>
                      {goal.status}
                    </Badge>
                  </div>

                  <p className="text-sm text-muted-foreground mb-2">
                    {goal.description}
                  </p>

                  <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <Target className="h-3.5 w-3.5" />
                      <span>Plan: {goal.planTitle}</span>
                    </div>

                    {goal.targetCompletionDate && (
                      <div className="flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        <span>
                          Due: {formatDate(goal.targetCompletionDate)}
                        </span>
                      </div>
                    )}

                    <div className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      <span>Progress: {goal.progress}%</span>
                    </div>
                  </div>

                  <ProgressIndicator progress={goal.progress} />
                </div>
              ))}
            </div>
          ) : (
            // No linked goals
            <div className="text-center py-8 text-muted-foreground">
              <p>This coachee has no goals linked to coaching sessions.</p>
              <p className="text-sm mt-2">
                Learners can link goals to coaching sessions when creating or
                editing goals.
              </p>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};
