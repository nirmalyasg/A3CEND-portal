import { useAuth } from "@/hooks/use-auth";
import { Loader2 } from "lucide-react";
import { Navigate, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";

interface ProtectedRouteProps {
  children: React.ReactNode;
}

export function LearnerProtectedRoute({ children }: ProtectedRouteProps) {
  // States to manage auth context readiness
  const [authRetries, setAuthRetries] = useState(0);
  const location = useLocation();

  // This is safe since it's at the top level of the component
  let authUser = null;
  let authLoading = true;
  let authContextError = false;

  try {
    // Attempt to use the auth hook at the component's top level
    const auth = useAuth();
    authUser = auth.user;
    authLoading = auth.isLoading;
  } catch (error) {
    console.error("Error using auth hook:", error);
    authContextError = true;
  }
  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-border" />
      </div>
    );
  }
    // If user is not an admin, redirect to unauthorized page
   if (authUser?.userType !== "learner"){
     return <Navigate to="/" replace state={{ from: location }} />;
   }

  // User is authenticated, render children
  return <>{children}</>;
}
