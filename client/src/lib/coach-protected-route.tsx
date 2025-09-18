import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useEffect } from "react";

interface CoachProtectedRouteProps {
  children: React.ReactNode;
}

export function CoachProtectedRoute({ children }: CoachProtectedRouteProps) {
  const { user, loading } = useAuth();
  const [, navigate] = useLocation();

  useEffect(() => {
    if (!loading && user) {
      // Check if user is coach or admin
      const isCoachOrAdmin = user.userType === 'coach' || user.isAdmin;
      
      if (!isCoachOrAdmin) {
        navigate('/');
      }
    }
  }, [user, loading, navigate]);

  // Show loading while checking auth
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  // Redirect if not authenticated
  if (!user) {
    navigate('/coaching-company/register');
    return null;
  }

  // Check if user is coach or admin
  const isCoachOrAdmin = user.userType === 'coach' || user.isAdmin;
  
  if (!isCoachOrAdmin) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h2 className="text-xl font-semibold mb-2">Access Denied</h2>
          <p className="text-gray-600">You need coach or admin permissions to access this page.</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}