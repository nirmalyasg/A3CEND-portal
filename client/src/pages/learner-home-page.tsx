import React, { useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useQuery } from "@tanstack/react-query";
import { LearnerWelcomeDashboard } from "@/components/onboarding";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import { useNavigate } from "react-router-dom";

export default function LearnerHomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  // Fetch user profile data - must be before any early returns to follow React hooks rules
  const { data: profile, isLoading: isLoadingProfile } = useQuery({
    queryKey: ["/api/profiles", user?.id],
    enabled: !!user?.id,
  });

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

  return (
    <ModernDashboardLayout>
      <div className="container p-4 mx-auto">
        <LearnerWelcomeDashboard />
      </div>
    </ModernDashboardLayout>
  );
}
