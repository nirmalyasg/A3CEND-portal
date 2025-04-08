import React from "react";
import { useAuth } from "@/hooks/use-auth";
import { useQuery } from "@tanstack/react-query";
import { LearnerWelcomeDashboard } from "@/components/onboarding";
import DashboardLayout from "@/components/layout/dashboard-layout";

export default function LearnerHomePage() {
  const { user } = useAuth();
  
  // Fetch user profile data
  const { data: profile, isLoading: isLoadingProfile } = useQuery({
    queryKey: ["/api/profiles", user?.id],
    enabled: !!user?.id,
  });
  
  return (
    <DashboardLayout>
      <div className="container p-4 mx-auto">
        <LearnerWelcomeDashboard />
      </div>
    </DashboardLayout>
  );
}