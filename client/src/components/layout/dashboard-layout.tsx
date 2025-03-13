import { ReactNode, useState, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Link } from "react-router-dom";
import {
  Home,
  BookOpen,
  GraduationCap,
  Award,
  Video,
  Users,
  LogOut,
  Settings,
  Network,
  Loader2,
  BarChart2,
  Users2,
  Headphones,
  RouteIcon,
  Briefcase,
  Brain,
  FileUp,
  ChevronDown
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "@/components/ui/navigation-menu";

interface NavItem {
  to: string;
  label: string;
  icon: any;
}

interface NavSection {
  id: string;
  label: string;
  icon: any;
  items: NavItem[];
}

const navSections: NavSection[] = [
  {
    id: "learning",
    label: "Learning",
    icon: BookOpen,
    items: [
      { to: "/learning-paths", label: "Learning Paths", icon: RouteIcon },
      { to: "/courses", label: "Courses", icon: BookOpen },
      { to: "/elearning", label: "E-Learning", icon: FileUp },
      { to: "/assessments", label: "Assessments", icon: GraduationCap },
      { to: "/webinars", label: "Webinars", icon: Video },
      { to: "/coaching", label: "Coaching", icon: Headphones },
    ]
  },
  {
    id: "skills",
    label: "Skills",
    icon: Award,
    items: [
      { to: "/skills", label: "My Skills", icon: Award },
      { to: "/skill-framework", label: "Skill Framework", icon: Network },
      { to: "/skill-management", label: "Skill Management", icon: Settings },
      { to: "/skill-analytics", label: "Skill Analytics", icon: BarChart2 },
    ]
  },
  {
    id: "admin",
    label: "Administration",
    icon: Settings,
    items: [
      { to: "/admin/employees", label: "Manage Employees", icon: Users2 },
      { to: "/admin/roles", label: "Role Management", icon: Briefcase },
      { to: "/employee-cohorts", label: "Employee Cohorts", icon: Users },
      { to: "/coaching-admin", label: "Coach Administration", icon: Headphones },
      { to: "/coaching/cohorts", label: "Coach Cohorts", icon: Users },
    ]
  }
];

interface DashboardLayoutProps {
  children: ReactNode;
  courseId?: string;
  aiEnabled?: boolean;
  onToggleAI?: (enabled: boolean) => void;
  isToggling?: boolean;
}

export default function DashboardLayout({
  children,
  courseId,
  aiEnabled,
  onToggleAI,
  isToggling
}: DashboardLayoutProps) {
  const { user, logoutMutation } = useAuth();
  const [activeSection, setActiveSection] = useState("learning");
  const [currentPath, setCurrentPath] = useState("/");

  useEffect(() => {
    const path = window.location.pathname;
    setCurrentPath(path);
    const section = navSections.find(section =>
      section.items.some(item => path.startsWith(item.to))
    );
    if (section) {
      setActiveSection(section.id);
    }
  }, []);

  const handleLogout = async () => {
    try {
      await logoutMutation.mutateAsync();
      window.location.href = '/auth';
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Top Navigation Bar */}
      <header className="h-16 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
        <div className="flex items-center justify-between px-4 h-full max-w-[1400px] mx-auto">
          {/* Logo and Main Navigation */}
          <div className="flex items-center gap-8">
            <Link to="/" className="cursor-pointer">
              <img
                src="/logo-horizontal.png"
                alt="ASCEND Learning"
                className="h-8 w-auto"
                style={{ objectFit: 'contain', maxHeight: '32px' }}
              />
            </Link>

            <NavigationMenu>
              <NavigationMenuList>
                {navSections.map(section => (
                  <NavigationMenuItem key={section.id}>
                    <NavigationMenuTrigger
                      className={cn(
                        "flex items-center gap-2",
                        activeSection === section.id && "bg-accent"
                      )}
                      onClick={() => setActiveSection(section.id)}
                    >
                      <section.icon className="h-4 w-4" />
                      {section.label}
                    </NavigationMenuTrigger>
                    <NavigationMenuContent>
                      <ul className="grid w-[400px] gap-3 p-4 md:w-[500px] md:grid-cols-2 lg:w-[600px]">
                        {section.items.map((item) => (
                          <li key={item.to}>
                            <NavigationMenuLink asChild>
                              <Link
                                to={item.to}
                                className={cn(
                                  "block select-none space-y-1 rounded-md p-3 leading-none no-underline outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground",
                                  currentPath.startsWith(item.to) && "bg-accent"
                                )}
                              >
                                <div className="flex items-center gap-2">
                                  <item.icon className="h-4 w-4" />
                                  <span className="text-sm font-medium leading-none">{item.label}</span>
                                </div>
                              </Link>
                            </NavigationMenuLink>
                          </li>
                        ))}
                      </ul>
                    </NavigationMenuContent>
                  </NavigationMenuItem>
                ))}
              </NavigationMenuList>
            </NavigationMenu>
          </div>

          {/* User Info and Actions */}
          {user && (
            <div className="flex items-center gap-4">
              <div className="hidden md:flex items-center gap-3">
                <Avatar className="h-8 w-8">
                  <AvatarImage src={user.profileImage || undefined} />
                  <AvatarFallback>{user.displayName?.[0] || user.username[0]}</AvatarFallback>
                </Avatar>
                <div className="flex flex-col">
                  <span className="text-sm font-medium leading-none">
                    {user.displayName || user.username}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {user.isAdmin ? 'Administrator' : 'Learner'}
                  </span>
                </div>
              </div>
              <Separator orientation="vertical" className="h-8 hidden md:block" />
              <Button
                onClick={handleLogout}
                variant="ghost"
                size="sm"
                className="text-red-600 hover:text-red-700 hover:bg-red-50"
                disabled={logoutMutation.isPending}
              >
                {logoutMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <LogOut className="h-4 w-4" />
                )}
                <span className="hidden md:block ml-2">Logout</span>
              </Button>
            </div>
          )}
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-[1400px] mx-auto">
        <main className="min-h-[calc(100vh-4rem)] p-6">
          {children}
        </main>
      </div>
    </div>
  );
}