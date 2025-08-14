


  import { useAuth } from "@/hooks/use-auth";
  import { Loader2 } from "lucide-react";
  import { useLocation } from "wouter";
  import { useEffect, useState } from "react";
  import React from "react";

  interface ProtectedRouteProps {
    children: React.ReactNode;
  }

  export function ProtectedRoute({ children }: ProtectedRouteProps) {
    // States to manage auth context readiness
    const [authRetries, setAuthRetries] = useState(0);
    const [location, setLocation] = useLocation();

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
      // If the context isn't ready yet, we'll handle this case
      console.log("Auth context not ready yet, waiting...");
      authContextError = true;

      // After a maximum number of retries, we'll redirect to the auth page
      if (authRetries > 10) {
        React.useEffect(() => {
          setLocation("/auth");
        }, [setLocation]);
        return (
          <div className="flex items-center justify-center min-h-screen">
            <Loader2 className="h-8 w-8 animate-spin text-border" />
          </div>
        );
      }

      // Increment retry counter and force re-render after a short delay
      useEffect(() => {
        const timer = setTimeout(() => {
          setAuthRetries(prev => prev + 1);
        }, 200);

        return () => clearTimeout(timer);
      }, [authRetries]);
    }

    // Show loading state if context isn't ready or auth is still loading
    if (authContextError || authLoading) {
      return (
        <div className="flex items-center justify-center min-h-screen">
          <Loader2 className="h-8 w-8 animate-spin text-border" />
        </div>
      );
    }

    // If no user is authenticated, redirect to auth page
    if (!authUser) {
      React.useEffect(() => {
        setLocation("/auth");
      }, [setLocation]);
      return (
        <div className="flex items-center justify-center min-h-screen">
          <Loader2 className="h-8 w-8 animate-spin text-border" />
        </div>
      );
    }

    // User is authenticated, render children
    return <>{children}</>;
  }