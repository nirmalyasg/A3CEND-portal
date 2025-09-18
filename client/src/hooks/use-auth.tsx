import { createContext, ReactNode, useContext } from "react";
import {
  useQuery,
  useMutation,
  UseMutationResult,
} from "@tanstack/react-query";
import { User } from "@shared/schema";
import { getQueryFn, queryClient } from "../lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useNavigate, useSearchParams } from "react-router-dom";

type LoginData = {
  username: string;
  password: string;
};

type RegisterData = {
  username: string;
  password: string;
  email: string;
  displayName?: string;
  userType: "learner" | "coach" | "admin";
  passwordChangeRequired: boolean;
  // Additional fields for learner registration
  company?: string;
  department?: string;
  jobTitle?: string;
};

type AuthContextType = {
  user: User | null;
  isLoading: boolean;
  error: Error | null;
  loginMutation: UseMutationResult<User, Error, LoginData>;
  logoutMutation: UseMutationResult<void, Error, void>;
  registerMutation: UseMutationResult<User, Error, RegisterData>;
  logout: () => void;
  refetchUser: () => Promise<any>;
};

export const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { toast } = useToast();
  const [searchParams] = useSearchParams();
  const redirectTo = searchParams.get("redirect");

  const navigate = useNavigate();
  const {
    data: user,
    error,
    isLoading,
    refetch: refetchUser,
  } = useQuery<User | null, Error>({
    queryKey: ["/api/user"],
    queryFn: getQueryFn({ on401: "returnNull" }),
    retry: 3,
    staleTime: 5 * 60 * 1000, // 5 minutes
    refetchOnWindowFocus: true,
    refetchOnMount: true,
  });
  const loginMutation = useMutation({
    mutationFn: async (credentials: LoginData) => {
      try {
        const response = await fetch("/api/login", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify(credentials),
        });

        if (!response.ok) {
          switch (response.status) {
            case 400:
              throw new Error("Missing username or password");
            case 401:
              throw new Error("Invalid username or password");
            case 403:
              throw new Error("Access forbidden. Your cannot login from here.");
            case 500:
              throw new Error("Server error. Please try again later.");
            default:
              throw new Error(`Login failed with status ${response.status}`);
          }
        }

        const data = await response.json();
        return data;
      } catch (error) {
        throw new Error("Login failed. Please try again.");
      }
    },
    onSuccess: async (loggedInUser: User) => {
      queryClient.setQueryData(["/api/user"], loggedInUser);
      queryClient.invalidateQueries({ queryKey: ["/api/user"] });

      // Determine the target route based on user type and company assignment
      let targetRoute = "/";

      if (loggedInUser.userType === "coach") {
        // Check if this coach is assigned to a company
        try {
          const response = await fetch("/api/coach/company-assignment", {
            credentials: "include",
          });

          if (response.ok) {
            const { isAssignedToCompany } = await response.json();
            targetRoute = isAssignedToCompany
              ? "/company-coach-dashboard"
              : "/coach-dashboard";
          } else {
            // Fallback to regular coach dashboard
            targetRoute = "/coach-dashboard";
          }
        } catch (error) {
          console.error("Error checking coach company assignment:", error);
          targetRoute = "/coach-dashboard";
        }
      } else if (loggedInUser.userType === "coaching_company") {
        targetRoute = "/coaching-company/dashboard";
      }

      sessionStorage.setItem("loginRedirectPath", targetRoute);

      // The actual navigation will be handled by the AuthPage component
      // This prevents the full page refresh issue
    },
    onError: (error: Error) => {
      toast({
        title: "Login failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const registerMutation = useMutation({
    mutationFn: async (credentials: RegisterData) => {
      try {
        const response = await fetch("/api/register", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify(credentials),
        });

        if (!response.ok) {
          throw new Error(
            "Registration failed. Please try a different username.",
          );
        }
        if (!response.ok) {
          switch (response.status) {
            case 403:
              throw new Error(
                "Access forbidden. Your cannot register from here.",
              );
            case 500:
              throw new Error("Registration failed. Please try again later.");
            default:
              throw new Error(
                "Registration failed. Please try a different username.",
              );
          }
        }
        const data = await response.json();
        return data;
      } catch (error) {
        throw new Error("Registration failed. Please try again.");
      }
    },
    onSuccess: (registeredUser: User) => {
      queryClient.setQueryData(["/api/user"], registeredUser);
      queryClient.invalidateQueries({ queryKey: ["/api/user"] });

      if (registeredUser.userType === "coaching_company") {
        return registeredUser;
      }
      // Determine redirect path based on user type
      const redirectPath =
        registeredUser.userType === "coach" ? "/coach-dashboard" : "/";

      // Store the target route in sessionStorage for the AuthPage to use
      sessionStorage.setItem("loginRedirectPath", redirectPath);
      // try {

      //   if (
      //     window.location.pathname === "/auth" &&
      //     redirectTo &&
      //     registeredUser.userType === "learner"
      //   ) {
      //     console.log({
      //       path: window.location.pathname,
      //       redirectTo,
      //       type: registeredUser.userType,
      //     });
      //     navigate(redirectTo);
      //     return;
      //   }
      // } catch (e) {
      //   console.log(e);
      // }
      // Use React Router for navigation within the SPA
      navigate(redirectPath);
    },
    onError: (error: Error) => {
      toast({
        title: "Registration failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const logoutMutation = useMutation({
    mutationFn: async () => {
      try {
        console.log(
          "Attempting to logout...",
          user,
          user.userType === "coaching_company" || user.userType === "coach",
        );
        // Navigate to auth page first, then perform the server logout
        // This prevents the dashboard flicker issue
        if (user.userType === "coaching_company" || user.userType === "coach") {
          navigate("/coaching-company/register");
        } else {
          navigate("/auth");
        }

        const response = await fetch("/api/logout", {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
        });

        // Always consider logout successful, even if there's an error
        // This prevents users from being stuck if server has issues
        try {
          const data = await response.json();
          console.log("Logout response:", data);
        } catch (parseError) {
          console.log("No JSON in response, but continuing with logout");
        }

        // Don't throw error even if response is not ok
        return;
      } catch (error) {
        console.error("Logout error:", error);
        // Don't throw error, just log it
        // Even if server fails, we'll still clear client-side session
        return;
      }
    },
    onSuccess: () => {
      console.log("Logout successful, clearing query cache");

      // Clear all authentication data from client
      queryClient.setQueryData(["/api/user"], null);
      queryClient.clear();

      // Force clear any cookies by setting expired cookie
      document.cookie =
        "connect.sid=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";

      // Store logout success flag in sessionStorage
      sessionStorage.setItem("logoutSuccess", "true");
    },
    onError: (error: Error) => {
      console.error("Logout error in onError handler:", error);

      // Even if there's an error, still try to clear the client state
      queryClient.setQueryData(["/api/user"], null);
      queryClient.clear();

      toast({
        title: "Logout may not be complete",
        description: "Please close all browser windows for complete logout.",
        variant: "destructive",
      });

      // Store logout flag in sessionStorage even on error
      sessionStorage.setItem("logoutError", "true");
      sessionStorage.setItem("logoutSuccess", "true");
    },
  });

  const logout = () => {
    // Navigate to auth page first, then logout from server
    logoutMutation.mutate();
  };

  return (
    <AuthContext.Provider
      value={{
        user: user ?? null,
        isLoading,
        error,
        loginMutation,
        logoutMutation,
        registerMutation,
        logout,
        refetchUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
