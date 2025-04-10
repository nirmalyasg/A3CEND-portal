import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

// Fixed props interface to avoid type errors with Loader2
interface LoadingSpinnerProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function LoadingSpinner({ 
  className, 
  size = "md" 
}: LoadingSpinnerProps) {
  const sizeClasses = {
    sm: "h-4 w-4",
    md: "h-6 w-6",
    lg: "h-10 w-10",
  };

  return (
    <div className="flex items-center justify-center">
      <Loader2 
        className={cn(
          "animate-spin", 
          sizeClasses[size],
          className
        )}
      />
    </div>
  );
}