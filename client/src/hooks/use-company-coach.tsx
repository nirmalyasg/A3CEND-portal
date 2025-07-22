import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";

export function useCompanyCoach() {
  const { user } = useAuth();

  const { data, isLoading } = useQuery({
    queryKey: ["/api/coach/company-assignment"],
    queryFn: async () => {
      const response = await fetch("/api/coach/company-assignment", {
        credentials: "include"
      });
      if (!response.ok) {
        throw new Error("Failed to check company assignment");
      }
      return response.json();
    },
    enabled: user?.userType === "coach",
  });

  console.log('useCompanyCoach - API response:', data);
  console.log('useCompanyCoach - isAssignedToCompany:', data?.isAssignedToCompany);
  
  return {
    isCompanyCoach: data?.isAssignedToCompany || false,
    isLoading,
  };
}