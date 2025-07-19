import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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

  // Query for analytics data
  const { data: analyticsResponse, isLoading } = useQuery({
    queryKey: ['coaching-company-analytics', engagementId, coacheeId, timeRange],
    queryFn: () => {
      let url = '/api/coaching-company/analytics';
      const params = new URLSearchParams();
      if (engagementId) params.append('engagement', engagementId);
      if (coacheeId) params.append('coachee', coacheeId);
      params.append('range', timeRange);
      if (params.toString()) url += '?' + params.toString();
      return fetch(url).then(res => res.json());
    }
  });

  const analytics: AnalyticsData = analyticsResponse?.data || {
    metrics: {
      totalSessions: 0,
      completedSessions: 0,
      averageRating: 0,
      totalNotes: 0,
      participantCount: 0,
      progressScore: 0
    },
    trends: [],
    coachPerformance: [],
    participantProgress: []
  };

  // Safely handle potentially undefined values
  const safeMetrics = {
    totalSessions: analytics.metrics?.totalSessions || 0,
    completedSessions: analytics.metrics?.completedSessions || 0,
    averageRating: analytics.metrics?.averageRating || 0,
    totalNotes: analytics.metrics?.totalNotes || 0,
    participantCount: analytics.metrics?.participantCount || 0,
    progressScore: analytics.metrics?.progressScore || 0
  };

  // Mock data for charts when no real data exists
  const sessionTrends = analytics.trends.length > 0 ? analytics.trends : [
    { month: 'Jan', sessions: 12, completion: 92 },
    { month: 'Feb', sessions: 15, completion: 89 },
    { month: 'Mar', sessions: 18, completion: 95 },
    { month: 'Apr', sessions: 22, completion: 91 },
    { month: 'May', sessions: 25, completion: 97 },
    { month: 'Jun', sessions: 20, completion: 94 }
  ];

  const coachPerformanceData = analytics.coachPerformance.length > 0 ? analytics.coachPerformance : [
    { name: 'Coach A', sessions: 15, rating: 4.8, notes: 45 },
    { name: 'Coach B', sessions: 12, rating: 4.6, notes: 38 },
    { name: 'Coach C', sessions: 18, rating: 4.9, notes: 52 },
    { name: 'Coach D', sessions: 10, rating: 4.5, notes: 30 }
  ];

  const progressData = analytics.participantProgress.length > 0 ? analytics.participantProgress : [
    { name: 'Goal Achievement', value: 75, color: '#22c55e' },
    { name: 'In Progress', value: 20, color: '#f59e0b' },
    { name: 'Not Started', value: 5, color: '#ef4444' }
  ];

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

          {/* Key Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Total Sessions</p>
                    <p className="text-2xl font-bold">{safeMetrics.totalSessions}</p>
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
                    <p className="text-2xl font-bold">
                      {safeMetrics.totalSessions > 0 
                        ? Math.round((safeMetrics.completedSessions / safeMetrics.totalSessions) * 100)
                        : 0}%
                    </p>
                  </div>
                  <Target className="h-8 w-8 text-green-500" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Average Rating</p>
                    <p className="text-2xl font-bold">{safeMetrics.averageRating.toFixed(1)}</p>
                  </div>
                  <Award className="h-8 w-8 text-yellow-500" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Session Notes</p>
                    <p className="text-2xl font-bold">{safeMetrics.totalNotes}</p>
                  </div>
                  <FileText className="h-8 w-8 text-purple-500" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Active Participants</p>
                    <p className="text-2xl font-bold">{safeMetrics.participantCount}</p>
                  </div>
                  <Users className="h-8 w-8 text-cyan-500" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Progress Score</p>
                    <p className="text-2xl font-bold">{safeMetrics.progressScore}%</p>
                  </div>
                  <TrendingUp className="h-8 w-8 text-orange-500" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Charts */}
          <Tabs defaultValue="trends" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="trends">Session Trends</TabsTrigger>
              <TabsTrigger value="performance">Coach Performance</TabsTrigger>
              <TabsTrigger value="progress">Progress Distribution</TabsTrigger>
            </TabsList>

            <TabsContent value="trends" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Session Trends & Completion Rates</CardTitle>
                  <CardDescription>Monthly session volume and completion percentages</CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={sessionTrends}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" />
                      <YAxis yAxisId="left" />
                      <YAxis yAxisId="right" orientation="right" />
                      <Tooltip />
                      <Bar yAxisId="left" dataKey="sessions" fill="#3b82f6" name="Sessions" />
                      <Line yAxisId="right" type="monotone" dataKey="completion" stroke="#10b981" strokeWidth={2} name="Completion %" />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="performance" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Coach Performance Metrics</CardTitle>
                  <CardDescription>Sessions conducted, ratings, and notes created by coach</CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={coachPerformanceData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="sessions" fill="#3b82f6" name="Sessions" />
                      <Bar dataKey="notes" fill="#8b5cf6" name="Notes" />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="progress" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Goal Progress Distribution</CardTitle>
                  <CardDescription>Overall progress across all participants</CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={progressData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, value }) => `${name}: ${value}%`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {progressData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};

export default CoachingCompanyAnalytics;