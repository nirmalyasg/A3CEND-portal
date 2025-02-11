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
  ListChecks,
  GitBranch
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

const baseItems = [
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
        title: "My Skills",
        icon: Award,
        href: "/skills",
      },
      {
        title: "Skill Framework",
        icon: GitBranch,
        href: "/skill-framework",
        adminOnly: true,
      },
      {
        title: "Skill Management",
        icon: ListChecks,
        href: "/skill-management",
        adminOnly: true,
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
        title: "Learning Paths",
        icon: BookMarked,
        href: "/learning-paths",
      },
      {
        title: "Courses",
        icon: BookOpen,
        href: "/courses",
      },
      {
        title: "Assessments",
        icon: FileCheck,
        href: "/assessments",
      },
      {
        title: "Webinars",
        icon: Video,
        href: "/webinars",
      }
    ]
  },
  {
    title: "Coaching",
    icon: Users,
    href: "/coaching",
  },
  {
    title: "Administration",
    icon: Settings,
    adminOnly: true,
    items: [
      {
        title: "Employee Management",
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
            title: "Employee Cohort Details",
            icon: Briefcase,
            href: "/employee-cohort-details",
          }
        ]
      },
      {
        title: "Learning Management",
        icon: BookOpen,
        items: [
          {
            title: "Manage Courses",
            icon: Book,
            href: "/courses/manage",
          },
          {
            title: "Learning Paths",
            icon: BookMarked,
            href: "/learning-paths/manage",
          },
          {
            title: "Assessments",
            icon: FileCheck,
            href: "/assessments/manage",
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
            href: "/coaching/admin",
          },
          {
            title: "Coach Cohorts",
            icon: Briefcase,
            href: "/coaching/cohorts",
          }
        ]
      }
    ]
  }
];

function NavItem({ item, isNested = false }: { item: any, isNested?: boolean }) {
  const [location] = useLocation();
  const [isOpen, setIsOpen] = useState(true);
  const { user } = useAuth();

  if (item.adminOnly && !user?.isAdmin) {
    return null;
  }

  if (item.items) {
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
          {item.items.map((subItem: any) => (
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
  return (
    <div className="border-r bg-card w-[240px] h-full">
      <ScrollArea className="h-full">
        <div className="space-y-2 p-4">
          {baseItems.map((item) => (
            <NavItem key={item.href || item.title} item={item} />
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}