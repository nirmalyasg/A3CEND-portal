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
                <span className="text-xl font-bold cursor-pointer">LMS Dashboard</span>
              </Link>
              <div className="flex items-center space-x-4">
                <Link href="/courses">
                  <span className="text-sm font-medium cursor-pointer">Courses</span>
                </Link>
                <Link href="/learning-paths">
                  <span className="text-sm font-medium cursor-pointer">Learning Paths</span>
                </Link>
                <Link href="/skills">
                  <span className="text-sm font-medium cursor-pointer">Skills</span>
                </Link>
                {!user?.isAdmin && user?.id && (
                  <Link href="/user-profile">
                    <span className="text-sm font-medium cursor-pointer">My Profile</span>
                  </Link>
                )}
                {user?.isAdmin && (
                  <>
                    <Link href="/admin/employees">
                      <span className="text-sm font-medium cursor-pointer">Manage Employees</span>
                    </Link>
                    <Link href="/employee-cohorts">
                      <span className="text-sm font-medium cursor-pointer">Employee Cohorts</span>
                    </Link>
                    <Link href="/coaching-admin">
                      <span className="text-sm font-medium cursor-pointer">Coach Administration</span>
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