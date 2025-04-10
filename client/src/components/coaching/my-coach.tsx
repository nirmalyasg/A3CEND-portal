import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Coach, CoachLearnerAssignment } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Loader2, Calendar, Eye } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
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
  
  const navigate = useNavigate();

  return (
    <div className="grid gap-8">
      {assignedCoaches.map(({ coach }) => (
        <Card
          key={coach.id}
          className="flex flex-col hover:shadow-lg transition-shadow border border-blue-100 overflow-hidden max-w-3xl mx-auto"
        >
          <div className="flex flex-col items-center p-6 border-b border-blue-50">
            <Avatar className="h-28 w-28 mb-4 border-3 border-[#04aac4]">
              <AvatarImage src={coach.profileImage || undefined} alt={coach.name} />
              <AvatarFallback className="bg-[#04aac4] text-white text-xl">{(coach.name || "Coach").split(' ').map(n => n[0]).join('')}</AvatarFallback>
            </Avatar>
            <div className="text-center w-full">
              <h3 className="text-2xl font-semibold text-gray-800">Coach {coach.name || coach.userId}</h3>
              <div className="flex gap-2 flex-wrap mt-2 mb-2 justify-center">
                {coach.expertiseAreas?.map((area, index) => (
                  <span 
                    key={index} 
                    className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-[#04aac4]/10 text-[#04aac4] font-medium"
                  >
                    {area}
                  </span>
                ))}
              </div>
              <p className="text-gray-600 text-sm mt-2 line-clamp-3">{coach.bio}</p>
            </div>
          </div>
          
          <div className="px-6 py-3 bg-gray-50/50">
            <div className="grid grid-cols-1 gap-2">
              {coach.languages && coach.languages.length > 0 && (
                <p className="text-sm">
                  <span className="font-medium text-[#04aac4]">Languages:</span>{" "}
                  {coach.languages?.join(", ")}
                </p>
              )}
              
              {coach.certifications && (
                <p className="text-sm">
                  <span className="font-medium text-[#04aac4]">Certifications:</span>{" "}
                  {coach.certifications?.join(", ") || "ICF Certified Coach"}
                </p>
              )}
              
              <p className="text-sm">
                <span className="font-medium text-[#04aac4]">Experience:</span>{" "}
                {coach.briefProfile || "Professional Coach"}
              </p>
            </div>
          </div>
          
          <div className="p-5 grid grid-cols-2 gap-3">
            <Link 
              to={`/coaching/schedule/${coach.id}`} 
              onClick={(e) => e.stopPropagation()}
              className="w-full"
            >
              <Button 
                className="w-full bg-[#fa6793] hover:bg-[#fa6793]/90 text-white"
              >
                <Calendar className="mr-2 h-4 w-4" />
                Schedule Session
              </Button>
            </Link>
            
            <Button
              variant="outline"
              className="w-full border-[#04aac4] text-[#04aac4] hover:bg-[#04aac4]/10"
              onClick={(e) => {
                e.stopPropagation();
                navigate(`/coaching/profile/${coach.id}`);
              }}
            >
              <Eye className="mr-2 h-4 w-4" />
              View Profile
            </Button>
          </div>
        </Card>
      ))}
    </div>
  );
}