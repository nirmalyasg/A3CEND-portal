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

// Define navigation items for each user role
const adminItems: NavItemType[] = [
  {
    title: "Dashboard",
    icon: Layout,
    href: "/",
  },
  {
    title: "Skills & Competencies",
    icon: Award,
    items: [
      {
        title: "Skill Framework",
        icon: GitBranch,
        href: "/skill-framework",
      },
      {
        title: "Skill Management",
        icon: ListChecks,
        href: "/skill-management",
      },
      {
        title: "Skill Analytics",
        icon: BarChart,
        href: "/skill-analytics",
      }
    ]
  },
  {
    title: "Learning",
    icon: Book,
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
    title: "Assessments",
    icon: FileCheck,
    href: "/assessments",
  },
  {
    title: "Coaching",
    icon: Users,
    href: "/coaching",
  },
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
  },
  {
    title: "My Profile",
    icon: User,
    href: "/user-profile",
  }
];

const coachItems: NavItemType[] = [
  {
    title: "Coach Dashboard",
    icon: Layout,
    href: "/coach-dashboard",
  },
  {
    title: "My Profile",
    icon: UserCircle,
    href: "/coaching-profile",
  },
  {
    title: "Coaching Sessions",
    icon: Calendar,
    href: "/coaching/sessions",
  },
  {
    title: "Notes & Actions",
    icon: ClipboardList,
    href: "/coaching/notes-and-actions",
  },
  {
    title: "Learning",
    icon: Book,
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
  }
];

const learnerItems: NavItemType[] = [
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

function NavItem({ item, isNested = false }: { item: NavItemType, isNested?: boolean }) {
  const [location] = useLocation();
  // Always start expanded for better visibility
  const [isOpen, setIsOpen] = useState(true);
  
  // Log when a nav item is rendered to debug issues
  console.log("Rendering nav item:", item.title, "with href:", item.href, "isNested:", isNested);
  
  if (item.items) {
    console.log("Item has children:", item.title, "children count:", item.items.length);
    return (
      <Collapsible open={isOpen} onOpenChange={setIsOpen} className="space-y-2">
        <CollapsibleTrigger asChild>
          <Button
            variant="ghost"
            className={cn(
              "w-full justify-between",
              isNested && "pl-6"
            )}
            size="sm"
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
        <CollapsibleContent className="space-y-2">
          {item.items.map((subItem) => (
            <NavItem key={subItem.href || subItem.title} item={subItem} isNested />
          ))}
        </CollapsibleContent>
      </Collapsible>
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
  
  // Determine which navigation items to display based on user role
  let navigationItems: NavItemType[] = learnerItems;
  
  if (user?.userType === 'coach') {
    navigationItems = coachItems;
  } else if (user?.isAdmin) {
    navigationItems = adminItems;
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