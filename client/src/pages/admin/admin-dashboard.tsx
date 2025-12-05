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
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import {
  BarChart4,
  BookOpen,
  GraduationCap,
  LayoutDashboard,
  PlusCircle,
  UserPlus,
  Users,
  Calendar,
  School,
  Settings,
  LineChart,
  ChevronRight,
  Briefcase,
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
  Plus,
  Edit,
  Trash2,
  RefreshCw,
  AlertTriangle,
  Filter,
  Search,
  Activity,
} from "lucide-react";
import { format, formatDistanceToNow } from "date-fns";
import AvatarSimulatorDashboard from "../avatar-simulator/dashboard/page";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { getAdminNavigationSections } from "@/components/layout/admin-navigation";

const adminNavSections = getAdminNavigationSections();

interface StatCardProps {
  value: string | number;
  label: string;
  icon: React.ElementType;
  change?: number;
  onClick?: () => void;
}

function StatCard({ value, label, icon: Icon, change, onClick }: StatCardProps) {
  return (
    <Card
      className={onClick ? "cursor-pointer hover:border-primary/50 hover:shadow-sm transition-all" : ""}
      onClick={onClick}
    >
      <CardContent className="p-4">
        <div className="flex justify-between items-start">
          <div>
            <p className="text-xs font-medium text-muted-foreground uppercase">{label}</p>
            <h3 className="text-2xl font-bold mt-1">{value}</h3>
            {change !== undefined && (
              <p className={`text-xs mt-1 ${change >= 0 ? "text-green-500" : "text-red-500"}`}>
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

function EmptyState({ icon: Icon, title, description, action }: { 
  icon: React.ElementType; 
  title: string; 
  description: string;
  action?: { label: string; onClick: () => void };
}) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <div className="bg-muted/50 p-4 rounded-full mb-4">
        <Icon className="h-8 w-8 text-muted-foreground" />
      </div>
      <h3 className="font-medium text-lg">{title}</h3>
      <p className="text-muted-foreground text-sm mt-1 max-w-md">{description}</p>
      {action && (
        <Button onClick={action.onClick} className="mt-4" size="sm">
          <Plus className="h-4 w-4 mr-2" />
          {action.label}
        </Button>
      )}
    </div>
  );
}

function QuickAction({ icon: Icon, title, description, onClick }: {
  icon: React.ElementType;
  title: string;
  description: string;
  onClick: () => void;
}) {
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

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("overview");
  const { user } = useAuth();
  const { toast } = useToast();
  
  const isAdmin = user?.userType === "admin";

  const [createFlagDialogOpen, setCreateFlagDialogOpen] = useState(false);
  const [createRoleDialogOpen, setCreateRoleDialogOpen] = useState(false);
  const [editFlagDialogOpen, setEditFlagDialogOpen] = useState(false);
  const [editingFlag, setEditingFlag] = useState<any>(null);
  const [newFlagName, setNewFlagName] = useState("");
  const [newFlagDescription, setNewFlagDescription] = useState("");
  const [newRoleName, setNewRoleName] = useState("");
  const [newRoleDescription, setNewRoleDescription] = useState("");
  const [newRoleScope, setNewRoleScope] = useState("platform");
  const [auditFilter, setAuditFilter] = useState("");
  const [sessionFilter, setSessionFilter] = useState("");
  const [sessionStatusFilter, setSessionStatusFilter] = useState<"all" | "active" | "expired">("all");
  const [auditSeverityFilter, setAuditSeverityFilter] = useState<"all" | "info" | "warning" | "critical">("all");
  const [auditActionFilter, setAuditActionFilter] = useState<string>("all");

  const { data: featureFlagsData, isLoading: flagsLoading, refetch: refetchFlags } = useQuery({
    queryKey: ["/api/super/feature-flags"],
    enabled: isAdmin,
  });

  const { data: rolesData, isLoading: rolesLoading, refetch: refetchRoles } = useQuery({
    queryKey: ["/api/super/roles"],
    enabled: isAdmin,
  });

  const { data: permissionsData } = useQuery({
    queryKey: ["/api/super/permissions"],
    enabled: isAdmin,
  });

  const { data: sessionsData, isLoading: sessionsLoading, refetch: refetchSessions } = useQuery({
    queryKey: ["/api/super/sessions"],
    enabled: isAdmin,
  });

  const { data: companiesData, isLoading: companiesLoading, refetch: refetchCompanies } = useQuery({
    queryKey: ["/api/super/companies"],
    enabled: isAdmin,
  });

  const { data: auditLogsData, isLoading: auditLoading, refetch: refetchAudit } = useQuery({
    queryKey: ["/api/super/audit-logs", { limit: 100 }],
    enabled: isAdmin,
  });

  const { data: analyticsData, isLoading: analyticsLoading } = useQuery({
    queryKey: ["/api/super/analytics/overview"],
    enabled: isAdmin,
  });

  const toggleFeatureFlagMutation = useMutation({
    mutationFn: async ({ flagId, isEnabled }: { flagId: number; isEnabled: boolean }) => {
      return apiRequest(`/api/super/feature-flags/${flagId}`, {
        method: "PUT",
        body: JSON.stringify({ isEnabled }),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/super/feature-flags"] });
      toast({ title: "Feature flag updated successfully" });
    },
    onError: () => {
      toast({ title: "Failed to update feature flag", variant: "destructive" });
    },
  });

  const createFeatureFlagMutation = useMutation({
    mutationFn: async (data: { name: string; description: string }) => {
      return apiRequest("/api/super/feature-flags", {
        method: "POST",
        body: JSON.stringify({ ...data, isEnabled: false }),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/super/feature-flags"] });
      toast({ title: "Feature flag created successfully" });
      setCreateFlagDialogOpen(false);
      setNewFlagName("");
      setNewFlagDescription("");
    },
    onError: () => {
      toast({ title: "Failed to create feature flag", variant: "destructive" });
    },
  });

  const updateFeatureFlagMutation = useMutation({
    mutationFn: async ({ flagId, data }: { flagId: number; data: { name?: string; description?: string; isEnabled?: boolean } }) => {
      return apiRequest(`/api/super/feature-flags/${flagId}`, {
        method: "PUT",
        body: JSON.stringify(data),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/super/feature-flags"] });
      toast({ title: "Feature flag updated successfully" });
      setEditFlagDialogOpen(false);
      setEditingFlag(null);
    },
    onError: () => {
      toast({ title: "Failed to update feature flag", variant: "destructive" });
    },
  });

  const deleteFeatureFlagMutation = useMutation({
    mutationFn: async (flagId: number) => {
      return apiRequest(`/api/super/feature-flags/${flagId}`, {
        method: "DELETE",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/super/feature-flags"] });
      toast({ title: "Feature flag deleted successfully" });
    },
    onError: () => {
      toast({ title: "Failed to delete feature flag", variant: "destructive" });
    },
  });

  const createRoleMutation = useMutation({
    mutationFn: async (data: { name: string; description: string; scope: string }) => {
      return apiRequest("/api/super/roles", {
        method: "POST",
        body: JSON.stringify(data),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/super/roles"] });
      toast({ title: "Role created successfully" });
      setCreateRoleDialogOpen(false);
      setNewRoleName("");
      setNewRoleDescription("");
      setNewRoleScope("platform");
    },
    onError: () => {
      toast({ title: "Failed to create role", variant: "destructive" });
    },
  });

  const deleteRoleMutation = useMutation({
    mutationFn: async (roleId: number) => {
      return apiRequest(`/api/super/roles/${roleId}`, {
        method: "DELETE",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/super/roles"] });
      toast({ title: "Role deleted successfully" });
    },
    onError: (error: any) => {
      toast({ 
        title: "Failed to delete role", 
        description: error?.message || "Cannot delete system roles",
        variant: "destructive" 
      });
    },
  });

  const revokeSessionMutation = useMutation({
    mutationFn: async (sessionId: number) => {
      return apiRequest(`/api/super/sessions/${sessionId}/revoke`, {
        method: "POST",
        body: JSON.stringify({ reason: "Revoked by administrator" }),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/super/sessions"] });
      toast({ title: "Session revoked successfully" });
    },
    onError: () => {
      toast({ title: "Failed to revoke session", variant: "destructive" });
    },
  });

  const revokeAllSessionsMutation = useMutation({
    mutationFn: async (userId: number) => {
      return apiRequest(`/api/super/sessions/revoke-user/${userId}`, {
        method: "POST",
        body: JSON.stringify({ reason: "All sessions revoked by administrator" }),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/super/sessions"] });
      toast({ title: "All user sessions revoked successfully" });
    },
    onError: () => {
      toast({ title: "Failed to revoke sessions", variant: "destructive" });
    },
  });

  const { data: metricsData, isLoading: isLoadingMetrics } = useQuery({
    queryKey: ["/api/admin/metrics/dashboard"],
    refetchOnWindowFocus: false,
  });

  const stats = {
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

  if (metricsData) {
    const data = (metricsData as any)?.success ? (metricsData as any).data : metricsData;
    stats.coaches = data?.coaches || 0;
    stats.learners = data?.learners || 0;
    stats.activeCourses = data?.activeCourses || 0;
    stats.assessmentsTaken = data?.assessmentsTaken || 0;
    if (data?.changes) {
      stats.changes = data.changes;
    }
  }

  const featureFlags = (featureFlagsData as any)?.data || [];
  const roles = (rolesData as any)?.data || [];
  const sessions = (sessionsData as any)?.data || [];
  const companies = (companiesData as any)?.data || [];
  const auditLogs = (auditLogsData as any)?.data || [];
  const analytics = (analyticsData as any)?.data || {};

  const filteredSessions = sessions.filter((session: any) => {
    const matchesText = !sessionFilter || 
      session.userName?.toLowerCase().includes(sessionFilter.toLowerCase()) ||
      session.userEmail?.toLowerCase().includes(sessionFilter.toLowerCase()) ||
      session.ipAddress?.toLowerCase().includes(sessionFilter.toLowerCase());
    const matchesStatus = sessionStatusFilter === "all" || 
      (sessionStatusFilter === "active" && session.isActive) ||
      (sessionStatusFilter === "expired" && !session.isActive);
    return matchesText && matchesStatus;
  });

  const uniqueActions = [...new Set(auditLogs.map((log: any) => log.action).filter(Boolean))];

  const filteredAuditLogs = auditLogs.filter((log: any) => {
    const matchesText = !auditFilter || 
      log.action?.toLowerCase().includes(auditFilter.toLowerCase()) ||
      log.entityType?.toLowerCase().includes(auditFilter.toLowerCase()) ||
      log.actorName?.toLowerCase().includes(auditFilter.toLowerCase());
    const matchesSeverity = auditSeverityFilter === "all" || log.severity === auditSeverityFilter;
    const matchesAction = auditActionFilter === "all" || log.action === auditActionFilter;
    return matchesText && matchesSeverity && matchesAction;
  });

  if (isLoadingMetrics) {
    return (
      <ModernDashboardLayout navSections={adminNavSections} initialActiveSection="learning">
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </ModernDashboardLayout>
    );
  }

  return (
    <ModernDashboardLayout navSections={adminNavSections} initialActiveSection="learning">
      <div className="space-y-6 p-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Admin Dashboard</h1>
            <p className="text-muted-foreground">Manage your platform and users</p>
          </div>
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

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className="flex-wrap h-auto gap-1 bg-muted/50 p-1">
            <TabsTrigger value="overview" data-testid="tab-overview">
              <LayoutDashboard className="h-4 w-4 mr-2" />
              Overview
            </TabsTrigger>
            <TabsTrigger value="analytics" data-testid="tab-analytics">
              <BarChart4 className="h-4 w-4 mr-2" />
              Analytics
            </TabsTrigger>
            {isAdmin && (
              <>
                <TabsTrigger value="features" data-testid="tab-features">
                  <ToggleLeft className="h-4 w-4 mr-2" />
                  Feature Flags
                </TabsTrigger>
                <TabsTrigger value="roles" data-testid="tab-roles">
                  <Shield className="h-4 w-4 mr-2" />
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
                  Audit Log
                </TabsTrigger>
              </>
            )}
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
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

              <Card className="col-span-2">
                <CardHeader>
                  <CardTitle className="text-lg">Platform Overview</CardTitle>
                  <CardDescription>Key metrics and system status</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-muted-foreground">Total Users</span>
                        <span className="font-medium">{analytics.totalUsers || stats.coaches + stats.learners}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-muted-foreground">Active Sessions</span>
                        <span className="font-medium">{analytics.activeSessions || sessions.filter((s: any) => s.isActive).length}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-muted-foreground">Companies</span>
                        <span className="font-medium">{analytics.totalCompanies || companies.length}</span>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-muted-foreground">Feature Flags</span>
                        <span className="font-medium">{featureFlags.length}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-muted-foreground">System Roles</span>
                        <span className="font-medium">{roles.length}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-muted-foreground">Recent Logins (7d)</span>
                        <span className="font-medium">{analytics.recentLogins || 0}</span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Analytics Tab */}
          <TabsContent value="analytics" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="bg-blue-100 p-2 rounded">
                      <Users className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Total Users</p>
                      <p className="text-xl font-bold">{analytics.totalUsers || 0}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="bg-green-100 p-2 rounded">
                      <Activity className="h-5 w-5 text-green-600" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Active Sessions</p>
                      <p className="text-xl font-bold">{analytics.activeSessions || 0}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="bg-purple-100 p-2 rounded">
                      <BarChart4 className="h-5 w-5 text-purple-600" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">API Calls (7d)</p>
                      <p className="text-xl font-bold">{analytics.apiCallsLast7Days || 0}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="bg-orange-100 p-2 rounded">
                      <LayoutDashboard className="h-5 w-5 text-orange-600" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Page Views (7d)</p>
                      <p className="text-xl font-bold">{analytics.pageViewsLast7Days || 0}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {analytics.usersByType && analytics.usersByType.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Users by Type</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {analytics.usersByType.map((item: any) => (
                      <div key={item.userType} className="text-center p-4 bg-muted/50 rounded-lg">
                        <p className="text-2xl font-bold">{item.count}</p>
                        <p className="text-sm text-muted-foreground capitalize">{item.userType}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {analytics.topFeatures && analytics.topFeatures.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Top Features (30 days)</CardTitle>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Feature</TableHead>
                        <TableHead className="text-right">Usage Count</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {analytics.topFeatures.map((feature: any) => (
                        <TableRow key={feature.featureKey}>
                          <TableCell className="font-medium">{feature.featureKey}</TableCell>
                          <TableCell className="text-right">{feature.totalUsage}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Feature Flags Tab */}
          {isAdmin && (
            <TabsContent value="features" className="space-y-6">
              <Card>
                <CardHeader>
                  <div className="flex justify-between items-center">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        <ToggleLeft className="h-5 w-5" />
                        Feature Flags
                      </CardTitle>
                      <CardDescription>
                        Control feature availability across the platform
                      </CardDescription>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => refetchFlags()}>
                        <RefreshCw className="h-4 w-4 mr-2" />
                        Refresh
                      </Button>
                      <Dialog open={createFlagDialogOpen} onOpenChange={setCreateFlagDialogOpen}>
                        <DialogTrigger asChild>
                          <Button size="sm" data-testid="btn-create-flag">
                            <Plus className="h-4 w-4 mr-2" />
                            Create Flag
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Create Feature Flag</DialogTitle>
                            <DialogDescription>
                              Create a new feature flag to control feature rollouts.
                            </DialogDescription>
                          </DialogHeader>
                          <div className="space-y-4 py-4">
                            <div className="space-y-2">
                              <Label htmlFor="flag-name">Name</Label>
                              <Input
                                id="flag-name"
                                placeholder="e.g., new_dashboard_ui"
                                value={newFlagName}
                                onChange={(e) => setNewFlagName(e.target.value)}
                                data-testid="input-flag-name"
                              />
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="flag-description">Description</Label>
                              <Textarea
                                id="flag-description"
                                placeholder="Describe what this flag controls..."
                                value={newFlagDescription}
                                onChange={(e) => setNewFlagDescription(e.target.value)}
                                data-testid="input-flag-description"
                              />
                            </div>
                          </div>
                          <DialogFooter>
                            <Button variant="outline" onClick={() => setCreateFlagDialogOpen(false)}>
                              Cancel
                            </Button>
                            <Button
                              onClick={() => createFeatureFlagMutation.mutate({
                                name: newFlagName,
                                description: newFlagDescription
                              })}
                              disabled={!newFlagName.trim() || createFeatureFlagMutation.isPending}
                              data-testid="btn-submit-flag"
                            >
                              {createFeatureFlagMutation.isPending && (
                                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                              )}
                              Create Flag
                            </Button>
                          </DialogFooter>
                        </DialogContent>
                      </Dialog>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {flagsLoading ? (
                    <div className="flex items-center justify-center py-8">
                      <Loader2 className="h-6 w-6 animate-spin" />
                    </div>
                  ) : featureFlags.length === 0 ? (
                    <EmptyState
                      icon={ToggleLeft}
                      title="No Feature Flags"
                      description="Feature flags help you control feature rollouts. Click 'Create Flag' to add your first flag."
                      action={{ label: "Create Flag", onClick: () => setCreateFlagDialogOpen(true) }}
                    />
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Feature</TableHead>
                          <TableHead>Description</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Toggle</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {featureFlags.map((flag: any) => (
                          <TableRow key={flag.id}>
                            <TableCell className="font-medium">{flag.name}</TableCell>
                            <TableCell className="text-muted-foreground max-w-md truncate">
                              {flag.description || "No description"}
                            </TableCell>
                            <TableCell>
                              <Badge variant={flag.isEnabled ? "default" : "secondary"}>
                                {flag.isEnabled ? "Enabled" : "Disabled"}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Switch
                                checked={flag.isEnabled}
                                onCheckedChange={(isEnabled) => 
                                  toggleFeatureFlagMutation.mutate({ flagId: flag.id, isEnabled })
                                }
                                disabled={toggleFeatureFlagMutation.isPending}
                                data-testid={`toggle-flag-${flag.id}`}
                              />
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex justify-end gap-1">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => {
                                    setEditingFlag(flag);
                                    setEditFlagDialogOpen(true);
                                  }}
                                  data-testid={`btn-edit-flag-${flag.id}`}
                                >
                                  <Edit className="h-4 w-4" />
                                </Button>
                                <AlertDialog>
                                  <AlertDialogTrigger asChild>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      disabled={deleteFeatureFlagMutation.isPending}
                                      data-testid={`btn-delete-flag-${flag.id}`}
                                    >
                                      <Trash2 className="h-4 w-4 text-destructive" />
                                    </Button>
                                  </AlertDialogTrigger>
                                  <AlertDialogContent>
                                    <AlertDialogHeader>
                                      <AlertDialogTitle>Delete Feature Flag</AlertDialogTitle>
                                      <AlertDialogDescription>
                                        Are you sure you want to delete "{flag.name}"? This action cannot be undone.
                                      </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                                      <AlertDialogAction
                                        onClick={() => deleteFeatureFlagMutation.mutate(flag.id)}
                                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                      >
                                        {deleteFeatureFlagMutation.isPending && (
                                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                        )}
                                        Delete
                                      </AlertDialogAction>
                                    </AlertDialogFooter>
                                  </AlertDialogContent>
                                </AlertDialog>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>

              {/* Edit Feature Flag Dialog */}
              <Dialog open={editFlagDialogOpen} onOpenChange={setEditFlagDialogOpen}>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Edit Feature Flag</DialogTitle>
                    <DialogDescription>
                      Update the feature flag details.
                    </DialogDescription>
                  </DialogHeader>
                  {editingFlag && (
                    <div className="space-y-4 py-4">
                      <div className="space-y-2">
                        <Label htmlFor="edit-flag-name">Name</Label>
                        <Input
                          id="edit-flag-name"
                          value={editingFlag.name}
                          onChange={(e) => setEditingFlag({ ...editingFlag, name: e.target.value })}
                          data-testid="input-edit-flag-name"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="edit-flag-description">Description</Label>
                        <Textarea
                          id="edit-flag-description"
                          value={editingFlag.description || ""}
                          onChange={(e) => setEditingFlag({ ...editingFlag, description: e.target.value })}
                          data-testid="input-edit-flag-description"
                        />
                      </div>
                    </div>
                  )}
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setEditFlagDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button
                      onClick={() => updateFeatureFlagMutation.mutate({
                        flagId: editingFlag?.id,
                        data: { name: editingFlag?.name, description: editingFlag?.description }
                      })}
                      disabled={!editingFlag?.name?.trim() || updateFeatureFlagMutation.isPending}
                      data-testid="btn-update-flag"
                    >
                      {updateFeatureFlagMutation.isPending && (
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      )}
                      Update Flag
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </TabsContent>
          )}

          {/* Roles Tab */}
          {isAdmin && (
            <TabsContent value="roles" className="space-y-6">
              <Card>
                <CardHeader>
                  <div className="flex justify-between items-center">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        <Shield className="h-5 w-5" />
                        Roles & Permissions
                      </CardTitle>
                      <CardDescription>
                        Manage user roles and access permissions
                      </CardDescription>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => refetchRoles()}>
                        <RefreshCw className="h-4 w-4 mr-2" />
                        Refresh
                      </Button>
                      <Dialog open={createRoleDialogOpen} onOpenChange={setCreateRoleDialogOpen}>
                        <DialogTrigger asChild>
                          <Button size="sm">
                            <Plus className="h-4 w-4 mr-2" />
                            Create Role
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Create New Role</DialogTitle>
                            <DialogDescription>
                              Add a new role with specific permissions
                            </DialogDescription>
                          </DialogHeader>
                          <div className="space-y-4 py-4">
                            <div className="space-y-2">
                              <Label htmlFor="roleName">Role Name</Label>
                              <Input
                                id="roleName"
                                value={newRoleName}
                                onChange={(e) => setNewRoleName(e.target.value)}
                                placeholder="e.g., Content Manager"
                              />
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="roleDescription">Description</Label>
                              <Textarea
                                id="roleDescription"
                                value={newRoleDescription}
                                onChange={(e) => setNewRoleDescription(e.target.value)}
                                placeholder="Describe what this role can do..."
                              />
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="roleScope">Scope</Label>
                              <Select value={newRoleScope} onValueChange={setNewRoleScope}>
                                <SelectTrigger>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="platform">Platform</SelectItem>
                                  <SelectItem value="company">Company</SelectItem>
                                  <SelectItem value="team">Team</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                          </div>
                          <DialogFooter>
                            <Button variant="outline" onClick={() => setCreateRoleDialogOpen(false)}>
                              Cancel
                            </Button>
                            <Button 
                              onClick={() => createRoleMutation.mutate({
                                name: newRoleName,
                                description: newRoleDescription,
                                scope: newRoleScope,
                              })}
                              disabled={!newRoleName || createRoleMutation.isPending}
                            >
                              {createRoleMutation.isPending ? (
                                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                              ) : null}
                              Create Role
                            </Button>
                          </DialogFooter>
                        </DialogContent>
                      </Dialog>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {rolesLoading ? (
                    <div className="flex items-center justify-center py-8">
                      <Loader2 className="h-6 w-6 animate-spin" />
                    </div>
                  ) : roles.length === 0 ? (
                    <EmptyState
                      icon={Shield}
                      title="No Roles Defined"
                      description="Create roles to manage user permissions and access control."
                      action={{ label: "Create Role", onClick: () => setCreateRoleDialogOpen(true) }}
                    />
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Role</TableHead>
                          <TableHead>Description</TableHead>
                          <TableHead>Scope</TableHead>
                          <TableHead>Permissions</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {roles.map((role: any) => (
                          <TableRow key={role.id}>
                            <TableCell className="font-medium">
                              {role.name}
                              {role.isSystemRole && (
                                <Badge variant="outline" className="ml-2 text-xs">System</Badge>
                              )}
                            </TableCell>
                            <TableCell className="text-muted-foreground max-w-md truncate">
                              {role.description || "No description"}
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline">{role.scope}</Badge>
                            </TableCell>
                            <TableCell>
                              <Badge variant="secondary">
                                {role.permissions?.length || 0} permissions
                              </Badge>
                            </TableCell>
                            <TableCell>
                              {role.isActive !== false ? (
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
                            <TableCell className="text-right">
                              {!role.isSystemRole && (
                                <AlertDialog>
                                  <AlertDialogTrigger asChild>
                                    <Button variant="ghost" size="sm">
                                      <Trash2 className="h-4 w-4 text-destructive" />
                                    </Button>
                                  </AlertDialogTrigger>
                                  <AlertDialogContent>
                                    <AlertDialogHeader>
                                      <AlertDialogTitle>Delete Role</AlertDialogTitle>
                                      <AlertDialogDescription>
                                        Are you sure you want to delete the role "{role.name}"? This action cannot be undone.
                                      </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                                      <AlertDialogAction
                                        onClick={() => deleteRoleMutation.mutate(role.id)}
                                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                      >
                                        Delete
                                      </AlertDialogAction>
                                    </AlertDialogFooter>
                                  </AlertDialogContent>
                                </AlertDialog>
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          )}

          {/* Sessions Tab */}
          {isAdmin && (
            <TabsContent value="sessions" className="space-y-6">
              <Card>
                <CardHeader>
                  <div className="flex justify-between items-center">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        <Monitor className="h-5 w-5" />
                        User Sessions
                      </CardTitle>
                      <CardDescription>
                        View and manage user login sessions ({filteredSessions.length} of {sessions.length})
                      </CardDescription>
                    </div>
                    <div className="flex gap-2">
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                          placeholder="Search user, email, IP..."
                          value={sessionFilter}
                          onChange={(e) => setSessionFilter(e.target.value)}
                          className="pl-9 w-48"
                          data-testid="input-session-filter"
                        />
                      </div>
                      <Select value={sessionStatusFilter} onValueChange={(v: any) => setSessionStatusFilter(v)}>
                        <SelectTrigger className="w-32" data-testid="select-session-status">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Status</SelectItem>
                          <SelectItem value="active">Active</SelectItem>
                          <SelectItem value="expired">Expired</SelectItem>
                        </SelectContent>
                      </Select>
                      <Button variant="outline" size="sm" onClick={() => refetchSessions()}>
                        <RefreshCw className="h-4 w-4 mr-2" />
                        Refresh
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {sessionsLoading ? (
                    <div className="flex items-center justify-center py-8">
                      <Loader2 className="h-6 w-6 animate-spin" />
                    </div>
                  ) : sessions.length === 0 ? (
                    <EmptyState
                      icon={Monitor}
                      title="No Sessions Found"
                      description="When users log in, their sessions will appear here. You can monitor and revoke sessions as needed."
                    />
                  ) : filteredSessions.length === 0 ? (
                    <EmptyState
                      icon={Search}
                      title="No Matching Sessions"
                      description="No sessions match your current filters. Try adjusting your search criteria."
                    />
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>User</TableHead>
                          <TableHead>Device</TableHead>
                          <TableHead>IP Address</TableHead>
                          <TableHead>Last Active</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredSessions.map((session: any) => (
                          <TableRow key={session.id}>
                            <TableCell>
                              <div>
                                <p className="font-medium">{session.userName || `User ${session.userId}`}</p>
                                <p className="text-xs text-muted-foreground">{session.userEmail}</p>
                              </div>
                            </TableCell>
                            <TableCell className="text-muted-foreground">
                              {session.browser || "Unknown"} on {session.os || "Unknown"}
                            </TableCell>
                            <TableCell className="text-muted-foreground">
                              {session.ipAddress || "Unknown"}
                            </TableCell>
                            <TableCell>
                              {session.lastSeenAt 
                                ? formatDistanceToNow(new Date(session.lastSeenAt), { addSuffix: true })
                                : "Unknown"}
                            </TableCell>
                            <TableCell>
                              <Badge variant={session.isActive ? "default" : "secondary"}>
                                {session.isActive ? "Active" : "Expired"}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex justify-end gap-1">
                                {session.isActive && (
                                  <>
                                    <AlertDialog>
                                      <AlertDialogTrigger asChild>
                                        <Button 
                                          variant="ghost" 
                                          size="sm"
                                          disabled={revokeSessionMutation.isPending}
                                          data-testid={`btn-revoke-session-${session.id}`}
                                        >
                                          <LogOut className="h-4 w-4" />
                                        </Button>
                                      </AlertDialogTrigger>
                                      <AlertDialogContent>
                                        <AlertDialogHeader>
                                          <AlertDialogTitle>Revoke Session</AlertDialogTitle>
                                          <AlertDialogDescription>
                                            This will immediately log out the user from this session. They will need to log in again.
                                          </AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                                          <AlertDialogAction
                                            onClick={() => revokeSessionMutation.mutate(session.id)}
                                            disabled={revokeSessionMutation.isPending}
                                          >
                                            {revokeSessionMutation.isPending && (
                                              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                            )}
                                            Revoke Session
                                          </AlertDialogAction>
                                        </AlertDialogFooter>
                                      </AlertDialogContent>
                                    </AlertDialog>
                                    <AlertDialog>
                                      <AlertDialogTrigger asChild>
                                        <Button 
                                          variant="ghost" 
                                          size="sm"
                                          disabled={revokeAllSessionsMutation.isPending}
                                          title="Revoke all sessions for this user"
                                          data-testid={`btn-revoke-all-${session.userId}`}
                                        >
                                          <Users className="h-4 w-4 text-destructive" />
                                        </Button>
                                      </AlertDialogTrigger>
                                      <AlertDialogContent>
                                        <AlertDialogHeader>
                                          <AlertDialogTitle>Revoke All Sessions</AlertDialogTitle>
                                          <AlertDialogDescription>
                                            This will immediately log out {session.userName || `User ${session.userId}`} from ALL their active sessions across all devices.
                                          </AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                                          <AlertDialogAction
                                            onClick={() => revokeAllSessionsMutation.mutate(session.userId)}
                                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                            disabled={revokeAllSessionsMutation.isPending}
                                          >
                                            {revokeAllSessionsMutation.isPending && (
                                              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                            )}
                                            Revoke All Sessions
                                          </AlertDialogAction>
                                        </AlertDialogFooter>
                                      </AlertDialogContent>
                                    </AlertDialog>
                                  </>
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          )}

          {/* Companies Tab */}
          {isAdmin && (
            <TabsContent value="companies" className="space-y-6">
              <Card>
                <CardHeader>
                  <div className="flex justify-between items-center">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        <Building2 className="h-5 w-5" />
                        Companies
                      </CardTitle>
                      <CardDescription>
                        Manage registered companies and organizations
                      </CardDescription>
                    </div>
                    <Button variant="outline" size="sm" onClick={() => refetchCompanies()}>
                      <RefreshCw className="h-4 w-4 mr-2" />
                      Refresh
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  {companiesLoading ? (
                    <div className="flex items-center justify-center py-8">
                      <Loader2 className="h-6 w-6 animate-spin" />
                    </div>
                  ) : companies.length === 0 ? (
                    <EmptyState
                      icon={Building2}
                      title="No Companies Registered"
                      description="Companies will appear here when they register on the platform."
                    />
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Company</TableHead>
                          <TableHead>Email</TableHead>
                          <TableHead>Plan</TableHead>
                          <TableHead>Created</TableHead>
                          <TableHead>Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {companies.map((company: any) => (
                          <TableRow key={company.id}>
                            <TableCell className="font-medium">{company.companyName}</TableCell>
                            <TableCell className="text-muted-foreground">{company.email}</TableCell>
                            <TableCell>
                              <Badge variant="outline">
                                {company.settings?.billingPlan || "Free"}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-muted-foreground">
                              {company.createdAt 
                                ? format(new Date(company.createdAt), "MMM d, yyyy")
                                : "Unknown"}
                            </TableCell>
                            <TableCell>
                              {company.isActive !== false ? (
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
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          )}

          {/* Audit Log Tab */}
          {isAdmin && (
            <TabsContent value="audit" className="space-y-6">
              <Card>
                <CardHeader>
                  <div className="flex justify-between items-center">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        <History className="h-5 w-5" />
                        Audit Log
                      </CardTitle>
                      <CardDescription>
                        View system activity and changes ({filteredAuditLogs.length} of {auditLogs.length} entries)
                      </CardDescription>
                    </div>
                    <div className="flex gap-2 flex-wrap">
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                          placeholder="Search logs..."
                          value={auditFilter}
                          onChange={(e) => setAuditFilter(e.target.value)}
                          className="pl-9 w-48"
                          data-testid="input-audit-filter"
                        />
                      </div>
                      <Select value={auditSeverityFilter} onValueChange={(v: any) => setAuditSeverityFilter(v)}>
                        <SelectTrigger className="w-32" data-testid="select-audit-severity">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Severity</SelectItem>
                          <SelectItem value="info">Info</SelectItem>
                          <SelectItem value="warning">Warning</SelectItem>
                          <SelectItem value="critical">Critical</SelectItem>
                        </SelectContent>
                      </Select>
                      {uniqueActions.length > 0 && (
                        <Select value={auditActionFilter} onValueChange={setAuditActionFilter}>
                          <SelectTrigger className="w-36" data-testid="select-audit-action">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">All Actions</SelectItem>
                            {uniqueActions.map((action: string) => (
                              <SelectItem key={action} value={action}>{action}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                      <Button variant="outline" size="sm" onClick={() => refetchAudit()}>
                        <RefreshCw className="h-4 w-4 mr-2" />
                        Refresh
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {auditLoading ? (
                    <div className="flex items-center justify-center py-8">
                      <Loader2 className="h-6 w-6 animate-spin" />
                    </div>
                  ) : auditLogs.length === 0 ? (
                    <EmptyState
                      icon={History}
                      title="No Audit Logs"
                      description="System activities and changes will be logged here for security and compliance purposes."
                    />
                  ) : filteredAuditLogs.length === 0 ? (
                    <EmptyState
                      icon={Search}
                      title="No Matching Logs"
                      description="No audit logs match your current filters. Try adjusting your search criteria."
                    />
                  ) : (
                    <ScrollArea className="h-[500px]">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Action</TableHead>
                            <TableHead>User</TableHead>
                            <TableHead>Resource</TableHead>
                            <TableHead>Severity</TableHead>
                            <TableHead>Time</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {filteredAuditLogs.map((log: any) => (
                            <TableRow key={log.id}>
                              <TableCell>
                                <Badge 
                                  variant={
                                    log.action?.includes('delete') ? "destructive" :
                                    log.action?.includes('create') ? "default" :
                                    log.action?.includes('update') ? "secondary" :
                                    "outline"
                                  }
                                  className={
                                    log.action?.includes('delete') ? "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200" :
                                    log.action?.includes('create') ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200" :
                                    log.action?.includes('update') ? "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200" :
                                    ""
                                  }
                                >
                                  {log.action}
                                </Badge>
                              </TableCell>
                              <TableCell>
                                <div>
                                  <p className="font-medium">{log.actorName || `User ${log.actorUserId}`}</p>
                                  <p className="text-xs text-muted-foreground">{log.actorEmail}</p>
                                </div>
                              </TableCell>
                              <TableCell className="text-muted-foreground">
                                {log.entityType}: {log.entityId}
                              </TableCell>
                              <TableCell>
                                <Badge 
                                  className={
                                    log.severity === 'critical' ? "bg-red-500 text-white" :
                                    log.severity === 'warning' ? "bg-amber-500 text-white" :
                                    "bg-gray-200 text-gray-800 dark:bg-gray-700 dark:text-gray-200"
                                  }
                                >
                                  {log.severity === 'critical' && <AlertTriangle className="h-3 w-3 mr-1" />}
                                  {log.severity || 'info'}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-muted-foreground">
                                {log.createdAt 
                                  ? formatDistanceToNow(new Date(log.createdAt), { addSuffix: true })
                                  : "Unknown"}
                              </TableCell>
                            </TableRow>
                          ))}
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
