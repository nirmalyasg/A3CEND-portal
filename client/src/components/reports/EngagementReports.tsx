import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  TrendingUp, 
  Users, 
  Calendar, 
  CheckCircle, 
  Clock,
  AlertCircle,
  Building
} from 'lucide-react';
import { format } from 'date-fns';

interface EngagementReportsProps {
  dateRange: {
    start: string;
    end: string;
  };
}

export default function EngagementReports({ dateRange }: EngagementReportsProps) {
  // Fetch engagements data
  const { data: engagementsResponse, isLoading: engagementsLoading } = useQuery({
    queryKey: ['/api/engagement/engagements', dateRange],
  });

  const { data: clientsResponse } = useQuery({
    queryKey: ['/api/engagement/client-companies'],
  });

  const { data: sessionsResponse } = useQuery({
    queryKey: ['/api/coach/sessions', dateRange],
  });

  const { data: invoicesResponse } = useQuery({
    queryKey: ['/api/engagement/invoices/all', dateRange],
  });

  const engagements = engagementsResponse?.data || [];
  const clients = clientsResponse?.data || [];
  const sessions = sessionsResponse?.data || [];
  const invoices = invoicesResponse?.data || [];

  // Calculate engagement analytics
  const analytics = useMemo(() => {
    if (!engagements.length) return null;

    const total = engagements.length;
    const active = engagements.filter(e => e.status === 'active').length;
    const completed = engagements.filter(e => e.status === 'completed').length;
    const paused = engagements.filter(e => e.status === 'paused').length;
    const pending = engagements.filter(e => e.status === 'pending').length;

    // Calculate revenue
    const totalRevenue = invoices.reduce((sum, inv) => sum + (inv.totalAmount || inv.amount || 0), 0);
    const avgEngagementValue = totalRevenue / total;

    // Calculate session statistics
    const totalSessions = sessions.length;
    const completedSessions = sessions.filter(s => s.status === 'completed').length;
    const upcomingSessions = sessions.filter(s => s.status === 'scheduled' || s.status === 'confirmed').length;

    return {
      total,
      active,
      completed,
      paused,
      pending,
      totalRevenue,
      avgEngagementValue,
      totalSessions,
      completedSessions,
      upcomingSessions,
      completionRate: total > 0 ? (completed / total) * 100 : 0,
      sessionCompletionRate: totalSessions > 0 ? (completedSessions / totalSessions) * 100 : 0
    };
  }, [engagements, sessions, invoices]);

  // Enhanced engagement data with client info
  const enhancedEngagements = useMemo(() => {
    return engagements.map(engagement => {
      const client = clients.find(c => c.id === engagement.clientCompanyId);
      const engagementSessions = sessions.filter(s => s.engagementId === engagement.id);
      const engagementInvoices = invoices.filter(i => i.engagementId === engagement.id);
      
      const totalSessions = engagementSessions.length;
      const completedSessions = engagementSessions.filter(s => s.status === 'completed').length;
      const revenue = engagementInvoices.reduce((sum, inv) => sum + (inv.totalAmount || inv.amount || 0), 0);

      return {
        ...engagement,
        client,
        sessionStats: {
          total: totalSessions,
          completed: completedSessions,
          completion: totalSessions > 0 ? (completedSessions / totalSessions) * 100 : 0
        },
        revenue
      };
    });
  }, [engagements, clients, sessions, invoices]);

  if (engagementsLoading) {
    return (
      <div className="flex items-center justify-center h-48">
        <div className="text-muted-foreground">Loading engagement reports...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      {analytics && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Engagements</p>
                  <p className="text-2xl font-bold">{analytics.total}</p>
                </div>
                <Users className="h-8 w-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Active</p>
                  <p className="text-2xl font-bold text-green-600">{analytics.active}</p>
                </div>
                <CheckCircle className="h-8 w-8 text-green-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Completion Rate</p>
                  <p className="text-2xl font-bold">{analytics.completionRate.toFixed(1)}%</p>
                </div>
                <TrendingUp className="h-8 w-8 text-purple-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Revenue</p>
                  <p className="text-2xl font-bold">${analytics.totalRevenue.toLocaleString()}</p>
                </div>
                <TrendingUp className="h-8 w-8 text-green-500" />
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="details">Engagement Details</TabsTrigger>
          <TabsTrigger value="progress">Progress Tracking</TabsTrigger>
          <TabsTrigger value="performance">Performance</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          {analytics && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Engagement Status Distribution</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Active</span>
                      <Badge variant="default">{analytics.active}</Badge>
                    </div>
                    <Progress value={(analytics.active / analytics.total) * 100} className="h-2" />
                  </div>
                  
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Completed</span>
                      <Badge variant="secondary">{analytics.completed}</Badge>
                    </div>
                    <Progress value={(analytics.completed / analytics.total) * 100} className="h-2" />
                  </div>
                  
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Pending</span>
                      <Badge variant="outline">{analytics.pending}</Badge>
                    </div>
                    <Progress value={(analytics.pending / analytics.total) * 100} className="h-2" />
                  </div>
                  
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Paused</span>
                      <Badge variant="destructive">{analytics.paused}</Badge>
                    </div>
                    <Progress value={(analytics.paused / analytics.total) * 100} className="h-2" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Session Analytics</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Total Sessions</p>
                      <p className="text-xl font-bold">{analytics.totalSessions}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Completed</p>
                      <p className="text-xl font-bold text-green-600">{analytics.completedSessions}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Upcoming</p>
                      <p className="text-xl font-bold text-blue-600">{analytics.upcomingSessions}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Completion Rate</p>
                      <p className="text-xl font-bold">{analytics.sessionCompletionRate.toFixed(1)}%</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </TabsContent>

        <TabsContent value="details" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Engagement Details</CardTitle>
              <CardDescription>Detailed view of all engagements with client and progress information</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {enhancedEngagements.map((engagement) => (
                  <Card key={engagement.id} className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="space-y-2">
                        <div className="flex items-center gap-3">
                          <h3 className="font-semibold">{engagement.title}</h3>
                          <Badge variant={
                            engagement.status === 'active' ? 'default' :
                            engagement.status === 'completed' ? 'secondary' :
                            engagement.status === 'paused' ? 'destructive' : 'outline'
                          }>
                            {engagement.status}
                          </Badge>
                        </div>
                        
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <div className="flex items-center gap-1">
                            <Building className="h-4 w-4" />
                            {engagement.client?.name || 'Unknown Client'}
                          </div>
                          <div className="flex items-center gap-1">
                            <Calendar className="h-4 w-4" />
                            {format(new Date(engagement.createdAt), 'MMM dd, yyyy')}
                          </div>
                          <div className="flex items-center gap-1">
                            <Users className="h-4 w-4" />
                            {engagement.sessionStats.completed}/{engagement.sessionStats.total} sessions
                          </div>
                        </div>

                        {engagement.description && (
                          <p className="text-sm text-muted-foreground">{engagement.description}</p>
                        )}
                      </div>
                      
                      <div className="text-right space-y-2">
                        <div className="text-lg font-bold">${engagement.revenue.toLocaleString()}</div>
                        <div className="flex items-center gap-2">
                          <Progress value={engagement.sessionStats.completion} className="w-20 h-2" />
                          <span className="text-xs text-muted-foreground">
                            {engagement.sessionStats.completion.toFixed(0)}%
                          </span>
                        </div>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="progress" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Progress Tracking</CardTitle>
              <CardDescription>Track engagement progress and milestones</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {enhancedEngagements.map((engagement) => (
                  <div key={engagement.id} className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="font-medium">{engagement.title}</h3>
                      <span className="text-sm text-muted-foreground">
                        {engagement.sessionStats.completed}/{engagement.sessionStats.total} sessions
                      </span>
                    </div>
                    <Progress value={engagement.sessionStats.completion} className="h-3" />
                    <div className="flex items-center justify-between text-sm text-muted-foreground">
                      <span>{engagement.client?.name}</span>
                      <span>{engagement.sessionStats.completion.toFixed(1)}% complete</span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="performance" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Top Performing Engagements</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {enhancedEngagements
                    .sort((a, b) => b.sessionStats.completion - a.sessionStats.completion)
                    .slice(0, 5)
                    .map((engagement) => (
                      <div key={engagement.id} className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">{engagement.title}</p>
                          <p className="text-sm text-muted-foreground">{engagement.client?.name}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-green-600">{engagement.sessionStats.completion.toFixed(1)}%</p>
                          <p className="text-xs text-muted-foreground">
                            {engagement.sessionStats.completed}/{engagement.sessionStats.total}
                          </p>
                        </div>
                      </div>
                    ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Revenue by Engagement</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {enhancedEngagements
                    .sort((a, b) => b.revenue - a.revenue)
                    .slice(0, 5)
                    .map((engagement) => (
                      <div key={engagement.id} className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">{engagement.title}</p>
                          <p className="text-sm text-muted-foreground">{engagement.client?.name}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold">${engagement.revenue.toLocaleString()}</p>
                          <Badge variant="outline" className="text-xs">
                            {engagement.status}
                          </Badge>
                        </div>
                      </div>
                    ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}