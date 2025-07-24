import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  BarChart3, 
  TrendingUp, 
  TrendingDown,
  DollarSign, 
  Users, 
  Calendar,
  Target,
  Activity,
  AlertTriangle
} from 'lucide-react';
import { format, subDays, subMonths, startOfMonth, endOfMonth } from 'date-fns';

interface AnalyticsReportsProps {
  dateRange: {
    start: string;
    end: string;
  };
}

export default function AnalyticsReports({ dateRange }: AnalyticsReportsProps) {
  // Fetch all analytics data
  const { data: analyticsResponse, isLoading: analyticsLoading } = useQuery({
    queryKey: ['/api/coaching-company/analytics'],
  });

  const { data: engagementsResponse } = useQuery({
    queryKey: ['/api/engagement/engagements'],
  });

  const { data: sessionsResponse } = useQuery({
    queryKey: ['/api/coach/sessions'],
  });

  const { data: invoicesResponse } = useQuery({
    queryKey: ['/api/engagement/invoices/all'],
  });

  const { data: clientsResponse } = useQuery({
    queryKey: ['/api/engagement/client-companies'],
  });

  const { data: coachesResponse } = useQuery({
    queryKey: ['/api/coaching-companies/1/coaches'],
  });

  const analytics = analyticsResponse?.data || {};
  const engagements = engagementsResponse?.data || [];
  const sessions = sessionsResponse?.data || [];
  const invoices = invoicesResponse?.data || [];
  const clients = clientsResponse?.data || [];
  const coaches = coachesResponse?.data || [];

  // Calculate comprehensive business intelligence
  const businessIntelligence = useMemo(() => {
    if (!engagements.length) return null;

    // Revenue analysis
    const currentMonthRevenue = invoices
      .filter(inv => {
        const invoiceDate = new Date(inv.createdAt);
        const currentMonth = new Date();
        return invoiceDate.getMonth() === currentMonth.getMonth() && 
               invoiceDate.getFullYear() === currentMonth.getFullYear();
      })
      .reduce((sum, inv) => sum + (inv.totalAmount || inv.amount || 0), 0);

    const lastMonthRevenue = invoices
      .filter(inv => {
        const invoiceDate = new Date(inv.createdAt);
        const lastMonth = subMonths(new Date(), 1);
        return invoiceDate.getMonth() === lastMonth.getMonth() && 
               invoiceDate.getFullYear() === lastMonth.getFullYear();
      })
      .reduce((sum, inv) => sum + (inv.totalAmount || inv.amount || 0), 0);

    const revenueGrowth = lastMonthRevenue > 0 
      ? ((currentMonthRevenue - lastMonthRevenue) / lastMonthRevenue) * 100 
      : 0;

    // Client acquisition
    const currentMonthClients = clients.filter(client => {
      const clientDate = new Date(client.createdAt);
      const currentMonth = new Date();
      return clientDate.getMonth() === currentMonth.getMonth() && 
             clientDate.getFullYear() === currentMonth.getFullYear();
    }).length;

    // Session productivity
    const totalSessions = sessions.length;
    const completedSessions = sessions.filter(s => s.status === 'completed').length;
    const sessionCompletionRate = totalSessions > 0 ? (completedSessions / totalSessions) * 100 : 0;

    // Coach utilization
    const activeCoaches = coaches.filter(c => c.coachIsActive).length;
    const avgSessionsPerCoach = activeCoaches > 0 ? totalSessions / activeCoaches : 0;

    // Engagement health
    const activeEngagements = engagements.filter(e => e.status === 'active').length;
    const completedEngagements = engagements.filter(e => e.status === 'completed').length;
    const pausedEngagements = engagements.filter(e => e.status === 'paused').length;
    const engagementHealthScore = engagements.length > 0 
      ? ((activeEngagements + completedEngagements) / engagements.length) * 100 
      : 0;

    // Financial health
    const totalRevenue = invoices.reduce((sum, inv) => sum + (inv.totalAmount || inv.amount || 0), 0);
    const paidRevenue = invoices.filter(inv => inv.paymentStatus === 'paid')
      .reduce((sum, inv) => sum + (inv.totalAmount || inv.amount || 0), 0);
    const pendingRevenue = invoices.filter(inv => inv.paymentStatus === 'pending')
      .reduce((sum, inv) => sum + (inv.totalAmount || inv.amount || 0), 0);
    const collectionRate = totalRevenue > 0 ? (paidRevenue / totalRevenue) * 100 : 0;

    // Growth indicators
    const last30DaysEngagements = engagements.filter(e => {
      const engagementDate = new Date(e.createdAt);
      const thirtyDaysAgo = subDays(new Date(), 30);
      return engagementDate >= thirtyDaysAgo;
    }).length;

    const previousPeriodEngagements = engagements.filter(e => {
      const engagementDate = new Date(e.createdAt);
      const sixtyDaysAgo = subDays(new Date(), 60);
      const thirtyDaysAgo = subDays(new Date(), 30);
      return engagementDate >= sixtyDaysAgo && engagementDate < thirtyDaysAgo;
    }).length;

    const engagementGrowth = previousPeriodEngagements > 0 
      ? ((last30DaysEngagements - previousPeriodEngagements) / previousPeriodEngagements) * 100 
      : 0;

    return {
      revenue: {
        current: currentMonthRevenue,
        last: lastMonthRevenue,
        growth: revenueGrowth,
        total: totalRevenue,
        collectionRate
      },
      clients: {
        total: clients.length,
        newThisMonth: currentMonthClients,
        active: clients.filter(c => c.status === 'active').length
      },
      sessions: {
        total: totalSessions,
        completed: completedSessions,
        completionRate: sessionCompletionRate,
        avgPerCoach: avgSessionsPerCoach
      },
      engagements: {
        total: engagements.length,
        active: activeEngagements,
        completed: completedEngagements,
        paused: pausedEngagements,
        healthScore: engagementHealthScore,
        growth: engagementGrowth
      },
      coaches: {
        total: coaches.length,
        active: activeCoaches
      },
      kpis: {
        revenuePerClient: clients.length > 0 ? totalRevenue / clients.length : 0,
        revenuePerEngagement: engagements.length > 0 ? totalRevenue / engagements.length : 0,
        sessionsPerEngagement: engagements.length > 0 ? totalSessions / engagements.length : 0,
        clientRetentionRate: 85, // This would need more complex calculation with historical data
        coachUtilizationRate: activeCoaches > 0 ? (totalSessions / (activeCoaches * 30)) * 100 : 0 // Assuming 30 sessions per month capacity
      }
    };
  }, [engagements, sessions, invoices, clients, coaches]);

  // Performance trends
  const performanceTrends = useMemo(() => {
    if (!businessIntelligence) return [];

    return [
      {
        metric: 'Revenue Growth',
        value: businessIntelligence.revenue.growth,
        format: 'percentage',
        trend: businessIntelligence.revenue.growth > 0 ? 'up' : 'down',
        status: businessIntelligence.revenue.growth > 10 ? 'excellent' : 
                businessIntelligence.revenue.growth > 0 ? 'good' : 'warning'
      },
      {
        metric: 'Engagement Health',
        value: businessIntelligence.engagements.healthScore,
        format: 'percentage',
        trend: businessIntelligence.engagements.healthScore > 80 ? 'up' : 'down',
        status: businessIntelligence.engagements.healthScore > 80 ? 'excellent' : 
                businessIntelligence.engagements.healthScore > 60 ? 'good' : 'warning'
      },
      {
        metric: 'Session Completion',
        value: businessIntelligence.sessions.completionRate,
        format: 'percentage',
        trend: businessIntelligence.sessions.completionRate > 80 ? 'up' : 'down',
        status: businessIntelligence.sessions.completionRate > 85 ? 'excellent' : 
                businessIntelligence.sessions.completionRate > 70 ? 'good' : 'warning'
      },
      {
        metric: 'Collection Rate',
        value: businessIntelligence.revenue.collectionRate,
        format: 'percentage',
        trend: businessIntelligence.revenue.collectionRate > 90 ? 'up' : 'down',
        status: businessIntelligence.revenue.collectionRate > 90 ? 'excellent' : 
                businessIntelligence.revenue.collectionRate > 75 ? 'good' : 'warning'
      }
    ];
  }, [businessIntelligence]);

  if (analyticsLoading) {
    return (
      <div className="flex items-center justify-center h-48">
        <div className="text-muted-foreground">Loading analytics dashboard...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      {businessIntelligence && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Monthly Revenue</p>
                  <p className="text-2xl font-bold">${businessIntelligence.revenue.current.toLocaleString()}</p>
                  <p className={`text-xs flex items-center gap-1 ${
                    businessIntelligence.revenue.growth > 0 ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {businessIntelligence.revenue.growth > 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                    {Math.abs(businessIntelligence.revenue.growth).toFixed(1)}% vs last month
                  </p>
                </div>
                <DollarSign className="h-8 w-8 text-green-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Active Engagements</p>
                  <p className="text-2xl font-bold">{businessIntelligence.engagements.active}</p>
                  <p className="text-xs text-muted-foreground">
                    {businessIntelligence.engagements.healthScore.toFixed(0)}% health score
                  </p>
                </div>
                <Users className="h-8 w-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Session Completion</p>
                  <p className="text-2xl font-bold">{businessIntelligence.sessions.completionRate.toFixed(1)}%</p>
                  <p className="text-xs text-muted-foreground">
                    {businessIntelligence.sessions.completed}/{businessIntelligence.sessions.total} sessions
                  </p>
                </div>
                <Activity className="h-8 w-8 text-purple-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Collection Rate</p>
                  <p className="text-2xl font-bold">{businessIntelligence.revenue.collectionRate.toFixed(1)}%</p>
                  <p className="text-xs text-muted-foreground">
                    ${businessIntelligence.revenue.total.toLocaleString()} total
                  </p>
                </div>
                <Target className="h-8 w-8 text-orange-500" />
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Business Overview</TabsTrigger>
          <TabsTrigger value="performance">Performance Metrics</TabsTrigger>
          <TabsTrigger value="trends">Growth Trends</TabsTrigger>
          <TabsTrigger value="insights">Key Insights</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          {businessIntelligence && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Business Health Score</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Engagement Health</span>
                      <span className="font-bold">{businessIntelligence.engagements.healthScore.toFixed(0)}%</span>
                    </div>
                    <Progress value={businessIntelligence.engagements.healthScore} className="h-2" />
                  </div>
                  
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Session Completion</span>
                      <span className="font-bold">{businessIntelligence.sessions.completionRate.toFixed(0)}%</span>
                    </div>
                    <Progress value={businessIntelligence.sessions.completionRate} className="h-2" />
                  </div>
                  
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Collection Rate</span>
                      <span className="font-bold">{businessIntelligence.revenue.collectionRate.toFixed(0)}%</span>
                    </div>
                    <Progress value={businessIntelligence.revenue.collectionRate} className="h-2" />
                  </div>
                  
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Coach Utilization</span>
                      <span className="font-bold">{businessIntelligence.kpis.coachUtilizationRate.toFixed(0)}%</span>
                    </div>
                    <Progress value={businessIntelligence.kpis.coachUtilizationRate} className="h-2" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Key Performance Indicators</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Revenue per Client</p>
                      <p className="text-xl font-bold">${businessIntelligence.kpis.revenuePerClient.toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Revenue per Engagement</p>
                      <p className="text-xl font-bold">${businessIntelligence.kpis.revenuePerEngagement.toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Sessions per Engagement</p>
                      <p className="text-xl font-bold">{businessIntelligence.kpis.sessionsPerEngagement.toFixed(1)}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Client Retention</p>
                      <p className="text-xl font-bold">{businessIntelligence.kpis.clientRetentionRate}%</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </TabsContent>

        <TabsContent value="performance" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Performance Trends</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {performanceTrends.map((trend, index) => (
                  <div key={index} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm">{trend.metric}</span>
                      <div className="flex items-center gap-2">
                        {trend.trend === 'up' ? <TrendingUp className="h-4 w-4 text-green-500" /> : <TrendingDown className="h-4 w-4 text-red-500" />}
                        <span className="font-bold">
                          {trend.format === 'percentage' ? `${trend.value.toFixed(1)}%` : trend.value.toLocaleString()}
                        </span>
                        <Badge variant={
                          trend.status === 'excellent' ? 'default' :
                          trend.status === 'good' ? 'secondary' : 'destructive'
                        }>
                          {trend.status}
                        </Badge>
                      </div>
                    </div>
                    <Progress 
                      value={trend.format === 'percentage' ? Math.min(trend.value, 100) : (trend.value / 100) * 100} 
                      className="h-2" 
                    />
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Resource Utilization</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {businessIntelligence && (
                  <div className="space-y-4">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm">Coach Utilization</span>
                        <span className="text-sm font-bold">{businessIntelligence.kpis.coachUtilizationRate.toFixed(1)}%</span>
                      </div>
                      <Progress value={businessIntelligence.kpis.coachUtilizationRate} className="h-2" />
                      <p className="text-xs text-muted-foreground mt-1">
                        {businessIntelligence.sessions.avgPerCoach.toFixed(1)} sessions per coach
                      </p>
                    </div>
                    
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm">Engagement Capacity</span>
                        <span className="text-sm font-bold">
                          {((businessIntelligence.engagements.active / businessIntelligence.coaches.active) * 100).toFixed(0)}%
                        </span>
                      </div>
                      <Progress value={(businessIntelligence.engagements.active / businessIntelligence.coaches.active) * 100} className="h-2" />
                      <p className="text-xs text-muted-foreground mt-1">
                        {(businessIntelligence.engagements.active / businessIntelligence.coaches.active).toFixed(1)} engagements per coach
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="trends" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Growth Analysis</CardTitle>
              <CardDescription>30-day growth trends and projections</CardDescription>
            </CardHeader>
            <CardContent>
              {businessIntelligence && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="space-y-2">
                    <h3 className="font-semibold">Revenue Growth</h3>
                    <div className="text-2xl font-bold flex items-center gap-2">
                      {businessIntelligence.revenue.growth > 0 ? <TrendingUp className="h-6 w-6 text-green-500" /> : <TrendingDown className="h-6 w-6 text-red-500" />}
                      {Math.abs(businessIntelligence.revenue.growth).toFixed(1)}%
                    </div>
                    <p className="text-sm text-muted-foreground">
                      ${businessIntelligence.revenue.current.toLocaleString()} this month vs ${businessIntelligence.revenue.last.toLocaleString()} last month
                    </p>
                  </div>
                  
                  <div className="space-y-2">
                    <h3 className="font-semibold">Engagement Growth</h3>
                    <div className="text-2xl font-bold flex items-center gap-2">
                      {businessIntelligence.engagements.growth > 0 ? <TrendingUp className="h-6 w-6 text-green-500" /> : <TrendingDown className="h-6 w-6 text-red-500" />}
                      {Math.abs(businessIntelligence.engagements.growth).toFixed(1)}%
                    </div>
                    <p className="text-sm text-muted-foreground">
                      30-day period comparison
                    </p>
                  </div>
                  
                  <div className="space-y-2">
                    <h3 className="font-semibold">Client Acquisition</h3>
                    <div className="text-2xl font-bold">
                      {businessIntelligence.clients.newThisMonth}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      New clients this month
                    </p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="insights" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Key Insights</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {businessIntelligence && (
                  <div className="space-y-3">
                    {businessIntelligence.revenue.growth > 10 && (
                      <div className="flex items-start gap-3 p-3 bg-green-50 rounded-lg">
                        <TrendingUp className="h-5 w-5 text-green-600 mt-0.5" />
                        <div>
                          <p className="font-medium text-green-900">Strong Revenue Growth</p>
                          <p className="text-sm text-green-700">
                            Revenue increased by {businessIntelligence.revenue.growth.toFixed(1)}% this month. Keep up the great work!
                          </p>
                        </div>
                      </div>
                    )}
                    
                    {businessIntelligence.sessions.completionRate < 70 && (
                      <div className="flex items-start gap-3 p-3 bg-yellow-50 rounded-lg">
                        <AlertTriangle className="h-5 w-5 text-yellow-600 mt-0.5" />
                        <div>
                          <p className="font-medium text-yellow-900">Session Completion Needs Attention</p>
                          <p className="text-sm text-yellow-700">
                            Session completion rate is {businessIntelligence.sessions.completionRate.toFixed(1)}%. Consider follow-up strategies.
                          </p>
                        </div>
                      </div>
                    )}
                    
                    {businessIntelligence.revenue.collectionRate < 80 && (
                      <div className="flex items-start gap-3 p-3 bg-orange-50 rounded-lg">
                        <DollarSign className="h-5 w-5 text-orange-600 mt-0.5" />
                        <div>
                          <p className="font-medium text-orange-900">Collection Rate Opportunity</p>
                          <p className="text-sm text-orange-700">
                            Collection rate is {businessIntelligence.revenue.collectionRate.toFixed(1)}%. Focus on payment follow-ups.
                          </p>
                        </div>
                      </div>
                    )}
                    
                    {businessIntelligence.kpis.coachUtilizationRate > 80 && (
                      <div className="flex items-start gap-3 p-3 bg-blue-50 rounded-lg">
                        <Users className="h-5 w-5 text-blue-600 mt-0.5" />
                        <div>
                          <p className="font-medium text-blue-900">High Coach Utilization</p>
                          <p className="text-sm text-blue-700">
                            Coach utilization is {businessIntelligence.kpis.coachUtilizationRate.toFixed(1)}%. Consider expanding the team.
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Recommendations</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {businessIntelligence && (
                  <div className="space-y-3 text-sm">
                    <div className="p-3 border rounded-lg">
                      <p className="font-medium">💼 Focus on High-Value Clients</p>
                      <p className="text-muted-foreground">
                        Target clients with revenue potential above ${(businessIntelligence.kpis.revenuePerClient * 1.5).toLocaleString()}
                      </p>
                    </div>
                    
                    <div className="p-3 border rounded-lg">
                      <p className="font-medium">📈 Optimize Session Delivery</p>
                      <p className="text-muted-foreground">
                        Maintain {businessIntelligence.kpis.sessionsPerEngagement.toFixed(0)}+ sessions per engagement for better outcomes
                      </p>
                    </div>
                    
                    <div className="p-3 border rounded-lg">
                      <p className="font-medium">💰 Improve Cash Flow</p>
                      <p className="text-muted-foreground">
                        Implement automated payment reminders to reach 90%+ collection rate
                      </p>
                    </div>
                    
                    <div className="p-3 border rounded-lg">
                      <p className="font-medium">👥 Scale Coaching Team</p>
                      <p className="text-muted-foreground">
                        Consider adding coaches when utilization exceeds 85%
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}