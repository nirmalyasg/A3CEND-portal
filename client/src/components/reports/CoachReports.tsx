import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  UserCheck, 
  Activity, 
  Clock, 
  TrendingUp, 
  Star,
  Calendar,
  Users,
  Target
} from 'lucide-react';
import { format } from 'date-fns';

interface CoachReportsProps {
  dateRange: {
    start: string;
    end: string;
  };
}

export default function CoachReports({ dateRange }: CoachReportsProps) {
  // Fetch coach data
  const { data: coachesResponse, isLoading: coachesLoading } = useQuery({
    queryKey: ['/api/coaching-companies/1/coaches'],
  });

  const { data: sessionsResponse } = useQuery({
    queryKey: ['/api/coach/sessions'],
  });

  const { data: engagementsResponse } = useQuery({
    queryKey: ['/api/engagement/engagements'],
  });

  const { data: feedbackResponse } = useQuery({
    queryKey: ['/api/session-feedback', dateRange],
  });

  const coaches = coachesResponse?.data || [];
  const sessions = sessionsResponse?.data || [];
  const engagements = engagementsResponse?.data || [];
  const feedback = feedbackResponse?.data || [];

  // Calculate coach analytics
  const analytics = useMemo(() => {
    if (!coaches.length) return null;

    const totalCoaches = coaches.length;
    const activeCoaches = coaches.filter(c => c.coachIsActive).length;
    
    // Session analytics
    const totalSessions = sessions.length;
    const completedSessions = sessions.filter(s => s.status === 'completed').length;
    const avgSessionsPerCoach = totalCoaches > 0 ? totalSessions / totalCoaches : 0;

    // Utilization rates
    const coachUtilization = coaches.map(coach => {
      const coachSessions = sessions.filter(s => s.coachId === coach.coachId);
      const coachEngagements = engagements.filter(e => e.coachId === coach.coachId);
      const completedCoachSessions = coachSessions.filter(s => s.status === 'completed');
      
      return {
        coachId: coach.coachId,
        name: coach.coachName,
        sessions: coachSessions.length,
        completedSessions: completedCoachSessions.length,
        engagements: coachEngagements.length,
        utilization: coachSessions.length > 0 ? (completedCoachSessions.length / coachSessions.length) * 100 : 0
      };
    });

    const avgUtilization = coachUtilization.length > 0 
      ? coachUtilization.reduce((sum, coach) => sum + coach.utilization, 0) / coachUtilization.length 
      : 0;

    // Feedback analytics
    const avgRating = feedback.length > 0 
      ? feedback.reduce((sum, f) => sum + f.overallRating, 0) / feedback.length 
      : 0;

    return {
      totalCoaches,
      activeCoaches,
      totalSessions,
      completedSessions,
      avgSessionsPerCoach,
      avgUtilization,
      avgRating,
      coachUtilization
    };
  }, [coaches, sessions, engagements, feedback]);

  // Enhanced coach data with performance metrics
  const enhancedCoaches = useMemo(() => {
    return coaches.map(coach => {
      const coachSessions = sessions.filter(s => s.coachId === coach.coachId);
      const coachEngagements = engagements.filter(e => e.coachId === coach.coachId);
      const coachFeedback = feedback.filter(f => 
        coachSessions.some(s => s.id === f.sessionId)
      );
      
      const completedSessions = coachSessions.filter(s => s.status === 'completed').length;
      const totalSessionDuration = coachSessions.reduce((sum, s) => sum + (s.duration || 0), 0);
      const avgRating = coachFeedback.length > 0 
        ? coachFeedback.reduce((sum, f) => sum + f.overallRating, 0) / coachFeedback.length 
        : 0;

      const activeEngagements = coachEngagements.filter(e => e.status === 'active').length;
      const completedEngagements = coachEngagements.filter(e => e.status === 'completed').length;

      return {
        ...coach,
        performance: {
          totalSessions: coachSessions.length,
          completedSessions,
          totalEngagements: coachEngagements.length,
          activeEngagements,
          completedEngagements,
          totalDuration: totalSessionDuration,
          avgDuration: coachSessions.length > 0 ? totalSessionDuration / coachSessions.length : 0,
          completionRate: coachSessions.length > 0 ? (completedSessions / coachSessions.length) * 100 : 0,
          avgRating,
          feedbackCount: coachFeedback.length
        }
      };
    });
  }, [coaches, sessions, engagements, feedback]);

  if (coachesLoading) {
    return (
      <div className="flex items-center justify-center h-48">
        <div className="text-muted-foreground">Loading coach reports...</div>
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
                  <p className="text-sm text-muted-foreground">Total Coaches</p>
                  <p className="text-2xl font-bold">{analytics.totalCoaches}</p>
                </div>
                <UserCheck className="h-8 w-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Active Coaches</p>
                  <p className="text-2xl font-bold text-green-600">{analytics.activeCoaches}</p>
                </div>
                <Activity className="h-8 w-8 text-green-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Avg Utilization</p>
                  <p className="text-2xl font-bold">{analytics.avgUtilization.toFixed(1)}%</p>
                </div>
                <TrendingUp className="h-8 w-8 text-purple-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Avg Rating</p>
                  <p className="text-2xl font-bold">{analytics.avgRating.toFixed(1)}/5</p>
                </div>
                <Star className="h-8 w-8 text-yellow-500" />
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="performance">Performance</TabsTrigger>
          <TabsTrigger value="utilization">Utilization</TabsTrigger>
          <TabsTrigger value="feedback">Feedback</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          {analytics && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Coach Utilization Distribution</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {analytics.coachUtilization
                    .sort((a, b) => b.utilization - a.utilization)
                    .map((coach) => (
                      <div key={coach.coachId} className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium">{coach.name}</span>
                          <span className="text-sm text-muted-foreground">
                            {coach.utilization.toFixed(1)}%
                          </span>
                        </div>
                        <Progress value={coach.utilization} className="h-2" />
                        <div className="text-xs text-muted-foreground">
                          {coach.completedSessions}/{coach.sessions} sessions completed
                        </div>
                      </div>
                    ))}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Coach Activity Summary</CardTitle>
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
                      <p className="text-sm text-muted-foreground">Avg per Coach</p>
                      <p className="text-xl font-bold">{analytics.avgSessionsPerCoach.toFixed(1)}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Completion Rate</p>
                      <p className="text-xl font-bold">
                        {analytics.totalSessions > 0 ? ((analytics.completedSessions / analytics.totalSessions) * 100).toFixed(1) : 0}%
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </TabsContent>

        <TabsContent value="performance" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Coach Performance Details</CardTitle>
              <CardDescription>Detailed performance metrics for each coach</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {enhancedCoaches.map((coach) => (
                  <Card key={coach.coachId} className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="space-y-2">
                        <div className="flex items-center gap-3">
                          <h3 className="font-semibold">{coach.coachName}</h3>
                          <Badge variant={coach.coachIsActive ? 'default' : 'secondary'}>
                            {coach.coachIsActive ? 'Active' : 'Inactive'}
                          </Badge>
                          {coach.performance.avgRating > 0 && (
                            <Badge variant="outline" className="gap-1">
                              <Star className="h-3 w-3" />
                              {coach.performance.avgRating.toFixed(1)}
                            </Badge>
                          )}
                        </div>
                        
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <div className="flex items-center gap-1">
                            <Users className="h-4 w-4" />
                            {coach.performance.totalEngagements} engagements
                          </div>
                          <div className="flex items-center gap-1">
                            <Calendar className="h-4 w-4" />
                            {coach.performance.totalSessions} sessions
                          </div>
                          <div className="flex items-center gap-1">
                            <Clock className="h-4 w-4" />
                            {coach.performance.avgDuration.toFixed(0)} min avg
                          </div>
                        </div>

                        {coach.coachBio && (
                          <p className="text-sm text-muted-foreground">{coach.coachBio}</p>
                        )}

                        <div className="flex items-center gap-4 text-sm">
                          <span>{coach.performance.activeEngagements} active</span>
                          <span>{coach.performance.completedSessions} completed sessions</span>
                          <span>{coach.performance.feedbackCount} feedback received</span>
                        </div>
                      </div>
                      
                      <div className="text-right space-y-2">
                        <div className="text-lg font-bold">
                          {coach.performance.completionRate.toFixed(1)}%
                        </div>
                        <div className="text-sm text-muted-foreground">completion rate</div>
                        
                        <Progress 
                          value={coach.performance.completionRate} 
                          className="w-20 h-2" 
                        />
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="utilization" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Top Performing Coaches</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {enhancedCoaches
                    .sort((a, b) => b.performance.completionRate - a.performance.completionRate)
                    .slice(0, 5)
                    .map((coach) => (
                      <div key={coach.coachId} className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">{coach.coachName}</p>
                          <p className="text-sm text-muted-foreground">
                            {coach.performance.completedSessions}/{coach.performance.totalSessions} sessions
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-green-600">
                            {coach.performance.completionRate.toFixed(1)}%
                          </p>
                          {coach.performance.avgRating > 0 && (
                            <p className="text-xs text-muted-foreground">
                              {coach.performance.avgRating.toFixed(1)} rating
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Most Active Coaches</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {enhancedCoaches
                    .sort((a, b) => b.performance.totalSessions - a.performance.totalSessions)
                    .slice(0, 5)
                    .map((coach) => (
                      <div key={coach.coachId} className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">{coach.coachName}</p>
                          <p className="text-sm text-muted-foreground">
                            {coach.performance.totalEngagements} engagements
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold">{coach.performance.totalSessions}</p>
                          <p className="text-xs text-muted-foreground">
                            {coach.performance.totalDuration} min total
                          </p>
                        </div>
                      </div>
                    ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="feedback" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Highest Rated Coaches</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {enhancedCoaches
                    .filter(coach => coach.performance.avgRating > 0)
                    .sort((a, b) => b.performance.avgRating - a.performance.avgRating)
                    .slice(0, 5)
                    .map((coach) => (
                      <div key={coach.coachId} className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">{coach.coachName}</p>
                          <p className="text-sm text-muted-foreground">
                            {coach.performance.feedbackCount} reviews
                          </p>
                        </div>
                        <div className="text-right">
                          <div className="flex items-center gap-1">
                            <Star className="h-4 w-4 text-yellow-500" />
                            <p className="font-bold">{coach.performance.avgRating.toFixed(1)}</p>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {coach.performance.completionRate.toFixed(0)}% completion
                          </p>
                        </div>
                      </div>
                    ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Coach Specializations</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {enhancedCoaches.map((coach) => (
                    <div key={coach.coachId} className="space-y-2">
                      <p className="font-medium">{coach.coachName}</p>
                      <div className="flex flex-wrap gap-1">
                        {coach.coachExpertiseAreas?.map((area, index) => (
                          <Badge key={index} variant="outline" className="text-xs">
                            {area}
                          </Badge>
                        ))}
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