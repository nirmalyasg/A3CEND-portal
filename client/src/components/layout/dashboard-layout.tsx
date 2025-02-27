import { ReactNode } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Link, useNavigate } from "react-router-dom";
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
  FileUp
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";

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
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logoutMutation.mutateAsync();
      navigate('/auth');
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  return (
    <div className="min-h-screen">
      {/* Top Navigation Bar */}
      <header className="h-16 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
        <div className="flex items-center justify-between px-6 h-full">
          {/* Logo */}
          <Link to="/" className="cursor-pointer">
            <img
              src="/logo-horizontal.png"
              alt="ASCEND Learning"
              className="h-8 w-auto"
              style={{ objectFit: 'contain', maxHeight: '32px' }}
            />
          </Link>

          {/* User Info and Logout Button */}
          {user && (
            <div className="flex items-center gap-4">
              <span className="text-sm font-medium">
                Welcome, {user.displayName || user.username}
              </span>
              <button
                onClick={handleLogout}
                className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                disabled={logoutMutation.isPending}
              >
                {logoutMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <LogOut className="h-4 w-4" />
                )}
                Logout
              </button>
            </div>
          )}
        </div>
      </header>

      <div className="flex h-[calc(100vh-4rem)]">
        {/* Left Sidebar */}
        <div className="w-64 bg-primary text-primary-foreground">
          <nav className="p-4">
            <div className="space-y-6">
              {/* Main Navigation */}
              <div className="space-y-2">
                <h2 className="text-sm font-semibold text-primary-foreground/60 px-2">Dashboard</h2>
                <Link
                  to="/"
                  className="flex items-center gap-2 p-2 rounded-lg hover:bg-primary-foreground/10 transition-colors cursor-pointer"
                >
                  <Home className="h-4 w-4" />
                  Home
                </Link>
              </div>

              {/* Learning Section */}
              <div className="space-y-2">
                <h2 className="text-sm font-semibold text-primary-foreground/60 px-2">Learning</h2>
                <Link
                  to="/learning-paths"
                  className="flex items-center gap-2 p-2 rounded-lg hover:bg-primary-foreground/10 transition-colors cursor-pointer"
                >
                  <RouteIcon className="h-4 w-4" />
                  Learning Paths
                </Link>
                <Link
                  to="/courses"
                  className="flex items-center gap-2 p-2 rounded-lg hover:bg-primary-foreground/10 transition-colors cursor-pointer"
                >
                  <BookOpen className="h-4 w-4" />
                  Courses
                </Link>
                <Link
                  to="/elearning"
                  className="flex items-center gap-2 p-2 rounded-lg hover:bg-primary-foreground/10 transition-colors cursor-pointer"
                >
                  <FileUp className="h-4 w-4" />
                  E-Learning Courses
                </Link>
                <Link
                  to="/assessments"
                  className="flex items-center gap-2 p-2 rounded-lg hover:bg-primary-foreground/10 transition-colors cursor-pointer"
                >
                  <GraduationCap className="h-4 w-4" />
                  Assessments
                </Link>
                <Link
                  to="/webinars"
                  className="flex items-center gap-2 p-2 rounded-lg hover:bg-primary-foreground/10 transition-colors cursor-pointer"
                >
                  <Video className="h-4 w-4" />
                  Webinars
                </Link>
                <Link
                  to="/coaching"
                  className="flex items-center gap-2 p-2 rounded-lg hover:bg-primary-foreground/10 transition-colors cursor-pointer"
                >
                  <Headphones className="h-4 w-4" />
                  Coaching
                </Link>
              </div>

              {/* Skills Section */}
              <div className="space-y-2">
                <h2 className="text-sm font-semibold text-primary-foreground/60 px-2">Skills</h2>
                <Link
                  to="/skills"
                  className="flex items-center gap-2 p-2 rounded-lg hover:bg-primary-foreground/10 transition-colors cursor-pointer"
                >
                  <Award className="h-4 w-4" />
                  My Skills
                </Link>
              </div>

              {/* Admin Section */}
              {user?.isAdmin && (
                <div className="space-y-2">
                  <h2 className="text-sm font-semibold text-primary-foreground/60 px-2">Administration</h2>
                  <Link
                    to="/admin/employees"
                    className="flex items-center gap-2 p-2 rounded-lg hover:bg-primary-foreground/10 transition-colors cursor-pointer"
                  >
                    <Users2 className="h-4 w-4" />
                    Manage Employees
                  </Link>
                  <Link
                    to="/admin/roles"
                    className="flex items-center gap-2 p-2 rounded-lg hover:bg-primary-foreground/10 transition-colors cursor-pointer"
                  >
                    <Briefcase className="h-4 w-4" />
                    Role Management
                  </Link>
                  <Link
                    to="/employee-cohorts"
                    className="flex items-center gap-2 p-2 rounded-lg hover:bg-primary-foreground/10 transition-colors cursor-pointer"
                  >
                    <Users className="h-4 w-4" />
                    Employee Cohorts
                  </Link>
                  <Link
                    to="/skill-framework"
                    className="flex items-center gap-2 p-2 rounded-lg hover:bg-primary-foreground/10 transition-colors cursor-pointer"
                  >
                    <Network className="h-4 w-4" />
                    Skill Framework
                  </Link>
                  <Link
                    to="/skill-management"
                    className="flex items-center gap-2 p-2 rounded-lg hover:bg-primary-foreground/10 transition-colors cursor-pointer"
                  >
                    <Settings className="h-4 w-4" />
                    Skill Management
                  </Link>
                  <Link
                    to="/skill-analytics"
                    className="flex items-center gap-2 p-2 rounded-lg hover:bg-primary-foreground/10 transition-colors cursor-pointer"
                  >
                    <BarChart2 className="h-4 w-4" />
                    Skill Analytics
                  </Link>
                  <Link
                    to="/coaching-admin"
                    className="flex items-center gap-2 p-2 rounded-lg hover:bg-primary-foreground/10 transition-colors cursor-pointer"
                  >
                    <Headphones className="h-4 w-4" />
                    Coach Administration
                  </Link>
                  <Link
                    to="/coaching/cohorts"
                    className="flex items-center gap-2 p-2 rounded-lg hover:bg-primary-foreground/10 transition-colors cursor-pointer"
                  >
                    <Users className="h-4 w-4" />
                    Coach Cohorts
                  </Link>
                </div>
              )}

              {/* Course AI Assistant Toggle - Only show in course detail pages for admins */}
              {user?.isAdmin && courseId && onToggleAI && (
                <div className="space-y-2 border-t border-primary-foreground/20 pt-4">
                  <h2 className="text-sm font-semibold text-primary-foreground/60 px-2">Course Settings</h2>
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
                </div>
              )}
            </div>
          </nav>
        </div>

        {/* Main Content */}
        <div className="flex-1 overflow-y-auto bg-background">
          <main className="min-h-full">{children}</main>
        </div>
      </div>
    </div>
  );
}