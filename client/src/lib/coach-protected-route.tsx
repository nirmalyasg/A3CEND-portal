import { useAuth } from "@/hooks/use-auth";
import { Loader2 } from "lucide-react";
import { Navigate, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";

interface CoachingProtectedRouteProps {
  children: React.ReactNode;
}

export function CoachProtectedRoute({ children }: CoachingProtectedRouteProps) {
  const [authRetries, setAuthRetries] = useState(0);
  const location = useLocation();

  let authUser = null;
  let authLoading = true;
  let authContextError = false;

  try {
    const auth = useAuth();
    authUser = auth.user;
    authLoading = auth.isLoading;
  } catch (error) {
    console.log("Auth context not ready yet, waiting...");
    authContextError = true;

    if (authRetries > 10) {
      console.log(
        "No user authenticated, redirecting to coaching-company/register...",
        authRetries,
      );
      return (
        <Navigate
          to="/coaching-company/register"
          replace
          state={{ from: location }}
        />
      );
    }

    useEffect(() => {
      const timer = setTimeout(() => {
        setAuthRetries((prev) => prev + 1);
      }, 200);
      return () => clearTimeout(timer);
    }, [authRetries]);
  }
  console.log("authLoading", authLoading, "authContextError", authContextError);
  if (authContextError || authLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-border" />
      </div>
    );
  }

  if (!authUser) {
    console.log(
      "No user authenticated, redirecting to coaching-company/register...",
    );
    return (
      <Navigate
        to="/coaching-company/register"
        replace
        state={{ from: location }}
      />
    );
  }

  return <>{children}</>;
}
