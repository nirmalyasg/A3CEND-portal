import React, { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useCurrency } from "@/hooks/use-currency";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell
} from "recharts";
import { 
  TrendingUp,
  Users,
  Calendar,
  FileText,
  Target,
  Award,
  Filter,
  Download
} from "lucide-react";

interface CoachingCompanyAnalyticsProps {
  engagementId?: string | null;
  coacheeId?: string | null;
}

interface AnalyticsMetrics {
  totalSessions: number;
  completedSessions: number;
  averageRating: number;
  totalNotes: number;
  participantCount: number;
  progressScore: number;
}

interface AnalyticsData {
  metrics: AnalyticsMetrics;
  trends: any[];
  coachPerformance: any[];
  participantProgress: any[];
}

const CoachingCompanyAnalytics: React.FC<CoachingCompanyAnalyticsProps> = ({
  engagementId,
  coacheeId
}) => {
  const [timeRange, setTimeRange] = useState("30d");
  const { formatAmount, currencySymbol } = useCurrency();

  // Fetch actual company data - use the same queries as dashboard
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

  const isLoading = coachesLoading || engagementsLoading || sessionsLoading || invoicesLoading || coacheesLoading;

  // Calculate analytics from real data only
  const analytics = useMemo(() => {
    if (isLoading) return null;

    const now = new Date();
    const getDateRange = (days: number) => new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
    
    let filteredSessions = sessions;
    let filteredEngagements = engagements;
    let filteredInvoices = invoices;
    let filteredCoachees = coachees;

    // Apply engagement filter if specified
    if (engagementId) {
      filteredSessions = sessions.filter(s => s.engagementId?.toString() === engagementId);
      filteredEngagements = engagements.filter(e => e.id?.toString() === engagementId);
      filteredInvoices = invoices.filter(i => i.engagementId?.toString() === engagementId);
      filteredCoachees = coachees.filter(c => c.engagementId?.toString() === engagementId);
    }

    // Apply coachee filter if specified
    if (coacheeId) {
      filteredSessions = filteredSessions.filter(s => s.coacheeId?.toString() === coacheeId);
      filteredCoachees = filteredCoachees.filter(c => c.id?.toString() === coacheeId);
    }

    // Session Analytics
    const totalSessions = filteredSessions.length;
    const completedSessions = filteredSessions.filter(s => s.status === 'completed').length;
    const scheduledSessions = filteredSessions.filter(s => s.status === 'scheduled').length;
    const cancelledSessions = filteredSessions.filter(s => s.status === 'cancelled').length;
    
    // Calculate completion rate as percentage
    const completionRate = totalSessions > 0 ? Math.round((completedSessions / totalSessions) * 100) : 0;

    // Financial Analytics
    const totalRevenue = filteredInvoices.reduce((sum, inv) => {
      const amount = inv.totalAmount || inv.amount || 0;
      return sum + (typeof amount === 'number' ? amount : parseFloat(amount) || 0);
    }, 0);

    const paidInvoices = filteredInvoices.filter(inv => inv.status === 'paid');
    const collectedRevenue = paidInvoices.reduce((sum, inv) => {
      const amount = inv.totalAmount || inv.amount || 0;
      return sum + (typeof amount === 'number' ? amount : parseFloat(amount) || 0);
    }, 0);

    // Participant/Coachee Analytics
    const participantCount = filteredCoachees.length;
    const activeCoachees = filteredCoachees.filter(c => c.status === 'active').length;

    // Coach Performance (from real coach assignments)
    const coachPerformance = coaches.map(coach => {
      const coachSessions = filteredSessions.filter(s => s.coachId === coach.coachUserId);
      const completedCoachSessions = coachSessions.filter(s => s.status === 'completed');
      
      return {
        name: coach.coachName || 'Unknown Coach',
        sessions: coachSessions.length,
        completedSessions: completedCoachSessions.length,
        completionRate: coachSessions.length > 0 ? Math.round((completedCoachSessions.length / coachSessions.length) * 100) : 0
      };
    });

    return {
      totalSessions,
      completedSessions,
      scheduledSessions,
      cancelledSessions,
      completionRate,
      totalRevenue,
      collectedRevenue,
      participantCount,
      activeCoachees,
      coachPerformance: coachPerformance.filter(cp => cp.sessions > 0) // Only show coaches with sessions
    };
  }, [sessions, engagements, invoices, coachees, coaches, engagementId, coacheeId, isLoading]);

  // Real data visualization - no mock data
  const sessionStatusData = analytics ? [
    { name: 'Completed', value: analytics.completedSessions, color: '#22c55e' },
    { name: 'Scheduled', value: analytics.scheduledSessions, color: '#3b82f6' },
    { name: 'Cancelled', value: analytics.cancelledSessions, color: '#ef4444' }
  ].filter(item => item.value > 0) : []; // Only show non-zero values

  const revenueData = analytics ? [
    { name: 'Collected', value: analytics.collectedRevenue, color: '#22c55e' },
    { name: 'Pending', value: analytics.totalRevenue - analytics.collectedRevenue, color: '#f59e0b' }
  ].filter(item => item.value > 0) : []; // Only show non-zero values

  const title = engagementId ? `Analytics for Engagement ${engagementId}` : 
               coacheeId ? `Analytics for Coachee ${coacheeId}` : 
               'Company Analytics Dashboard';

  const description = engagementId ? `Performance metrics for engagement #${engagementId}` :
                     coacheeId ? `Progress analytics for coachee #${coacheeId}` :
                     'Comprehensive analytics across all coaching activities';

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Loading Analytics...
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="animate-pulse space-y-4">
              <div className="h-4 bg-gray-200 rounded w-3/4"></div>
              <div className="h-32 bg-gray-200 rounded"></div>
              <div className="h-32 bg-gray-200 rounded"></div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            {title}
          </CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>
          {/* Time Range Selector */}
          <div className="flex justify-between items-center mb-6">
            <div className="flex gap-2">
              {['7d', '30d', '90d', '1y'].map((range) => (
                <Button
                  key={range}
                  variant={timeRange === range ? "default" : "outline"}
                  size="sm"
                  onClick={() => setTimeRange(range)}
                >
                  {range === '7d' ? '7 Days' : range === '30d' ? '30 Days' : range === '90d' ? '90 Days' : '1 Year'}
                </Button>
              ))}
            </div>
            <Button variant="outline" size="sm">
              <Download className="h-4 w-4 mr-2" />
              Export Report
            </Button>
          </div>

          {/* Key Metrics - Real Database Data Only */}
          {analytics ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Total Sessions</p>
                      <p className="text-2xl font-bold">{analytics.totalSessions}</p>
                    </div>
                    <Calendar className="h-8 w-8 text-blue-500" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Completion Rate</p>
                      <p className="text-2xl font-bold">{analytics.completionRate}%</p>
                    </div>
                    <Target className="h-8 w-8 text-green-500" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Total Revenue</p>
                      <p className="text-2xl font-bold">{formatAmount(analytics.totalRevenue)}</p>
                    </div>
                    <Award className="h-8 w-8 text-yellow-500" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Collected Revenue</p>
                      <p className="text-2xl font-bold">{formatAmount(analytics.collectedRevenue)}</p>
                    </div>
                    <FileText className="h-8 w-8 text-purple-500" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Active Coachees</p>
                      <p className="text-2xl font-bold">{analytics.activeCoachees}</p>
                    </div>
                    <Users className="h-8 w-8 text-cyan-500" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Total Participants</p>
                      <p className="text-2xl font-bold">{analytics.participantCount}</p>
                    </div>
                    <TrendingUp className="h-8 w-8 text-orange-500" />
                  </div>
                </CardContent>
              </Card>
            </div>
          ) : (
            <div className="mb-8 p-6 text-center text-muted-foreground">
              <p className="text-lg font-medium mb-2">No Analytics Data Available</p>
              <p className="text-sm">Analytics will appear once you have coaching sessions, engagements, and invoices in your database.</p>
            </div>
          )}

          {/* Charts - Only Real Data */}
          {analytics && (
            <Tabs defaultValue="status" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="status">Session Status</TabsTrigger>
                <TabsTrigger value="performance">Coach Performance</TabsTrigger>
              </TabsList>

              <TabsContent value="status" className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle>Session Status Distribution</CardTitle>
                    <CardDescription>Current status of all coaching sessions</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {sessionStatusData.length > 0 ? (
                      <ResponsiveContainer width="100%" height={300}>
                        <PieChart>
                          <Pie
                            data={sessionStatusData}
                            cx="50%"
                            cy="50%"
                            labelLine={false}
                            label={({ name, value }) => `${name}: ${value}`}
                            outerRadius={80}
                            fill="#8884d8"
                            dataKey="value"
                          >
                            {sessionStatusData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip />
                        </PieChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="text-center text-muted-foreground py-12">
                        <p>No session data available to display</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="performance" className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle>Coach Performance</CardTitle>
                    <CardDescription>Session counts and completion rates by coach</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {analytics.coachPerformance && analytics.coachPerformance.length > 0 ? (
                      <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={analytics.coachPerformance}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="name" />
                          <YAxis />
                          <Tooltip />
                          <Bar dataKey="sessions" fill="#3b82f6" name="Total Sessions" />
                          <Bar dataKey="completedSessions" fill="#10b981" name="Completed Sessions" />
                        </BarChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="text-center text-muted-foreground py-12">
                        <p>No coach performance data available</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          )}

          {/* Data Transparency Notice */}
          <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-sm text-blue-800">
              <strong>Data Transparency:</strong> All metrics displayed are calculated from actual database records including coaching sessions, 
              engagements, invoices, and coach assignments. No synthetic or placeholder data is used.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default CoachingCompanyAnalytics;