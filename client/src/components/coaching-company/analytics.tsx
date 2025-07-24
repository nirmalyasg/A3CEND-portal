import React, { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  BarChart3,
  Users,
  Calendar,
  Clock,
  DollarSign,
  FileText,
  Target,
  TrendingUp,
  CheckCircle,
  AlertTriangle
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

interface CoachingCompanyAnalyticsProps {
  companyId?: number;
}

const CoachingCompanyAnalytics: React.FC<CoachingCompanyAnalyticsProps> = ({ companyId }) => {
  // Fetch actual company data
  const { data: coachesData, isLoading: coachesLoading } = useQuery({
    queryKey: ['/api/coaching-company/coaches'],
  });

  const { data: engagementsData, isLoading: engagementsLoading } = useQuery({
    queryKey: ['/api/coaching-company/engagements'],
  });

  const { data: sessionsData, isLoading: sessionsLoading } = useQuery({
    queryKey: ['/api/coaching-company/sessions'],
  });

  const { data: invoicesData, isLoading: invoicesLoading } = useQuery({
    queryKey: ['/api/coaching-company/invoices'],
  });

  const { data: coacheesData, isLoading: coacheesLoading } = useQuery({
    queryKey: ['/api/coaching-company/coachees'],
  });

  // Extract data safely
  const coaches = coachesData?.data || [];
  const engagements = engagementsData?.data || [];
  const sessions = sessionsData?.data || [];
  const invoices = invoicesData?.data || [];
  const coachees = coacheesData?.data || [];

  // Calculate analytics from real data
  const analytics = useMemo(() => {
    if (coachesLoading || engagementsLoading || sessionsLoading || invoicesLoading || coacheesLoading) {
      return null;
    }

    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    // Coach Analytics
    const totalCoaches = coaches.length;
    const activeCoaches = coaches.filter(coach => coach.status === 'accepted').length;
    
    // Calculate coaches with recent sessions
    const coachesWithRecentSessions = new Set(
      sessions
        .filter(s => s.createdAt && new Date(s.createdAt) >= thirtyDaysAgo)
        .map(s => s.coachId)
    ).size;

    // Engagement Analytics
    const totalEngagements = engagements.length;
    const activeEngagements = engagements.filter(e => e.status === 'active').length;
    const completedEngagements = engagements.filter(e => e.status === 'completed').length;
    const recentEngagements = engagements.filter(e => 
      e.createdAt && new Date(e.createdAt) >= thirtyDaysAgo
    ).length;

    // Session Analytics
    const totalSessions = sessions.length;
    const completedSessions = sessions.filter(s => s.status === 'completed').length;
    const scheduledSessions = sessions.filter(s => s.status === 'scheduled').length;
    const cancelledSessions = sessions.filter(s => s.status === 'cancelled').length;
    const recentSessions = sessions.filter(s => 
      s.createdAt && new Date(s.createdAt) >= thirtyDaysAgo
    ).length;

    // Calculate total session hours
    const totalDuration = sessions.reduce((sum, session) => sum + (session.duration || 0), 0);
    const avgSessionDuration = totalSessions > 0 ? totalDuration / totalSessions : 0;
    const totalHours = Math.round(totalDuration / 60 * 10) / 10;

    // Financial Analytics
    const totalRevenue = invoices.reduce((sum, inv) => {
      const amount = inv.totalAmount || inv.amount || 0;
      return sum + (typeof amount === 'number' ? amount : parseInt(amount) || 0);
    }, 0);

    const paidInvoices = invoices.filter(inv => inv.status === 'paid');
    const paidRevenue = paidInvoices.reduce((sum, inv) => {
      const amount = inv.totalAmount || inv.amount || 0;
      return sum + (typeof amount === 'number' ? amount : parseInt(amount) || 0);
    }, 0);

    const pendingInvoices = invoices.filter(inv => inv.status === 'sent' || inv.status === 'draft');
    const pendingRevenue = pendingInvoices.reduce((sum, inv) => {
      const amount = inv.totalAmount || inv.amount || 0;
      return sum + (typeof amount === 'number' ? amount : parseInt(amount) || 0);
    }, 0);

    // Coachee Analytics
    const totalCoachees = coachees.length;
    const activeCoachees = coachees.filter(c => c.status === 'active').length;
    
    // Calculate coachees with recent sessions
    const coacheesWithRecentSessions = new Set(
      sessions
        .filter(s => s.createdAt && new Date(s.createdAt) >= thirtyDaysAgo)
        .map(s => s.userId)
    ).size;

    // Calculate rates
    const sessionCompletionRate = totalSessions > 0 ? (completedSessions / totalSessions) * 100 : 0;
    const engagementSuccessRate = totalEngagements > 0 ? (completedEngagements / totalEngagements) * 100 : 0;
    const coachUtilizationRate = totalCoaches > 0 ? (coachesWithRecentSessions / totalCoaches) * 100 : 0;
    const coacheeActivityRate = totalCoachees > 0 ? (coacheesWithRecentSessions / totalCoachees) * 100 : 0;
    const revenueCollectionRate = invoices.length > 0 ? (paidInvoices.length / invoices.length) * 100 : 0;

    return {
      coaches: {
        total: totalCoaches,
        active: activeCoaches,
        withRecentSessions: coachesWithRecentSessions,
        utilizationRate: coachUtilizationRate
      },
      engagements: {
        total: totalEngagements,
        active: activeEngagements,
        completed: completedEngagements,
        recent: recentEngagements,
        successRate: engagementSuccessRate
      },
      sessions: {
        total: totalSessions,
        completed: completedSessions,
        scheduled: scheduledSessions,
        cancelled: cancelledSessions,
        recent: recentSessions,
        completionRate: sessionCompletionRate,
        avgDuration: Math.round(avgSessionDuration),
        totalHours
      },
      financial: {
        totalRevenue: Math.round(totalRevenue / 100), // Convert from cents
        paidRevenue: Math.round(paidRevenue / 100),
        pendingRevenue: Math.round(pendingRevenue / 100),
        totalInvoices: invoices.length,
        paidInvoices: paidInvoices.length,
        pendingInvoices: pendingInvoices.length,
        collectionRate: revenueCollectionRate
      },
      coachees: {
        total: totalCoachees,
        active: activeCoachees,
        withRecentActivity: coacheesWithRecentSessions,
        activityRate: coacheeActivityRate
      }
    };
  }, [coaches, engagements, sessions, invoices, coachees, coachesLoading, engagementsLoading, sessionsLoading, invoicesLoading, coacheesLoading]);

  if (coachesLoading || engagementsLoading || sessionsLoading || invoicesLoading || coacheesLoading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <Skeleton className="h-4 w-[100px]" />
                <Skeleton className="h-4 w-4" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-[60px] mb-2" />
                <Skeleton className="h-3 w-[120px]" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (!analytics) return null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Company Analytics</h2>
        <p className="text-muted-foreground">
          Comprehensive insights based on actual coaching company operations
        </p>
      </div>

      {/* Key Metrics Overview */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Coaches</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics.coaches.active}</div>
            <p className="text-xs text-muted-foreground">
              of {analytics.coaches.total} total coaches onboarded
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Sessions</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics.sessions.total}</div>
            <p className="text-xs text-muted-foreground">
              {analytics.sessions.completed} completed • {analytics.sessions.scheduled} scheduled
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Engagements</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics.engagements.active}</div>
            <p className="text-xs text-muted-foreground">
              {analytics.engagements.completed} completed successfully
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Revenue Collected</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">₹{analytics.financial.paidRevenue.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              {analytics.financial.paidInvoices} of {analytics.financial.totalInvoices} invoices paid
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Analytics */}
      <Tabs defaultValue="operations" className="space-y-4">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="operations">Operations</TabsTrigger>
          <TabsTrigger value="performance">Performance</TabsTrigger>
          <TabsTrigger value="financial">Financial</TabsTrigger>
          <TabsTrigger value="utilization">Utilization</TabsTrigger>
        </TabsList>

        <TabsContent value="operations" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5" />
                  Session Operations
                </CardTitle>
                <CardDescription>Based on actual session records</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm">Completion Rate</span>
                  <Badge variant="secondary">{analytics.sessions.completionRate.toFixed(1)}%</Badge>
                </div>
                <Progress value={analytics.sessions.completionRate} />
                
                <div className="grid grid-cols-3 gap-2 text-center text-sm">
                  <div>
                    <div className="font-bold text-green-600">{analytics.sessions.completed}</div>
                    <div className="text-muted-foreground">Completed</div>
                  </div>
                  <div>
                    <div className="font-bold text-blue-600">{analytics.sessions.scheduled}</div>
                    <div className="text-muted-foreground">Scheduled</div>
                  </div>
                  <div>
                    <div className="font-bold text-red-600">{analytics.sessions.cancelled}</div>
                    <div className="text-muted-foreground">Cancelled</div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="h-5 w-5" />
                  Time Investment
                </CardTitle>
                <CardDescription>Total coaching hours delivered</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="text-center">
                  <div className="text-3xl font-bold">{analytics.sessions.totalHours}</div>
                  <div className="text-sm text-muted-foreground">Total Hours</div>
                </div>
                
                <div className="grid grid-cols-2 gap-4 text-center">
                  <div>
                    <div className="text-xl font-semibold">{analytics.sessions.avgDuration}</div>
                    <div className="text-xs text-muted-foreground">Avg Minutes</div>
                  </div>
                  <div>
                    <div className="text-xl font-semibold">{analytics.sessions.recent}</div>
                    <div className="text-xs text-muted-foreground">Last 30 Days</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="performance" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Target className="h-5 w-5" />
                  Engagement Success
                </CardTitle>
                <CardDescription>Based on engagement completion data</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm">Success Rate</span>
                  <Badge variant="secondary">{analytics.engagements.successRate.toFixed(1)}%</Badge>
                </div>
                <Progress value={analytics.engagements.successRate} />
                
                <div className="grid grid-cols-2 gap-4 text-center">
                  <div>
                    <div className="text-2xl font-bold text-green-600">{analytics.engagements.completed}</div>
                    <div className="text-sm text-muted-foreground">Completed</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-blue-600">{analytics.engagements.active}</div>
                    <div className="text-sm text-muted-foreground">Active</div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  Coachee Activity
                </CardTitle>
                <CardDescription>Based on coachee participation data</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm">Activity Rate</span>
                  <Badge variant="secondary">{analytics.coachees.activityRate.toFixed(1)}%</Badge>
                </div>
                <Progress value={analytics.coachees.activityRate} />
                
                <div className="grid grid-cols-2 gap-4 text-center">
                  <div>
                    <div className="text-2xl font-bold text-green-600">{analytics.coachees.withRecentActivity}</div>
                    <div className="text-sm text-muted-foreground">Recently Active</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold">{analytics.coachees.total}</div>
                    <div className="text-sm text-muted-foreground">Total Coachees</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="financial" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <DollarSign className="h-5 w-5" />
                  Revenue Summary
                </CardTitle>
                <CardDescription>Based on actual invoice data</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4 text-center">
                  <div>
                    <div className="text-2xl font-bold text-green-600">₹{analytics.financial.paidRevenue.toLocaleString()}</div>
                    <div className="text-sm text-muted-foreground">Revenue Collected</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-orange-600">₹{analytics.financial.pendingRevenue.toLocaleString()}</div>
                    <div className="text-sm text-muted-foreground">Revenue Pending</div>
                  </div>
                </div>
                
                <div className="flex justify-between items-center">
                  <span className="text-sm">Collection Rate</span>
                  <Badge variant="secondary">{analytics.financial.collectionRate.toFixed(1)}%</Badge>
                </div>
                <Progress value={analytics.financial.collectionRate} />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Invoice Status
                </CardTitle>
                <CardDescription>Payment tracking overview</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-3 gap-2 text-center text-sm">
                  <div>
                    <div className="font-bold text-green-600">{analytics.financial.paidInvoices}</div>
                    <div className="text-muted-foreground">Paid</div>
                  </div>
                  <div>
                    <div className="font-bold text-yellow-600">{analytics.financial.pendingInvoices}</div>
                    <div className="text-muted-foreground">Pending</div>
                  </div>
                  <div>
                    <div className="font-bold">{analytics.financial.totalInvoices}</div>
                    <div className="text-muted-foreground">Total</div>
                  </div>
                </div>
                
                {analytics.financial.pendingInvoices > 0 && (
                  <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-md">
                    <div className="flex items-center">
                      <AlertTriangle className="h-4 w-4 text-yellow-600 mr-2" />
                      <span className="text-sm text-yellow-800">
                        {analytics.financial.pendingInvoices} invoices require follow-up
                      </span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="utilization" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  Coach Utilization
                </CardTitle>
                <CardDescription>Coach activity and productivity metrics</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm">Utilization Rate</span>
                  <Badge variant="secondary">{analytics.coaches.utilizationRate.toFixed(1)}%</Badge>
                </div>
                <Progress value={analytics.coaches.utilizationRate} />
                
                <div className="grid grid-cols-2 gap-4 text-center">
                  <div>
                    <div className="text-2xl font-bold text-blue-600">{analytics.coaches.withRecentSessions}</div>
                    <div className="text-sm text-muted-foreground">Active Coaches</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold">{analytics.coaches.total}</div>
                    <div className="text-sm text-muted-foreground">Total Coaches</div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  Recent Activity
                </CardTitle>
                <CardDescription>Last 30 days activity overview</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-sm">New Engagements</span>
                    <Badge variant="outline">{analytics.engagements.recent}</Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm">Sessions Delivered</span>
                    <Badge variant="outline">{analytics.sessions.recent}</Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm">Active Coachees</span>
                    <Badge variant="outline">{analytics.coachees.withRecentActivity}</Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm">Coaches Utilized</span>
                    <Badge variant="outline">{analytics.coaches.withRecentSessions}</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Data Transparency Notice */}
      <Card className="border-blue-200 bg-blue-50">
        <CardContent className="pt-6">
          <div className="flex items-start space-x-3">
            <CheckCircle className="h-5 w-5 text-blue-600 mt-0.5" />
            <div>
              <h4 className="font-semibold text-blue-900">Real Data Analytics</h4>
              <p className="text-sm text-blue-700">
                All metrics are calculated from actual coaching company data: coach assignments, 
                engagements, sessions, invoices, and coachee records. No synthetic data is used.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default CoachingCompanyAnalytics;