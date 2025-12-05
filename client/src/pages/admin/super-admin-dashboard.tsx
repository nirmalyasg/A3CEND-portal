import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import {
  Shield,
  Users,
  Settings,
  Activity,
  Building2,
  ToggleLeft,
  Key,
  Monitor,
  LogOut,
  RefreshCw,
  Search,
  Plus,
  Trash2,
  Edit,
  Eye,
  UserX,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Clock,
  BarChart3,
  TrendingUp,
  Database,
  Globe,
  Lock,
  Unlock,
  History,
  FileText,
  ChevronRight,
  Crown,
  Loader2,
} from "lucide-react";
import { format, formatDistanceToNow } from "date-fns";

export default function SuperAdminDashboard() {
  const [activeTab, setActiveTab] = useState("overview");
  const { toast } = useToast();

  const superAdminNavSections = [
    {
      id: "platform",
      label: "Platform Admin",
      icon: Shield,
      items: [
        { to: "/admin/super", label: "Super Admin", icon: Crown },
        { to: "/admin/dashboard", label: "Dashboard", icon: Activity },
      ],
    },
  ];

  const { data: analyticsData, isLoading: analyticsLoading } = useQuery({
    queryKey: ["/api/super/analytics/overview"],
  });

  const { data: rolesData, isLoading: rolesLoading } = useQuery({
    queryKey: ["/api/super/roles"],
  });

  const { data: permissionsData } = useQuery({
    queryKey: ["/api/super/permissions"],
  });

  const { data: featureFlagsData, isLoading: flagsLoading } = useQuery({
    queryKey: ["/api/super/feature-flags"],
  });

  const { data: sessionsData, isLoading: sessionsLoading } = useQuery({
    queryKey: ["/api/super/sessions", { isActive: "true", limit: 50 }],
  });

  const { data: companiesData, isLoading: companiesLoading } = useQuery({
    queryKey: ["/api/super/companies"],
  });

  const { data: auditLogsData, isLoading: auditLoading } = useQuery({
    queryKey: ["/api/super/audit-logs", { limit: 50 }],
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

  const analytics = (analyticsData as any)?.data || {};

  return (
    <ModernDashboardLayout navSections={superAdminNavSections} initialActiveSection="platform">
      <div className="space-y-6 p-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              <Shield className="h-6 w-6 text-primary" />
              Super Admin Console
            </h1>
            <p className="text-muted-foreground">Platform-wide administration and control center</p>
          </div>
          <Badge variant="outline" className="text-sm gap-1">
            <Lock className="h-3 w-3" /> Super Admin Access
          </Badge>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className="grid w-full grid-cols-6 lg:w-auto lg:inline-grid">
            <TabsTrigger value="overview" className="gap-2" data-testid="tab-overview">
              <Activity className="h-4 w-4" />
              Overview
            </TabsTrigger>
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
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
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

            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Clock className="h-5 w-5" />
                  Recent Activity
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm">
                    <CheckCircle2 className="h-4 w-4 text-green-500" />
                    <span className="font-medium">{analytics.recentLogins || 0}</span>
                    <span className="text-muted-foreground">logins in the last 7 days</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Activity className="h-4 w-4 text-blue-500" />
                    <span className="font-medium">{analytics.pageViewsLast7Days || 0}</span>
                    <span className="text-muted-foreground">page views in the last 7 days</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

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
                        <TableHead>Location</TableHead>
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
                            <span className="text-sm">{session.location || "Unknown"}</span>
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
                              onClick={() =>
                                revokeSessionMutation.mutate({
                                  sessionId: session.id,
                                  reason: "Admin revoked session",
                                })
                              }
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
                          <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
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
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <Building2 className="h-5 w-5" />
                    Companies
                  </span>
                  <div className="flex gap-2">
                    <Input placeholder="Search companies..." className="w-64" data-testid="input-search-companies" />
                  </div>
                </CardTitle>
                <CardDescription>Manage registered companies and their settings</CardDescription>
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
                        <TableHead>Status</TableHead>
                        <TableHead>Seats</TableHead>
                        <TableHead>Created</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {((companiesData as any)?.data || []).map((company: any) => (
                        <TableRow key={company.id} data-testid={`row-company-${company.id}`}>
                          <TableCell>
                            <div>
                              <p className="font-medium">{company.companyName}</p>
                              <p className="text-xs text-muted-foreground">{company.email}</p>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">{company.settings?.billingPlan || "free"}</Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant={company.settings?.billingStatus === "active" ? "default" : "secondary"}>
                              {company.settings?.billingStatus || "unknown"}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <span className="text-sm">
                              {company.settings?.currentSeats || 0} / {company.settings?.seatLimit || 5}
                            </span>
                          </TableCell>
                          <TableCell>
                            <span className="text-sm text-muted-foreground">
                              {company.createdAt
                                ? format(new Date(company.createdAt), "MMM d, yyyy")
                                : "Unknown"}
                            </span>
                          </TableCell>
                          <TableCell>
                            <div className="flex gap-2">
                              <Button size="sm" variant="ghost" data-testid={`button-view-company-${company.id}`}>
                                <Eye className="h-4 w-4" />
                              </Button>
                              <Button size="sm" variant="ghost" data-testid={`button-edit-company-${company.id}`}>
                                <Settings className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                      {(!((companiesData as any)?.data) || (companiesData as any)?.data?.length === 0) && (
                        <TableRow>
                          <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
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

          <TabsContent value="audit" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <History className="h-5 w-5" />
                    Audit Logs
                  </span>
                  <div className="flex gap-2">
                    <Select defaultValue="all">
                      <SelectTrigger className="w-32" data-testid="select-audit-severity">
                        <SelectValue placeholder="Severity" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All</SelectItem>
                        <SelectItem value="info">Info</SelectItem>
                        <SelectItem value="warning">Warning</SelectItem>
                        <SelectItem value="critical">Critical</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => queryClient.invalidateQueries({ queryKey: ["/api/super/audit-logs"] })}
                      data-testid="button-refresh-audit"
                    >
                      <RefreshCw className="h-4 w-4 mr-2" />
                      Refresh
                    </Button>
                  </div>
                </CardTitle>
                <CardDescription>View all administrative actions</CardDescription>
              </CardHeader>
              <CardContent>
                {auditLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin" />
                  </div>
                ) : (
                  <ScrollArea className="h-[500px]">
                    <div className="space-y-2">
                      {((auditLogsData as any)?.data || []).map((log: any) => (
                        <div
                          key={log.id}
                          className="border rounded-lg p-3 hover:bg-accent/30 transition-colors"
                          data-testid={`card-audit-${log.id}`}
                        >
                          <div className="flex items-center justify-between mb-1">
                            <div className="flex items-center gap-2">
                              <Badge
                                variant={
                                  log.severity === "critical"
                                    ? "destructive"
                                    : log.severity === "warning"
                                    ? "secondary"
                                    : "outline"
                                }
                              >
                                {log.severity}
                              </Badge>
                              <span className="font-mono text-sm">{log.action}</span>
                            </div>
                            <span className="text-xs text-muted-foreground">
                              {log.createdAt
                                ? formatDistanceToNow(new Date(log.createdAt), { addSuffix: true })
                                : "Unknown"}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <span>by {log.actorName || log.actorEmail || "Unknown"}</span>
                            <span>•</span>
                            <span>{log.entityType} #{log.entityId}</span>
                          </div>
                        </div>
                      ))}
                      {(!((auditLogsData as any)?.data) || (auditLogsData as any)?.data?.length === 0) && (
                        <p className="text-center text-muted-foreground py-8">No audit logs available</p>
                      )}
                    </div>
                  </ScrollArea>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </ModernDashboardLayout>
  );
}

interface StatCardProps {
  icon: React.ElementType;
  label: string;
  value: number | string;
  trend?: number;
}

function StatCard({ icon: Icon, label, value, trend }: StatCardProps) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex justify-between items-start">
          <div>
            <p className="text-xs font-medium text-muted-foreground uppercase">{label}</p>
            <h3 className="text-2xl font-bold mt-1">{value}</h3>
            {trend !== undefined && (
              <p className={`text-xs mt-1 ${trend >= 0 ? "text-green-500" : "text-red-500"}`}>
                {trend >= 0 ? "↑" : "↓"} {Math.abs(trend)}% from last month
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
