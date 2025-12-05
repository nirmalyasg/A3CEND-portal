import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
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
import { Switch } from "@/components/ui/switch";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Separator } from "@/components/ui/separator";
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
  Network,
  Shield,
  Activity,
  Building2,
  ToggleLeft,
  Key,
  Monitor,
  LogOut,
  RefreshCw,
  Plus,
  Edit,
  History,
  Lock,
  TrendingUp,
  Clock,
  CheckCircle2,
  Crown,
  Loader2,
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import {
  Course,
  LearningPath,
  HrmsProfile,
  CoachCohort,
  Assessment,
  Webinar,
} from "@shared/schema";
import { formatDistanceToNow } from "date-fns";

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
            variant={trend.positive ? "outline" : "destructive"}
            className={`text-xs ${trend.positive ? "bg-green-50 text-green-600 hover:bg-green-100" : ""}`}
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

const StatCard = ({
  icon: Icon,
  label,
  value,
  trend,
}: {
  icon: any;
  label: string;
  value: number | string;
  trend?: number;
}) => (
  <Card>
    <CardContent className="pt-6">
      <div className="flex items-center gap-4">
        <div className="rounded-full bg-primary/10 p-3">
          <Icon className="h-5 w-5 text-primary" />
        </div>
        <div>
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="text-2xl font-bold">{value}</p>
          {trend !== undefined && (
            <p className={`text-xs ${trend >= 0 ? "text-green-600" : "text-red-600"}`}>
              {trend >= 0 ? "+" : ""}{trend}% from last month
            </p>
          )}
        </div>
      </div>
    </CardContent>
  </Card>
);

import { getAdminNavigationSections } from '../../components/layout/admin-navigation';

const adminNavSections = getAdminNavigationSections();

export default function AdminDashboard() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("overview");
  
  const isAdmin = user?.userType === "admin";

  const { data: employees, isLoading: loadingEmployees } = useQuery<HrmsProfile[]>({
    queryKey: ["/api/employees"],
    enabled: isAdmin,
  });

  const { data: cohorts, isLoading: loadingCohorts } = useQuery<CoachCohort[]>({
    queryKey: ["/api/coach-cohorts"],
    enabled: isAdmin,
  });

  const { data: courses, isLoading: loadingCourses } = useQuery<{ success: boolean; data: Course[] }>({
    queryKey: ["/api/courses"],
    enabled: isAdmin,
  });

  const { data: learningPaths, isLoading: loadingPaths } = useQuery<LearningPath[]>({
    queryKey: ["/api/learning-paths"],
    enabled: isAdmin,
  });

  const { data: assessments, isLoading: loadingAssessments } = useQuery<Assessment[]>({
    queryKey: ["/api/assessments"],
    enabled: isAdmin,
  });

  const { data: webinars, isLoading: loadingWebinars } = useQuery<{ success: boolean; data: Webinar[] }>({
    queryKey: ["/api/webinars"],
    enabled: isAdmin,
  });

  const { data: analyticsData, isLoading: analyticsLoading } = useQuery({
    queryKey: ["/api/super/analytics/overview"],
    enabled: isAdmin,
  });

  const { data: rolesData, isLoading: rolesLoading } = useQuery({
    queryKey: ["/api/super/roles"],
    enabled: isAdmin,
  });

  const { data: permissionsData } = useQuery({
    queryKey: ["/api/super/permissions"],
    enabled: isAdmin,
  });

  const { data: featureFlagsData, isLoading: flagsLoading } = useQuery({
    queryKey: ["/api/super/feature-flags"],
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

  const revokeSessionMutation = useMutation({
    mutationFn: async ({ sessionId, reason }: { sessionId: number; reason?: string }) => {
      return apiRequest(`/api/super/sessions/${sessionId}/revoke`, {
        method: "POST",
        body: JSON.stringify({ reason }),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/super/sessions"] });
      toast({ title: "Session revoked", description: "The user session has been terminated." });
    },
  });

  const toggleFeatureFlagMutation = useMutation({
    mutationFn: async ({ flagId, isEnabled, description }: { flagId: number; isEnabled: boolean; description?: string }) => {
      return apiRequest(`/api/super/feature-flags/${flagId}`, {
        method: "PUT",
        body: JSON.stringify({ isEnabled, description }),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/super/feature-flags"] });
      toast({ title: "Feature flag updated", description: "Changes have been applied." });
    },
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

  const analytics = (analyticsData as any)?.data || {};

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
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Admin Dashboard</h1>
            <p className="text-muted-foreground mt-2">
              Comprehensive overview of your learning management system
            </p>
          </div>
          {isAdmin && (
            <Badge variant="outline" className="text-sm gap-1">
              <Crown className="h-3 w-3" /> Super Admin
            </Badge>
          )}
        </div>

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

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className={`grid w-full ${isAdmin ? "grid-cols-8 lg:w-auto lg:inline-grid" : "grid-cols-3"}`}>
            <TabsTrigger value="overview" data-testid="tab-overview">Overview</TabsTrigger>
            <TabsTrigger value="activity" data-testid="tab-activity">Activity</TabsTrigger>
            <TabsTrigger value="insights" data-testid="tab-insights">Insights</TabsTrigger>
            {isAdmin && (
              <>
                <TabsTrigger value="features" className="gap-2" data-testid="tab-features">
                  <ToggleLeft className="h-4 w-4" />
                  Features
                </TabsTrigger>
                <TabsTrigger value="roles" className="gap-2" data-testid="tab-roles">
                  <Key className="h-4 w-4" />
                  Roles
                </TabsTrigger>
                <TabsTrigger value="sessions" className="gap-2" data-testid="tab-sessions">
                  <Monitor className="h-4 w-4" />
                  Sessions
                </TabsTrigger>
                <TabsTrigger value="companies" className="gap-2" data-testid="tab-companies">
                  <Building2 className="h-4 w-4" />
                  Companies
                </TabsTrigger>
                <TabsTrigger value="audit" className="gap-2" data-testid="tab-audit">
                  <History className="h-4 w-4" />
                  Audit
                </TabsTrigger>
              </>
            )}
          </TabsList>
          
          <TabsContent value="overview" className="space-y-4">
            <div className="grid gap-6 md:grid-cols-2">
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

          {isAdmin && (
            <>
              <TabsContent value="features" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      <span className="flex items-center gap-2">
                        <ToggleLeft className="h-5 w-5" />
                        Feature Flags
                      </span>
                      <Button size="sm" variant="outline" data-testid="button-add-feature">
                        <Plus className="h-4 w-4 mr-2" />
                        Add Feature
                      </Button>
                    </CardTitle>
                    <CardDescription>Control feature availability across the platform</CardDescription>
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
                            <TableHead>Category</TableHead>
                            <TableHead>Scope</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {((featureFlagsData as any)?.data || []).map((flag: any) => (
                            <TableRow key={flag.id} data-testid={`row-feature-${flag.id}`}>
                              <TableCell>
                                <div>
                                  <p className="font-medium">{flag.name}</p>
                                  <p className="text-xs text-muted-foreground">{flag.description}</p>
                                </div>
                              </TableCell>
                              <TableCell>
                                <Badge variant="outline">{flag.category || "general"}</Badge>
                              </TableCell>
                              <TableCell>
                                <Badge variant={flag.scope === "global" ? "default" : "secondary"}>
                                  {flag.scope}
                                </Badge>
                              </TableCell>
                              <TableCell>
                                <Switch
                                  checked={flag.isEnabled}
                                  onCheckedChange={(checked) =>
                                    toggleFeatureFlagMutation.mutate({ flagId: flag.id, isEnabled: checked })
                                  }
                                  data-testid={`switch-feature-${flag.id}`}
                                />
                              </TableCell>
                              <TableCell>
                                <div className="flex gap-2">
                                  <Button size="sm" variant="ghost" data-testid={`button-edit-feature-${flag.id}`}>
                                    <Edit className="h-4 w-4" />
                                  </Button>
                                  <Button size="sm" variant="ghost" data-testid={`button-history-feature-${flag.id}`}>
                                    <History className="h-4 w-4" />
                                  </Button>
                                </div>
                              </TableCell>
                            </TableRow>
                          ))}
                          {(!((featureFlagsData as any)?.data) || (featureFlagsData as any)?.data?.length === 0) && (
                            <TableRow>
                              <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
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

              <TabsContent value="roles" className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center justify-between">
                        <span className="flex items-center gap-2">
                          <Key className="h-5 w-5" />
                          System Roles
                        </span>
                        <Button size="sm" variant="outline" data-testid="button-add-role">
                          <Plus className="h-4 w-4 mr-2" />
                          Add Role
                        </Button>
                      </CardTitle>
                      <CardDescription>Define roles and their permissions</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <ScrollArea className="h-[400px]">
                        {rolesLoading ? (
                          <div className="flex items-center justify-center py-8">
                            <Loader2 className="h-6 w-6 animate-spin" />
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {((rolesData as any)?.data || []).map((role: any) => (
                              <div
                                key={role.id}
                                className="border rounded-lg p-3 hover:bg-accent/50 cursor-pointer transition-colors"
                                data-testid={`card-role-${role.id}`}
                              >
                                <div className="flex items-center justify-between mb-2">
                                  <div className="flex items-center gap-2">
                                    <span className="font-medium">{role.name}</span>
                                    {role.isSystemRole && (
                                      <Badge variant="secondary" className="text-xs">System</Badge>
                                    )}
                                  </div>
                                  <Badge variant={role.scope === "global" ? "default" : "outline"}>
                                    {role.scope}
                                  </Badge>
                                </div>
                                <p className="text-xs text-muted-foreground mb-2">{role.description}</p>
                                <div className="flex flex-wrap gap-1">
                                  {(role.permissions || []).slice(0, 3).map((perm: any) => (
                                    <Badge key={perm.permissionCode} variant="outline" className="text-xs">
                                      {perm.permissionCode}
                                    </Badge>
                                  ))}
                                  {(role.permissions?.length || 0) > 3 && (
                                    <Badge variant="outline" className="text-xs">
                                      +{role.permissions.length - 3} more
                                    </Badge>
                                  )}
                                </div>
                              </div>
                            ))}
                            {(!((rolesData as any)?.data) || (rolesData as any)?.data?.length === 0) && (
                              <p className="text-center text-muted-foreground py-8">No roles defined</p>
                            )}
                          </div>
                        )}
                      </ScrollArea>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Lock className="h-5 w-5" />
                        Available Permissions
                      </CardTitle>
                      <CardDescription>All permissions available in the system</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <ScrollArea className="h-[400px]">
                        <div className="space-y-4">
                          {Object.entries(
                            ((permissionsData as any)?.data || []).reduce((acc: any, perm: any) => {
                              if (!acc[perm.category]) acc[perm.category] = [];
                              acc[perm.category].push(perm);
                              return acc;
                            }, {})
                          ).map(([category, perms]: [string, any]) => (
                            <div key={category}>
                              <h4 className="font-medium text-sm mb-2 capitalize">{category}</h4>
                              <div className="space-y-1 pl-2">
                                {perms.map((perm: any) => (
                                  <div key={perm.code} className="flex items-center gap-2 text-sm">
                                    <code className="text-xs bg-muted px-1 py-0.5 rounded">{perm.code}</code>
                                    <span className="text-muted-foreground">-</span>
                                    <span className="text-muted-foreground text-xs">{perm.name}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          ))}
                          {(!((permissionsData as any)?.data) || (permissionsData as any)?.data?.length === 0) && (
                            <p className="text-center text-muted-foreground py-8">No permissions defined</p>
                          )}
                        </div>
                      </ScrollArea>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              <TabsContent value="sessions" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      <span className="flex items-center gap-2">
                        <Monitor className="h-5 w-5" />
                        Active Sessions
                      </span>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => queryClient.invalidateQueries({ queryKey: ["/api/super/sessions"] })}
                          data-testid="button-refresh-sessions"
                        >
                          <RefreshCw className="h-4 w-4 mr-2" />
                          Refresh
                        </Button>
                      </div>
                    </CardTitle>
                    <CardDescription>Monitor and manage user sessions</CardDescription>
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
                            <TableHead>Device / Browser</TableHead>
                            <TableHead>IP Address</TableHead>
                            <TableHead>Last Seen</TableHead>
                            <TableHead>Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {((sessionsData as any)?.data || []).map((session: any) => (
                            <TableRow key={session.id} data-testid={`row-session-${session.id}`}>
                              <TableCell>
                                <div>
                                  <p className="font-medium">{session.userName || "Unknown"}</p>
                                  <p className="text-xs text-muted-foreground">{session.userEmail}</p>
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="flex items-center gap-2">
                                  <Monitor className="h-4 w-4 text-muted-foreground" />
                                  <span className="text-sm">
                                    {session.browser || "Unknown"} / {session.os || "Unknown"}
                                  </span>
                                </div>
                              </TableCell>
                              <TableCell>
                                <code className="text-xs bg-muted px-1 py-0.5 rounded">
                                  {session.ipAddress || "Unknown"}
                                </code>
                              </TableCell>
                              <TableCell>
                                <span className="text-sm text-muted-foreground">
                                  {session.lastSeenAt
                                    ? formatDistanceToNow(new Date(session.lastSeenAt), { addSuffix: true })
                                    : "Never"}
                                </span>
                              </TableCell>
                              <TableCell>
                                <Button
                                  size="sm"
                                  variant="destructive"
                                  onClick={() => revokeSessionMutation.mutate({ sessionId: session.id, reason: "Admin action" })}
                                  disabled={revokeSessionMutation.isPending}
                                  data-testid={`button-revoke-session-${session.id}`}
                                >
                                  <LogOut className="h-4 w-4 mr-1" />
                                  Revoke
                                </Button>
                              </TableCell>
                            </TableRow>
                          ))}
                          {(!((sessionsData as any)?.data) || (sessionsData as any)?.data?.length === 0) && (
                            <TableRow>
                              <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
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

              <TabsContent value="companies" className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                  <StatCard
                    icon={Users}
                    label="Total Users"
                    value={analytics.totalUsers || 0}
                    trend={12}
                  />
                  <StatCard
                    icon={Building2}
                    label="Companies"
                    value={analytics.totalCompanies || 0}
                    trend={5}
                  />
                  <StatCard
                    icon={Monitor}
                    label="Active Sessions"
                    value={analytics.activeSessions || 0}
                  />
                  <StatCard
                    icon={Activity}
                    label="API Calls (7d)"
                    value={analytics.apiCallsLast7Days || 0}
                  />
                </div>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      <span className="flex items-center gap-2">
                        <Building2 className="h-5 w-5" />
                        Companies
                      </span>
                      <Button size="sm" variant="outline" data-testid="button-add-company">
                        <Plus className="h-4 w-4 mr-2" />
                        Add Company
                      </Button>
                    </CardTitle>
                    <CardDescription>Manage organizations on the platform</CardDescription>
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
                            <TableHead>Users</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {((companiesData as any)?.data || []).map((company: any) => (
                            <TableRow key={company.id} data-testid={`row-company-${company.id}`}>
                              <TableCell>
                                <div>
                                  <p className="font-medium">{company.companyName || company.displayName}</p>
                                  <p className="text-xs text-muted-foreground">{company.email}</p>
                                </div>
                              </TableCell>
                              <TableCell>{company.userCount || 0}</TableCell>
                              <TableCell>
                                <Badge variant={company.isActive ? "default" : "secondary"}>
                                  {company.isActive ? "Active" : "Inactive"}
                                </Badge>
                              </TableCell>
                              <TableCell>
                                <Button size="sm" variant="ghost" data-testid={`button-view-company-${company.id}`}>
                                  <Edit className="h-4 w-4" />
                                </Button>
                              </TableCell>
                            </TableRow>
                          ))}
                          {(!((companiesData as any)?.data) || (companiesData as any)?.data?.length === 0) && (
                            <TableRow>
                              <TableCell colSpan={4} className="text-center text-muted-foreground py-8">
                                No companies found
                              </TableCell>
                            </TableRow>
                          )}
                        </TableBody>
                      </Table>
                    )}
                  </CardContent>
                </Card>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg flex items-center gap-2">
                        <TrendingUp className="h-5 w-5" />
                        Top Features
                      </CardTitle>
                      <CardDescription>Most used features in the last 30 days</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        {(analytics.topFeatures || []).slice(0, 5).map((feature: any, i: number) => (
                          <div key={feature.featureKey} className="flex items-center justify-between">
                            <span className="text-sm">{feature.featureKey}</span>
                            <div className="flex items-center gap-2">
                              <Progress value={(feature.totalUsage / 1000) * 100} className="w-24 h-2" />
                              <span className="text-sm font-medium w-12 text-right">{feature.totalUsage}</span>
                            </div>
                          </div>
                        ))}
                        {(!analytics.topFeatures || analytics.topFeatures.length === 0) && (
                          <p className="text-sm text-muted-foreground text-center py-4">No feature usage data available</p>
                        )}
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg flex items-center gap-2">
                        <Users className="h-5 w-5" />
                        Users by Type
                      </CardTitle>
                      <CardDescription>Distribution of user types</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        {(analytics.usersByType || []).map((type: any) => (
                          <div key={type.userType} className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Badge variant="outline" className="capitalize">{type.userType}</Badge>
                            </div>
                            <span className="text-sm font-medium">{type.count}</span>
                          </div>
                        ))}
                        {(!analytics.usersByType || analytics.usersByType.length === 0) && (
                          <p className="text-sm text-muted-foreground text-center py-4">No user data available</p>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              <TabsContent value="audit" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      <span className="flex items-center gap-2">
                        <History className="h-5 w-5" />
                        Audit Logs
                      </span>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => queryClient.invalidateQueries({ queryKey: ["/api/super/audit-logs"] })}
                        data-testid="button-refresh-audit"
                      >
                        <RefreshCw className="h-4 w-4 mr-2" />
                        Refresh
                      </Button>
                    </CardTitle>
                    <CardDescription>Track all administrative actions and changes</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {auditLoading ? (
                      <div className="flex items-center justify-center py-8">
                        <Loader2 className="h-6 w-6 animate-spin" />
                      </div>
                    ) : (
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Timestamp</TableHead>
                            <TableHead>User</TableHead>
                            <TableHead>Action</TableHead>
                            <TableHead>Resource</TableHead>
                            <TableHead>Details</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {((auditLogsData as any)?.data || []).map((log: any) => (
                            <TableRow key={log.id} data-testid={`row-audit-${log.id}`}>
                              <TableCell>
                                <span className="text-sm text-muted-foreground">
                                  {log.createdAt
                                    ? formatDistanceToNow(new Date(log.createdAt), { addSuffix: true })
                                    : "Unknown"}
                                </span>
                              </TableCell>
                              <TableCell>
                                <div>
                                  <p className="font-medium">{log.userName || "System"}</p>
                                  <p className="text-xs text-muted-foreground">{log.userEmail}</p>
                                </div>
                              </TableCell>
                              <TableCell>
                                <Badge variant={log.action === "delete" ? "destructive" : "outline"}>
                                  {log.action}
                                </Badge>
                              </TableCell>
                              <TableCell>
                                <code className="text-xs bg-muted px-1 py-0.5 rounded">
                                  {log.resourceType}:{log.resourceId}
                                </code>
                              </TableCell>
                              <TableCell>
                                <span className="text-sm text-muted-foreground truncate max-w-[200px] block">
                                  {log.details || "-"}
                                </span>
                              </TableCell>
                            </TableRow>
                          ))}
                          {(!((auditLogsData as any)?.data) || (auditLogsData as any)?.data?.length === 0) && (
                            <TableRow>
                              <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                                No audit logs found
                              </TableCell>
                            </TableRow>
                          )}
                        </TableBody>
                      </Table>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
            </>
          )}
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
