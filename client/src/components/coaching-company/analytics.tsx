import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { format, parseISO, subDays, subMonths } from "date-fns";
import { 
  BarChart,
  LineChart,
  TrendingUp,
  TrendingDown,
  Users,
  Calendar,
  FileText,
  Clock,
  Target,
  Award
} from "lucide-react";

interface CoachingCompanyAnalyticsProps {
  engagementId?: string | null;
  coacheeId?: string | null;
}

interface EngagementMetrics {
  totalSessions: number;
  completedSessions: number;
  averageRating: number;
  totalNotes: number;
  participantCount: number;
  progressScore: number;
  nextSessionDate?: string;
}

interface SessionTrend {
  date: string;
  sessions: number;
  completion_rate: number;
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

  const analytics = analyticsResponse?.data || {
    metrics: {},
    trends: [],
    coachPerformance: [],
    participantProgress: []
  };

  const metrics: EngagementMetrics = analytics.metrics || {
    totalSessions: 0,
    completedSessions: 0,
    averageRating: 0,
    totalNotes: 0,
    participantCount: 0,
    progressScore: 0
  };

  const completionRate = metrics.totalSessions > 0 
    ? Math.round((metrics.completedSessions / metrics.totalSessions) * 100)
    : 0;

  const title = engagementId ? `Analytics for Engagement ${engagementId}` : 
               coacheeId ? `Analytics for Coachee ${coacheeId}` : 
               'Analytics & Reports';

  const description = engagementId ? `Performance metrics for engagement #${engagementId}` :
                     coacheeId ? `Progress analytics for coachee #${coacheeId}` :
                     'View engagement analytics and performance reports';

  const getPerformanceColor = (score: number) => {
    if (score >= 80) return "text-green-600";
    if (score >= 60) return "text-yellow-600";
    return "text-red-600";
  };

  const getPerformanceIcon = (score: number) => {
    if (score >= 80) return <TrendingUp className="h-4 w-4 text-green-600" />;
    if (score >= 60) return <TrendingUp className="h-4 w-4 text-yellow-600" />;
    return <TrendingDown className="h-4 w-4 text-red-600" />;
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart className="h-5 w-5" />
            {title}
          </CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="overview" className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="sessions">Sessions</TabsTrigger>
              <TabsTrigger value="progress">Progress</TabsTrigger>
              <TabsTrigger value="reports">Reports</TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-6">
              {/* Time Range Selector */}
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-medium">Performance Overview</h3>
                <select
                  value={timeRange}
                  onChange={(e) => setTimeRange(e.target.value)}
                  className="rounded-md border border-input bg-background px-3 py-2"
                >
                  <option value="7d">Last 7 days</option>
                  <option value="30d">Last 30 days</option>
                  <option value="90d">Last 90 days</option>
                  <option value="1y">Last year</option>
                </select>
              </div>

              {/* Key Metrics Cards */}
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Total Sessions</p>
                        <p className="text-2xl font-bold">{metrics.totalSessions}</p>
                      </div>
                      <Calendar className="h-8 w-8 text-muted-foreground" />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Completion Rate</p>
                        <div className="flex items-center gap-2">
                          <p className="text-2xl font-bold">{completionRate}%</p>
                          {getPerformanceIcon(completionRate)}
                        </div>
                      </div>
                      <Target className="h-8 w-8 text-muted-foreground" />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Average Rating</p>
                        <p className="text-2xl font-bold">{metrics.averageRating.toFixed(1)}</p>
                      </div>
                      <Award className="h-8 w-8 text-muted-foreground" />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Active Participants</p>
                        <p className="text-2xl font-bold">{metrics.participantCount}</p>
                      </div>
                      <Users className="h-8 w-8 text-muted-foreground" />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Session Notes</p>
                        <p className="text-2xl font-bold">{metrics.totalNotes}</p>
                      </div>
                      <FileText className="h-8 w-8 text-muted-foreground" />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Progress Score</p>
                        <div className="flex items-center gap-2">
                          <p className={`text-2xl font-bold ${getPerformanceColor(metrics.progressScore)}`}>
                            {metrics.progressScore}%
                          </p>
                          {getPerformanceIcon(metrics.progressScore)}
                        </div>
                      </div>
                      <TrendingUp className="h-8 w-8 text-muted-foreground" />
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Next Session */}
              {metrics.nextSessionDate && (
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <Clock className="h-5 w-5 text-primary" />
                      <div>
                        <p className="font-medium">Next Session Scheduled</p>
                        <p className="text-sm text-muted-foreground">
                          {format(parseISO(metrics.nextSessionDate), 'EEEE, MMMM dd, yyyy at HH:mm')}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="sessions" className="space-y-4">
              <h3 className="text-lg font-medium">Session Analytics</h3>
              
              {isLoading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="text-muted-foreground">Loading session data...</div>
                </div>
              ) : (
                <div className="space-y-4">
                  <Card>
                    <CardHeader>
                      <CardTitle>Session Trends</CardTitle>
                      <CardDescription>Sessions over time and completion rates</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="h-64 flex items-center justify-center text-muted-foreground">
                        <div className="text-center">
                          <LineChart className="h-12 w-12 mx-auto mb-2" />
                          <p>Session trend chart will be displayed here</p>
                          <p className="text-sm">Data: {analytics.trends?.length || 0} data points</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Coach Performance</CardTitle>
                      <CardDescription>Individual coach session metrics</CardDescription>
                    </CardHeader>
                    <CardContent>
                      {analytics.coachPerformance?.length > 0 ? (
                        <div className="space-y-3">
                          {analytics.coachPerformance.map((coach: any, index: number) => (
                            <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                              <div>
                                <p className="font-medium">{coach.name}</p>
                                <p className="text-sm text-muted-foreground">
                                  {coach.sessions} sessions • {coach.rating}/5.0 rating
                                </p>
                              </div>
                              <Badge variant={coach.rating >= 4.0 ? "default" : "secondary"}>
                                {coach.rating >= 4.0 ? "Excellent" : "Good"}
                              </Badge>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-center py-8 text-muted-foreground">
                          No coach performance data available
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              )}
            </TabsContent>

            <TabsContent value="progress" className="space-y-4">
              <h3 className="text-lg font-medium">Participant Progress</h3>
              
              <Card>
                <CardHeader>
                  <CardTitle>Individual Progress Tracking</CardTitle>
                  <CardDescription>Track progress for each participant</CardDescription>
                </CardHeader>
                <CardContent>
                  {analytics.participantProgress?.length > 0 ? (
                    <div className="space-y-4">
                      {analytics.participantProgress.map((participant: any, index: number) => (
                        <div key={index} className="border rounded-lg p-4">
                          <div className="flex items-center justify-between mb-3">
                            <h4 className="font-medium">{participant.name}</h4>
                            <Badge variant={participant.progress >= 75 ? "default" : "secondary"}>
                              {participant.progress}% Complete
                            </Badge>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div 
                              className="bg-primary h-2 rounded-full" 
                              style={{ width: `${participant.progress}%` }}
                            ></div>
                          </div>
                          <div className="mt-2 text-sm text-muted-foreground">
                            {participant.completedSessions}/{participant.totalSessions} sessions completed
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">
                      No participant progress data available
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="reports" className="space-y-4">
              <h3 className="text-lg font-medium">Generated Reports</h3>
              
              <Card>
                <CardHeader>
                  <CardTitle>Available Reports</CardTitle>
                  <CardDescription>Download detailed analytics and progress reports</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-3 border rounded-lg">
                      <div>
                        <p className="font-medium">Engagement Summary Report</p>
                        <p className="text-sm text-muted-foreground">
                          Complete overview of all sessions and participant progress
                        </p>
                      </div>
                      <Badge variant="outline">PDF</Badge>
                    </div>
                    
                    <div className="flex items-center justify-between p-3 border rounded-lg">
                      <div>
                        <p className="font-medium">Coach Performance Report</p>
                        <p className="text-sm text-muted-foreground">
                          Detailed analysis of coach effectiveness and ratings
                        </p>
                      </div>
                      <Badge variant="outline">Excel</Badge>
                    </div>
                    
                    <div className="flex items-center justify-between p-3 border rounded-lg">
                      <div>
                        <p className="font-medium">Participant Progress Report</p>
                        <p className="text-sm text-muted-foreground">
                          Individual progress tracking and goal achievement
                        </p>
                      </div>
                      <Badge variant="outline">PDF</Badge>
                    </div>
                  </div>
                  
                  <div className="mt-6 text-center text-muted-foreground">
                    Report generation functionality will be implemented here
                  </div>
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