import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import DashboardLayout from "@/components/layout/dashboard-layout";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import {
  Users,
  BookOpen,
  Video,
  Award,
  Briefcase,
  BookText,
  Library,
  BarChart,
  PersonStanding,
  CheckCircle,
  Target,
  Settings,
  GraduationCap,
  MessageSquare,
  Headphones,
  Calendar,
  FileText,
  Network
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import {
  Course,
  LearningPath,
  HrmsProfile,
  CoachCohort,
  Assessment,
  Webinar,
} from "@shared/schema";

// Loading skeleton component
const LoadingSkeleton = () => (
  <div className="space-y-6">
    <Skeleton className="h-32 w-full rounded-lg" />
    <div className="grid gap-4 md:grid-cols-4">
      <Skeleton className="h-32 w-full rounded-lg" />
      <Skeleton className="h-32 w-full rounded-lg" />
      <Skeleton className="h-32 w-full rounded-lg" />
      <Skeleton className="h-32 w-full rounded-lg" />
    </div>
    <div className="grid gap-6 md:grid-cols-2">
      <Skeleton className="h-64 w-full rounded-lg" />
      <Skeleton className="h-64 w-full rounded-lg" />
    </div>
  </div>
);

// Stats card component
const StatsCard = ({
  title,
  value,
  description,
  icon: Icon,
  trend,
}: {
  title: string;
  value: string | number;
  description?: string;
  icon: any;
  trend?: { value: number; label: string; positive?: boolean };
}) => (
  <Card className="hover:shadow-lg transition-shadow">
    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
      <CardTitle className="text-sm font-medium">{title}</CardTitle>
      <Icon className="h-4 w-4 text-muted-foreground" />
    </CardHeader>
    <CardContent>
      <div className="text-2xl font-bold">{value}</div>
      {description && (
        <p className="text-xs text-muted-foreground mt-1">{description}</p>
      )}
      {trend && (
        <div className="flex items-center mt-2">
          <Badge
            variant={trend.positive ? "success" : "destructive"}
            className="text-xs"
          >
            {trend.positive ? "+" : "-"}
            {trend.value}%
          </Badge>
          <span className="text-xs ml-2 text-muted-foreground">
            {trend.label}
          </span>
        </div>
      )}
    </CardContent>
  </Card>
);

// Activity Item component
const ActivityItem = ({
  title,
  timestamp,
  description,
  icon: Icon,
}: {
  title: string;
  timestamp: string;
  description: string;
  icon: any;
}) => (
  <div className="flex items-start space-x-4 py-3">
    <div className="rounded-full bg-primary/10 p-2">
      <Icon className="h-4 w-4 text-primary" />
    </div>
    <div className="flex-1 space-y-1">
      <p className="text-sm font-medium leading-none">{title}</p>
      <p className="text-xs text-muted-foreground">{description}</p>
      <p className="text-xs text-muted-foreground">{timestamp}</p>
    </div>
  </div>
);

// Define harmonized admin dashboard navigation sections
// Import the necessary NavSection type from dashboard-layout if needed
// These nav sections should match the exact IDs and labels in dashboard-layout.tsx
const adminNavSections = [
  {
    id: "dashboard",
    label: "Dashboard",
    icon: BarChart,
    items: [
      { to: "/admin/dashboard", label: "Overview", icon: BarChart },
      { to: "/admin/analytics", label: "Analytics", icon: BarChart },
    ],
  },
  {
    id: "learning",
    label: "Learning",
    icon: BookOpen,
    items: [
      { to: "/courses", label: "Manage Courses", icon: BookOpen },
      { to: "/webinars", label: "Manage Webinars", icon: Video },
      { to: "/learning-paths", label: "Learning Paths", icon: BookText },
    ],
  },
  {
    id: "assessments", // This matches the ID in dashboard-layout.tsx
    label: "Assessments", // This matches the label in dashboard-layout.tsx
    icon: Award,
    items: [
      { to: "/assessments", label: "Assessments", icon: Award },
      { to: "/development-plan", label: "Development Plan", icon: Target },
    ],
  },
  {
    id: "coaching",
    label: "Coaching",
    icon: Headphones,
    items: [
      { to: "/coaching-sessions", label: "Coaching Sessions", icon: Calendar },
      { to: "/coaching-admin", label: "Coaches", icon: Users },
    ],
  },
  {
    id: "content-management",
    label: "Content Management",
    icon: FileText,
    items: [
      { to: "/courses", label: "Manage Courses", icon: BookOpen },
      { to: "/webinars", label: "Manage Webinars", icon: Video },
      { to: "/course-enrollments", label: "Course Enrollments", icon: Users },
      { to: "/webinar-enrollments", label: "Webinar Enrollments", icon: Users },
    ],
  },
  {
    id: "people",
    label: "People",
    icon: Users,
    items: [
      { to: "/admin/employees", label: "Employees", icon: Users },
      { to: "/employee-cohorts", label: "Cohorts", icon: Users },
    ],
  },
  {
    id: "configuration", // This matches the ID in dashboard-layout.tsx
    label: "Configuration", // This matches the label in dashboard-layout.tsx
    icon: Settings,
    items: [
      { to: "/teams-config", label: "Teams Integration", icon: Settings },
      { to: "/email-test", label: "Email Configuration", icon: Settings },
      { to: "/skill-framework", label: "Skill Framework", icon: Network },
      { to: "/skill-management", label: "Skill Management", icon: Settings },
    ],
  },
];

export default function AdminDashboard() {
  const { user } = useAuth();

  // Admin queries
  const { data: employees, isLoading: loadingEmployees } = useQuery<HrmsProfile[]>({
    queryKey: ["/api/employees"],
    enabled: !!user?.isAdmin,
  });

  const { data: cohorts, isLoading: loadingCohorts } = useQuery<CoachCohort[]>({
    queryKey: ["/api/coach-cohorts"],
    enabled: !!user?.isAdmin,
  });

  const { data: courses, isLoading: loadingCourses } = useQuery<{ success: boolean; data: Course[] }>({
    queryKey: ["/api/courses"],
    enabled: !!user?.isAdmin,
  });

  const { data: learningPaths, isLoading: loadingPaths } = useQuery<LearningPath[]>({
    queryKey: ["/api/learning-paths"],
    enabled: !!user?.isAdmin,
  });

  const { data: assessments, isLoading: loadingAssessments } = useQuery<Assessment[]>({
    queryKey: ["/api/assessments"],
    enabled: !!user?.isAdmin,
  });

  const { data: webinars, isLoading: loadingWebinars } = useQuery<{ success: boolean; data: Webinar[] }>({
    queryKey: ["/api/webinars"],
    enabled: !!user?.isAdmin,
  });

  const isLoading = 
    loadingEmployees || 
    loadingCohorts || 
    loadingCourses || 
    loadingPaths || 
    loadingAssessments || 
    loadingWebinars;

  if (isLoading) {
    return (
      <DashboardLayout navSections={adminNavSections} initialActiveSection="dashboard">
        <div className="p-6">
          <LoadingSkeleton />
        </div>
      </DashboardLayout>
    );
  }

  // Mock recent activity data for demonstration
  const recentActivities = [
    {
      title: "New Employee Onboarded",
      timestamp: "Today at 10:30 AM",
      description: "Emma Thompson has joined the Engineering department",
      icon: Users,
    },
    {
      title: "Course Published",
      timestamp: "Yesterday at 2:15 PM",
      description: "Advanced Leadership Skills course is now available",
      icon: BookOpen,
    },
    {
      title: "Assessment Completed",
      timestamp: "2 days ago",
      description: "15 employees completed the Leadership Assessment",
      icon: Award,
    },
    {
      title: "Learning Path Created",
      timestamp: "3 days ago",
      description: "New Technical Onboarding path created for IT department",
      icon: BookText,
    },
  ];

  return (
    <DashboardLayout navSections={adminNavSections} initialActiveSection="dashboard">
      <div className="p-6 space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Admin Dashboard</h1>
          <p className="text-muted-foreground mt-2">
            Comprehensive overview of your learning management system
          </p>
        </div>

        {/* Stats Overview */}
        <div className="grid gap-4 md:grid-cols-4">
          <Link to="/admin/employees">
            <StatsCard
              title="Total Employees"
              value={employees?.length ?? 0}
              description="Active employees"
              icon={Users}
              trend={{ value: 5, label: "vs last month", positive: true }}
            />
          </Link>
          <Link to="/employee-cohorts">
            <StatsCard
              title="Active Cohorts"
              value={cohorts?.filter((c) => c.isActive).length ?? 0}
              description={`Total ${cohorts?.length ?? 0} cohorts`}
              icon={Briefcase}
            />
          </Link>
          <Link to="/learning-paths">
            <StatsCard
              title="Learning Paths"
              value={learningPaths?.length ?? 0}
              description="Active learning paths"
              icon={BookText}
              trend={{ value: 2, label: "vs last month", positive: true }}
            />
          </Link>
          <Link to="/courses">
            <StatsCard
              title="Available Courses"
              value={courses?.data?.length ?? 0}
              description="Total courses available"
              icon={Library}
            />
          </Link>
        </div>

        {/* Main Content Tabs */}
        <Tabs defaultValue="overview" className="space-y-4">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="activity">Recent Activity</TabsTrigger>
            <TabsTrigger value="insights">Insights</TabsTrigger>
          </TabsList>
          
          <TabsContent value="overview" className="space-y-4">
            <div className="grid gap-6 md:grid-cols-2">
              {/* People Management Card */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="h-5 w-5" />
                    Employee Management
                  </CardTitle>
                  <CardDescription>Quick access to employee administration</CardDescription>
                </CardHeader>
                <CardContent className="grid gap-4 md:grid-cols-2">
                  <Button asChild variant="outline" className="h-24">
                    <Link to="/admin/employees" className="flex flex-col items-center justify-center gap-2">
                      <Users className="h-6 w-6" />
                      <span>Employee Directory</span>
                    </Link>
                  </Button>
                  <Button asChild variant="outline" className="h-24">
                    <Link to="/employee-cohorts" className="flex flex-col items-center justify-center gap-2">
                      <Briefcase className="h-6 w-6" />
                      <span>Manage Cohorts</span>
                    </Link>
                  </Button>
                </CardContent>
              </Card>

              {/* Learning Management Card */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BookOpen className="h-5 w-5" />
                    Learning Management
                  </CardTitle>
                  <CardDescription>Manage courses and learning paths</CardDescription>
                </CardHeader>
                <CardContent className="grid gap-4 md:grid-cols-2">
                  <Button asChild variant="outline" className="h-24">
                    <Link to="/courses" className="flex flex-col items-center justify-center gap-2">
                      <Library className="h-6 w-6" />
                      <span>Content Library</span>
                    </Link>
                  </Button>
                  <Button asChild variant="outline" className="h-24">
                    <Link to="/learning-paths" className="flex flex-col items-center justify-center gap-2">
                      <BookText className="h-6 w-6" />
                      <span>Learning Paths</span>
                    </Link>
                  </Button>
                </CardContent>
              </Card>

              {/* Skills Framework Card */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Award className="h-5 w-5" />
                    Skills Framework
                  </CardTitle>
                  <CardDescription>Manage organizational skills and competencies</CardDescription>
                </CardHeader>
                <CardContent className="grid gap-4 md:grid-cols-2">
                  <Button asChild variant="outline" className="h-24">
                    <Link to="/skills" className="flex flex-col items-center justify-center gap-2">
                      <Award className="h-6 w-6" />
                      <span>Skills</span>
                    </Link>
                  </Button>
                  <Button asChild variant="outline" className="h-24">
                    <Link to="/competencies" className="flex flex-col items-center justify-center gap-2">
                      <CheckCircle className="h-6 w-6" />
                      <span>Competencies</span>
                    </Link>
                  </Button>
                </CardContent>
              </Card>

              {/* Development Card */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Target className="h-5 w-5" />
                    Development Programs
                  </CardTitle>
                  <CardDescription>Manage assessments and development plans</CardDescription>
                </CardHeader>
                <CardContent className="grid gap-4 md:grid-cols-2">
                  <Button asChild variant="outline" className="h-24">
                    <Link to="/assessments" className="flex flex-col items-center justify-center gap-2">
                      <Award className="h-6 w-6" />
                      <span>Assessments</span>
                    </Link>
                  </Button>
                  <Button asChild variant="outline" className="h-24">
                    <Link to="/development-plan" className="flex flex-col items-center justify-center gap-2">
                      <Target className="h-6 w-6" />
                      <span>Development Plans</span>
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="activity">
            <Card>
              <CardHeader>
                <CardTitle>Recent Activity</CardTitle>
                <CardDescription>Latest actions across the platform</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {recentActivities.map((activity, index) => (
                    <ActivityItem
                      key={index}
                      title={activity.title}
                      timestamp={activity.timestamp}
                      description={activity.description}
                      icon={activity.icon}
                    />
                  ))}
                </div>
              </CardContent>
              <CardFooter>
                <Button variant="outline" className="w-full">View All Activity</Button>
              </CardFooter>
            </Card>
          </TabsContent>

          <TabsContent value="insights">
            <Card>
              <CardHeader>
                <CardTitle>Platform Insights</CardTitle>
                <CardDescription>Analytics and performance metrics</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-6 md:grid-cols-2">
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm">Course Engagement</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="h-32 flex items-center justify-center">
                        <p className="text-muted-foreground text-sm">Course engagement chart would display here</p>
                      </div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm">Assessment Completion</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="h-32 flex items-center justify-center">
                        <p className="text-muted-foreground text-sm">Assessment completion chart would display here</p>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </CardContent>
              <CardFooter>
                <Button variant="outline" className="w-full">View Detailed Analytics</Button>
              </CardFooter>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}