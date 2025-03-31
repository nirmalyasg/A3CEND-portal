import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { 
  BookOpen, 
  GraduationCap, 
  Award, 
  Home, 
  FileCheck, 
  Video, 
  Users, 
  Settings, 
  UserCog,
  ChevronDown,
  ChevronRight,
  Layout,
  Library,
  BookMarked,
  Book,
  Layers,
  BarChart,
  Network,
  Users2,
  Briefcase,
  GitBranch,
  ListChecks,
  Calendar,
  ClipboardList,
  Clock,
  UserCircle,
  User
} from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { 
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { useState } from "react";
import { ForwardRefExoticComponent, RefAttributes } from "react";
import { LucideProps } from "lucide-react";

// Define types for navigation items
type NavIcon = ForwardRefExoticComponent<Omit<LucideProps, "ref"> & RefAttributes<SVGSVGElement>>;

interface NavSubItem {
  title: string;
  icon: NavIcon;
  href: string;
}

interface NavItemWithChildren {
  title: string;
  icon: NavIcon;
  items: (NavSubItem | NavItemWithChildren)[];
  href?: string;
}

interface NavItemWithoutChildren {
  title: string;
  icon: NavIcon;
  href: string;
  items?: never;
}

type NavItemType = NavItemWithChildren | NavItemWithoutChildren;

// Define common navigation structure
const navItems: NavItemType[] = [
  {
    title: "Dashboard",
    icon: Layout,
    href: "/",
  },
  {
    title: "Skills & Competencies",
    icon: Award,
    href: "/skills",
  },
  {
    title: "Learning",
    icon: Book,
    href: "/learning",
    items: [
      {
        title: "Courses",
        icon: BookOpen,
        href: "/courses",
      },
      {
        title: "Learning Paths",
        icon: BookMarked,
        href: "/learning-paths",
      },
      {
        title: "Webinars",
        icon: Video,
        href: "/webinars",
      }
    ]
  },
  {
    title: "Development",
    icon: GraduationCap,
    href: "/development",
    items: [
      {
        title: "Assessments",
        icon: FileCheck,
        href: "/assessments",
      },
      {
        title: "Development Plan",
        icon: GraduationCap,
        href: "/development-plan",
      },
      {
        title: "Assessment Analysis",
        icon: BarChart,
        href: "/assessment-analysis",
      }
    ]
  },
  {
    title: "Coaching",
    icon: Users,
    href: "/coaching",
  },
  {
    title: "My Profile",
    icon: User,
    href: "/user-profile",
  }
];

// Admin-only items that will be added to the navigation for admin users
const adminOnlyItems: NavItemType[] = [
  {
    title: "Administration",
    icon: Settings,
    items: [
      {
        title: "Employee Administration",
        icon: Users2,
        items: [
          {
            title: "Manage Employees",
            icon: UserCog,
            href: "/admin/employees",
          },
          {
            title: "Employee Cohorts",
            icon: Users,
            href: "/employee-cohorts",
          },
          {
            title: "Roles Management",
            icon: Briefcase,
            href: "/admin/roles",
          }
        ]
      },
      {
        title: "Coaching Management",
        icon: Users,
        items: [
          {
            title: "Coach Administration",
            icon: Settings,
            href: "/coaching-admin",
          },
          {
            title: "Coach Cohorts",
            icon: Briefcase,
            href: "/coaching/cohorts",
          }
        ]
      },
      {
        title: "System Configuration",
        icon: Settings,
        items: [
          {
            title: "Teams Configuration",
            icon: Users,
            href: "/teams-config",
          },
          {
            title: "Email Configuration",
            icon: Settings,
            href: "/email-test",
          }
        ]
      }
    ]
  }
];

// Coach-specific items 
const coachSpecificItems: NavItemType[] = [
  {
    title: "Coaching Sessions",
    icon: Calendar,
    href: "/coaching/sessions",
  },
  {
    title: "Notes & Actions",
    icon: ClipboardList,
    href: "/coaching/notes-and-actions",
  }
];

function NavItem({ item, isNested = false }: { item: NavItemType, isNested?: boolean }) {
  const [location] = useLocation();
  // Force all items to be expanded by default
  const [isOpen, setIsOpen] = useState(true);
  
  // Check if the current route matches any child item
  const isActiveParent = item.items?.some(subItem => 
    location === subItem.href || 
    (typeof subItem === 'object' && 'items' in subItem && 
      subItem.items?.some(grandChild => location === grandChild.href))
  );
  
  if (item.items) {
    return (
      <div className="relative">
        {/* Make the parent item clickable if it has an href */}
        {item.href && (
          <Button
            variant={location === item.href ? "secondary" : "ghost"}
            className="w-full justify-start mb-1"
            size="sm"
            asChild
          >
            <Link href={item.href}>
              <item.icon className="mr-2 h-4 w-4" />
              {item.title}
            </Link>
          </Button>
        )}
        
        <Collapsible 
          open={true} 
          defaultOpen={true}
          className="space-y-1"
        >
          {!item.href && (
            <CollapsibleTrigger asChild>
              <Button
                variant={isActiveParent ? "secondary" : "ghost"}
                className={cn(
                  "w-full justify-between",
                  isNested && "pl-6"
                )}
                size="sm"
                onClick={() => setIsOpen(!isOpen)}
              >
                <span className="flex items-center">
                  <item.icon className="mr-2 h-4 w-4" />
                  {item.title}
                </span>
                {isOpen ? (
                  <ChevronDown className="h-4 w-4" />
                ) : (
                  <ChevronRight className="h-4 w-4" />
                )}
              </Button>
            </CollapsibleTrigger>
          )}
          
          <CollapsibleContent className="space-y-1 pl-4">
            {item.items.map((subItem) => (
              <NavItem key={subItem.href || subItem.title} item={subItem} isNested={true} />
            ))}
          </CollapsibleContent>
        </Collapsible>
      </div>
    );
  }

  return (
    <Button
      variant={location === item.href ? "secondary" : "ghost"}
      className={cn(
        "w-full justify-start",
        isNested && "pl-6"
      )}
      size="sm"
      asChild
    >
      <Link href={item.href}>
        <item.icon className="mr-2 h-4 w-4" />
        {item.title}
      </Link>
    </Button>
  );
}

export default function Sidebar() {
  const { user } = useAuth();
  
  // Start with the common navigation items
  let navigationItems: NavItemType[] = [...navItems];
  
  // Add coach-specific items if the user is a coach
  if (user?.userType === 'coach') {
    // Insert coach-specific items after Dashboard
    navigationItems.splice(1, 0, ...coachSpecificItems);
  }
  
  // Add admin-only items if the user is an admin
  if (user?.isAdmin) {
    // Add admin items at the end of the navigation
    navigationItems = [...navigationItems, ...adminOnlyItems];
  }
  
  // Debug log to check what role the user has and which menu they're seeing
  console.log("Current user:", user);
  console.log("Navigation items:", navigationItems);

  return (
    <div className="border-r bg-card w-[240px] h-full">
      <ScrollArea className="h-full">
        <div className="space-y-2 p-4">
          {navigationItems.map((item) => (
            <NavItem key={item.href || item.title} item={item} />
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}