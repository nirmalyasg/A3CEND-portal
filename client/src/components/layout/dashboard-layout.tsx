import { ReactNode } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Home,
  User,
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
  Menu
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";

export default function DashboardLayout({
  children,
  courseId,
  aiEnabled,
  onToggleAI,
  isToggling
}: {
  children: ReactNode;
  courseId?: string;
  aiEnabled?: boolean;
  onToggleAI?: (enabled: boolean) => void;
  isToggling?: boolean;
}) {
  const { user, logoutMutation } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);

  const handleLogout = async () => {
    try {
      await logoutMutation.mutateAsync();
      navigate('/auth');
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  const NavLink = ({ to, icon: Icon, children }: { to: string; icon: any; children: ReactNode }) => {
    const isActive = location.pathname === to;
    return (
      <Link
        to={to}
        className={cn(
          "flex items-center gap-2 p-2 rounded-lg transition-colors cursor-pointer",
          isActive
            ? "bg-primary-foreground/15 text-primary-foreground"
            : "hover:bg-primary-foreground/10 text-primary-foreground/80"
        )}
      >
        <Icon className="h-4 w-4" />
        <span>{children}</span>
      </Link>
    );
  };

  const NavSection = ({ title, children }: { title: string; children: ReactNode }) => (
    <div className="space-y-2">
      <h2 className="text-sm font-semibold text-primary-foreground/60 px-2">{title}</h2>
      {children}
    </div>
  );

  const Navigation = () => (
    <nav className="p-4 space-y-6">
      <NavSection title="Dashboard">
        <NavLink to="/" icon={Home}>Home</NavLink>
      </NavSection>

      <NavSection title="Learning">
        <NavLink to="/learning-paths" icon={RouteIcon}>Learning Paths</NavLink>
        <NavLink to="/courses" icon={BookOpen}>Courses</NavLink>
        <NavLink to="/elearning" icon={FileUp}>E-Learning Courses</NavLink>
        <NavLink to="/assessments" icon={GraduationCap}>Assessments</NavLink>
        <NavLink to="/webinars" icon={Video}>Webinars</NavLink>
        <NavLink to="/coaching" icon={Headphones}>Coaching</NavLink>
      </NavSection>

      <NavSection title="Skills">
        <NavLink to="/skills" icon={Award}>My Skills</NavLink>
      </NavSection>

      {user?.isAdmin && (
        <NavSection title="Administration">
          <NavLink to="/admin/employees" icon={Users2}>Manage Employees</NavLink>
          <NavLink to="/admin/roles" icon={Briefcase}>Role Management</NavLink>
          <NavLink to="/employee-cohorts" icon={Users}>Employee Cohorts</NavLink>
          <NavLink to="/skill-framework" icon={Network}>Skill Framework</NavLink>
          <NavLink to="/skill-management" icon={Settings}>Skill Management</NavLink>
          <NavLink to="/skill-analytics" icon={BarChart2}>Skill Analytics</NavLink>
          <NavLink to="/coaching-admin" icon={Headphones}>Coach Administration</NavLink>
          <NavLink to="/coaching/cohorts" icon={Users}>Coach Cohorts</NavLink>
        </NavSection>
      )}

      {user?.isAdmin && courseId && onToggleAI && (
        <div className="border-t border-primary-foreground/20 pt-4">
          <NavSection title="Course Settings">
            <div className="p-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Brain className="h-4 w-4" />
                  <span className="text-sm">AI Assistant</span>
                </div>
                <Switch
                  checked={aiEnabled}
                  onCheckedChange={onToggleAI}
                  disabled={isToggling}
                />
              </div>
              <p className="text-xs text-primary-foreground/60 mt-1">
                {aiEnabled ? 'Assistant is active' : 'Assistant is disabled'}
              </p>
            </div>
          </NavSection>
        </div>
      )}
    </nav>
  );

  return (
    <div className="min-h-screen bg-background">
      {/* Top Navigation Bar */}
      <header className="h-16 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
        <div className="flex items-center justify-between px-4 h-full max-w-[1400px] mx-auto">
          {/* Logo and Mobile Menu */}
          <div className="flex items-center gap-2">
            <Sheet open={isMobileNavOpen} onOpenChange={setIsMobileNavOpen}>
              <SheetTrigger asChild className="lg:hidden">
                <Button variant="ghost" size="icon">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-[300px] bg-primary text-primary-foreground p-0">
                <Navigation />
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
          </div>

          {/* User Info and Actions */}
          {user && (
            <div className="flex items-center gap-4">
              <div className="hidden md:flex items-center gap-3">
                <Avatar className="h-8 w-8">
                  <AvatarImage src={user.avatarUrl} />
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

      <div className="flex h-[calc(100vh-4rem)] max-w-[1400px] mx-auto">
        {/* Left Sidebar - Hidden on mobile */}
        <div className="hidden lg:block w-64 bg-primary text-primary-foreground">
          <Navigation />
        </div>

        {/* Main Content */}
        <div className="flex-1 overflow-y-auto bg-background">
          <main className="min-h-full">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}