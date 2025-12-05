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
import { Progress } from "@/components/ui/progress";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/hooks/use-auth";
import {
  Building2,
  Users,
  Settings,
  Activity,
  ToggleLeft,
  Monitor,
  LogOut,
  RefreshCw,
  Plus,
  Trash2,
  Edit,
  Eye,
  UserPlus,
  Mail,
  CheckCircle2,
  XCircle,
  Clock,
  BarChart3,
  TrendingUp,
  Database,
  History,
  ChevronRight,
  Crown,
  Loader2,
  Send,
  UserMinus,
  Shield,
  Briefcase,
} from "lucide-react";
import { format, formatDistanceToNow } from "date-fns";

export default function CompanyAdminDashboard() {
  const [activeTab, setActiveTab] = useState("overview");
  const [inviteDialogOpen, setInviteDialogOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("");
  const { toast } = useToast();
  const { user } = useAuth();

  const companyNavSections = [
    {
      id: "company",
      label: "Company Admin",
      icon: Building2,
      items: [
        { to: "/admin/company", label: "Company Admin", icon: Briefcase },
        { to: "/admin/dashboard", label: "Dashboard", icon: Activity },
      ],
    },
  ];

  const { data: profileData, isLoading: profileLoading } = useQuery({
    queryKey: ["/api/company/profile"],
  });

  const { data: settingsData, isLoading: settingsLoading } = useQuery({
    queryKey: ["/api/company/settings"],
  });

  const { data: membersData, isLoading: membersLoading } = useQuery({
    queryKey: ["/api/company/members"],
  });

  const { data: invitationsData, isLoading: invitationsLoading } = useQuery({
    queryKey: ["/api/company/invitations"],
  });

  const { data: featuresData, isLoading: featuresLoading } = useQuery({
    queryKey: ["/api/company/features"],
  });

  const { data: sessionsData, isLoading: sessionsLoading } = useQuery({
    queryKey: ["/api/company/sessions", { isActive: "true", limit: 30 }],
  });

  const { data: analyticsData, isLoading: analyticsLoading } = useQuery({
    queryKey: ["/api/company/analytics/overview"],
  });

  const { data: auditData, isLoading: auditLoading } = useQuery({
    queryKey: ["/api/company/audit-logs", { limit: 30 }],
  });

  const sendInvitationMutation = useMutation({
    mutationFn: async (data: { email: string; roleId?: number; message?: string }) => {
      return apiRequest("/api/company/invitations", {
        method: "POST",
        body: JSON.stringify(data),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/company/invitations"] });
      setInviteDialogOpen(false);
      setInviteEmail("");
      toast({ title: "Invitation sent", description: "The team member invitation has been sent." });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to send invitation",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  const revokeInvitationMutation = useMutation({
    mutationFn: async (invitationId: number) => {
      return apiRequest(`/api/company/invitations/${invitationId}`, { method: "DELETE" });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/company/invitations"] });
      toast({ title: "Invitation revoked" });
    },
  });

  const revokeSessionMutation = useMutation({
    mutationFn: async ({ sessionId, reason }: { sessionId: number; reason?: string }) => {
      return apiRequest(`/api/company/sessions/${sessionId}/revoke`, {
        method: "POST",
        body: JSON.stringify({ reason }),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/company/sessions"] });
      toast({ title: "Session revoked", description: "The user session has been terminated." });
    },
  });

  const company = (profileData as any)?.data?.company || {};
  const settings = (settingsData as any)?.data || {};
  const analytics = (analyticsData as any)?.data || {};
  const members = (membersData as any)?.data || { admins: [], roleAssignments: [] };

  return (
    <ModernDashboardLayout navSections={companyNavSections} initialActiveSection="company">
      <div className="space-y-6 p-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              <Building2 className="h-6 w-6 text-primary" />
              {company.companyName || "Company Admin"}
            </h1>
            <p className="text-muted-foreground">Manage your organization's settings and users</p>
          </div>
          <Badge variant="outline" className="text-sm gap-1">
            <Shield className="h-3 w-3" /> Company Admin
          </Badge>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className="grid w-full grid-cols-6 lg:w-auto lg:inline-grid">
            <TabsTrigger value="overview" className="gap-2" data-testid="tab-company-overview">
              <Activity className="h-4 w-4" />
              Overview
            </TabsTrigger>
            <TabsTrigger value="members" className="gap-2" data-testid="tab-company-members">
              <Users className="h-4 w-4" />
              Members
            </TabsTrigger>
            <TabsTrigger value="features" className="gap-2" data-testid="tab-company-features">
              <ToggleLeft className="h-4 w-4" />
              Features
            </TabsTrigger>
            <TabsTrigger value="sessions" className="gap-2" data-testid="tab-company-sessions">
              <Monitor className="h-4 w-4" />
              Sessions
            </TabsTrigger>
            <TabsTrigger value="analytics" className="gap-2" data-testid="tab-company-analytics">
              <BarChart3 className="h-4 w-4" />
              Analytics
            </TabsTrigger>
            <TabsTrigger value="settings" className="gap-2" data-testid="tab-company-settings">
              <Settings className="h-4 w-4" />
              Settings
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard
                icon={Users}
                label="Team Members"
                value={members.admins?.length || 0}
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
              <StatCard
                icon={Eye}
                label="Page Views (7d)"
                value={analytics.pageViewsLast7Days || 0}
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <Card className="col-span-2">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <TrendingUp className="h-5 w-5" />
                    Top Features
                  </CardTitle>
                  <CardDescription>Most used features by your team</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {(analytics.topFeatures || []).slice(0, 5).map((feature: any) => (
                      <div key={feature.featureKey} className="flex items-center justify-between">
                        <span className="text-sm">{feature.featureKey}</span>
                        <div className="flex items-center gap-2">
                          <Progress value={(feature.totalUsage / 100) * 100} className="w-32 h-2" />
                          <span className="text-sm font-medium w-12 text-right">{feature.totalUsage}</span>
                        </div>
                      </div>
                    ))}
                    {(!analytics.topFeatures || analytics.topFeatures.length === 0) && (
                      <p className="text-sm text-muted-foreground text-center py-4">No feature usage data yet</p>
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Database className="h-5 w-5" />
                    Usage
                  </CardTitle>
                  <CardDescription>Your current usage</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span>Seats</span>
                      <span>{analytics.usage?.currentSeats || 0} / {analytics.usage?.seatLimit || 5}</span>
                    </div>
                    <Progress
                      value={((analytics.usage?.currentSeats || 0) / (analytics.usage?.seatLimit || 5)) * 100}
                      className="h-2"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span>Storage</span>
                      <span>{analytics.usage?.storageUsed || 0} MB / {analytics.usage?.storageLimit || 1000} MB</span>
                    </div>
                    <Progress
                      value={((analytics.usage?.storageUsed || 0) / (analytics.usage?.storageLimit || 1000)) * 100}
                      className="h-2"
                    />
                  </div>
                </CardContent>
                <CardFooter>
                  <Button variant="outline" size="sm" className="w-full" data-testid="button-upgrade-plan">
                    Upgrade Plan
                  </Button>
                </CardFooter>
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
                    <span className="text-muted-foreground">team member logins in the last 7 days</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="members" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <Users className="h-5 w-5" />
                    Team Members
                  </span>
                  <Dialog open={inviteDialogOpen} onOpenChange={setInviteDialogOpen}>
                    <DialogTrigger asChild>
                      <Button size="sm" data-testid="button-invite-member">
                        <UserPlus className="h-4 w-4 mr-2" />
                        Invite Member
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Invite Team Member</DialogTitle>
                        <DialogDescription>
                          Send an invitation email to add a new member to your team.
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4 py-4">
                        <div className="space-y-2">
                          <Label htmlFor="invite-email">Email Address</Label>
                          <Input
                            id="invite-email"
                            type="email"
                            placeholder="colleague@company.com"
                            value={inviteEmail}
                            onChange={(e) => setInviteEmail(e.target.value)}
                            data-testid="input-invite-email"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="invite-role">Role (Optional)</Label>
                          <Select value={inviteRole} onValueChange={setInviteRole}>
                            <SelectTrigger data-testid="select-invite-role">
                              <SelectValue placeholder="Select a role" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="member">Member</SelectItem>
                              <SelectItem value="admin">Admin</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <DialogFooter>
                        <Button variant="outline" onClick={() => setInviteDialogOpen(false)}>
                          Cancel
                        </Button>
                        <Button
                          onClick={() => sendInvitationMutation.mutate({ email: inviteEmail })}
                          disabled={!inviteEmail || sendInvitationMutation.isPending}
                          data-testid="button-send-invitation"
                        >
                          {sendInvitationMutation.isPending ? (
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          ) : (
                            <Send className="h-4 w-4 mr-2" />
                          )}
                          Send Invitation
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </CardTitle>
                <CardDescription>Manage your team members and their access</CardDescription>
              </CardHeader>
              <CardContent>
                {membersLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin" />
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Member</TableHead>
                        <TableHead>Role</TableHead>
                        <TableHead>Admin Level</TableHead>
                        <TableHead>Added</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {(members.admins || []).map((member: any) => (
                        <TableRow key={member.id} data-testid={`row-member-${member.id}`}>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <Avatar className="h-8 w-8">
                                <AvatarImage src={member.profileImage} />
                                <AvatarFallback>{(member.userName || "U")[0]}</AvatarFallback>
                              </Avatar>
                              <div>
                                <p className="font-medium">{member.userName || "Unknown"}</p>
                                <p className="text-xs text-muted-foreground">{member.userEmail}</p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            {member.isOwner ? (
                              <Badge className="gap-1">
                                <Crown className="h-3 w-3" /> Owner
                              </Badge>
                            ) : (
                              <Badge variant="secondary">Admin</Badge>
                            )}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="capitalize">{member.adminLevel}</Badge>
                          </TableCell>
                          <TableCell>
                            <span className="text-sm text-muted-foreground">
                              {member.createdAt
                                ? format(new Date(member.createdAt), "MMM d, yyyy")
                                : "Unknown"}
                            </span>
                          </TableCell>
                          <TableCell>
                            {!member.isOwner && member.userId !== user?.id && (
                              <Button size="sm" variant="ghost" className="text-destructive" data-testid={`button-remove-member-${member.id}`}>
                                <UserMinus className="h-4 w-4" />
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                      {(!members.admins || members.admins.length === 0) && (
                        <TableRow>
                          <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                            No team members
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Mail className="h-5 w-5" />
                  Pending Invitations
                </CardTitle>
                <CardDescription>Invitations awaiting response</CardDescription>
              </CardHeader>
              <CardContent>
                {invitationsLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin" />
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Email</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Invited By</TableHead>
                        <TableHead>Expires</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {((invitationsData as any)?.data || [])
                        .filter((inv: any) => inv.status === "pending")
                        .map((invitation: any) => (
                          <TableRow key={invitation.id} data-testid={`row-invitation-${invitation.id}`}>
                            <TableCell>
                              <span className="font-medium">{invitation.email}</span>
                            </TableCell>
                            <TableCell>
                              <Badge variant="secondary">{invitation.status}</Badge>
                            </TableCell>
                            <TableCell>
                              <span className="text-sm text-muted-foreground">{invitation.inviterName}</span>
                            </TableCell>
                            <TableCell>
                              <span className="text-sm text-muted-foreground">
                                {invitation.expiresAt
                                  ? formatDistanceToNow(new Date(invitation.expiresAt), { addSuffix: true })
                                  : "Never"}
                              </span>
                            </TableCell>
                            <TableCell>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="text-destructive"
                                onClick={() => revokeInvitationMutation.mutate(invitation.id)}
                                data-testid={`button-revoke-invitation-${invitation.id}`}
                              >
                                <XCircle className="h-4 w-4 mr-1" />
                                Revoke
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      {(!((invitationsData as any)?.data) ||
                        (invitationsData as any)?.data?.filter((i: any) => i.status === "pending").length === 0) && (
                        <TableRow>
                          <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                            No pending invitations
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="features" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ToggleLeft className="h-5 w-5" />
                  Available Features
                </CardTitle>
                <CardDescription>Features enabled for your organization</CardDescription>
              </CardHeader>
              <CardContent>
                {featuresLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin" />
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {((featuresData as any)?.data || []).map((feature: any) => (
                      <Card key={feature.id} className="relative" data-testid={`card-feature-${feature.id}`}>
                        <CardContent className="p-4">
                          <div className="flex items-center justify-between mb-2">
                            <span className="font-medium">{feature.name}</span>
                            {feature.isEnabled ? (
                              <Badge className="gap-1 bg-green-500/10 text-green-500 border-green-500/20">
                                <CheckCircle2 className="h-3 w-3" /> Enabled
                              </Badge>
                            ) : (
                              <Badge variant="secondary" className="gap-1">
                                <XCircle className="h-3 w-3" /> Disabled
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground">{feature.description}</p>
                          {feature.hasOverride && (
                            <Badge variant="outline" className="mt-2 text-xs">
                              Custom setting
                            </Badge>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                    {(!((featuresData as any)?.data) || (featuresData as any)?.data?.length === 0) && (
                      <p className="col-span-full text-center text-muted-foreground py-8">
                        No features configured
                      </p>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="sessions" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <Monitor className="h-5 w-5" />
                    Active Sessions
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => queryClient.invalidateQueries({ queryKey: ["/api/company/sessions"] })}
                    data-testid="button-refresh-company-sessions"
                  >
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Refresh
                  </Button>
                </CardTitle>
                <CardDescription>Monitor your team's active sessions</CardDescription>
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
                        <TableHead>Location</TableHead>
                        <TableHead>Last Seen</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {((sessionsData as any)?.data || []).map((session: any) => (
                        <TableRow key={session.id} data-testid={`row-company-session-${session.id}`}>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <Avatar className="h-8 w-8">
                                <AvatarFallback>{(session.userName || "U")[0]}</AvatarFallback>
                              </Avatar>
                              <div>
                                <p className="font-medium">{session.userName || "Unknown"}</p>
                                <p className="text-xs text-muted-foreground">{session.userEmail}</p>
                              </div>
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
                                  reason: "Company admin revoked session",
                                })
                              }
                              disabled={revokeSessionMutation.isPending}
                              data-testid={`button-revoke-company-session-${session.id}`}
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

          <TabsContent value="analytics" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Activity className="h-5 w-5" />
                    API Usage
                  </CardTitle>
                  <CardDescription>API calls in the last 7 days</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-center py-8">
                    <p className="text-4xl font-bold">{analytics.apiCallsLast7Days || 0}</p>
                    <p className="text-sm text-muted-foreground">API calls</p>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Eye className="h-5 w-5" />
                    Page Views
                  </CardTitle>
                  <CardDescription>Page views in the last 7 days</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-center py-8">
                    <p className="text-4xl font-bold">{analytics.pageViewsLast7Days || 0}</p>
                    <p className="text-sm text-muted-foreground">page views</p>
                  </div>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <History className="h-5 w-5" />
                  Recent Audit Logs
                </CardTitle>
                <CardDescription>Administrative actions within your organization</CardDescription>
              </CardHeader>
              <CardContent>
                {auditLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin" />
                  </div>
                ) : (
                  <ScrollArea className="h-[300px]">
                    <div className="space-y-2">
                      {((auditData as any)?.data || []).map((log: any) => (
                        <div
                          key={log.id}
                          className="border rounded-lg p-3 hover:bg-accent/30 transition-colors"
                          data-testid={`card-company-audit-${log.id}`}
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
                          <div className="text-sm text-muted-foreground">
                            by {log.actorName || log.actorEmail || "Unknown"}
                          </div>
                        </div>
                      ))}
                      {(!((auditData as any)?.data) || (auditData as any)?.data?.length === 0) && (
                        <p className="text-center text-muted-foreground py-8">No audit logs available</p>
                      )}
                    </div>
                  </ScrollArea>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="settings" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Building2 className="h-5 w-5" />
                  Organization Profile
                </CardTitle>
                <CardDescription>Manage your organization's information</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="company-name">Company Name</Label>
                    <Input
                      id="company-name"
                      value={company.companyName || ""}
                      disabled
                      data-testid="input-company-name"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="company-email">Email</Label>
                    <Input
                      id="company-email"
                      value={company.email || ""}
                      disabled
                      data-testid="input-company-email"
                    />
                  </div>
                </div>
              </CardContent>
              <CardFooter>
                <Button variant="outline" data-testid="button-edit-profile">
                  <Edit className="h-4 w-4 mr-2" />
                  Edit Profile
                </Button>
              </CardFooter>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Settings className="h-5 w-5" />
                  Preferences
                </CardTitle>
                <CardDescription>Configure your organization's preferences</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="timezone">Timezone</Label>
                    <Select defaultValue={settings.timezone || "UTC"}>
                      <SelectTrigger data-testid="select-timezone">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="UTC">UTC</SelectItem>
                        <SelectItem value="America/New_York">Eastern Time</SelectItem>
                        <SelectItem value="America/Los_Angeles">Pacific Time</SelectItem>
                        <SelectItem value="Europe/London">London</SelectItem>
                        <SelectItem value="Asia/Tokyo">Tokyo</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="date-format">Date Format</Label>
                    <Select defaultValue={settings.dateFormat || "MM/DD/YYYY"}>
                      <SelectTrigger data-testid="select-date-format">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="MM/DD/YYYY">MM/DD/YYYY</SelectItem>
                        <SelectItem value="DD/MM/YYYY">DD/MM/YYYY</SelectItem>
                        <SelectItem value="YYYY-MM-DD">YYYY-MM-DD</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardContent>
              <CardFooter>
                <Button data-testid="button-save-settings">Save Changes</Button>
              </CardFooter>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Database className="h-5 w-5" />
                  Plan & Billing
                </CardTitle>
                <CardDescription>Your current plan and usage limits</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <div>
                    <p className="font-medium capitalize">{settings.billingPlan || "Free"} Plan</p>
                    <p className="text-sm text-muted-foreground">
                      Status: <Badge variant="outline">{settings.billingStatus || "active"}</Badge>
                    </p>
                  </div>
                  <Button variant="outline" data-testid="button-manage-billing">
                    Manage Billing
                  </Button>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 border rounded-lg">
                    <p className="text-sm text-muted-foreground">Seat Limit</p>
                    <p className="text-2xl font-bold">{settings.seatLimit || 5}</p>
                  </div>
                  <div className="p-4 border rounded-lg">
                    <p className="text-sm text-muted-foreground">Storage Limit</p>
                    <p className="text-2xl font-bold">{settings.storageLimit || 1000} MB</p>
                  </div>
                </div>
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
                {trend >= 0 ? "↑" : "↓"} {Math.abs(trend)}%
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
