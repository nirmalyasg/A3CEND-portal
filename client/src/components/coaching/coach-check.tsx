import { useQuery } from "@tanstack/react-query";
import { Coach, CoachLearnerAssignment } from "@shared/schema";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest } from "@/lib/queryClient";

// Define the return type for the component
interface CoachCheckResult {
  hasAssignedCoach: boolean;
  assignedCoaches: CoachLearnerAssignment[];
  isLoading: boolean;
}

/**
 * Hook to check if a learner has an assigned coach
 * This is used to determine whether to show "My Coach" or "Find Coaches" in the sidebar
 */
export function useCoachCheck(): CoachCheckResult {
  const { user } = useAuth();
  
  // Query for learner's coach assignments
  const { data: assignments, isLoading } = useQuery<{ success: boolean; data: CoachLearnerAssignment[] }>({
    queryKey: ["/api/coach-learner-assignments/my-coaches"],
    enabled: !!user?.id && user?.userType !== 'coach', // Only enabled for non-coach users
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
  });
  
  const assignedCoaches = assignments?.success ? assignments.data : [];
  const hasAssignedCoach = !!assignedCoaches.length;
  
  return {
    hasAssignedCoach,
    assignedCoaches,
    isLoading
  };
}