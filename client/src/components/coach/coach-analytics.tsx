import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useCurrency } from '@/hooks/use-currency';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  Calendar,
  Clock,
  Users,
  DollarSign,
  FileText,
  Target,
  TrendingUp,
  BarChart3,
  CheckCircle,
  AlertCircle
} from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

interface CoachAnalyticsProps {
  coachId?: number;
}

export default function CoachAnalytics({ coachId }: CoachAnalyticsProps) {
  // Currency formatting hook
  const { formatAmount, currencySymbol } = useCurrency();
  
  // Fetch actual data from database
  const { data: sessionsData, isLoading: sessionsLoading } = useQuery({
    queryKey: ['/api/coach/sessions'],
  });

  const { data: learnersData, isLoading: learnersLoading } = useQuery({
    queryKey: ['/api/coach-learner-assignments/my-learners'],
  });

  const { data: invoicesData, isLoading: invoicesLoading } = useQuery({
    queryKey: ['/api/coach/invoices'],
  });

  const { data: notesData, isLoading: notesLoading } = useQuery({
    queryKey: ['/api/coach/notes'],
  });

  const { data: engagementsData, isLoading: engagementsLoading } = useQuery({
    queryKey: ['/api/coach/engagements'],
  });

  // Extract data safely
  const sessions = sessionsData?.data || [];
  const learners = learnersData?.data || [];
  const invoices = invoicesData?.data || [];
  const notes = notesData?.data || [];
  const engagements = engagementsData?.data || [];

  // Calculate real analytics from actual database data
  const analytics = useMemo(() => {
    if (sessionsLoading || learnersLoading || invoicesLoading || notesLoading) return null;

    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    // Session Analytics - Based on coaching_sessions table
    const totalSessions = sessions.length;
    const completedSessions = sessions.filter(s => s.status === 'completed').length;
    const scheduledSessions = sessions.filter(s => s.status === 'scheduled').length;
    const cancelledSessions = sessions.filter(s => s.status === 'cancelled').length;
    const recentSessions = sessions.filter(s => 
      s.createdAt && new Date(s.createdAt) >= thirtyDaysAgo
    ).length;
    
    // Calculate total duration from actual session data
    const totalDuration = sessions.reduce((sum, session) => sum + (session.duration || 0), 0);
    const avgDuration = totalSessions > 0 ? totalDuration / totalSessions : 0;
    
    // Completion rate based on actual session statuses
    const sessionCompletionRate = totalSessions > 0 ? (completedSessions / totalSessions) * 100 : 0;

    // Learner Analytics - Based on coach_learner_assignments table
    const totalLearners = learners.length;
    const activeLearners = learners.filter(l => l.status === 'active').length;
    
    // Calculate learners with recent sessions
    const learnersWithRecentSessions = new Set(
      sessions
        .filter(s => s.createdAt && new Date(s.createdAt) >= thirtyDaysAgo)
        .map(s => s.userId)
    ).size;

    // Financial Analytics - Based on engagement_invoices table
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
    
    const recentRevenue = invoices
      .filter(inv => inv.createdAt && new Date(inv.createdAt) >= thirtyDaysAgo)
      .reduce((sum, inv) => {
        const amount = inv.totalAmount || inv.amount || 0;
        return sum + (typeof amount === 'number' ? amount : parseInt(amount) || 0);
      }, 0);

    // Notes and Productivity - Based on session_notes table
    const totalNotes = notes.length;
    const recentNotes = notes.filter(n => 
      n.createdAt && new Date(n.createdAt) >= thirtyDaysAgo
    ).length;
    
    const actionItems = notes.filter(n => n.noteType === 'action_item' || n.actionDueDate).length;
    const completedActions = notes.filter(n => n.actionCompleted === true).length;
    
    // Calculate notes per session ratio
    const notesPerSession = totalSessions > 0 ? totalNotes / totalSessions : 0;
    
    // Calculate action completion rate
    const actionCompletionRate = actionItems > 0 ? (completedActions / actionItems) * 100 : 0;

    // Engagement Analytics - Based on engagements table
    const totalEngagements = engagements.length;
    const activeEngagements = engagements.filter(e => e.status === 'active').length;
    const completedEngagements = engagements.filter(e => e.status === 'completed').length;

    return {
      sessions: {
        total: totalSessions,
        completed: completedSessions,
        scheduled: scheduledSessions,
        cancelled: cancelledSessions,
        recent: recentSessions,
        completionRate: sessionCompletionRate,
        avgDuration: Math.round(avgDuration),
        totalHours: Math.round(totalDuration / 60 * 10) / 10
      },
      learners: {
        total: totalLearners,
        active: activeLearners,
        withRecentActivity: learnersWithRecentSessions,
        engagementRate: totalLearners > 0 ? (activeLearners / totalLearners) * 100 : 0
      },
      financial: {
        totalRevenue: Math.round(totalRevenue / 100), // Convert from cents to currency
        paidRevenue: Math.round(paidRevenue / 100),
        pendingRevenue: Math.round(pendingRevenue / 100),
        recentRevenue: Math.round(recentRevenue / 100),
        totalInvoices: invoices.length,
        paidInvoices: paidInvoices.length,
        pendingInvoices: pendingInvoices.length,
        avgRevenuePerSession: totalSessions > 0 ? Math.round((paidRevenue / totalSessions) / 100) : 0
      },
      productivity: {
        totalNotes,
        recentNotes,
        actionItems,
        completedActions,
        notesPerSession: Math.round(notesPerSession * 10) / 10,
        actionCompletionRate
      },
      engagements: {
        total: totalEngagements,
        active: activeEngagements,
        completed: completedEngagements,
        successRate: totalEngagements > 0 ? (completedEngagements / totalEngagements) * 100 : 0
      }
    };
  }, [sessions, learners, invoices, notes, engagements, sessionsLoading, learnersLoading, invoicesLoading, notesLoading]);

  if (sessionsLoading || learnersLoading || invoicesLoading || notesLoading) {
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
        <h2 className="text-3xl font-bold tracking-tight">Performance Analytics</h2>
        <p className="text-muted-foreground">
          Data-driven insights based on actual coaching activities and outcomes
        </p>
      </div>

      {/* Key Metrics Overview - Real Data Only */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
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
            <CardTitle className="text-sm font-medium">Active Coachees</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics.learners.active}</div>
            <p className="text-xs text-muted-foreground">
              of {analytics.learners.total} total learners assigned
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Session Hours</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics.sessions.totalHours}h</div>
            <p className="text-xs text-muted-foreground">
              Avg {analytics.sessions.avgDuration} min per session
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Revenue Generated</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatAmount(analytics.financial.paidRevenue)}</div>
            <p className="text-xs text-muted-foreground">
              {analytics.financial.paidInvoices} of {analytics.financial.totalInvoices} invoices paid
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Analytics */}
      <Tabs defaultValue="sessions" className="space-y-4">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="sessions">Session Data</TabsTrigger>
          <TabsTrigger value="coachees">Coachee Data</TabsTrigger>
          <TabsTrigger value="financial">Financial Data</TabsTrigger>
          <TabsTrigger value="productivity">Productivity Data</TabsTrigger>
        </TabsList>

        <TabsContent value="sessions" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5" />
                  Session Completion Analysis
                </CardTitle>
                <CardDescription>Based on actual session records from database</CardDescription>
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
                <CardDescription>Total time spent in coaching sessions</CardDescription>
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

        <TabsContent value="coachees" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  Coachee Status Overview
                </CardTitle>
                <CardDescription>Based on coach-learner assignments</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm">Active Rate</span>
                  <Badge variant="secondary">{analytics.learners.engagementRate.toFixed(1)}%</Badge>
                </div>
                <Progress value={analytics.learners.engagementRate} />
                
                <div className="grid grid-cols-2 gap-4 text-center">
                  <div>
                    <div className="text-2xl font-bold text-green-600">{analytics.learners.active}</div>
                    <div className="text-sm text-muted-foreground">Active Coachees</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold">{analytics.learners.total}</div>
                    <div className="text-sm text-muted-foreground">Total Assigned</div>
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
                <CardDescription>Coachees with sessions in last 30 days</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="text-center">
                  <div className="text-3xl font-bold text-blue-600">{analytics.learners.withRecentActivity}</div>
                  <div className="text-sm text-muted-foreground">Recently Active</div>
                </div>
                
                <div className="flex justify-between items-center">
                  <span className="text-sm">Activity Rate</span>
                  <Badge variant="outline">
                    {analytics.learners.total > 0 
                      ? ((analytics.learners.withRecentActivity / analytics.learners.total) * 100).toFixed(1)
                      : 0}%
                  </Badge>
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
                    <div className="text-2xl font-bold text-green-600">{formatAmount(analytics.financial.paidRevenue)}</div>
                    <div className="text-sm text-muted-foreground">Revenue Collected</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-orange-600">{formatAmount(analytics.financial.pendingRevenue)}</div>
                    <div className="text-sm text-muted-foreground">Revenue Pending</div>
                  </div>
                </div>
                
                <div className="flex justify-between items-center">
                  <span className="text-sm">Collection Rate</span>
                  <Badge variant="secondary">
                    {analytics.financial.totalInvoices > 0 
                      ? ((analytics.financial.paidInvoices / analytics.financial.totalInvoices) * 100).toFixed(1)
                      : 0}%
                  </Badge>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5" />
                  Payment Status
                </CardTitle>
                <CardDescription>Invoice payment tracking</CardDescription>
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
                
                {analytics.financial.avgRevenuePerSession > 0 && (
                  <div className="text-center pt-2 border-t">
                    <div className="text-lg font-semibold">{formatAmount(analytics.financial.avgRevenuePerSession)}</div>
                    <div className="text-xs text-muted-foreground">Average per Session</div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="productivity" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Documentation Activity
                </CardTitle>
                <CardDescription>Based on session notes and records</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4 text-center">
                  <div>
                    <div className="text-2xl font-bold">{analytics.productivity.totalNotes}</div>
                    <div className="text-sm text-muted-foreground">Total Notes</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-blue-600">{analytics.productivity.recentNotes}</div>
                    <div className="text-sm text-muted-foreground">Last 30 Days</div>
                  </div>
                </div>
                
                <div className="flex justify-between items-center">
                  <span className="text-sm">Notes per Session</span>
                  <Badge variant="outline">{analytics.productivity.notesPerSession}</Badge>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Target className="h-5 w-5" />
                  Action Item Tracking
                </CardTitle>
                <CardDescription>Based on recorded action items</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm">Completion Rate</span>
                  <Badge variant="secondary">{analytics.productivity.actionCompletionRate.toFixed(1)}%</Badge>
                </div>
                <Progress value={analytics.productivity.actionCompletionRate} />
                
                <div className="grid grid-cols-2 gap-4 text-center">
                  <div>
                    <div className="text-xl font-bold text-green-600">{analytics.productivity.completedActions}</div>
                    <div className="text-xs text-muted-foreground">Completed</div>
                  </div>
                  <div>
                    <div className="text-xl font-bold">{analytics.productivity.actionItems}</div>
                    <div className="text-xs text-muted-foreground">Total Actions</div>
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
              <h4 className="font-semibold text-blue-900">Data-Driven Analytics</h4>
              <p className="text-sm text-blue-700">
                All metrics shown are calculated from actual data in your coaching database: 
                session records, learner assignments, invoices, and notes. No synthetic or estimated data is used.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}