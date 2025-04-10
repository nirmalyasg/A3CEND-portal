import { useAuth } from "@/hooks/use-auth";
import { Loader2 } from "lucide-react";
import { Navigate, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";

interface ProtectedRouteProps {
  children: React.ReactNode;
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  // Use try-catch to safely attempt using the auth hook
  // If it fails due to context not being ready, we'll show a loading state
  const [isContextReady, setIsContextReady] = useState(false);
  const [authData, setAuthData] = useState<{ user: any; isLoading: boolean } | null>(null);
  const location = useLocation();

  useEffect(() => {
    try {
      const { user, isLoading } = useAuth();
      setAuthData({ user, isLoading });
      setIsContextReady(true);
    } catch (error) {
      console.log("Auth context not ready yet, waiting...");
      // We'll retry in the next render cycle
      const timer = setTimeout(() => {
        setIsContextReady(false); // Force a re-render
      }, 100);
      
      return () => clearTimeout(timer);
    }
  }, [isContextReady, location.pathname]);

  // If we haven't been able to safely use the hook yet, show loading
  if (!isContextReady || !authData) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-border" />
      </div>
    );
  }

  // Now we can safely use the data from the hook
  const { user, isLoading } = authData;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-border" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  return <>{children}</>;
}