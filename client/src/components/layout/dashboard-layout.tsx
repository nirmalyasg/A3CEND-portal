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
  ImageOff,
  Calendar
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";

const getUserNavSections = (isAdmin: boolean) => {
  // Create dedicated coaching section
  const coachingSection = {
    id: "coaching",
    label: "Coaching",
    icon: Headphones,
    items: [
      { to: "/coaching", label: "Find Coaches", icon: Users2 },
      { to: "/coaching/sessions", label: "My Sessions", icon: Calendar },
    ]
  };

  const baseLearningItems = [
    { to: "/learning-paths", label: "Learning Paths", icon: RouteIcon },
    { to: "/courses", label: "Courses", icon: BookOpen },
    { to: "/assessments", label: "Assessments", icon: GraduationCap },
    { to: "/webinars", label: "Webinars", icon: Video },
  ];

  const baseSkillsItems = [
    { to: "/skills", label: "My Skills", icon: Award },
  ];

  const adminSkillsItems = [
    ...baseSkillsItems,
    { to: "/skill-framework", label: "Skill Framework", icon: Network },
    { to: "/skill-management", label: "Skill Management", icon: Settings },
    { to: "/skill-analytics", label: "Skill Analytics", icon: BarChart2 },
  ];

  const adminSection = {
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
  };

  const sections = [
    {
      id: "learning",
      label: "Learning",
      icon: BookOpen,
      items: baseLearningItems
    },
    coachingSection,
    {
      id: "skills",
      label: "Skills",
      icon: Award,
      items: isAdmin ? adminSkillsItems : baseSkillsItems
    }
  ];

  return isAdmin ? [...sections, adminSection] : sections;
};

// Logo component defined outside the main component to prevent re-renders
const Logo = () => {
  const [logoError, setLogoError] = useState(false);

  return (
    <div className="transition-opacity duration-200 ease-in-out">
      {!logoError ? (
        <img
          src="/attached_assets/Logo horizontal.png"
          alt="A3CEND Learning"
          className="h-8 w-auto"
          style={{ objectFit: 'contain', maxHeight: '32px' }}
          onError={() => setLogoError(true)}
        />
      ) : (
        <div className="flex items-center gap-2 text-[#1CC6CE]">
          <ImageOff className="h-5 w-5" />
          <span className="font-semibold">A3CEND Learning</span>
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

  const navSections = getUserNavSections(user?.isAdmin || false);

  useEffect(() => {
    const path = window.location.pathname;
    const section = navSections.find(section =>
      section.items.some(item => path.startsWith(item.to))
    );
    if (section) {
      setActiveSection(section.id);
    }
  }, [navSections]);

  const handleLogout = async () => {
    try {
      await logoutMutation.mutateAsync();
      window.location.href = '/auth';
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  const currentSection = navSections.find(section => section.id === activeSection);

  const NavLink = ({ to, icon: Icon, label, subItems }: { 
    to: string; 
    icon: any; 
    label: string; 
    subItems?: { to: string; icon: any; label: string }[] 
  }) => {
    const isActive = window.location.pathname.startsWith(to);
    const hasSubItems = subItems && subItems.length > 0;
    
    return (
      <div className="flex flex-col">
        <Link
          to={to}
          className={cn(
            "flex items-center gap-3 px-4 py-2.5 rounded-lg transition-all duration-200",
            isActive
              ? "bg-[#1CC6CE]/10 text-[#1CC6CE] font-medium"
              : "hover:bg-[#1CC6CE]/5 text-muted-foreground hover:text-foreground"
          )}
        >
          <Icon className="h-4 w-4" />
          <span className="font-medium">{label}</span>
        </Link>
        
        {hasSubItems && (
          <div className="pl-8 space-y-1 mt-1">
            {subItems.map((subItem) => (
              <Link
                key={subItem.to}
                to={subItem.to}
                className={cn(
                  "flex items-center gap-2 px-4 py-2 rounded-lg transition-all duration-200 text-sm",
                  window.location.pathname.startsWith(subItem.to)
                    ? "bg-[#1CC6CE]/10 text-[#1CC6CE] font-medium"
                    : "hover:bg-[#1CC6CE]/5 text-muted-foreground hover:text-foreground"
                )}
              >
                <subItem.icon className="h-3.5 w-3.5" />
                <span>{subItem.label}</span>
              </Link>
            ))}
          </div>
        )}
      </div>
    );
  };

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
                    <Link to="/" className="cursor-pointer" onClick={() => setIsMobileNavOpen(false)}>
                      <Logo />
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
              <Logo />
            </Link>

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
                <NavLink key={item.to} {...item} />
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