import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardHeader, 
  CardTitle 
} from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger 
} from '@/components/ui/tooltip';
import { User } from '@shared/schema';

interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

interface CoachLearnerAssignment {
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

export default function AssignedCoacheesList({ coachId, onSelectLearner, selectedLearnerId }: AssignedCoacheesListProps) {
  // Fetch the coach's assigned learners with user details
  console.log(`[AssignedCoacheesList] Initializing for coach ID: ${coachId}`);
  const {
    data: assignmentsResponse,
    isLoading,
    error,
    refetch
  } = useQuery<ApiResponse<CoachLearnerAssignment[]>>({
    // Use the same endpoint that assign-learners-dialog.tsx uses
    queryKey: [`/api/coach-learner-assignments/coach/${coachId}`],
    enabled: !!coachId,
    onError: (err) => {
      console.error(`[AssignedCoacheesList] Query error for coach ${coachId}:`, err);
    }
  });
  
  // Log data and errors separately after the query initialization
  React.useEffect(() => {
    if (assignmentsResponse) {
      console.log(`[AssignedCoacheesList] Successfully fetched data for coach ${coachId}:`, assignmentsResponse);
    }
    if (error) {
      console.error(`[AssignedCoacheesList] Error fetching data for coach ${coachId}:`, error);
    }
  }, [assignmentsResponse, error, coachId]);

  // Handle errors gracefully
  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Assigned Coachees</CardTitle>
          <CardDescription>
            Manage your assigned coachees
          </CardDescription>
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

  // Extract the assignments data
  const assignments = assignmentsResponse?.success ? assignmentsResponse.data : [];

  return (
    <Card className="h-full">
      <CardHeader className="pb-3">
        <CardTitle className="text-xl">Assigned Coachees</CardTitle>
        <CardDescription>
          You have {assignments?.length || 0} assigned coachees
        </CardDescription>
      </CardHeader>
      <CardContent className="p-0"> {/* Remove padding from card content for cleaner look */}
        {isLoading ? (
          // Loading skeleton
          <div className="p-4 space-y-4">
            {Array(3).fill(0).map((_, i) => (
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
            {assignments.map((assignment) => (
              <div 
                key={assignment.id} 
                className={`flex flex-row items-center px-4 py-3 hover:bg-muted/50 transition-colors cursor-pointer ${
                  selectedLearnerId === assignment.learnerId ? 'bg-muted' : ''
                }`}
                onClick={() => onSelectLearner && onSelectLearner(assignment.learnerId)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectLearner && onSelectLearner(assignment.learnerId);
                  }
                }}
                aria-pressed={selectedLearnerId === assignment.learnerId}
              >
                <div className="flex items-center gap-3 min-w-0 w-full">
                  <Avatar className="h-10 w-10 flex-shrink-0">
                    <AvatarImage 
                      src={assignment.learner?.profileImage || ''} 
                      alt={assignment.learner?.displayName || 'Coachee'} 
                    />
                    <AvatarFallback className="text-sm">
                      {(assignment.learner?.displayName || 'C').substring(0, 1)}
                    </AvatarFallback>
                  </Avatar>
                  
                  <div className="min-w-0 flex-1"> {/* Use flex-1 to take remaining space */}
                    <div className="font-medium text-sm sm:text-base truncate">
                      {assignment.learner?.displayName || 'Unknown Coachee'}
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
                          <TooltipContent side="bottom" className="max-w-[300px]">
                            <p className="text-sm">{assignment.learner.email}</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    )}
                  </div>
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
  );
}