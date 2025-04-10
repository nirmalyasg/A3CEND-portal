import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Coach, CoachLearnerAssignment } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Loader2, Calendar } from "lucide-react";
import { Link } from "react-router-dom";
import { apiRequest } from "@/lib/queryClient";

interface MyCoachProps {
  userId: number;
}

export default function MyCoach({ userId }: MyCoachProps) {
  // Fetch coach-learner assignments for this learner
  const { data: assignmentsResponse, isLoading: loadingAssignments } = useQuery<{ success: boolean, data: CoachLearnerAssignment[] }>({
    queryKey: ["/api/coach-learner-assignments/my-coaches"],
    enabled: !!userId
  });
  
  // Get the assignments data
  const assignments = assignmentsResponse?.success ? assignmentsResponse.data : [];
  
  // Get detailed info for the assigned coach(es)
  const { data: coaches, isLoading: loadingCoaches } = useQuery<Coach[]>({
    queryKey: ["/api/coaches"],
    enabled: assignments && assignments.length > 0
  });
  
  const isLoading = loadingAssignments || loadingCoaches;
  
  if (isLoading) {
    return (
      <div className="flex justify-center py-8">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }
  
  // No assigned coaches
  if (!assignments || assignments.length === 0) {
    return (
      <div className="text-center py-8">
        <p className="text-muted-foreground">
          You don't have any assigned coaches yet.
        </p>
      </div>
    );
  }
  
  // Filter and match coaches with assignments
  const assignedCoaches = assignments
    .map(assignment => {
      const coach = coaches?.find(c => c.id === assignment.coachId);
      return coach ? { assignment, coach } : null;
    })
    .filter(Boolean) as { assignment: CoachLearnerAssignment, coach: Coach }[];
  
  return (
    <div className="grid gap-6 md:grid-cols-2">
      {assignedCoaches.map(({ coach }) => (
        <Card
          key={coach.id}
          className="flex flex-col cursor-pointer hover:shadow-lg transition-shadow border border-blue-100 overflow-hidden"
          onClick={(e) => {
            e.stopPropagation();
            window.location.href = `/coaching/profile/${coach.id}`;
          }}
        >
          <div className="flex items-start p-4">
            <Avatar className="h-16 w-16 mr-4 border-2 border-white">
              <AvatarImage src={coach.profileImage || undefined} alt={coach.name} />
              <AvatarFallback className="bg-[#04aac4] text-white">{(coach.name || "Coach").split(' ').map(n => n[0]).join('')}</AvatarFallback>
            </Avatar>
            <div className="flex-1 overflow-hidden">
              <h3 className="text-xl font-semibold">Coach {coach.name || coach.userId}</h3>
              <p className="text-gray-600 text-sm mt-1 line-clamp-2 overflow-hidden">{coach.bio}</p>
            </div>
          </div>
          
          {coach.languages && coach.languages.length > 0 && (
            <div className="px-4 py-2 border-t border-blue-50">
              <p className="text-sm">
                <span className="font-medium">Languages:</span>{" "}
                {coach.languages?.join(", ")}
              </p>
            </div>
          )}
          
          <div className="p-4 pt-2">
            <Link to={`/coaching/schedule/${coach.id}`} className="w-full" onClick={(e) => e.stopPropagation()}>
              <Button className="w-full bg-[#fa6793] hover:bg-[#fa6793]/90 text-white">
                <Calendar className="mr-2 h-4 w-4" />
                Schedule Session
              </Button>
            </Link>
          </div>
        </Card>
      ))}
    </div>
  );
}