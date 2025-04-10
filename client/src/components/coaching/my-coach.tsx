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
    <div className="grid gap-8">
      {assignedCoaches.map(({ coach }) => (
        <Card
          key={coach.id}
          className="flex flex-col cursor-pointer hover:shadow-lg transition-shadow border border-blue-100 overflow-hidden max-w-3xl mx-auto"
          onClick={(e) => {
            e.stopPropagation();
            window.location.href = `/coaching/profile/${coach.id}`;
          }}
        >
          <div className="flex items-start p-6">
            <Avatar className="h-20 w-20 mr-6 border-2 border-white">
              <AvatarImage src={coach.profileImage || undefined} alt={coach.name} />
              <AvatarFallback className="bg-[#04aac4] text-white text-xl">{(coach.name || "Coach").split(' ').map(n => n[0]).join('')}</AvatarFallback>
            </Avatar>
            <div className="flex-1 overflow-hidden">
              <h3 className="text-2xl font-semibold">Coach {coach.name || coach.userId}</h3>
              <div className="flex gap-2 flex-wrap mt-1 mb-2">
                {coach.expertiseAreas?.map((area, index) => (
                  <span 
                    key={index} 
                    className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-[#04aac4]/10 text-[#04aac4] font-medium"
                  >
                    {area}
                  </span>
                ))}
              </div>
              <p className="text-gray-600 text-sm mt-2">{coach.bio}</p>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 px-6 py-4 border-t border-blue-50 bg-gray-50/50">
            {coach.languages && coach.languages.length > 0 && (
              <div>
                <p className="text-sm">
                  <span className="font-medium text-[#04aac4]">Languages:</span>{" "}
                  {coach.languages?.join(", ")}
                </p>
              </div>
            )}
            
            <div>
              <p className="text-sm">
                <span className="font-medium text-[#04aac4]">Certifications:</span>{" "}
                {coach.certifications?.join(", ") || "ICF Certified Coach"}
              </p>
            </div>
            
            <div>
              <p className="text-sm">
                <span className="font-medium text-[#04aac4]">Experience:</span>{" "}
                {coach.briefProfile || "Professional Coach"}
              </p>
            </div>
          </div>
          
          <div className="p-6 pt-4">
            <Link to={`/coaching/schedule/${coach.id}`} className="w-full" onClick={(e) => e.stopPropagation()}>
              <Button className="w-full bg-[#fa6793] hover:bg-[#fa6793]/90 text-white py-5 text-base">
                <Calendar className="mr-2 h-5 w-5" />
                Schedule Session
              </Button>
            </Link>
          </div>
        </Card>
      ))}
    </div>
  );
}