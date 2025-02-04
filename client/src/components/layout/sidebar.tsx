import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { BookOpen, GraduationCap, Award, Home, FileCheck, Video, Users, Settings, UserCog } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";

const baseItems = [
  {
    title: "Home",
    icon: Home,
    href: "/",
  },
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
  {
    title: "Coaching",
    icon: Users,
    href: "/coaching",
  },
];

export default function Sidebar() {
  const [location] = useLocation();
  const { user } = useAuth();

  const items = [...baseItems];

  // Add admin-only items
  if (user?.isAdmin) {
    items.push(
      {
        title: "Coaching Admin",
        icon: Settings,
        href: "/coaching/admin",
      },
      {
        title: "Employee Management",
        icon: UserCog,
        href: "/admin/employees",
      }
    );
  }

  return (
    <div className="border-r bg-card w-[200px] h-full">
      <ScrollArea className="h-full">
        <div className="space-y-2 p-4">
          {items.map((item) => (
            <Button
              key={item.href}
              variant={location === item.href ? "secondary" : "ghost"}
              className={cn("w-full justify-start")}
              size="sm"
              asChild
            >
              <Link href={item.href}>
                <item.icon className="mr-2 h-4 w-4" />
                {item.title}
              </Link>
            </Button>
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}