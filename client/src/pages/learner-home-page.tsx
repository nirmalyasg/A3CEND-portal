import React, { useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useQuery } from "@tanstack/react-query";
import { LearnerWelcomeDashboard } from "@/components/onboarding";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import { useNavigate } from "react-router-dom";
import AvatarSimulatorDashboard from "./avatar-simulator/dashboard/page";
import { isFeatureLive } from "@/lib/utils";

export default function LearnerHomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  // Redirect admin users to the new admin dashboard
  useEffect(() => {
    if (user?.isAdmin) {
      navigate("/admin/dashboard");
    } else if (user?.userType === "coach") {
      navigate("/coach-dashboard");
    } else if (user?.userType === "coaching_company") {
      navigate("/coaching-company/dashboard");
    }
  }, [user, navigate]);

  // If user is admin, coach, or coaching company, show loading state while redirecting
  if (user?.isAdmin || user?.userType === "coach" || user?.userType === "coaching_company") {
    return (
      <div className="flex items-center justify-center h-screen">
        Redirecting...
      </div>
    );
  }

  // Fetch user profile data
  const { data: profile, isLoading: isLoadingProfile } = useQuery({
    queryKey: ["/api/profiles", user?.id],
    enabled: !!user?.id,
  });

  return (
    <ModernDashboardLayout>
      <div className="container p-4 mx-auto">
        <LearnerWelcomeDashboard />
        {isFeatureLive() && <AvatarSimulatorDashboard />}
      </div>
    </ModernDashboardLayout>
  );
}
