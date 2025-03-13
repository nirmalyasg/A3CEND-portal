import { cn } from "@/lib/utils";
import { ReactNode } from "react";

interface DashboardLayoutProps {
  children: ReactNode;
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto py-4 space-y-4">
        {children}
      </div>
    </div>
  );
}