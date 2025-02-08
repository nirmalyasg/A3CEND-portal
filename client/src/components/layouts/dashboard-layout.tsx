import { useAuth } from "@/hooks/use-auth";
import { Link } from "wouter";

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-background">
      <nav className="border-b">
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-8">
              <Link href="/">
                <a className="text-xl font-bold">LMS Dashboard</a>
              </Link>
              <div className="flex items-center space-x-4">
                <Link href="/courses">
                  <a className="text-sm font-medium">Courses</a>
                </Link>
                <Link href="/learning-paths">
                  <a className="text-sm font-medium">Learning Paths</a>
                </Link>
                <Link href="/skills">
                  <a className="text-sm font-medium">Skills</a>
                </Link>
                {!user?.isAdmin && user?.id && (
                  <Link href="/user-profile">
                    <a className="text-sm font-medium">My Profile</a>
                  </Link>
                )}
                {user?.isAdmin && (
                  <>
                    <Link href="/admin/employees">
                      <a className="text-sm font-medium">Manage Employees</a>
                    </Link>
                    <Link href="/employee-cohorts">
                      <a className="text-sm font-medium">Employee Cohorts</a>
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </nav>
      <main>{children}</main>
    </div>
  );
}

export default DashboardLayout;