import { ReactNode } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Link } from "wouter";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();

  return (
    <div className="min-h-screen">
      <div className="flex h-screen">
        {/* Left Sidebar */}
        <div className="w-64 bg-background border-r">
          <div className="p-4">
            <Link href="/">
              <a className="text-xl font-bold">LMS Dashboard</a>
            </Link>
          </div>
          <nav className="mt-4">
            <div className="px-4 space-y-2">
              <Link href="/courses">
                <a className="block p-2 rounded-lg hover:bg-accent">Courses</a>
              </Link>
              <Link href="/learning-paths">
                <a className="block p-2 rounded-lg hover:bg-accent">Learning Paths</a>
              </Link>
              <Link href="/skills">
                <a className="block p-2 rounded-lg hover:bg-accent">Skills</a>
              </Link>
              {user?.id && (
                <Link href="/user-profile">
                  <a className="block p-2 rounded-lg hover:bg-accent">My Profile</a>
                </Link>
              )}
              {user?.isAdmin && (
                <>
                  <Link href="/admin/employees">
                    <a className="block p-2 rounded-lg hover:bg-accent">Manage Employees</a>
                  </Link>
                  <Link href="/employee-cohorts">
                    <a className="block p-2 rounded-lg hover:bg-accent">Employee Cohorts</a>
                  </Link>
                </>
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