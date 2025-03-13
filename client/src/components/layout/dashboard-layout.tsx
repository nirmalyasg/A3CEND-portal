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
  LogOut,
  Menu
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";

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
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);

  useEffect(() => {
    const path = window.location.pathname;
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

  const currentSection = navSections.find(section => section.id === activeSection);

  const NavLink = ({ to, icon: Icon, label }: NavItem) => {
    const isActive = window.location.pathname.startsWith(to);
    return (
      <Link
        to={to}
        className={cn(
          "flex items-center gap-2 px-4 py-2 rounded-lg transition-colors",
          isActive
            ? "bg-primary text-primary-foreground"
            : "hover:bg-primary/10"
        )}
      >
        <Icon className="h-4 w-4" />
        <span>{label}</span>
      </Link>
    );
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Top Navigation Bar */}
      <header className="h-16 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
        <div className="flex items-center justify-between px-4 h-full max-w-[1400px] mx-auto">
          {/* Logo and Mobile Menu */}
          <div className="flex items-center gap-6">
            <Sheet open={isMobileNavOpen} onOpenChange={setIsMobileNavOpen}>
              <SheetTrigger asChild className="lg:hidden">
                <Button variant="ghost" size="icon">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-[300px] p-0">
                <div className="py-4">
                  <div className="px-4 mb-4">
                    <Link to="/" className="cursor-pointer" onClick={() => setIsMobileNavOpen(false)}>
                      <img
                        src="/logo-horizontal.png"
                        alt="ASCEND Learning"
                        className="h-8 w-auto"
                        style={{ objectFit: 'contain', maxHeight: '32px' }}
                      />
                    </Link>
                  </div>
                  <div className="space-y-4">
                    {navSections.map((section) => (
                      <div key={section.id} className="px-4 space-y-2">
                        <h3 className="text-sm font-medium text-muted-foreground">{section.label}</h3>
                        <div className="space-y-1">
                          {section.items.map((item) => (
                            <NavLink key={item.to} {...item} />
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </SheetContent>
            </Sheet>
            <Link to="/" className="cursor-pointer">
              <img
                src="/logo-horizontal.png"
                alt="ASCEND Learning"
                className="h-8 w-auto"
                style={{ objectFit: 'contain', maxHeight: '32px' }}
              />
            </Link>

            {/* Main Navigation */}
            <nav className="hidden md:flex items-center gap-6">
              {navSections.map(section => (
                <Button
                  key={section.id}
                  variant={activeSection === section.id ? "default" : "ghost"}
                  className="flex items-center gap-2"
                  onClick={() => setActiveSection(section.id)}
                >
                  <section.icon className="h-4 w-4" />
                  {section.label}
                </Button>
              ))}
            </nav>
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

      <div className="flex min-h-[calc(100vh-4rem)] max-w-[1400px] mx-auto">
        {/* Sidebar - Hidden on mobile */}
        <aside className="hidden lg:block w-64 border-r pt-6">
          {currentSection && (
            <div className="px-4 space-y-1">
              {currentSection.items.map((item) => (
                <NavLink key={item.to} {...item} />
              ))}
            </div>
          )}
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-6">
          {children}
        </main>
      </div>
    </div>
  );
}