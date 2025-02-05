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
  ChevronRight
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
    title: "Home",
    icon: Home,
    href: "/",
  },
  {
    title: "Learning",
    icon: GraduationCap,
    items: [
      {
        title: "Courses",
        icon: BookOpen,
        href: "/courses",
      },
      {
        title: "Learning Paths",
        icon: GraduationCap,
        href: "/learning-paths",
      },
      {
        title: "Skills",
        icon: Award,
        href: "/skills",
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
      },
    ]
  },
  {
    title: "Coaching",
    icon: Users,
    items: [
      {
        title: "My Coaching",
        icon: Users,
        href: "/coaching",
      },
      {
        title: "Coaching Admin",
        icon: Settings,
        href: "/coaching/admin",
        adminOnly: true,
      },
    ]
  },
  {
    title: "Employee Management",
    icon: UserCog,
    adminOnly: true,
    items: [
      {
        title: "Employees",
        icon: Users,
        href: "/admin/employees",
      },
      {
        title: "Learning Cohorts",
        icon: Users,
        href: "/employee-cohorts",
      },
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
            <NavItem key={subItem.href} item={subItem} isNested />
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