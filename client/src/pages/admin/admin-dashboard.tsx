import { useState } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import {
  BarChart4,
  Book,
  BookOpen,
  Calendar,
  GraduationCap,
  Layout,
  LayoutDashboard,
  PlusCircle,
  School,
  UserPlus,
  Users,
  Video,
  Clipboard,
  Wrench,
  Settings,
  Database,
  BookMarked,
  LineChart,
  ChevronRight,
  Target,
  Briefcase,
} from "lucide-react";
import { format } from "date-fns";
import AvatarSimulatorDashboard from "../avatar-simulator/dashboard/page";
import { useAuth } from "@/hooks/use-auth";

interface QuickActionProps {
  icon: React.ElementType;
  title: string;
  description: string;
  onClick: () => void;
}

function QuickAction({
  icon: Icon,
  title,
  description,
  onClick,
}: QuickActionProps) {
  return (
    <Card
      className="border cursor-pointer transition-all hover:border-primary/50 hover:shadow-sm"
      onClick={onClick}
    >
      <CardHeader className="p-4 pb-2">
        <div className="flex items-center justify-between">
          <Icon className="h-5 w-5 text-primary" />
          <ChevronRight className="h-4 w-4 text-muted-foreground" />
        </div>
      </CardHeader>
      <CardContent className="p-4 pt-0">
        <h3 className="text-base font-medium">{title}</h3>
        <p className="text-sm text-muted-foreground">{description}</p>
      </CardContent>
    </Card>
  );
}

interface StatCardProps {
  value: string | number;
  label: string;
  icon: React.ElementType;
  change?: number;
  onClick?: () => void;
}

function StatCard({
  value,
  label,
  icon: Icon,
  change,
  onClick,
}: StatCardProps) {
  return (
    <Card
      className={
        onClick
          ? "cursor-pointer hover:border-primary/50 hover:shadow-sm transition-all"
          : ""
      }
      onClick={onClick}
    >
      <CardContent className="p-4">
        <div className="flex justify-between items-start">
          <div>
            <p className="text-xs font-medium text-muted-foreground uppercase">
              {label}
            </p>
            <h3 className="text-2xl font-bold mt-1">{value}</h3>
            {change !== undefined && (
              <p
                className={`text-xs mt-1 ${change >= 0 ? "text-green-500" : "text-red-500"}`}
              >
                {change >= 0 ? "↑" : "↓"} {Math.abs(change)}% from last month
              </p>
            )}
          </div>
          <div className="bg-primary/10 p-2 rounded">
            <Icon className="h-5 w-5 text-primary" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

interface RecentActivityProps {
  activities: Array<{
    id: number;
    type: string;
    title: string;
    user: string;
    timestamp: Date;
  }>;
}

function RecentActivity({ activities }: RecentActivityProps) {
  const activityIcons: Record<string, React.ElementType> = {
    assessment: GraduationCap,
    course: BookOpen,
    login: Users,
    webinar: Video,
    learningPath: BookMarked,
  };

  return (
    <Card className="col-span-1 md:col-span-2">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg">Recent Activity</CardTitle>
        <CardDescription>Latest updates across the platform</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {activities.map((activity) => {
            const Icon = activityIcons[activity.type] || Layout;
            return (
              <div
                key={activity.id}
                className="flex items-start gap-4 border-b pb-4 last:border-0"
              >
                <div className="bg-primary/10 p-2 rounded">
                  <Icon className="h-4 w-4 text-primary" />
                </div>
                <div className="flex-1 space-y-1">
                  <div className="flex justify-between">
                    <p className="text-sm font-medium">{activity.title}</p>
                    <span className="text-xs text-muted-foreground">
                      {format(activity.timestamp, "MMM d, h:mm a")}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    By {activity.user}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
      <CardFooter>
        <Button variant="outline" className="w-full" size="sm">
          View All Activity
        </Button>
      </CardFooter>
    </Card>
  );
}

export default function AdminDashboard() {
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState("overview"); // Default to overview tab
  const { user } = useAuth();
  // Fetch dashboard metrics from the API with enhanced debugging
  console.log(
    "About to fetch dashboard metrics from /api/admin/metrics/dashboard",
  );
  const {
    data: metricsData,
    isLoading: isLoadingMetrics,
    error: metricsError,
  } = useQuery({
    queryKey: ["/api/admin/metrics/dashboard"],
    refetchOnWindowFocus: false,
    staleTime: 0, // Don't cache results for testing
    retry: 5, // Increase retry count to ensure we get data
    onSuccess: (data) => {
      console.log("Dashboard metrics API success - UPDATED:", data);
      // Check the structure of the returned data
      if (data && data.success) {
        console.log("API success flag is true");
        if (data.data) {
          console.log("API data structure:", Object.keys(data.data));
          // Check for specific keys
          if (data.data.coaches !== undefined) {
            console.log("Coaches count found:", data.data.coaches);
          }
          if (data.data.learners !== undefined) {
            console.log("Learners count found:", data.data.learners);
          }
          if (data.data.activeUsers !== undefined) {
            console.log(
              "WARNING: Old API schema detected with activeUsers:",
              data.data.activeUsers,
            );
          }
        } else {
          console.log("API success but no data property");
        }
      } else {
        console.log("API success flag is false or missing");
      }
    },
    onError: (error) => {
      console.error("Dashboard metrics API error - UPDATED:", error);
    },
  });

  // Log metrics data and errors for debugging
  if (metricsError) {
    console.error("Complete metrics error details:", metricsError);
  }

  // Add a loading indicator while metrics are loading
  if (isLoadingMetrics) {
    return (
      <ModernDashboardLayout navSections={[]} initialActiveSection="learning">
        <div className="space-y-6 p-6">
          <div className="flex justify-between items-center">
            <h1 className="text-2xl font-bold tracking-tight">
              Admin Dashboard
            </h1>
            <div className="flex space-x-2">
              <Button variant="outline" disabled>
                <Settings className="h-4 w-4 mr-2" />
                Settings
              </Button>
              <Button disabled>
                <LineChart className="h-4 w-4 mr-2" />
                Reports
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <Card key={i} className="w-full opacity-70">
                <CardContent className="p-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-xs font-medium text-muted-foreground uppercase h-4 w-32 bg-primary/10 animate-pulse rounded"></p>
                      <h3 className="text-2xl font-bold mt-1 h-8 w-16 bg-muted animate-pulse rounded mt-2"></h3>
                    </div>
                    <div className="bg-primary/10 p-2 rounded">
                      <div className="h-5 w-5 bg-primary/20 animate-pulse rounded"></div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <p className="text-center text-muted-foreground">
            Loading dashboard metrics...
          </p>
        </div>
      </ModernDashboardLayout>
    );
  }

  // Define admin dashboard navigation sections
  const adminNavSections = [
    {
      id: "learning",
      label: "Learning",
      icon: BookOpen,
      items: [
        { to: "/courses", label: "Manage Courses", icon: BookOpen },
        { to: "/webinars", label: "Manage Webinars", icon: Video },
        { to: "/learning-paths", label: "Learning Paths", icon: BookMarked },
      ],
    },
    {
      id: "development",
      label: "Development",
      icon: GraduationCap,
      items: [
        { to: "/assessments", label: "Assessments", icon: Clipboard },
        { to: "/development-plan", label: "Development Plans", icon: Target },
      ],
    },
    {
      id: "coaching",
      label: "Coaching",
      icon: Users,
      items: [
        { to: "/coaching-admin", label: "Coaching Admin", icon: Users },
        { to: "/coaching/cohorts", label: "Coach Cohorts", icon: Users },
      ],
    },
    {
      id: "people",
      label: "People",
      icon: Users,
      items: [
        { to: "/admin/employees", label: "Employees", icon: Users },
        { to: "/employee-cohorts", label: "Employee Cohorts", icon: Users },
      ],
    },
    {
      id: "system",
      label: "System",
      icon: Settings,
      items: [
        { to: "/skills", label: "Skills Framework", icon: Database },
        { to: "/admin/roles", label: "Role Management", icon: Users },
      ],
    },
  ];

  // Log the metrics data to help with debugging
  console.log("Raw metrics data:", metricsData);

  // Check if we have the expected structure and log what we find
  if (metricsData) {
    if ((metricsData as any).success) {
      console.log("Success flag found in metricsData");
      if ((metricsData as any).data) {
        console.log("Data found in metricsData:", (metricsData as any).data);
        if ((metricsData as any).data.activeUsers) {
          console.log("Found old activeUsers key instead of coaches/learners");
        }
        if ((metricsData as any).data.coaches) {
          console.log("Found coaches:", (metricsData as any).data.coaches);
        }
        if ((metricsData as any).data.learners) {
          console.log("Found learners:", (metricsData as any).data.learners);
        }
      } else {
        console.log("No data property found in metricsData");
      }
    } else {
      console.log("No success flag found in metricsData");
    }
  } else {
    console.log("metricsData is null or undefined");
  }

  // Use real metrics data from API, or fall back to the right structure with zeros
  // Explicitly handle the possibility that the API might be returning the old schema
  const stats = (metricsData as any)?.success
    ? // If we have the new format (with coaches/learners)
      (metricsData as any)?.data?.coaches !== undefined
      ? (metricsData as any)?.data
      : // If we have the old format (with activeUsers), map it to the new format
        {
          coaches: (metricsData as any)?.data?.activeUsers || 0,
          learners: 0, // No direct mapping for this in the old format
          activeCourses: (metricsData as any)?.data?.activeCourses || 0,
          assessmentsTaken: (metricsData as any)?.data?.assessmentsTaken || 0,
          changes: {
            coachChange: (metricsData as any)?.data?.changes?.userChange || 0,
            learnerChange: 0, // No direct mapping for this in the old format
            courseChange:
              (metricsData as any)?.data?.changes?.courseChange || 0,
            assessmentChange:
              (metricsData as any)?.data?.changes?.assessmentChange || 0,
          },
        }
    : {
        // Default fallback values if no data is available
        coaches: 0,
        learners: 0,
        activeCourses: 0,
        assessmentsTaken: 0,
        changes: {
          coachChange: 0,
          learnerChange: 0,
          courseChange: 0,
          assessmentChange: 0,
        },
      };

  // Sample recent activities - in real app this would come from an API call
  const recentActivities = [
    {
      id: 1,
      type: "course",
      title: "New course 'Leadership Fundamentals' created",
      user: "Admin",
      timestamp: new Date(Date.now() - 1000 * 60 * 30), // 30 minutes ago
    },
    {
      id: 2,
      type: "assessment",
      title: "Assessment 'Team Management Skills' completed",
      user: "John Smith",
      timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2), // 2 hours ago
    },
    {
      id: 3,
      type: "webinar",
      title: "Webinar 'Future of Work' scheduled",
      user: "Admin",
      timestamp: new Date(Date.now() - 1000 * 60 * 60 * 5), // 5 hours ago
    },
    {
      id: 4,
      type: "learningPath",
      title: "Learning path 'New Manager Onboarding' updated",
      user: "Admin",
      timestamp: new Date(Date.now() - 1000 * 60 * 60 * 8), // 8 hours ago
    },
  ];

  return (
    <ModernDashboardLayout
      navSections={adminNavSections}
      initialActiveSection="learning"
    >
      <div className="space-y-6 p-6">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold tracking-tight">Admin Dashboard</h1>
          <div className="flex space-x-2">
            <Button variant="outline" onClick={() => setLocation("/teams-config")}>
              <Settings className="h-4 w-4 mr-2" />
              Settings
            </Button>
            <Button onClick={() => setLocation("/reports")}>
              <LineChart className="h-4 w-4 mr-2" />
              Reports
            </Button>
          </div>
        </div>

        <Tabs
          defaultValue={activeTab}
          onValueChange={setActiveTab}
          className="space-y-4"
        >
          <TabsList>
            <TabsTrigger value="overview">
              <LayoutDashboard className="h-4 w-4 mr-2" />
              Overview
            </TabsTrigger>
            <TabsTrigger value="analytics">
              <BarChart4 className="h-4 w-4 mr-2" />
              Analytics
            </TabsTrigger>
            <TabsTrigger value="engagement-management">
              <Briefcase className="h-4 w-4 mr-2" />
              Engagement Management
            </TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            {/* Summary Stats */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard
                icon={Users}
                label="Coaches"
                value={stats.coaches}
                change={stats.changes?.coachChange}
                onClick={() => setLocation("/coaching-admin")}
              />
              <StatCard
                icon={Users}
                label="Learners"
                value={stats.learners}
                change={stats.changes?.learnerChange}
                onClick={() => setLocation("/admin/employees")}
              />
              <StatCard
                icon={BookOpen}
                label="Active Courses"
                value={stats.activeCourses}
                change={stats.changes?.courseChange}
                onClick={() => setLocation("/courses")}
              />
              <StatCard
                icon={GraduationCap}
                label="Assessments Taken"
                value={stats.assessmentsTaken}
                change={stats.changes?.assessmentChange}
                onClick={() => setLocation("/assessments")}
              />
            </div>

            {/* Quick Actions & Recent Activity */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-4">
                <h2 className="text-lg font-medium">Quick Actions</h2>
                <div className="grid gap-4 grid-cols-1">
                  <QuickAction
                    icon={PlusCircle}
                    title="Create New Course"
                    description="Set up a new course with content and materials"
                    onClick={() => setLocation("/courses")}
                  />
                  <QuickAction
                    icon={UserPlus}
                    title="Add New User"
                    description="Register a new learner or coach in the system"
                    onClick={() => setLocation("/admin/employees")}
                  />
                  <QuickAction
                    icon={Calendar}
                    title="Schedule Webinar"
                    description="Create a new live webinar event"
                    onClick={() => setLocation("/webinars")}
                  />
                  <QuickAction
                    icon={School}
                    title="Create Assessment"
                    description="Design a new skills assessment"
                    onClick={() => setLocation("/assessments")}
                  />
                </div>
              </div>

              <RecentActivity activities={recentActivities} />
            </div>
          </TabsContent>

          {/* Management Tab */}
          <TabsContent value="management" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Content Management Section */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Content Management</CardTitle>
                  <CardDescription>
                    Manage learning materials and resources
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2">
                  <Button
                    variant="outline"
                    className="w-full justify-start text-left"
                    onClick={() => setLocation("/courses")}
                  >
                    <BookOpen className="h-4 w-4 mr-2" />
                    Manage Courses
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full justify-start text-left"
                    onClick={() => setLocation("/webinars")}
                  >
                    <Video className="h-4 w-4 mr-2" />
                    Manage Webinars
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full justify-start text-left"
                    onClick={() => setLocation("/learning-paths")}
                  >
                    <BookMarked className="h-4 w-4 mr-2" />
                    Manage Learning Paths
                  </Button>
                </CardContent>
              </Card>

              {/* Assessment Management Section */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">
                    Assessment Management
                  </CardTitle>
                  <CardDescription>
                    Manage skills evaluations and tests
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2">
                  <Button
                    variant="outline"
                    className="w-full justify-start text-left"
                    onClick={() => setLocation("/assessments")}
                  >
                    <GraduationCap className="h-4 w-4 mr-2" />
                    Manage Assessments
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full justify-start text-left"
                    onClick={() => setLocation("/assessments")}
                  >
                    <Clipboard className="h-4 w-4 mr-2" />
                    Assessment Templates
                  </Button>
                </CardContent>
              </Card>

              {/* User Management Section */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">User Management</CardTitle>
                  <CardDescription>
                    Manage users, roles and permissions
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2">
                  <Button
                    variant="outline"
                    className="w-full justify-start text-left"
                    onClick={() => setLocation("/admin/employees")}
                  >
                    <Users className="h-4 w-4 mr-2" />
                    Manage Employees
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full justify-start text-left"
                    onClick={() => setLocation("/coaching-admin")}
                  >
                    <UserPlus className="h-4 w-4 mr-2" />
                    Manage Coaches
                  </Button>
                </CardContent>
              </Card>

              {/* System Management Section */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">System Management</CardTitle>
                  <CardDescription>
                    Configure system settings and data
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2">
                  <Button
                    variant="outline"
                    className="w-full justify-start text-left"
                    onClick={() => setLocation("/skills")}
                  >
                    <Database className="h-4 w-4 mr-2" />
                    Skills & Competencies
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full justify-start text-left"
                    onClick={() => setLocation("/teams-config")}
                  >
                    <Settings className="h-4 w-4 mr-2" />
                    System Settings
                  </Button>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Analytics Tab */}
          <TabsContent value="analytics" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Platform Analytics</CardTitle>
                <CardDescription>
                  Overview of system usage and engagement metrics
                </CardDescription>
              </CardHeader>
              <CardContent className="h-[300px] flex items-center justify-center">
                <div className="text-center text-muted-foreground">
                  <BarChart4 className="h-12 w-12 mx-auto mb-2 opacity-50" />
                  <p>Analytics charts will appear here</p>
                  <p className="text-sm">
                    Detailed reports are available in the Reports section
                  </p>
                </div>
              </CardContent>
              <CardFooter>
                <Button className="w-full" onClick={() => setLocation("/reports")}>
                  View Detailed Reports
                </Button>
              </CardFooter>
            </Card>
          </TabsContent>

          {/* Engagement Management Tab */}
          <TabsContent value="engagement-management" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {/* Client Management Section */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Client Management</CardTitle>
                  <CardDescription>
                    Manage client companies and relationships
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2">
                  <Button
                    variant="outline"
                    className="w-full justify-start text-left"
                    onClick={() => setLocation("/admin/engagement-management")}
                  >
                    <Briefcase className="h-4 w-4 mr-2" />
                    Client Companies
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full justify-start text-left"
                    onClick={() => setLocation("/admin/engagement-management")}
                  >
                    <Users className="h-4 w-4 mr-2" />
                    Engagement Overview
                  </Button>
                </CardContent>
              </Card>

              {/* Engagement Operations Section */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Engagement Operations</CardTitle>
                  <CardDescription>
                    Create and manage coaching engagements
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2">
                  <Button
                    variant="outline"
                    className="w-full justify-start text-left"
                    onClick={() => setLocation("/admin/engagement-management")}
                  >
                    <PlusCircle className="h-4 w-4 mr-2" />
                    Create Engagement
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full justify-start text-left"
                    onClick={() => setLocation("/admin/engagement-management")}
                  >
                    <UserPlus className="h-4 w-4 mr-2" />
                    Manage Coachees
                  </Button>
                </CardContent>
              </Card>

              {/* Financial Management Section */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Financial Management</CardTitle>
                  <CardDescription>
                    Handle invoicing and financial tracking
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2">
                  <Button
                    variant="outline"
                    className="w-full justify-start text-left"
                    onClick={() => setLocation("/admin/engagement-management")}
                  >
                    <Database className="h-4 w-4 mr-2" />
                    View Invoices
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full justify-start text-left"
                    onClick={() => setLocation("/admin/engagement-management")}
                  >
                    <LineChart className="h-4 w-4 mr-2" />
                    Financial Reports
                  </Button>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Full Engagement Management</CardTitle>
                <CardDescription>
                  Access the complete engagement management system
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4">
                  Manage all aspects of client engagements including companies, coachees, 
                  sessions, notes, and invoicing in one comprehensive interface.
                </p>
              </CardContent>
              <CardFooter>
                <Button 
                  className="w-full" 
                  onClick={() => setLocation("/admin/engagement-management")}
                >
                  <Briefcase className="h-4 w-4 mr-2" />
                  Open Engagement Management
                </Button>
              </CardFooter>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {user?.userType === "admin" && <AvatarSimulatorDashboard />}
    </ModernDashboardLayout>
  );
}
