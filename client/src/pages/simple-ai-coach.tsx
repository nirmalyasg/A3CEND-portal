import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Loader2, Brain, Users, Target, Calendar, AlertCircle, CheckCircle, Clock } from 'lucide-react';
import ModernDashboardLayout from '@/components/layout/modern-dashboard-layout';

interface CoacheeInsight {
  coacheeId: number;
  coacheeName: string;
  recentActivity: number;
  pendingActions: number;
  upcomingSession?: {
    scheduledAt: string;
    topic?: string;
  };
  urgentNudges: number;
  lastSessionDate?: string;
}

interface CoachingInsights {
  coachee: string;
  coach: string;
  preSessionSummary: {
    summary: string;
    keyPoints: string[];
    suggestedFocus: string[];
    actionItemsReview: string[];
  };
  contextualNudges: Array<{
    type: 'reminder' | 'motivation' | 'reflection' | 'action';
    title: string;
    content: string;
    priority: 'low' | 'medium' | 'high';
    dueInDays?: number;
  }>;
  progressAnalysis: {
    insights: string[];
    recommendations: string[];
    concerns: string[];
  };
  upcomingSession?: {
    scheduledAt: string;
    topic?: string;
  };
  generatedAt: string;
}

export default function SimpleAICoach() {
  const [selectedCoacheeId, setSelectedCoacheeId] = useState<number | null>(null);

  // Get coach dashboard data
  const { data: dashboardData, isLoading: dashboardLoading } = useQuery({
    queryKey: ['/api/simple-ai/coach-dashboard'],
    enabled: true,
  });

  // Get detailed insights for selected coachee
  const { data: insightsData, isLoading: insightsLoading, refetch: refetchInsights } = useQuery({
    queryKey: ['/api/simple-ai/coaching-insights', selectedCoacheeId],
    enabled: !!selectedCoacheeId,
  });

  const coacheeInsights: CoacheeInsight[] = dashboardData?.dashboard?.coacheeInsights || [];
  const insights: CoachingInsights | undefined = insightsData?.insights;

  const generateFreshSummary = async (coacheeId: number) => {
    try {
      const response = await fetch(`/api/simple-ai/generate-summary/${coacheeId}`, {
        method: 'POST',
        credentials: 'include',
      });
      
      if (response.ok) {
        refetchInsights();
      }
    } catch (error) {
      console.error('Error generating fresh summary:', error);
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'destructive';
      case 'medium': return 'default';
      case 'low': return 'secondary';
      default: return 'outline';
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'reminder': return <Clock className="h-4 w-4" />;
      case 'motivation': return <Target className="h-4 w-4" />;
      case 'reflection': return <Brain className="h-4 w-4" />;
      case 'action': return <CheckCircle className="h-4 w-4" />;
      default: return <AlertCircle className="h-4 w-4" />;
    }
  };

  if (dashboardLoading) {
    return (
      <ModernDashboardLayout userType="coach" activeSection="coaching" activeTab="ai-insights">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </ModernDashboardLayout>
    );
  }

  return (
    <ModernDashboardLayout userType="coach" activeSection="coaching" activeTab="ai-insights">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">AI Coaching Insights</h1>
            <p className="text-muted-foreground">
              Smart analysis of your coaching sessions and coachee progress
            </p>
          </div>
          <Badge variant="outline" className="flex items-center gap-2">
            <Brain className="h-4 w-4" />
            Powered by AI
          </Badge>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Coachees List */}
          <div className="lg:col-span-1 space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  Your Coachees ({coacheeInsights.length})
                </CardTitle>
                <CardDescription>
                  Select a coachee to view AI-generated insights
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                {coacheeInsights.map((coachee) => (
                  <Card 
                    key={coachee.coacheeId}
                    className={`cursor-pointer transition-colors ${
                      selectedCoacheeId === coachee.coacheeId 
                        ? 'ring-2 ring-primary bg-primary/5' 
                        : 'hover:bg-muted/50'
                    }`}
                    onClick={() => setSelectedCoacheeId(coachee.coacheeId)}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-medium">{coachee.coacheeName}</h4>
                        {coachee.urgentNudges > 0 && (
                          <Badge variant="destructive" size="sm">
                            {coachee.urgentNudges} urgent
                          </Badge>
                        )}
                      </div>
                      
                      <div className="text-sm text-muted-foreground space-y-1">
                        <div className="flex justify-between">
                          <span>Recent Notes:</span>
                          <span>{coachee.recentActivity}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Pending Actions:</span>
                          <span className={coachee.pendingActions > 0 ? 'text-orange-600' : ''}>
                            {coachee.pendingActions}
                          </span>
                        </div>
                        {coachee.upcomingSession && (
                          <div className="text-xs pt-2 border-t">
                            <div className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              <span>Next: {new Date(coachee.upcomingSession.scheduledAt).toLocaleDateString()}</span>
                            </div>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
                
                {coacheeInsights.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    <Users className="h-12 w-12 mx-auto mb-2 opacity-50" />
                    <p>No coachees assigned yet</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* AI Insights Panel */}
          <div className="lg:col-span-2 space-y-4">
            {selectedCoacheeId ? (
              insightsLoading ? (
                <Card>
                  <CardContent className="flex items-center justify-center h-64">
                    <div className="text-center">
                      <Loader2 className="h-8 w-8 animate-spin mx-auto mb-2" />
                      <p className="text-muted-foreground">Generating AI insights...</p>
                    </div>
                  </CardContent>
                </Card>
              ) : insights ? (
                <>
                  {/* Pre-Session Summary */}
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between">
                      <div>
                        <CardTitle>Pre-Session Summary</CardTitle>
                        <CardDescription>
                          For {insights.coachee} | {insights.upcomingSession ? 
                            `Next session: ${new Date(insights.upcomingSession.scheduledAt).toLocaleDateString()}` : 
                            'No upcoming session scheduled'
                          }
                        </CardDescription>
                      </div>
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => generateFreshSummary(selectedCoacheeId)}
                      >
                        Refresh Summary
                      </Button>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <p className="text-sm">{insights.preSessionSummary.summary}</p>
                      
                      {insights.preSessionSummary.keyPoints.length > 0 && (
                        <div>
                          <h5 className="font-medium mb-2">Key Points to Review:</h5>
                          <ul className="text-sm space-y-1">
                            {insights.preSessionSummary.keyPoints.map((point, idx) => (
                              <li key={idx} className="flex items-start gap-2">
                                <span className="text-primary">•</span>
                                <span>{point}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      
                      {insights.preSessionSummary.suggestedFocus.length > 0 && (
                        <div>
                          <h5 className="font-medium mb-2">Suggested Focus Areas:</h5>
                          <div className="flex flex-wrap gap-2">
                            {insights.preSessionSummary.suggestedFocus.map((focus, idx) => (
                              <Badge key={idx} variant="secondary">{focus}</Badge>
                            ))}
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* Contextual Nudges */}
                  <Card>
                    <CardHeader>
                      <CardTitle>Smart Nudges for Coachee</CardTitle>
                      <CardDescription>
                        Contextual reminders and motivations based on their progress
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {insights.contextualNudges.map((nudge, idx) => (
                        <div key={idx} className="border rounded-lg p-3">
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2">
                              {getTypeIcon(nudge.type)}
                              <span className="font-medium text-sm">{nudge.title}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Badge variant={getPriorityColor(nudge.priority)} size="sm">
                                {nudge.priority}
                              </Badge>
                              {nudge.dueInDays && (
                                <Badge variant="outline" size="sm">
                                  {nudge.dueInDays}d
                                </Badge>
                              )}
                            </div>
                          </div>
                          <p className="text-sm text-muted-foreground">{nudge.content}</p>
                        </div>
                      ))}
                      
                      {insights.contextualNudges.length === 0 && (
                        <div className="text-center py-4 text-muted-foreground">
                          <Target className="h-8 w-8 mx-auto mb-2 opacity-50" />
                          <p>No nudges needed at this time</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* Progress Analysis */}
                  <Card>
                    <CardHeader>
                      <CardTitle>Progress Analysis</CardTitle>
                      <CardDescription>
                        AI-powered insights on coaching effectiveness and patterns
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {insights.progressAnalysis.insights.length > 0 && (
                        <div>
                          <h5 className="font-medium mb-2 text-green-700">Insights:</h5>
                          <ul className="text-sm space-y-1">
                            {insights.progressAnalysis.insights.map((insight, idx) => (
                              <li key={idx} className="flex items-start gap-2">
                                <CheckCircle className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                                <span>{insight}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      
                      {insights.progressAnalysis.recommendations.length > 0 && (
                        <div>
                          <h5 className="font-medium mb-2 text-blue-700">Recommendations:</h5>
                          <ul className="text-sm space-y-1">
                            {insights.progressAnalysis.recommendations.map((rec, idx) => (
                              <li key={idx} className="flex items-start gap-2">
                                <Target className="h-4 w-4 text-blue-500 mt-0.5 flex-shrink-0" />
                                <span>{rec}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      
                      {insights.progressAnalysis.concerns.length > 0 && (
                        <div>
                          <h5 className="font-medium mb-2 text-orange-700">Areas to Address:</h5>
                          <ul className="text-sm space-y-1">
                            {insights.progressAnalysis.concerns.map((concern, idx) => (
                              <li key={idx} className="flex items-start gap-2">
                                <AlertCircle className="h-4 w-4 text-orange-500 mt-0.5 flex-shrink-0" />
                                <span>{concern}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  <div className="text-xs text-muted-foreground text-center">
                    Generated at {new Date(insights.generatedAt).toLocaleString()}
                  </div>
                </>
              ) : (
                <Card>
                  <CardContent className="text-center py-8">
                    <AlertCircle className="h-12 w-12 mx-auto mb-2 text-muted-foreground" />
                    <p className="text-muted-foreground">No insights available for this coachee</p>
                  </CardContent>
                </Card>
              )
            ) : (
              <Card>
                <CardContent className="text-center py-12">
                  <Brain className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                  <h3 className="text-lg font-medium mb-2">Select a Coachee</h3>
                  <p className="text-muted-foreground">
                    Choose a coachee from the list to view AI-generated insights, <br />
                    pre-session summaries, and smart recommendations.
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </ModernDashboardLayout>
  );
}