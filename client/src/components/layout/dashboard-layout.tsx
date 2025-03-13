import { ReactNode, useState, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import {
  Home, BookOpen, GraduationCap, Award, Video, Users, Settings,
  Network, Loader2, BarChart2, Users2, Headphones, RouteIcon,
  Briefcase, Brain, LogOut, Menu, ImageOff
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";

interface NavItem {
  href: string;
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
      { href: "/learning-paths", label: "Learning Paths", icon: RouteIcon },
      { href: "/courses", label: "Courses", icon: BookOpen },
      { href: "/assessments", label: "Assessments", icon: GraduationCap },
      { href: "/webinars", label: "Webinars", icon: Video },
      { href: "/coaching", label: "Coaching", icon: Headphones },
    ]
  },
  {
    id: "skills",
    label: "Skills",
    icon: Award,
    items: [
      { href: "/skills", label: "My Skills", icon: Award },
      { href: "/skill-framework", label: "Skill Framework", icon: Network },
      { href: "/skill-management", label: "Skill Management", icon: Settings },
      { href: "/skill-analytics", label: "Skill Analytics", icon: BarChart2 },
    ]
  },
  {
    id: "admin",
    label: "Administration",
    icon: Settings,
    items: [
      { href: "/admin/employees", label: "Manage Employees", icon: Users2 },
      { href: "/admin/roles", label: "Role Management", icon: Briefcase },
      { href: "/employee-cohorts", label: "Employee Cohorts", icon: Users },
      { href: "/coaching-admin", label: "Coach Administration", icon: Headphones },
      { href: "/coaching/cohorts", label: "Coach Cohorts", icon: Users },
    ]
  }
];

const Logo = () => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    const img = new Image();
    img.src = "/attached_assets/Logo horizontal.png";
    img.onload = () => setIsLoaded(true);
    img.onerror = () => setHasError(true);
  }, []);

  if (hasError) {
    return (
      <div className="flex items-center gap-2 text-[#1CC6CE]">
        <ImageOff className="h-5 w-5" />
        <span className="font-semibold">A3CEND Learning</span>
      </div>
    );
  }

  return (
    <div className={cn(
      "relative h-8 w-32 transition-opacity duration-200 ease-in-out",
      !isLoaded && "opacity-0"
    )}>
      <img
        src="/attached_assets/Logo horizontal.png"
        alt="A3CEND Learning"
        className="h-8 w-auto object-contain absolute inset-0"
      />
      {!isLoaded && (
        <div className="absolute inset-0 flex items-center justify-center">
          <Loader2 className="h-5 w-5 animate-spin text-[#1CC6CE]" />
        </div>
      )}
    </div>
  );
};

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
  const [, setLocation] = useLocation();

  useEffect(() => {
    const path = window.location.pathname;
    const section = navSections.find(section =>
      section.items.some(item => path.startsWith(item.href))
    );
    if (section) {
      setActiveSection(section.id);
    }
  }, []);

  const handleLogout = async () => {
    try {
      await logoutMutation.mutateAsync();
      setLocation('/auth');
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  const currentSection = navSections.find(section => section.id === activeSection);

  return (
    <div className="min-h-screen bg-gradient-to-br from-white via-[#1CC6CE]/5 to-white">
      <header className="h-16 border-b sticky top-0 z-50 bg-white shadow-sm">
        <div className="flex items-center h-full max-w-[1400px] mx-auto px-6">
          <div className="flex items-center gap-8 flex-1">
            <Sheet open={isMobileNavOpen} onOpenChange={setIsMobileNavOpen}>
              <SheetTrigger asChild className="lg:hidden">
                <Button variant="ghost" size="icon" className="hover:bg-[#1CC6CE]/5">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-[300px] p-0">
                <div className="py-4">
                  <div className="px-4 mb-6">
                    <div className="cursor-pointer" onClick={() => {
                      setLocation('/');
                      setIsMobileNavOpen(false);
                    }}>
                      <Logo />
                    </div>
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
                            <Button
                              key={item.href}
                              variant="ghost"
                              className={cn(
                                "w-full justify-start gap-3",
                                window.location.pathname.startsWith(item.href) && "bg-[#1CC6CE]/10 text-[#1CC6CE] font-medium"
                              )}
                              onClick={() => {
                                setLocation(item.href);
                                setIsMobileNavOpen(false);
                              }}
                            >
                              <item.icon className="h-4 w-4" />
                              <span>{item.label}</span>
                            </Button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </SheetContent>
            </Sheet>

            <div className="cursor-pointer" onClick={() => setLocation('/')}>
              <Logo />
            </div>

            <nav className="hidden md:flex items-center gap-1">
              {navSections.map(section => (
                <Button
                  key={section.id}
                  variant={activeSection === section.id ? "default" : "ghost"}
                  className={cn(
                    "flex items-center gap-2 px-6 py-2 rounded-full transition-all duration-200",
                    activeSection === section.id
                      ? "bg-gradient-to-r from-[#1CC6CE] to-[#18B2B9] text-white shadow-md hover:shadow-lg hover:opacity-90"
                      : "hover:bg-[#1CC6CE]/5 text-muted-foreground hover:text-[#1CC6CE]"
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
                <Avatar className="h-9 w-9 ring-2 ring-[#1CC6CE]/10 transition-shadow hover:ring-[#1CC6CE]/20">
                  <AvatarImage src={user.profileImage || undefined} />
                  <AvatarFallback className="bg-gradient-to-br from-[#1CC6CE]/10 to-[#1CC6CE]/5">
                    {user.displayName?.[0] || user.username[0]}
                  </AvatarFallback>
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
                className="text-[#FF8BA8] hover:text-[#FF8BA8]/80 hover:bg-[#FF8BA8]/10 transition-colors"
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
        <aside className="hidden lg:block w-64 border-r pt-8 bg-gradient-to-b from-white to-[#1CC6CE]/5">
          {currentSection && (
            <div className="px-4 space-y-1.5">
              <div className="flex items-center gap-2 px-4 mb-4">
                <currentSection.icon className="h-5 w-5 text-[#1CC6CE]" />
                <h2 className="font-semibold text-lg">{currentSection.label}</h2>
              </div>
              {currentSection.items.map((item) => (
                <Button
                  key={item.href}
                  variant="ghost"
                  className={cn(
                    "w-full justify-start gap-3",
                    window.location.pathname.startsWith(item.href) && "bg-[#1CC6CE]/10 text-[#1CC6CE] font-medium"
                  )}
                  onClick={() => setLocation(item.href)}
                >
                  <item.icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </Button>
              ))}
            </div>
          )}
        </aside>

        <main className="flex-1 p-8 bg-gradient-to-br from-white to-[#1CC6CE]/5">
          {children}
        </main>
      </div>
    </div>
  );
}

interface DashboardLayoutProps {
  children: ReactNode;
  courseId?: string;
  aiEnabled?: boolean;
  onToggleAI?: (enabled: boolean) => void;
  isToggling?: boolean;
}