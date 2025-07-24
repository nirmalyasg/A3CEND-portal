import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  Calendar, 
  Clock, 
  CheckCircle, 
  Users, 
  Activity,
  TrendingUp,
  AlertTriangle,
  Video
} from 'lucide-react';
import { format, startOfWeek, endOfWeek, eachDayOfInterval, isWithinInterval } from 'date-fns';

interface SessionReportsProps {
  dateRange: {
    start: string;
    end: string;
  };
}

export default function SessionReports({ dateRange }: SessionReportsProps) {
  // Fetch sessions data for coaching companies
  const { data: sessionsResponse, isLoading: sessionsLoading } = useQuery({
    queryKey: ['/api/coaching-companies/sessions', dateRange],
  });

  const { data: engagementsResponse } = useQuery({
    queryKey: ['/api/engagement/engagements'],
  });

  const { data: notesResponse } = useQuery({
    queryKey: ['/api/coaching-companies/session-notes', dateRange],
  });

  const sessions = sessionsResponse?.data || [];
  const engagements = engagementsResponse?.data || [];
  const notes = notesResponse?.data || [];

  // Calculate session analytics
  const analytics = useMemo(() => {
    if (!sessions.length) return null;

    const total = sessions.length;
    const completed = sessions.filter(s => s.status === 'completed').length;
    const scheduled = sessions.filter(s => s.status === 'scheduled' || s.status === 'confirmed').length;
    const cancelled = sessions.filter(s => s.status === 'cancelled').length;
    const noShow = sessions.filter(s => s.status === 'no_show').length;

    // Calculate time analytics
    const totalDuration = sessions.reduce((sum, s) => sum + (s.duration || 0), 0);
    const avgDuration = total > 0 ? totalDuration / total : 0;

    // Calculate completion rates
    const completionRate = total > 0 ? (completed / total) * 100 : 0;
    const showRate = total > 0 ? ((completed + scheduled) / total) * 100 : 0;

    // Session type distribution
    const sessionTypes = sessions.reduce((acc, session) => {
      const type = session.sessionType || 'individual';
      acc[type] = (acc[type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    // Weekly distribution
    const startDate = new Date(dateRange.start);
    const endDate = new Date(dateRange.end);
    const weeklyData = [];
    
    let currentWeekStart = startOfWeek(startDate);
    while (currentWeekStart <= endDate) {
      const weekEnd = endOfWeek(currentWeekStart);
      const weekSessions = sessions.filter(session => {
        const sessionDate = new Date(session.scheduledAt);
        return isWithinInterval(sessionDate, { start: currentWeekStart, end: weekEnd });
      });
      
      weeklyData.push({
        week: format(currentWeekStart, 'MMM dd'),
        sessions: weekSessions.length,
        completed: weekSessions.filter(s => s.status === 'completed').length
      });
      
      currentWeekStart = new Date(currentWeekStart.getTime() + 7 * 24 * 60 * 60 * 1000);
    }

    return {
      total,
      completed,
      scheduled,
      cancelled,
      noShow,
      totalDuration,
      avgDuration,
      completionRate,
      showRate,
      sessionTypes,
      weeklyData
    };
  }, [sessions, dateRange]);

  // Enhanced session data with engagement info
  const enhancedSessions = useMemo(() => {
    return sessions.map(session => {
      const engagement = engagements.find(e => e.id === session.engagementId);
      const sessionNotes = notes.filter(n => n.sessionId === session.id);
      
      return {
        ...session,
        engagement,
        notesCount: sessionNotes.length,
        actionItems: sessionNotes.filter(n => n.noteType === 'action_item').length
      };
    });
  }, [sessions, engagements, notes]);

  if (sessionsLoading) {
    return (
      <div className="flex items-center justify-center h-48">
        <div className="text-muted-foreground">Loading session reports...</div>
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
                  <p className="text-sm text-muted-foreground">Total Sessions</p>
                  <p className="text-2xl font-bold">{analytics.total}</p>
                </div>
                <Calendar className="h-8 w-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Completed</p>
                  <p className="text-2xl font-bold text-green-600">{analytics.completed}</p>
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
                  <p className="text-sm text-muted-foreground">Avg Duration</p>
                  <p className="text-2xl font-bold">{analytics.avgDuration.toFixed(0)}min</p>
                </div>
                <Clock className="h-8 w-8 text-orange-500" />
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="schedule">Schedule Analysis</TabsTrigger>
          <TabsTrigger value="attendance">Attendance</TabsTrigger>
          <TabsTrigger value="performance">Performance</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          {analytics && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Session Status Distribution</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Completed</span>
                      <Badge variant="default">{analytics.completed}</Badge>
                    </div>
                    <Progress value={(analytics.completed / analytics.total) * 100} className="h-2" />
                  </div>
                  
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Scheduled</span>
                      <Badge variant="secondary">{analytics.scheduled}</Badge>
                    </div>
                    <Progress value={(analytics.scheduled / analytics.total) * 100} className="h-2" />
                  </div>
                  
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Cancelled</span>
                      <Badge variant="destructive">{analytics.cancelled}</Badge>
                    </div>
                    <Progress value={(analytics.cancelled / analytics.total) * 100} className="h-2" />
                  </div>
                  
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm">No Show</span>
                      <Badge variant="outline">{analytics.noShow}</Badge>
                    </div>
                    <Progress value={(analytics.noShow / analytics.total) * 100} className="h-2" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Session Types</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {Object.entries(analytics.sessionTypes).map(([type, count]) => (
                    <div key={type} className="flex items-center justify-between">
                      <span className="text-sm capitalize">{type.replace('_', ' ')}</span>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">{count}</Badge>
                        <span className="text-xs text-muted-foreground">
                          ({((count / analytics.total) * 100).toFixed(1)}%)
                        </span>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          )}
        </TabsContent>

        <TabsContent value="schedule" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Weekly Session Distribution</CardTitle>
              <CardDescription>Sessions scheduled and completed by week</CardDescription>
            </CardHeader>
            <CardContent>
              {analytics && (
                <div className="space-y-4">
                  {analytics.weeklyData.map((week, index) => (
                    <div key={index} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">{week.week}</span>
                        <span className="text-sm text-muted-foreground">
                          {week.completed}/{week.sessions} completed
                        </span>
                      </div>
                      <div className="space-y-1">
                        <Progress value={week.sessions > 0 ? (week.sessions / 10) * 100 : 0} className="h-2" />
                        <div className="flex justify-between text-xs text-muted-foreground">
                          <span>{week.sessions} sessions</span>
                          <span>{week.sessions > 0 ? ((week.completed / week.sessions) * 100).toFixed(0) : 0}% completion</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="attendance" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Session Details</CardTitle>
              <CardDescription>Detailed view of all sessions with attendance and notes</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {enhancedSessions.map((session) => (
                  <Card key={session.id} className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="space-y-2">
                        <div className="flex items-center gap-3">
                          <h3 className="font-semibold">{session.topic || 'General Session'}</h3>
                          <Badge variant={
                            session.status === 'completed' ? 'default' :
                            session.status === 'scheduled' || session.status === 'confirmed' ? 'secondary' :
                            session.status === 'cancelled' ? 'destructive' : 'outline'
                          }>
                            {session.status}
                          </Badge>
                        </div>
                        
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <div className="flex items-center gap-1">
                            <Calendar className="h-4 w-4" />
                            {format(new Date(session.scheduledAt), 'MMM dd, yyyy HH:mm')}
                          </div>
                          <div className="flex items-center gap-1">
                            <Clock className="h-4 w-4" />
                            {session.duration} min
                          </div>
                          <div className="flex items-center gap-1">
                            <Video className="h-4 w-4" />
                            {session.meetingType || 'jitsi'}
                          </div>
                        </div>

                        {session.engagement && (
                          <p className="text-sm text-muted-foreground">
                            Engagement: {session.engagement.title}
                          </p>
                        )}
                      </div>
                      
                      <div className="text-right space-y-2">
                        <div className="flex items-center gap-2">
                          {session.notesCount > 0 && (
                            <Badge variant="outline" className="text-xs">
                              {session.notesCount} notes
                            </Badge>
                          )}
                          {session.actionItems > 0 && (
                            <Badge variant="default" className="text-xs">
                              {session.actionItems} actions
                            </Badge>
                          )}
                        </div>
                        
                        {session.status === 'completed' && (
                          <div className="flex items-center gap-1 text-green-600">
                            <CheckCircle className="h-4 w-4" />
                            <span className="text-xs">Completed</span>
                          </div>
                        )}
                        
                        {session.status === 'no_show' && (
                          <div className="flex items-center gap-1 text-red-600">
                            <AlertTriangle className="h-4 w-4" />
                            <span className="text-xs">No Show</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="performance" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Sessions by Engagement</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {engagements.map((engagement) => {
                    const engagementSessions = enhancedSessions.filter(s => s.engagementId === engagement.id);
                    const completed = engagementSessions.filter(s => s.status === 'completed').length;
                    const total = engagementSessions.length;
                    
                    if (total === 0) return null;
                    
                    return (
                      <div key={engagement.id} className="space-y-2">
                        <div className="flex items-center justify-between">
                          <h3 className="font-medium">{engagement.title}</h3>
                          <span className="text-sm text-muted-foreground">
                            {completed}/{total}
                          </span>
                        </div>
                        <Progress value={total > 0 ? (completed / total) * 100 : 0} className="h-2" />
                        <div className="text-xs text-muted-foreground">
                          {total > 0 ? ((completed / total) * 100).toFixed(1) : 0}% completion rate
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Session Productivity</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Total Duration</p>
                      <p className="text-xl font-bold">{analytics?.totalDuration || 0} min</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Avg Duration</p>
                      <p className="text-xl font-bold">{analytics?.avgDuration.toFixed(0) || 0} min</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Show Rate</p>
                      <p className="text-xl font-bold text-green-600">{analytics?.showRate.toFixed(1) || 0}%</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Notes Created</p>
                      <p className="text-xl font-bold">{notes.length}</p>
                    </div>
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