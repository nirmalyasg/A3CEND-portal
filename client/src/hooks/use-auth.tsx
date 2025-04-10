import { createContext, ReactNode, useContext } from "react";
import {
  useQuery,
  useMutation,
  UseMutationResult,
} from "@tanstack/react-query";
import { User } from "@shared/schema";
import { getQueryFn, queryClient } from "../lib/queryClient";
import { useToast } from "@/hooks/use-toast";

type LoginData = {
  username: string;
  password: string;
};

type RegisterData = {
  username: string;
  password: string;
  email: string;
  displayName?: string;
  userType: 'learner' | 'coach' | 'admin';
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
};

export const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { toast } = useToast();
  const {
    data: user,
    error,
    isLoading,
  } = useQuery<User | null, Error>({
    queryKey: ["/api/user"],
    queryFn: getQueryFn({ on401: "returnNull" }),
  });

  const loginMutation = useMutation({
    mutationFn: async (credentials: LoginData) => {
      try {
        const response = await fetch('/api/login', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          credentials: 'include',
          body: JSON.stringify(credentials),
        });

        if (!response.ok) {
          throw new Error("Invalid username or password");
        }

        const data = await response.json();
        return data;
      } catch (error) {
        throw new Error("Login failed. Please try again.");
      }
    },
    onSuccess: (loggedInUser: User) => {
      queryClient.setQueryData(["/api/user"], loggedInUser);
      queryClient.invalidateQueries({ queryKey: ["/api/user"] });
      
      // Redirect based on user type
      if (loggedInUser.userType === 'coach') {
        window.location.href = '/coach-dashboard';
      } else if (loggedInUser.isAdmin) {
        window.location.href = '/'; // Redirect to home which has admin dashboard
      } else {
        window.location.href = '/';
      }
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
        const response = await fetch('/api/register', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          credentials: 'include',
          body: JSON.stringify(credentials),
        });

        if (!response.ok) {
          throw new Error("Registration failed. Please try a different username.");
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
      
      // Redirect based on user type
      if (registeredUser.userType === 'coach') {
        window.location.href = '/coach-dashboard';
      } else if (registeredUser.isAdmin) {
        window.location.href = '/'; // Redirect to home which has admin dashboard
      } else {
        window.location.href = '/';
      }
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
        console.log("Attempting to logout...");
        const response = await fetch('/api/logout', {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json'
          }
        });

        const data = await response.json();
        console.log("Logout response:", data);
        
        if (!response.ok) {
          throw new Error(data.message || "Logout failed");
        }
        
        return data;
      } catch (error) {
        console.error("Logout error:", error);
        throw new Error("Logout failed. Please try again.");
      }
    },
    onSuccess: () => {
      console.log("Logout successful, clearing query cache");
      queryClient.setQueryData(["/api/user"], null);
      queryClient.clear();
      
      // Adding a short delay before redirect to ensure the session is fully cleared
      setTimeout(() => {
        console.log("Redirecting to login page");
        window.location.href = '/auth';
      }, 100);
    },
    onError: (error: Error) => {
      console.error("Logout error in onError handler:", error);
      toast({
        title: "Logout failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const logout = () => {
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