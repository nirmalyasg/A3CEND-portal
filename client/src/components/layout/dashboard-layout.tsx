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
  Headphones,
  Route,
  LogOut,
  Settings,
  UserCog,
  Network,
  ListPlus,
  Loader2,
  BarChart2,
  Building,
  Users2,
  Briefcase,
  ChevronDown,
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
      <div className="h-16 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 flex items-center justify-between px-6 sticky top-0 z-50">
        <div className="flex items-center space-x-4">
          <div onClick={() => navigate("/")} className="cursor-pointer flex items-center">
            <img
              src="/logo-horizontal.png"
              alt="ASCEND Learning"
              className="h-8 w-auto"
              style={{ objectFit: 'contain', maxHeight: '32px' }}
              onError={(e) => {
                console.error('Logo failed to load:', e);
                e.currentTarget.onerror = null;
              }}
              onLoad={() => console.log('Logo loaded successfully')}
            />
          </div>
        </div>
        {user && (
          <div className="flex items-center gap-4">
            <span className="text-sm text-muted-foreground">
              Welcome, {user.displayName || user.username}
            </span>
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 px-3 py-2 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950 transition-colors"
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
                {!user?.isAdmin && user?.id && (
                  <div onClick={() => navigate("/user-profile")} className="flex items-center gap-2 p-2 rounded-lg hover:bg-primary-foreground/10 transition-colors cursor-pointer">
                    <User className="h-4 w-4" />
                    My Profile
                  </div>
                )}
              </div>

              {/* Admin Sections - Now at the top for admin users */}
              {user?.isAdmin && (
                <div className="space-y-2">
                  <h2 className="text-sm font-semibold text-primary-foreground/60 px-2">Administration</h2>

                  {/* Skill Administration */}
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 p-2 text-sm font-medium">
                      <Award className="h-4 w-4" />
                      Skill Administration
                      <ChevronDown className="h-4 w-4 ml-auto" />
                    </div>
                    <div onClick={() => navigate("/skill-framework")} className="flex items-center gap-2 p-2 rounded-lg hover:bg-primary-foreground/10 transition-colors cursor-pointer pl-8">
                      <Network className="h-4 w-4" />
                      Skill Framework
                    </div>
                    <div onClick={() => navigate("/skill-management")} className="flex items-center gap-2 p-2 rounded-lg hover:bg-primary-foreground/10 transition-colors cursor-pointer pl-8">
                      <ListPlus className="h-4 w-4" />
                      Skill Management
                    </div>
                    <div onClick={() => navigate("/skill-analytics")} className="flex items-center gap-2 p-2 rounded-lg hover:bg-primary-foreground/10 transition-colors cursor-pointer pl-8">
                      <BarChart2 className="h-4 w-4" />
                      Skill Analytics
                    </div>
                  </div>

                  {/* Employee Administration */}
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 p-2 text-sm font-medium">
                      <Building className="h-4 w-4" />
                      Employee Administration
                      <ChevronDown className="h-4 w-4 ml-auto" />
                    </div>
                    <div onClick={() => navigate("/admin/employees")} className="flex items-center gap-2 p-2 rounded-lg hover:bg-primary-foreground/10 transition-colors cursor-pointer pl-8">
                      <Users2 className="h-4 w-4" />
                      Manage Employees
                    </div>
                    <div onClick={() => navigate("/employee-cohorts")} className="flex items-center gap-2 p-2 rounded-lg hover:bg-primary-foreground/10 transition-colors cursor-pointer pl-8">
                      <Users className="h-4 w-4" />
                      Employee Cohorts
                    </div>
                  </div>

                  {/* Coach Administration */}
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 p-2 text-sm font-medium">
                      <Headphones className="h-4 w-4" />
                      Coach Administration
                      <ChevronDown className="h-4 w-4 ml-auto" />
                    </div>
                    <div onClick={() => navigate("/admin/coaching")} className="flex items-center gap-2 p-2 rounded-lg hover:bg-primary-foreground/10 transition-colors cursor-pointer pl-8">
                      <UserCog className="h-4 w-4" />
                      Manage Coaches
                    </div>
                    <div onClick={() => navigate("/admin/coaching/cohorts")} className="flex items-center gap-2 p-2 rounded-lg hover:bg-primary-foreground/10 transition-colors cursor-pointer pl-8">
                      <Users className="h-4 w-4" />
                      Coach Cohorts
                    </div>
                  </div>
                </div>
              )}

              {/* Learning Section - Now after admin sections */}
              <div className="space-y-2">
                <h2 className="text-sm font-semibold text-primary-foreground/60 px-2">Learning</h2>
                <div onClick={() => navigate("/learning-paths")} className="flex items-center gap-2 p-2 rounded-lg hover:bg-primary-foreground/10 transition-colors cursor-pointer">
                  <Route className="h-4 w-4" />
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
                <div onClick={() => navigate("/coaching")} className="flex items-center gap-2 p-2 rounded-lg hover:bg-primary-foreground/10 transition-colors cursor-pointer">
                  <Headphones className="h-4 w-4" />
                  Coaching
                </div>
                <div onClick={() => navigate("/webinars")} className="flex items-center gap-2 p-2 rounded-lg hover:bg-primary-foreground/10 transition-colors cursor-pointer">
                  <Video className="h-4 w-4" />
                  Webinars
                </div>
                {!user?.isAdmin && (
                  <>
                    <div onClick={() => navigate("/skills")} className="flex items-center gap-2 p-2 rounded-lg hover:bg-primary-foreground/10 transition-colors cursor-pointer">
                      <Award className="h-4 w-4" />
                      Skills
                    </div>
                    <div onClick={() => navigate("/skill-analytics")} className="flex items-center gap-2 p-2 rounded-lg hover:bg-primary-foreground/10 transition-colors cursor-pointer">
                      <BarChart2 className="h-4 w-4" />
                      Skill Analytics
                    </div>
                  </>
                )}
              </div>

              {/* System Settings - At the bottom for admin users */}
              {user?.isAdmin && (
                <div onClick={() => navigate("/settings")} className="flex items-center gap-2 p-2 rounded-lg hover:bg-primary-foreground/10 transition-colors cursor-pointer">
                  <Settings className="h-4 w-4" />
                  System Settings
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