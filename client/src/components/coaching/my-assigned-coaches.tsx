import { useQuery } from "@tanstack/react-query";
import { Coach, CoachLearnerAssignment } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Loader2, UserIcon, Calendar, ExternalLink, AlertCircle } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";

export default function MyAssignedCoaches() {
  const { toast } = useToast();
  const [expanded, setExpanded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Get current user ID
  const { data: currentUser } = useQuery<{ id: number; displayName: string; username: string; userType: string }>({
    queryKey: ["/api/users/me"],
  });
  
  const userId = currentUser?.id;

  // Fetch coach-learner assignments for this learner
  const { data: assignments, isLoading: loadingAssignments, error: assignmentsError } = useQuery<{
    success: boolean;
    data: CoachLearnerAssignment[];
  }>({
    queryKey: ["/api/coach-learner-assignments/my-coaches"],
    enabled: !!userId
  });

  // Get detailed info for each assigned coach - only if we have assignments
  const { data: coachesResponse, isLoading: loadingCoaches, error: coachesError } = useQuery<{
    success: boolean;
    data: Coach[];
  }>({
    queryKey: ["/api/coaches"],
    enabled: !!userId
  });

  useEffect(() => {
    // Reset error when data changes
    setError(null);
    
    if (assignmentsError) {
      console.error("Error loading coach assignments:", assignmentsError);
      setError("Unable to load your assigned coaches");
    }
    
    if (coachesError) {
      console.error("Error loading coaches:", coachesError);
      setError("Unable to load coach information");
    }
  }, [assignmentsError, coachesError]);

  // Process assignments to get full coach details
  const assignedCoaches = assignments?.success && coachesResponse?.success ? 
    (assignments.data || []).map(assignment => {
      const coach = (coachesResponse.data || []).find(c => c.id === assignment.coachId);
      if (!coach) {
        console.log(`No coach found for assignment with coachId ${assignment.coachId}`);
      }
      return {
        ...assignment,
        coachDetails: coach
      };
    }).filter(assignment => !!assignment.coachDetails) : [];

  const isLoading = loadingAssignments || loadingCoaches;

  // Only show a preview when not expanded
  const displayedCoaches = !assignedCoaches ? [] : 
    expanded ? assignedCoaches : assignedCoaches.slice(0, 3);
  const hasMore = !expanded && assignedCoaches && assignedCoaches.length > 3;

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserIcon className="h-5 w-5" />
            My Coaches
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex justify-center p-4">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserIcon className="h-5 w-5" />
            My Coaches
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center gap-2 p-4 text-destructive">
            <AlertCircle className="h-5 w-5" />
            <span>{error}</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <UserIcon className="h-5 w-5" />
          My Coaches {assignedCoaches && assignedCoaches.length > 0 && 
            <Badge variant="secondary">{assignedCoaches.length}</Badge>}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {!assignedCoaches || assignedCoaches.length === 0 ? (
          <div className="text-center p-4 text-muted-foreground">
            You don't have any assigned coaches yet.
          </div>
        ) : (
          <div className="space-y-3">
            {displayedCoaches.map(assignment => (
              <div key={assignment.id} className="flex items-center gap-3 p-3 bg-secondary/20 rounded-md">
                <Avatar className="h-10 w-10">
                  {assignment.coachDetails?.profileImage ? (
                    <AvatarImage src={assignment.coachDetails.profileImage} alt={assignment.coachDetails.name || ""} />
                  ) : (
                    <AvatarFallback>
                      {(assignment.coachDetails?.name || "").substring(0, 2).toUpperCase()}
                    </AvatarFallback>
                  )}
                </Avatar>
                <div className="flex-1">
                  <div className="font-medium">
                    {assignment.coachDetails?.name}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {assignment.coachDetails?.expertiseAreas?.join(', ') || 'Coach'}
                  </div>
                </div>
                <Link to={`/coaching/schedule/${assignment.coachId}`}>
                  <Button variant="outline" size="sm" className="whitespace-nowrap">
                    <Calendar className="mr-1 h-4 w-4" />
                    Schedule
                  </Button>
                </Link>
                <Link to={`/coaching/profile/${assignment.coachId}`}>
                  <Button variant="ghost" size="sm" className="px-2">
                    <ExternalLink className="h-4 w-4" />
                  </Button>
                </Link>
              </div>
            ))}
            
            {hasMore && (
              <Button 
                variant="ghost" 
                className="w-full text-center mt-2" 
                onClick={() => setExpanded(true)}
              >
                Show all {assignedCoaches.length} coaches
              </Button>
            )}
            
            {expanded && assignedCoaches.length > 3 && (
              <Button 
                variant="ghost" 
                className="w-full text-center mt-2" 
                onClick={() => setExpanded(false)}
              >
                Show less
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}