import { useCoachCheck } from "@/components/coaching/coach-check";
import { Users2, Calendar, CheckSquare, Headphones, Home } from "lucide-react";

// Define the navigation item type
export interface NavItem {
  to: string;
  label: string;
  icon: any;
  adminOnly?: boolean;
  coach?: boolean;
  items?: NavItem[];
  onClick?: () => void;
}

/**
 * Get coaching sidebar menu items based on whether the user has an assigned coach
 */
export function useCoachingSidebarItems(): NavItem[] {
  const { hasAssignedCoach, isLoading } = useCoachCheck();
  
  // Return a different set of navigation items based on coach assignment status
  const coachingItems: NavItem[] = [
    { to: "/coaching/sessions", label: "My Coaching Sessions", icon: Calendar },
    { to: "/coaching/notes-and-actions", label: "Notes & Actions", icon: CheckSquare },
  ];
  
  // Add either "My Coach" or "Find Coaches" based on assignment
  if (hasAssignedCoach) {
    coachingItems.push({ to: "/coaching", label: "My Coach", icon: Headphones });
  } else {
    coachingItems.push({ to: "/coaching", label: "Find Coaches", icon: Users2 });
  }
  
  return coachingItems;
}