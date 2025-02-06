import { ReactNode } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Link } from "wouter";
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
  BarChart,
  LogOut,
  Settings,
  UserCog
} from "lucide-react";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen">
      {/* Top Navigation Bar */}
      <div className="h-16 border-b bg-background flex items-center justify-between px-6">
        <div className="text-xl font-bold">LMS Dashboard</div>
        {user && (
          <div className="flex items-center gap-4">
            <span className="text-sm text-muted-foreground">
              Welcome, {user.displayName || user.username}
            </span>
            <button
              onClick={logout}
              className="flex items-center gap-2 px-3 py-2 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950"
            >
              <LogOut className="h-4 w-4" />
              Logout
            </button>
          </div>
        )}
      </div>

      <div className="flex h-[calc(100vh-4rem)]">
        {/* Left Sidebar */}
        <div className="w-64 bg-background border-r">
          <nav className="mt-4">
            <div className="px-4 space-y-6">
              {/* Main Navigation */}
              <div className="space-y-2">
                <h2 className="text-sm font-semibold text-muted-foreground px-2">Dashboard</h2>
                <Link href="/">
                  <a className="flex items-center gap-2 p-2 rounded-lg hover:bg-accent">
                    <Home className="h-4 w-4" />
                    Home
                  </a>
                </Link>
                {user?.id && (
                  <Link href="/user-profile">
                    <a className="flex items-center gap-2 p-2 rounded-lg hover:bg-accent">
                      <User className="h-4 w-4" />
                      My Profile
                    </a>
                  </Link>
                )}
              </div>

              {/* Learning Section */}
              <div className="space-y-2">
                <h2 className="text-sm font-semibold text-muted-foreground px-2">Learning</h2>
                <Link href="/learning-paths">
                  <a className="flex items-center gap-2 p-2 rounded-lg hover:bg-accent">
                    <Route className="h-4 w-4" />
                    Learning Paths
                  </a>
                </Link>
                <Link href="/courses">
                  <a className="flex items-center gap-2 p-2 rounded-lg hover:bg-accent">
                    <BookOpen className="h-4 w-4" />
                    Courses
                  </a>
                </Link>
                <Link href="/assessments">
                  <a className="flex items-center gap-2 p-2 rounded-lg hover:bg-accent">
                    <GraduationCap className="h-4 w-4" />
                    Assessments
                  </a>
                </Link>
                <Link href="/coaching">
                  <a className="flex items-center gap-2 p-2 rounded-lg hover:bg-accent">
                    <Headphones className="h-4 w-4" />
                    Coaching
                  </a>
                </Link>
                <Link href="/webinars">
                  <a className="flex items-center gap-2 p-2 rounded-lg hover:bg-accent">
                    <Video className="h-4 w-4" />
                    Webinars
                  </a>
                </Link>
                <Link href="/skills">
                  <a className="flex items-center gap-2 p-2 rounded-lg hover:bg-accent">
                    <Award className="h-4 w-4" />
                    Skills
                  </a>
                </Link>
              </div>

              {/* Admin Section */}
              {user?.isAdmin && (
                <div className="space-y-2">
                  <h2 className="text-sm font-semibold text-muted-foreground px-2">Administration</h2>
                  <Link href="/admin/employees">
                    <a className="flex items-center gap-2 p-2 rounded-lg hover:bg-accent">
                      <Users className="h-4 w-4" />
                      Manage Employees
                    </a>
                  </Link>
                  <Link href="/employee-cohorts">
                    <a className="flex items-center gap-2 p-2 rounded-lg hover:bg-accent">
                      <Users className="h-4 w-4" />
                      Employee Cohorts
                    </a>
                  </Link>
                  <Link href="/coaching-admin">
                    <a className="flex items-center gap-2 p-2 rounded-lg hover:bg-accent">
                      <UserCog className="h-4 w-4" />
                      Coach Administration
                    </a>
                  </Link>
                  <Link href="/coach-cohorts">
                    <a className="flex items-center gap-2 p-2 rounded-lg hover:bg-accent">
                      <BarChart className="h-4 w-4" />
                      Coach Cohorts
                    </a>
                  </Link>
                  <Link href="/settings">
                    <a className="flex items-center gap-2 p-2 rounded-lg hover:bg-accent">
                      <Settings className="h-4 w-4" />
                      System Settings
                    </a>
                  </Link>
                </div>
              )}
            </div>
          </nav>
        </div>

        {/* Main Content */}
        <div className="flex-1 overflow-y-auto">
          <main className="p-6">{children}</main>
        </div>
      </div>
    </div>
  );
}