import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  TrendingUp, 
  Users, 
  Calendar,
  Clock,
  Award,
  DollarSign,
  Target,
  Activity,
  BarChart3,
  PieChart,
  LineChart,
  Star
} from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

interface CoachAnalyticsProps {
  coachId?: number;
}

export default function CoachAnalytics({ coachId }: CoachAnalyticsProps) {
  // Fetch coach performance data
  const { data: sessionsData, isLoading: sessionsLoading } = useQuery({
    queryKey: ['/api/coach/sessions', coachId],
  });

  const { data: learnersData, isLoading: learnersLoading } = useQuery({
    queryKey: ['/api/coach/learners', coachId],
  });

  const { data: engagementsData, isLoading: engagementsLoading } = useQuery({
    queryKey: ['/api/coach/engagements', coachId],
  });

  const { data: invoicesData, isLoading: invoicesLoading } = useQuery({
    queryKey: ['/api/coach/invoices', coachId],
  });

  const { data: notesData, isLoading: notesLoading } = useQuery({
    queryKey: ['/api/coach/notes', coachId],
  });

  const sessions = sessionsData?.data || [];
  const learners = learnersData?.data || [];
  const engagements = engagementsData?.data || [];
  const invoices = invoicesData?.data || [];
  const notes = notesData?.data || [];

  // Calculate analytics
  const analytics = useMemo(() => {
    if (sessionsLoading || learnersLoading || engagementsLoading) return null;

    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    // Session analytics
    const totalSessions = sessions.length;
    const completedSessions = sessions.filter(s => s.status === 'completed').length;
    const recentSessions = sessions.filter(s => new Date(s.createdAt || s.sessionDate) >= thirtyDaysAgo).length;
    const sessionCompletionRate = totalSessions > 0 ? (completedSessions / totalSessions) * 100 : 0;

    // Learner analytics
    const totalLearners = learners.length;
    const activeLearners = learners.filter(l => l.status === 'active').length;

    // Engagement analytics
    const totalEngagements = engagements.length;
    const activeEngagements = engagements.filter(e => e.status === 'active').length;
    const completedEngagements = engagements.filter(e => e.status === 'completed').length;

    // Financial analytics
    const totalRevenue = invoices.reduce((sum, inv) => sum + (inv.totalAmount || inv.amount || 0), 0);
    const recentRevenue = invoices
      .filter(inv => new Date(inv.createdAt) >= thirtyDaysAgo)
      .reduce((sum, inv) => sum + (inv.totalAmount || inv.amount || 0), 0);

    // Notes and productivity
    const totalNotes = notes.length;
    const recentNotes = notes.filter(n => new Date(n.createdAt) >= thirtyDaysAgo).length;

    // Average session duration
    const avgSessionDuration = sessions.length > 0 
      ? sessions.reduce((sum, s) => sum + (s.duration || 60), 0) / sessions.length 
      : 0;

    return {
      sessions: {
        total: totalSessions,
        completed: completedSessions,
        recent: recentSessions,
        completionRate: sessionCompletionRate,
        avgDuration: avgSessionDuration
      },
      learners: {
        total: totalLearners,
        active: activeLearners,
        engagementRate: totalLearners > 0 ? (activeLearners / totalLearners) * 100 : 0
      },
      engagements: {
        total: totalEngagements,
        active: activeEngagements,
        completed: completedEngagements,
        successRate: totalEngagements > 0 ? (completedEngagements / totalEngagements) * 100 : 0
      },
      financial: {
        totalRevenue,
        recentRevenue,
        avgRevenuePerSession: totalSessions > 0 ? totalRevenue / totalSessions : 0
      },
      productivity: {
        totalNotes,
        recentNotes,
        notesPerSession: totalSessions > 0 ? totalNotes / totalSessions : 0
      }
    };
  }, [sessions, learners, engagements, invoices, notes, sessionsLoading, learnersLoading, engagementsLoading]);

  if (sessionsLoading || learnersLoading || engagementsLoading) {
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
      {/* Key Metrics Overview */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Sessions</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics.sessions.total}</div>
            <p className="text-xs text-muted-foreground">
              {analytics.sessions.recent} in last 30 days
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Coachees</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics.learners.active}</div>
            <p className="text-xs text-muted-foreground">
              {analytics.learners.total} total learners
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completion Rate</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics.sessions.completionRate.toFixed(1)}%</div>
            <Progress value={analytics.sessions.completionRate} className="mt-2" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">₹{analytics.financial.totalRevenue.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              ₹{analytics.financial.recentRevenue.toLocaleString()} recent
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Analytics Tabs */}
      <Tabs defaultValue="performance" className="space-y-4">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="performance">Performance</TabsTrigger>
          <TabsTrigger value="engagement">Engagement</TabsTrigger>
          <TabsTrigger value="financial">Financial</TabsTrigger>
          <TabsTrigger value="productivity">Productivity</TabsTrigger>
        </TabsList>

        <TabsContent value="performance" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5" />
                  Session Performance
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm">Completion Rate</span>
                  <Badge variant="secondary">{analytics.sessions.completionRate.toFixed(1)}%</Badge>
                </div>
                <Progress value={analytics.sessions.completionRate} />
                
                <div className="flex justify-between items-center">
                  <span className="text-sm">Average Duration</span>
                  <Badge variant="outline">{analytics.sessions.avgDuration.toFixed(0)} min</Badge>
                </div>
                
                <div className="flex justify-between items-center">
                  <span className="text-sm">Completed Sessions</span>
                  <Badge>{analytics.sessions.completed}</Badge>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Star className="h-5 w-5" />
                  Engagement Success
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm">Success Rate</span>
                  <Badge variant="secondary">{analytics.engagements.successRate.toFixed(1)}%</Badge>
                </div>
                <Progress value={analytics.engagements.successRate} />
                
                <div className="flex justify-between items-center">
                  <span className="text-sm">Active Engagements</span>
                  <Badge variant="outline">{analytics.engagements.active}</Badge>
                </div>
                
                <div className="flex justify-between items-center">
                  <span className="text-sm">Completed</span>
                  <Badge>{analytics.engagements.completed}</Badge>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="engagement" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  Learner Engagement
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm">Engagement Rate</span>
                  <Badge variant="secondary">{analytics.learners.engagementRate.toFixed(1)}%</Badge>
                </div>
                <Progress value={analytics.learners.engagementRate} />
                
                <div className="grid grid-cols-2 gap-4 text-center">
                  <div>
                    <div className="text-2xl font-bold text-green-600">{analytics.learners.active}</div>
                    <p className="text-xs text-muted-foreground">Active</p>
                  </div>
                  <div>
                    <div className="text-2xl font-bold">{analytics.learners.total}</div>
                    <p className="text-xs text-muted-foreground">Total</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-5 w-5" />
                  Recent Activity
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-sm">Sessions (30 days)</span>
                    <Badge variant="outline">{analytics.sessions.recent}</Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm">Notes Created</span>
                    <Badge variant="outline">{analytics.productivity.recentNotes}</Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm">Revenue Generated</span>
                    <Badge variant="outline">₹{analytics.financial.recentRevenue.toLocaleString()}</Badge>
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
                  Revenue Overview
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4 text-center">
                  <div>
                    <div className="text-2xl font-bold">₹{analytics.financial.totalRevenue.toLocaleString()}</div>
                    <p className="text-xs text-muted-foreground">Total Revenue</p>
                  </div>
                  <div>
                    <div className="text-2xl font-bold">₹{analytics.financial.avgRevenuePerSession.toFixed(0)}</div>
                    <p className="text-xs text-muted-foreground">Per Session</p>
                  </div>
                </div>
                
                <div className="flex justify-between items-center">
                  <span className="text-sm">Recent Revenue (30 days)</span>
                  <Badge variant="secondary">₹{analytics.financial.recentRevenue.toLocaleString()}</Badge>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  Revenue Growth
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="text-center">
                  <div className="text-lg font-semibold text-green-600">
                    {analytics.financial.recentRevenue > 0 ? '+' : ''}
                    {((analytics.financial.recentRevenue / (analytics.financial.totalRevenue || 1)) * 100).toFixed(1)}%
                  </div>
                  <p className="text-sm text-muted-foreground">Last 30 days</p>
                </div>
                
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Revenue Rate</span>
                    <span className="font-medium">
                      {analytics.financial.totalRevenue > 0 ? 'Positive' : 'Starting'}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="productivity" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="h-5 w-5" />
                  Session Productivity
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm">Notes per Session</span>
                  <Badge variant="secondary">{analytics.productivity.notesPerSession.toFixed(1)}</Badge>
                </div>
                
                <div className="grid grid-cols-2 gap-4 text-center">
                  <div>
                    <div className="text-2xl font-bold">{analytics.productivity.totalNotes}</div>
                    <p className="text-xs text-muted-foreground">Total Notes</p>
                  </div>
                  <div>
                    <div className="text-2xl font-bold">{analytics.sessions.avgDuration.toFixed(0)}</div>
                    <p className="text-xs text-muted-foreground">Avg Duration (min)</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Award className="h-5 w-5" />
                  Quality Metrics
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-sm">Documentation Rate</span>
                    <Badge variant="outline">
                      {analytics.productivity.notesPerSession > 0.8 ? 'Excellent' : 
                       analytics.productivity.notesPerSession > 0.5 ? 'Good' : 'Improving'}
                    </Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm">Session Completion</span>
                    <Badge variant="outline">
                      {analytics.sessions.completionRate > 90 ? 'Excellent' : 
                       analytics.sessions.completionRate > 75 ? 'Good' : 'Improving'}
                    </Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm">Learner Retention</span>
                    <Badge variant="outline">
                      {analytics.learners.engagementRate > 80 ? 'Excellent' : 
                       analytics.learners.engagementRate > 60 ? 'Good' : 'Improving'}
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}