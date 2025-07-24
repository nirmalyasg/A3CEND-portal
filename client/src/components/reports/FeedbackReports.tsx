import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  Star, 
  ThumbsUp, 
  MessageCircle, 
  TrendingUp, 
  User,
  Calendar,
  Award
} from 'lucide-react';
import { format } from 'date-fns';

interface FeedbackReportsProps {
  dateRange: {
    start: string;
    end: string;
  };
}

export default function FeedbackReports({ dateRange }: FeedbackReportsProps) {
  // Fetch feedback data
  const { data: feedbackResponse, isLoading: feedbackLoading } = useQuery({
    queryKey: ['/api/session-feedback', dateRange],
  });

  const { data: sessionsResponse } = useQuery({
    queryKey: ['/api/coach/sessions'],
  });

  const { data: coachesResponse } = useQuery({
    queryKey: ['/api/coaching-companies/1/coaches'],
  });

  const feedback = feedbackResponse?.data || [];
  const sessions = sessionsResponse?.data || [];
  const coaches = coachesResponse?.data || [];

  // Calculate feedback analytics
  const analytics = useMemo(() => {
    if (!feedback.length) return null;

    const total = feedback.length;
    const avgOverallRating = feedback.reduce((sum, f) => sum + f.overallRating, 0) / total;
    const avgClarityRating = feedback.filter(f => f.clarityRating).reduce((sum, f) => sum + f.clarityRating, 0) / feedback.filter(f => f.clarityRating).length || 0;
    const avgHelpfulnessRating = feedback.filter(f => f.helpfulnessRating).reduce((sum, f) => sum + f.helpfulnessRating, 0) / feedback.filter(f => f.helpfulnessRating).length || 0;
    const avgPunctualityRating = feedback.filter(f => f.punctualityRating).reduce((sum, f) => sum + f.punctualityRating, 0) / feedback.filter(f => f.punctualityRating).length || 0;

    // Rating distribution
    const ratingDistribution = feedback.reduce((acc, f) => {
      acc[f.overallRating] = (acc[f.overallRating] || 0) + 1;
      return acc;
    }, {} as Record<number, number>);

    // Satisfaction levels
    const excellent = feedback.filter(f => f.overallRating >= 5).length;
    const good = feedback.filter(f => f.overallRating >= 4 && f.overallRating < 5).length;
    const average = feedback.filter(f => f.overallRating >= 3 && f.overallRating < 4).length;
    const poor = feedback.filter(f => f.overallRating < 3).length;

    const satisfactionRate = ((excellent + good) / total) * 100;

    // Comments analysis
    const withComments = feedback.filter(f => f.comment && f.comment.trim() !== '').length;
    const commentRate = (withComments / total) * 100;

    return {
      total,
      avgOverallRating,
      avgClarityRating,
      avgHelpfulnessRating,
      avgPunctualityRating,
      ratingDistribution,
      satisfactionLevels: {
        excellent,
        good,
        average,
        poor
      },
      satisfactionRate,
      withComments,
      commentRate
    };
  }, [feedback]);

  // Enhanced feedback data with session and coach info
  const enhancedFeedback = useMemo(() => {
    return feedback.map(fb => {
      const session = sessions.find(s => s.id === fb.sessionId);
      const coach = coaches.find(c => c.coachId === session?.coachId);
      
      return {
        ...fb,
        session,
        coach
      };
    });
  }, [feedback, sessions, coaches]);

  // Coach feedback summary
  const coachFeedbackSummary = useMemo(() => {
    const summary = coaches.map(coach => {
      const coachSessions = sessions.filter(s => s.coachId === coach.coachId);
      const coachFeedback = feedback.filter(f => 
        coachSessions.some(s => s.id === f.sessionId)
      );
      
      const avgRating = coachFeedback.length > 0 
        ? coachFeedback.reduce((sum, f) => sum + f.overallRating, 0) / coachFeedback.length 
        : 0;
      
      const avgClarity = coachFeedback.filter(f => f.clarityRating).length > 0
        ? coachFeedback.filter(f => f.clarityRating).reduce((sum, f) => sum + f.clarityRating, 0) / coachFeedback.filter(f => f.clarityRating).length
        : 0;
      
      const avgHelpfulness = coachFeedback.filter(f => f.helpfulnessRating).length > 0
        ? coachFeedback.filter(f => f.helpfulnessRating).reduce((sum, f) => sum + f.helpfulnessRating, 0) / coachFeedback.filter(f => f.helpfulnessRating).length
        : 0;
      
      const avgPunctuality = coachFeedback.filter(f => f.punctualityRating).length > 0
        ? coachFeedback.filter(f => f.punctualityRating).reduce((sum, f) => sum + f.punctualityRating, 0) / coachFeedback.filter(f => f.punctualityRating).length
        : 0;

      return {
        coach,
        feedbackCount: coachFeedback.length,
        avgRating,
        avgClarity,
        avgHelpfulness,
        avgPunctuality,
        sessionCount: coachSessions.length
      };
    }).filter(summary => summary.feedbackCount > 0);

    return summary;
  }, [coaches, sessions, feedback]);

  if (feedbackLoading) {
    return (
      <div className="flex items-center justify-center h-48">
        <div className="text-muted-foreground">Loading feedback reports...</div>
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
                  <p className="text-sm text-muted-foreground">Total Feedback</p>
                  <p className="text-2xl font-bold">{analytics.total}</p>
                </div>
                <MessageCircle className="h-8 w-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Avg Rating</p>
                  <p className="text-2xl font-bold">{analytics.avgOverallRating.toFixed(1)}/5</p>
                </div>
                <Star className="h-8 w-8 text-yellow-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Satisfaction Rate</p>
                  <p className="text-2xl font-bold text-green-600">{analytics.satisfactionRate.toFixed(1)}%</p>
                </div>
                <ThumbsUp className="h-8 w-8 text-green-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Comment Rate</p>
                  <p className="text-2xl font-bold">{analytics.commentRate.toFixed(1)}%</p>
                </div>
                <MessageCircle className="h-8 w-8 text-purple-500" />
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="ratings">Rating Analysis</TabsTrigger>
          <TabsTrigger value="coaches">Coach Performance</TabsTrigger>
          <TabsTrigger value="comments">Feedback Comments</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          {analytics && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Satisfaction Levels</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Excellent (5 stars)</span>
                      <Badge variant="default">{analytics.satisfactionLevels.excellent}</Badge>
                    </div>
                    <Progress value={(analytics.satisfactionLevels.excellent / analytics.total) * 100} className="h-2" />
                  </div>
                  
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Good (4 stars)</span>
                      <Badge variant="secondary">{analytics.satisfactionLevels.good}</Badge>
                    </div>
                    <Progress value={(analytics.satisfactionLevels.good / analytics.total) * 100} className="h-2" />
                  </div>
                  
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Average (3 stars)</span>
                      <Badge variant="outline">{analytics.satisfactionLevels.average}</Badge>
                    </div>
                    <Progress value={(analytics.satisfactionLevels.average / analytics.total) * 100} className="h-2" />
                  </div>
                  
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Poor (1-2 stars)</span>
                      <Badge variant="destructive">{analytics.satisfactionLevels.poor}</Badge>
                    </div>
                    <Progress value={(analytics.satisfactionLevels.poor / analytics.total) * 100} className="h-2" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Rating Breakdown</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Overall</p>
                      <p className="text-xl font-bold">{analytics.avgOverallRating.toFixed(1)}/5</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Clarity</p>
                      <p className="text-xl font-bold">{analytics.avgClarityRating.toFixed(1)}/5</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Helpfulness</p>
                      <p className="text-xl font-bold">{analytics.avgHelpfulnessRating.toFixed(1)}/5</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Punctuality</p>
                      <p className="text-xl font-bold">{analytics.avgPunctualityRating.toFixed(1)}/5</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </TabsContent>

        <TabsContent value="ratings" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Rating Distribution</CardTitle>
              <CardDescription>Distribution of overall ratings across all feedback</CardDescription>
            </CardHeader>
            <CardContent>
              {analytics && (
                <div className="space-y-4">
                  {[5, 4, 3, 2, 1].map(rating => {
                    const count = analytics.ratingDistribution[rating] || 0;
                    const percentage = (count / analytics.total) * 100;
                    
                    return (
                      <div key={rating} className="space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium">{rating} stars</span>
                            <div className="flex">
                              {Array.from({ length: rating }).map((_, i) => (
                                <Star key={i} className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                              ))}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant="outline">{count}</Badge>
                            <span className="text-sm text-muted-foreground">
                              ({percentage.toFixed(1)}%)
                            </span>
                          </div>
                        </div>
                        <Progress value={percentage} className="h-2" />
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="coaches" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Coach Performance</CardTitle>
              <CardDescription>Feedback performance metrics for each coach</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {coachFeedbackSummary
                  .sort((a, b) => b.avgRating - a.avgRating)
                  .map((summary) => (
                    <Card key={summary.coach.coachId} className="p-4">
                      <div className="flex items-start justify-between">
                        <div className="space-y-2">
                          <div className="flex items-center gap-3">
                            <h3 className="font-semibold">{summary.coach.coachName}</h3>
                            <div className="flex items-center gap-1">
                              <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                              <span className="font-bold">{summary.avgRating.toFixed(1)}</span>
                            </div>
                            {summary.avgRating >= 4.5 && (
                              <Badge variant="default" className="bg-green-600">
                                Top Rated
                              </Badge>
                            )}
                          </div>
                          
                          <div className="grid grid-cols-3 gap-4 text-sm">
                            <div>
                              <p className="text-muted-foreground">Clarity</p>
                              <p className="font-medium">{summary.avgClarity.toFixed(1)}/5</p>
                            </div>
                            <div>
                              <p className="text-muted-foreground">Helpfulness</p>
                              <p className="font-medium">{summary.avgHelpfulness.toFixed(1)}/5</p>
                            </div>
                            <div>
                              <p className="text-muted-foreground">Punctuality</p>
                              <p className="font-medium">{summary.avgPunctuality.toFixed(1)}/5</p>
                            </div>
                          </div>
                        </div>
                        
                        <div className="text-right space-y-2">
                          <div className="text-lg font-bold">{summary.feedbackCount}</div>
                          <div className="text-sm text-muted-foreground">
                            {summary.sessionCount} sessions
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {((summary.feedbackCount / summary.sessionCount) * 100).toFixed(0)}% feedback rate
                          </div>
                        </div>
                      </div>
                    </Card>
                  ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="comments" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Recent Feedback Comments</CardTitle>
              <CardDescription>Latest feedback comments from coaching sessions</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {enhancedFeedback
                  .filter(fb => fb.comment && fb.comment.trim() !== '')
                  .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                  .slice(0, 10)
                  .map((fb) => (
                    <Card key={fb.id} className="p-4">
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="flex items-center gap-1">
                              <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                              <span className="font-bold">{fb.overallRating}/5</span>
                            </div>
                            {fb.coach && (
                              <Badge variant="outline">{fb.coach.coachName}</Badge>
                            )}
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {format(new Date(fb.createdAt), 'MMM dd, yyyy')}
                          </div>
                        </div>
                        
                        <p className="text-sm italic">"{fb.comment}"</p>
                        
                        {fb.session && (
                          <div className="text-xs text-muted-foreground">
                            Session: {fb.session.topic || 'General Session'} • {format(new Date(fb.session.scheduledAt), 'MMM dd, yyyy')}
                          </div>
                        )}
                      </div>
                    </Card>
                  ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}