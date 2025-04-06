import { useQuery } from "@tanstack/react-query";
import { User, CoachLearnerAssignment } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Loader2, Users } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useState } from "react";
import { Button } from "@/components/ui/button";

interface AssignedLearnersListProps {
  coachId: number;
}

export default function AssignedLearnersList({ coachId }: AssignedLearnersListProps) {
  const { toast } = useToast();
  const [expanded, setExpanded] = useState(false);

  // Fetch coach-learner assignments for this coach
  const { data: assignments, isLoading: loadingAssignments } = useQuery<CoachLearnerAssignment[]>({
    queryKey: ["/api/coach-learner-assignments/coach", coachId],
    queryFn: async () => {
      const response = await apiRequest(`/api/coach-learner-assignments/coach/${coachId}`);
      if (!response.ok) {
        throw new Error("Failed to fetch learner assignments");
      }
      const data = await response.json();
      return data.data || [];
    },
    enabled: !!coachId
  });

  // Get detailed info for each assigned learner
  const { data: learners, isLoading: loadingLearners } = useQuery<User[]>({
    queryKey: ["/api/users", { userType: "learner" }],
    queryFn: async () => {
      const response = await apiRequest("/api/users?userType=learner");
      if (!response.ok) {
        throw new Error("Failed to fetch learners");
      }
      const data = await response.json();
      return data.data || [];
    },
    enabled: assignments && assignments.length > 0
  });

  // Get detailed learner information for each assignment
  const assignedLearners = assignments?.map(assignment => {
    const learner = learners?.find(l => l.id === assignment.learnerId);
    return {
      ...assignment,
      learnerDetails: learner
    };
  }).filter(assignment => assignment.learnerDetails) || [];

  const isLoading = loadingAssignments || loadingLearners;

  // Only show a preview when not expanded
  const displayedLearners = expanded ? assignedLearners : assignedLearners.slice(0, 5);
  const hasMore = !expanded && assignedLearners.length > 5;

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Assigned Learners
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

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Users className="h-5 w-5" />
          Assigned Learners {assignedLearners.length > 0 && <Badge variant="secondary">{assignedLearners.length}</Badge>}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {assignedLearners.length === 0 ? (
          <div className="text-center p-4 text-muted-foreground">
            No learners assigned to this coach yet.
          </div>
        ) : (
          <div className="space-y-3">
            {displayedLearners.map(assignment => (
              <div key={assignment.id} className="flex items-center gap-3 p-2 hover:bg-secondary/40 rounded-md">
                <Avatar className="h-9 w-9">
                  {assignment.learnerDetails?.profileImage ? (
                    <AvatarImage src={assignment.learnerDetails.profileImage} alt={assignment.learnerDetails.displayName || ""} />
                  ) : (
                    <AvatarFallback>
                      {(assignment.learnerDetails?.displayName || assignment.learnerDetails?.username || "").substring(0, 2).toUpperCase()}
                    </AvatarFallback>
                  )}
                </Avatar>
                <div>
                  <div className="font-medium">
                    {assignment.learnerDetails?.displayName || assignment.learnerDetails?.username}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {assignment.learnerDetails?.email}
                  </div>
                </div>
                <Badge 
                  variant={assignment.status === "active" ? "default" : "secondary"}
                  className="ml-auto"
                >
                  {assignment.status}
                </Badge>
              </div>
            ))}
            
            {hasMore && (
              <Button 
                variant="ghost" 
                className="w-full text-center mt-2" 
                onClick={() => setExpanded(true)}
              >
                Show all {assignedLearners.length} learners
              </Button>
            )}
            
            {expanded && assignedLearners.length > 5 && (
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