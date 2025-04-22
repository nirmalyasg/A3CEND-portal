import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardHeader, 
  CardTitle 
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger
} from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Calendar, Target, Clock } from 'lucide-react';

interface LinkedGoal {
  id: number;
  title: string;
  description: string;
  planId: number;
  planTitle: string; 
  learnerName: string;
  learnerId: number;
  dueDate: string | null;
  status: string;
  progress: number;
}

interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

interface LinkedGoalsListProps {
  coachId: number;
  selectedLearnerId?: number;
}

export default function LinkedGoalsList({ coachId, selectedLearnerId }: LinkedGoalsListProps) {
  const [expanded, setExpanded] = useState<string[]>([]);

  // Determine which endpoint to use based on whether a learner is selected
  const endpoint = selectedLearnerId 
    ? `/api/coach-linked-goals/learner/${selectedLearnerId}` 
    : '/api/coach-linked-goals';

  // Fetch linked goals
  const {
    data: goalsResponse,
    isLoading,
    error,
    refetch
  } = useQuery<ApiResponse<LinkedGoal[]>>({
    queryKey: [endpoint, coachId, selectedLearnerId],
    enabled: !!coachId,
  });

  // Handle errors gracefully
  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Linked Goals</CardTitle>
          <CardDescription>
            Goals that your coachees have linked to coaching sessions
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-destructive">
            Error loading linked goals: {(error as Error).message}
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

  // Extract the goals data based on whether we're getting single learner goals or all goals
  const goals = goalsResponse?.success 
    ? (selectedLearnerId 
        ? goalsResponse.data 
        : (goalsResponse.data && Array.isArray(goalsResponse.data) 
            ? goalsResponse.data 
            : []))
    : [];

  // Group goals by learner for better organization when viewing all learners
  const goalsByLearner = !selectedLearnerId && goals.length > 0 
    ? goals.reduce((acc, goal) => {
        const learnerId = goal.learnerId;
        if (!acc[learnerId]) {
          acc[learnerId] = {
            learnerName: goal.learnerName,
            goals: []
          };
        }
        acc[learnerId].goals.push(goal);
        return acc;
      }, {} as Record<number, { learnerName: string, goals: LinkedGoal[] }>)
    : null;

  // Format date for display
  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'No due date';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    });
  };

  // Status badge color mapping
  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'completed': return 'bg-green-100 text-green-800';
      case 'in progress': return 'bg-blue-100 text-blue-800';
      case 'not started': return 'bg-gray-100 text-gray-800';
      case 'overdue': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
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

  return (
    <Card className="h-full">
      <CardHeader className="pb-2">
        <CardTitle className="text-xl">
          {selectedLearnerId ? 'Linked Goals' : 'All Linked Goals'}
        </CardTitle>
        <CardDescription>
          {selectedLearnerId 
            ? 'Goals linked to coaching sessions for this coachee'
            : 'Goals that your coachees have linked to coaching sessions'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          // Loading skeleton
          <div className="space-y-4">
            {Array(3).fill(0).map((_, i) => (
              <div key={i} className="space-y-2">
                <Skeleton className="h-5 w-[200px]" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-[70%]" />
              </div>
            ))}
          </div>
        ) : goals.length > 0 ? (
          // Display goals
          <div className="space-y-4">
            {selectedLearnerId ? (
              // Single learner view - flat list of goals
              goals.map((goal) => (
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
                    
                    {goal.dueDate && (
                      <div className="flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        <span>Due: {formatDate(goal.dueDate)}</span>
                      </div>
                    )}
                    
                    <div className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      <span>Progress: {goal.progress}%</span>
                    </div>
                  </div>
                  
                  <ProgressIndicator progress={goal.progress} />
                </div>
              ))
            ) : (
              // All learners view - grouped by learner with accordion
              <Accordion
                type="multiple"
                value={expanded}
                onValueChange={setExpanded}
                className="space-y-2"
              >
                {Object.entries(goalsByLearner || {}).map(([learnerId, { learnerName, goals }]) => (
                  <AccordionItem 
                    key={learnerId} 
                    value={learnerId}
                    className="border rounded-md overflow-hidden"
                  >
                    <AccordionTrigger className="px-4 py-2 hover:bg-muted/30">
                      <div className="text-left">
                        <span className="font-medium">{learnerName}</span>
                        <span className="text-muted-foreground text-sm ml-2">
                          ({goals.length} goal{goals.length !== 1 ? 's' : ''})
                        </span>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="pt-0 pb-2 px-2">
                      <div className="space-y-2 mt-2">
                        {goals.map((goal, index) => (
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
                              
                              {goal.dueDate && (
                                <div className="flex items-center gap-1">
                                  <Calendar className="h-3.5 w-3.5" />
                                  <span>Due: {formatDate(goal.dueDate)}</span>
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
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            )}
          </div>
        ) : (
          // No linked goals
          <div className="text-center py-8 text-muted-foreground">
            <p>
              {selectedLearnerId 
                ? 'This coachee has no goals linked to coaching sessions.'
                : 'None of your coachees have linked goals to coaching sessions yet.'}
            </p>
            <p className="text-sm mt-2">
              Learners can link goals to coaching sessions when creating or editing goals.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}