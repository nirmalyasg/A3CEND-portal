import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation } from "@tanstack/react-query";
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
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
  Crown,
  Key,
  Monitor,
  Building2,
  History,
  ToggleLeft,
  Shield,
  LogOut,
  CheckCircle2,
  XCircle,
  Loader2,
} from "lucide-react";
import { format, formatDistanceToNow } from "date-fns";
import AvatarSimulatorDashboard from "../avatar-simulator/dashboard/page";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";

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
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("overview"); // Default to overview tab
  const { user } = useAuth();
  const { toast } = useToast();
  
  const isAdmin = user?.userType === "admin";

  const { data: featureFlagsData, isLoading: flagsLoading } = useQuery({
    queryKey: ["/api/super/feature-flags"],
    enabled: isAdmin,
  });

  const { data: rolesData, isLoading: rolesLoading } = useQuery({
    queryKey: ["/api/super/roles"],
    enabled: isAdmin,
  });

  const { data: sessionsData, isLoading: sessionsLoading } = useQuery({
    queryKey: ["/api/super/sessions", { isActive: "true", limit: 50 }],
    enabled: isAdmin,
  });

  const { data: companiesData, isLoading: companiesLoading } = useQuery({
    queryKey: ["/api/super/companies"],
    enabled: isAdmin,
  });

  const { data: auditLogsData, isLoading: auditLoading } = useQuery({
    queryKey: ["/api/super/audit-logs", { limit: 50 }],
    enabled: isAdmin,
  });

  const toggleFeatureFlagMutation = useMutation({
    mutationFn: async ({ flagId, enabled }: { flagId: number; enabled: boolean }) => {
      return apiRequest(`/api/super/feature-flags/${flagId}`, {
        method: "PATCH",
        body: JSON.stringify({ enabled }),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/super/feature-flags"] });
      toast({ title: "Feature flag updated" });
    },
    onError: () => {
      toast({ title: "Failed to update feature flag", variant: "destructive" });
    },
  });

  const revokeSessionMutation = useMutation({
    mutationFn: async (sessionId: number) => {
      return apiRequest(`/api/super/sessions/${sessionId}/revoke`, {
        method: "POST",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/super/sessions", { isActive: "true", limit: 50 }] });
      toast({ title: "Session revoked successfully" });
    },
    onError: () => {
      toast({ title: "Failed to revoke session", variant: "destructive" });
    },
  });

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
      <ModernDashboardLayout navSections={[]}>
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
            <Button variant="outline" onClick={() => navigate("/teams-config")}>
              <Settings className="h-4 w-4 mr-2" />
              Settings
            </Button>
            <Button onClick={() => navigate("/reports")}>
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
          <TabsList className="flex-wrap h-auto gap-1">
            <TabsTrigger value="overview" data-testid="tab-overview">
              <LayoutDashboard className="h-4 w-4 mr-2" />
              Overview
            </TabsTrigger>
            <TabsTrigger value="analytics" data-testid="tab-analytics">
              <BarChart4 className="h-4 w-4 mr-2" />
              Analytics
            </TabsTrigger>
            <TabsTrigger value="engagement-management" data-testid="tab-engagement">
              <Briefcase className="h-4 w-4 mr-2" />
              Engagement Management
            </TabsTrigger>
            {isAdmin && (
              <>
                <TabsTrigger value="features" data-testid="tab-features">
                  <ToggleLeft className="h-4 w-4 mr-2" />
                  Features
                </TabsTrigger>
                <TabsTrigger value="roles" data-testid="tab-roles">
                  <Key className="h-4 w-4 mr-2" />
                  Roles
                </TabsTrigger>
                <TabsTrigger value="sessions" data-testid="tab-sessions">
                  <Monitor className="h-4 w-4 mr-2" />
                  Sessions
                </TabsTrigger>
                <TabsTrigger value="companies" data-testid="tab-companies">
                  <Building2 className="h-4 w-4 mr-2" />
                  Companies
                </TabsTrigger>
                <TabsTrigger value="audit" data-testid="tab-audit">
                  <History className="h-4 w-4 mr-2" />
                  Audit
                </TabsTrigger>
              </>
            )}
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
                onClick={() => navigate("/coaching-admin")}
              />
              <StatCard
                icon={Users}
                label="Learners"
                value={stats.learners}
                change={stats.changes?.learnerChange}
                onClick={() => navigate("/admin/employees")}
              />
              <StatCard
                icon={BookOpen}
                label="Active Courses"
                value={stats.activeCourses}
                change={stats.changes?.courseChange}
                onClick={() => navigate("/courses")}
              />
              <StatCard
                icon={GraduationCap}
                label="Assessments Taken"
                value={stats.assessmentsTaken}
                change={stats.changes?.assessmentChange}
                onClick={() => navigate("/assessments")}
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
                    onClick={() => navigate("/courses")}
                  />
                  <QuickAction
                    icon={UserPlus}
                    title="Add New User"
                    description="Register a new learner or coach in the system"
                    onClick={() => navigate("/admin/employees")}
                  />
                  <QuickAction
                    icon={Calendar}
                    title="Schedule Webinar"
                    description="Create a new live webinar event"
                    onClick={() => navigate("/webinars")}
                  />
                  <QuickAction
                    icon={School}
                    title="Create Assessment"
                    description="Design a new skills assessment"
                    onClick={() => navigate("/assessments")}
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
                    onClick={() => navigate("/courses")}
                  >
                    <BookOpen className="h-4 w-4 mr-2" />
                    Manage Courses
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full justify-start text-left"
                    onClick={() => navigate("/webinars")}
                  >
                    <Video className="h-4 w-4 mr-2" />
                    Manage Webinars
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full justify-start text-left"
                    onClick={() => navigate("/learning-paths")}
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
                    onClick={() => navigate("/assessments")}
                  >
                    <GraduationCap className="h-4 w-4 mr-2" />
                    Manage Assessments
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full justify-start text-left"
                    onClick={() => navigate("/assessments")}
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
                    onClick={() => navigate("/admin/employees")}
                  >
                    <Users className="h-4 w-4 mr-2" />
                    Manage Employees
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full justify-start text-left"
                    onClick={() => navigate("/coaching-admin")}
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
                    onClick={() => navigate("/skills")}
                  >
                    <Database className="h-4 w-4 mr-2" />
                    Skills & Competencies
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full justify-start text-left"
                    onClick={() => navigate("/teams-config")}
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
                <Button className="w-full" onClick={() => navigate("/reports")}>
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
                    onClick={() => navigate("/admin/engagement-management")}
                  >
                    <Briefcase className="h-4 w-4 mr-2" />
                    Client Companies
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full justify-start text-left"
                    onClick={() => navigate("/admin/engagement-management")}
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
                    onClick={() => navigate("/admin/engagement-management")}
                  >
                    <PlusCircle className="h-4 w-4 mr-2" />
                    Create Engagement
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full justify-start text-left"
                    onClick={() => navigate("/admin/engagement-management")}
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
                    onClick={() => navigate("/admin/engagement-management")}
                  >
                    <Database className="h-4 w-4 mr-2" />
                    View Invoices
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full justify-start text-left"
                    onClick={() => navigate("/admin/engagement-management")}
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
                  onClick={() => navigate("/admin/engagement-management")}
                >
                  <Briefcase className="h-4 w-4 mr-2" />
                  Open Engagement Management
                </Button>
              </CardFooter>
            </Card>
          </TabsContent>

          {/* Super Admin Feature Flags Tab */}
          {isAdmin && (
            <TabsContent value="features" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <ToggleLeft className="h-5 w-5" />
                    Feature Flags
                  </CardTitle>
                  <CardDescription>
                    Control feature availability across the platform
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {flagsLoading ? (
                    <div className="flex items-center justify-center py-8">
                      <Loader2 className="h-6 w-6 animate-spin" />
                    </div>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Feature</TableHead>
                          <TableHead>Description</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {(featureFlagsData as any)?.flags?.map((flag: any) => (
                          <TableRow key={flag.id}>
                            <TableCell className="font-medium">{flag.name}</TableCell>
                            <TableCell className="text-muted-foreground">{flag.description}</TableCell>
                            <TableCell>
                              <Badge variant={flag.enabled ? "default" : "secondary"}>
                                {flag.enabled ? "Enabled" : "Disabled"}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Switch
                                checked={flag.enabled}
                                onCheckedChange={(enabled) => 
                                  toggleFeatureFlagMutation.mutate({ flagId: flag.id, enabled })
                                }
                              />
                            </TableCell>
                          </TableRow>
                        )) ?? (
                          <TableRow>
                            <TableCell colSpan={4} className="text-center text-muted-foreground">
                              No feature flags configured
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          )}

          {/* Super Admin Roles Tab */}
          {isAdmin && (
            <TabsContent value="roles" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Shield className="h-5 w-5" />
                    Roles & Permissions
                  </CardTitle>
                  <CardDescription>
                    Manage user roles and access permissions
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {rolesLoading ? (
                    <div className="flex items-center justify-center py-8">
                      <Loader2 className="h-6 w-6 animate-spin" />
                    </div>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Role</TableHead>
                          <TableHead>Description</TableHead>
                          <TableHead>Level</TableHead>
                          <TableHead>Permissions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {(rolesData as any)?.roles?.map((role: any) => (
                          <TableRow key={role.id}>
                            <TableCell className="font-medium">{role.name}</TableCell>
                            <TableCell className="text-muted-foreground">{role.description}</TableCell>
                            <TableCell>
                              <Badge variant="outline">{role.level}</Badge>
                            </TableCell>
                            <TableCell>
                              <Badge>{role.permissions?.length || 0} permissions</Badge>
                            </TableCell>
                          </TableRow>
                        )) ?? (
                          <TableRow>
                            <TableCell colSpan={4} className="text-center text-muted-foreground">
                              No roles configured
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          )}

          {/* Super Admin Sessions Tab */}
          {isAdmin && (
            <TabsContent value="sessions" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Monitor className="h-5 w-5" />
                    Active Sessions
                  </CardTitle>
                  <CardDescription>
                    View and manage user login sessions
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {sessionsLoading ? (
                    <div className="flex items-center justify-center py-8">
                      <Loader2 className="h-6 w-6 animate-spin" />
                    </div>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>User</TableHead>
                          <TableHead>IP Address</TableHead>
                          <TableHead>Last Active</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {(sessionsData as any)?.sessions?.map((session: any) => (
                          <TableRow key={session.id}>
                            <TableCell className="font-medium">{session.username || `User ${session.userId}`}</TableCell>
                            <TableCell className="text-muted-foreground">{session.ipAddress || "Unknown"}</TableCell>
                            <TableCell>
                              {session.lastActivity 
                                ? formatDistanceToNow(new Date(session.lastActivity), { addSuffix: true })
                                : "Unknown"}
                            </TableCell>
                            <TableCell>
                              <Badge variant={session.isActive ? "default" : "secondary"}>
                                {session.isActive ? "Active" : "Expired"}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => revokeSessionMutation.mutate(session.id)}
                                disabled={!session.isActive}
                              >
                                <LogOut className="h-4 w-4" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        )) ?? (
                          <TableRow>
                            <TableCell colSpan={5} className="text-center text-muted-foreground">
                              No active sessions
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          )}

          {/* Super Admin Companies Tab */}
          {isAdmin && (
            <TabsContent value="companies" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Building2 className="h-5 w-5" />
                    Companies
                  </CardTitle>
                  <CardDescription>
                    Manage registered companies and organizations
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {companiesLoading ? (
                    <div className="flex items-center justify-center py-8">
                      <Loader2 className="h-6 w-6 animate-spin" />
                    </div>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Company</TableHead>
                          <TableHead>Plan</TableHead>
                          <TableHead>Users</TableHead>
                          <TableHead>Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {(companiesData as any)?.companies?.map((company: any) => (
                          <TableRow key={company.id}>
                            <TableCell className="font-medium">{company.name}</TableCell>
                            <TableCell>
                              <Badge variant="outline">{company.plan || "Free"}</Badge>
                            </TableCell>
                            <TableCell>{company.userCount || 0}</TableCell>
                            <TableCell>
                              {company.isActive ? (
                                <Badge variant="default" className="gap-1">
                                  <CheckCircle2 className="h-3 w-3" />
                                  Active
                                </Badge>
                              ) : (
                                <Badge variant="secondary" className="gap-1">
                                  <XCircle className="h-3 w-3" />
                                  Inactive
                                </Badge>
                              )}
                            </TableCell>
                          </TableRow>
                        )) ?? (
                          <TableRow>
                            <TableCell colSpan={4} className="text-center text-muted-foreground">
                              No companies registered
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          )}

          {/* Super Admin Audit Tab */}
          {isAdmin && (
            <TabsContent value="audit" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <History className="h-5 w-5" />
                    Audit Logs
                  </CardTitle>
                  <CardDescription>
                    View system activity and changes
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {auditLoading ? (
                    <div className="flex items-center justify-center py-8">
                      <Loader2 className="h-6 w-6 animate-spin" />
                    </div>
                  ) : (
                    <ScrollArea className="h-[400px]">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Action</TableHead>
                            <TableHead>User</TableHead>
                            <TableHead>Resource</TableHead>
                            <TableHead>Time</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {(auditLogsData as any)?.logs?.map((log: any) => (
                            <TableRow key={log.id}>
                              <TableCell>
                                <Badge variant="outline">{log.action}</Badge>
                              </TableCell>
                              <TableCell className="font-medium">{log.username || `User ${log.userId}`}</TableCell>
                              <TableCell className="text-muted-foreground">{log.resourceType}: {log.resourceId}</TableCell>
                              <TableCell>
                                {log.createdAt 
                                  ? formatDistanceToNow(new Date(log.createdAt), { addSuffix: true })
                                  : "Unknown"}
                              </TableCell>
                            </TableRow>
                          )) ?? (
                            <TableRow>
                              <TableCell colSpan={4} className="text-center text-muted-foreground">
                                No audit logs available
                              </TableCell>
                            </TableRow>
                          )}
                        </TableBody>
                      </Table>
                    </ScrollArea>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          )}
        </Tabs>
      </div>

      {user?.userType === "admin" && <AvatarSimulatorDashboard />}
    </ModernDashboardLayout>
  );
}
