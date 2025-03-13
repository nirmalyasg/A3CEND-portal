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
  LogOut,
  Menu,
  ImageOff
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
  const [logoError, setLogoError] = useState(false);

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

  const NavLink = ({ to, icon: Icon, label }: NavItem) => {
    const isActive = window.location.pathname.startsWith(to);
    return (
      <Link
        to={to}
        className={cn(
          "flex items-center gap-3 px-4 py-2.5 rounded-lg transition-all duration-200",
          isActive
            ? "bg-primary/10 text-primary font-medium"
            : "hover:bg-primary/5 text-muted-foreground hover:text-foreground"
        )}
      >
        <Icon className="h-4 w-4" />
        <span className="font-medium">{label}</span>
      </Link>
    );
  };

  // Get current section based on active section
  const currentSection = navSections.find(section => section.id === activeSection);

  return (
    <div className="min-h-screen bg-background">
      <header className="h-16 border-b bg-white sticky top-0 z-50">
        <div className="flex items-center h-full max-w-[1400px] mx-auto px-4">
          <div className="flex items-center gap-8 flex-1">
            <Sheet open={isMobileNavOpen} onOpenChange={setIsMobileNavOpen}>
              <SheetTrigger asChild className="lg:hidden">
                <Button variant="ghost" size="icon" className="hover:bg-primary/5">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-[300px] p-0">
                <div className="py-4">
                  <div className="px-4 mb-6">
                    <Link to="/" className="cursor-pointer" onClick={() => setIsMobileNavOpen(false)}>
                      {!logoError ? (
                        <img
                          src="/attached_assets/Logo horizontal.png"
                          alt="A3CEND Learning"
                          className="h-8 w-auto"
                          style={{ objectFit: 'contain', maxHeight: '32px' }}
                          onError={() => setLogoError(true)}
                        />
                      ) : (
                        <div className="flex items-center gap-2 text-primary">
                          <ImageOff className="h-5 w-5" />
                          <span className="font-semibold">A3CEND Learning</span>
                        </div>
                      )}
                    </Link>
                  </div>
                  <div className="space-y-6">
                    {navSections.map((section) => (
                      <div key={section.id} className="px-4 space-y-2">
                        <h3 className="text-sm font-semibold text-muted-foreground flex items-center gap-2">
                          <section.icon className="h-4 w-4" />
                          {section.label}
                        </h3>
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

            <Link to="/" className="flex items-center gap-2">
              {!logoError ? (
                <img
                  src="/attached_assets/Logo horizontal.png"
                  alt="A3CEND Learning"
                  className="h-8 w-auto"
                  style={{ objectFit: 'contain', maxHeight: '32px' }}
                  onError={() => setLogoError(true)}
                />
              ) : (
                <div className="flex items-center gap-2 text-primary">
                  <ImageOff className="h-5 w-5" />
                  <span className="font-semibold">A3CEND Learning</span>
                </div>
              )}
            </Link>

            <nav className="hidden md:flex items-center gap-1">
              {navSections.map(section => (
                <Button
                  key={section.id}
                  variant={activeSection === section.id ? "default" : "ghost"}
                  className={cn(
                    "flex items-center gap-2 px-6 py-2 rounded-full transition-all duration-200",
                    activeSection === section.id 
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "hover:bg-primary/5"
                  )}
                  onClick={() => setActiveSection(section.id)}
                >
                  <section.icon className="h-4 w-4" />
                  <span className="font-medium">{section.label}</span>
                </Button>
              ))}
            </nav>
          </div>

          {user && (
            <div className="flex items-center gap-6 ml-auto">
              <div className="hidden md:flex items-center gap-4">
                <Avatar className="h-9 w-9 ring-2 ring-primary/10">
                  <AvatarImage src={user.profileImage || undefined} />
                  <AvatarFallback className="bg-primary/5">{user.displayName?.[0] || user.username[0]}</AvatarFallback>
                </Avatar>
                <div className="flex flex-col">
                  <span className="text-sm font-semibold leading-none">
                    {user.displayName || user.username}
                  </span>
                  <span className="text-xs text-muted-foreground mt-1">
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
        <aside className="hidden lg:block w-64 border-r pt-8">
          {currentSection && (
            <div className="px-4 space-y-1.5">
              <div className="flex items-center gap-2 px-4 mb-4">
                <currentSection.icon className="h-5 w-5 text-primary" />
                <h2 className="font-semibold text-lg">{currentSection.label}</h2>
              </div>
              {currentSection.items.map((item) => (
                <NavLink key={item.to} {...item} />
              ))}
            </div>
          )}
        </aside>

        <main className="flex-1 p-8 bg-background/50">
          {children}
        </main>
      </div>
    </div>
  );
}