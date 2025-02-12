import { ReactNode } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Link, useLocation } from "wouter";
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
  Briefcase
} from "lucide-react";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const { user, logoutMutation } = useAuth();
  const [, navigate] = useLocation();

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
          <div className="cursor-pointer" onClick={() => navigate("/")}>
            <img
              src="/logo-horizontal.png"
              alt="ASCEND Learning"
              className="h-8 w-auto"
              style={{ objectFit: 'contain', maxHeight: '32px' }}
            />
          </div>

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
                <div onClick={() => navigate("/")} className="flex items-center gap-2 p-2 rounded-lg hover:bg-primary-foreground/10 transition-colors cursor-pointer">
                  <Home className="h-4 w-4" />
                  Home
                </div>
              </div>

              {/* Learning Section */}
              <div className="space-y-2">
                <h2 className="text-sm font-semibold text-primary-foreground/60 px-2">Learning</h2>
                <div onClick={() => navigate("/learning-paths")} className="flex items-center gap-2 p-2 rounded-lg hover:bg-primary-foreground/10 transition-colors cursor-pointer">
                  <RouteIcon className="h-4 w-4" />
                  Learning Paths
                </div>
                <div onClick={() => navigate("/courses")} className="flex items-center gap-2 p-2 rounded-lg hover:bg-primary-foreground/10 transition-colors cursor-pointer">
                  <BookOpen className="h-4 w-4" />
                  Courses
                </div>
                <div onClick={() => navigate("/assessments")} className="flex items-center gap-2 p-2 rounded-lg hover:bg-primary-foreground/10 transition-colors cursor-pointer">
                  <GraduationCap className="h-4 w-4" />
                  Assessments
                </div>
                <div onClick={() => navigate("/webinars")} className="flex items-center gap-2 p-2 rounded-lg hover:bg-primary-foreground/10 transition-colors cursor-pointer">
                  <Video className="h-4 w-4" />
                  Webinars
                </div>
                <div onClick={() => navigate("/coaching")} className="flex items-center gap-2 p-2 rounded-lg hover:bg-primary-foreground/10 transition-colors cursor-pointer">
                  <Headphones className="h-4 w-4" />
                  Coaching
                </div>
              </div>

              {/* Skills Section */}
              <div className="space-y-2">
                <h2 className="text-sm font-semibold text-primary-foreground/60 px-2">Skills</h2>
                <div onClick={() => navigate("/skills")} className="flex items-center gap-2 p-2 rounded-lg hover:bg-primary-foreground/10 transition-colors cursor-pointer">
                  <Award className="h-4 w-4" />
                  My Skills
                </div>
              </div>

              {/* Admin Section */}
              {user?.isAdmin && (
                <div className="space-y-2">
                  <h2 className="text-sm font-semibold text-primary-foreground/60 px-2">Administration</h2>
                  <div onClick={() => navigate("/admin/employees")} className="flex items-center gap-2 p-2 rounded-lg hover:bg-primary-foreground/10 transition-colors cursor-pointer">
                    <Users2 className="h-4 w-4" />
                    Manage Employees
                  </div>
                  <div onClick={() => navigate("/admin/roles")} className="flex items-center gap-2 p-2 rounded-lg hover:bg-primary-foreground/10 transition-colors cursor-pointer">
                    <Briefcase className="h-4 w-4" />
                    Role Management
                  </div>
                  <div onClick={() => navigate("/employee-cohorts")} className="flex items-center gap-2 p-2 rounded-lg hover:bg-primary-foreground/10 transition-colors cursor-pointer">
                    <Users className="h-4 w-4" />
                    Employee Cohorts
                  </div>
                  <div onClick={() => navigate("/skill-framework")} className="flex items-center gap-2 p-2 rounded-lg hover:bg-primary-foreground/10 transition-colors cursor-pointer">
                    <Network className="h-4 w-4" />
                    Skill Framework
                  </div>
                  <div onClick={() => navigate("/skill-management")} className="flex items-center gap-2 p-2 rounded-lg hover:bg-primary-foreground/10 transition-colors cursor-pointer">
                    <Settings className="h-4 w-4" />
                    Skill Management
                  </div>
                  <div onClick={() => navigate("/skill-analytics")} className="flex items-center gap-2 p-2 rounded-lg hover:bg-primary-foreground/10 transition-colors cursor-pointer">
                    <BarChart2 className="h-4 w-4" />
                    Skill Analytics
                  </div>
                  <div onClick={() => navigate("/coaching-admin")} className="flex items-center gap-2 p-2 rounded-lg hover:bg-primary-foreground/10 transition-colors cursor-pointer">
                    <Headphones className="h-4 w-4" />
                    Coach Administration
                  </div>
                  <div onClick={() => navigate("/coaching/cohorts")} className="flex items-center gap-2 p-2 rounded-lg hover:bg-primary-foreground/10 transition-colors cursor-pointer">
                    <Users className="h-4 w-4" />
                    Coach Cohorts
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