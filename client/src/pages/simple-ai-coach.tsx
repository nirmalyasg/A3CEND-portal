import React, { useState, useEffect } from 'react';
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
  assessmentInsights: {
    totalAssessments: number;
    recentAssessments: Array<{
      title: string;
      type: string;
      completedAt: string;
      overallScore?: number;
      keyStrengths: string[];
      developmentAreas: string[];
    }>;
    consolidatedStrengths: string[];
    consolidatedDevelopmentAreas: string[];
  };
  focusAreaInsights: {
    totalFocusAreas: number;
    activeFocusAreas: Array<{
      title: string;
      priority: string;
      status: string;
      description?: string;
    }>;
    highPriorityAreas: Array<{
      title: string;
      priority: string;
      status: string;
      description?: string;
    }>;
    focusAreasList: Array<{
      title: string;
      priority: string;
      status: string;
      description?: string;
    }>;
  };
  upcomingSession?: {
    scheduledAt: string;
    topic?: string;
  };
  generatedAt: string;
}

interface LearnerInsights {
  learner: string;
  personalSummary: {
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
  dataStats: {
    sessionNotes: number;
    assessmentResults: number;
    developmentPlans: number;
    enrolledCourses: number;
  };
  generatedAt: string;
}

export default function SimpleAICoach() {
  const { data: user } = useQuery({ queryKey: ['/api/user'] });
  const [selectedCoacheeId, setSelectedCoacheeId] = useState<number | null>(null);
  
  // Check URL parameters for pre-selected coachee
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const coacheeParam = urlParams.get('coachee');
    if (coacheeParam) {
      setSelectedCoacheeId(parseInt(coacheeParam));
    }
  }, []);

  // Check if user is a coach or learner
  const isCoach = user?.userType === 'coach';
  const isLearner = user?.userType === 'learner' || (!user?.userType && user?.id);

  // Get coach dashboard data (coaches only)
  const { data: dashboardData, isLoading: dashboardLoading } = useQuery({
    queryKey: ['/api/simple-ai/coach-dashboard'],
    enabled: !!user?.id && isCoach,
  });

  // Get detailed insights for selected coachee (coaches) or own insights (learners)
  const targetUserId = isCoach ? selectedCoacheeId : user?.id;
  const insightsQueryKey = isCoach ? ['/api/simple-ai/coaching-insights', `coacheeId=${targetUserId}`] : ['/api/simple-ai/learner-insights'];
  const insightsEndpoint = isCoach ? `/api/simple-ai/coaching-insights?coacheeId=${targetUserId}` : '/api/simple-ai/learner-insights';
  
  const { data: insightsData, isLoading: insightsLoading, refetch: refetchInsights } = useQuery({
    queryKey: insightsQueryKey,
    queryFn: () => fetch(insightsEndpoint, { credentials: 'include' }).then(res => res.json()),
    enabled: isCoach ? !!targetUserId : !!user?.id,
  });

  const coacheeInsights: CoacheeInsight[] = dashboardData?.dashboard?.coacheeInsights || [];
  const insights: CoachingInsights | LearnerInsights | undefined = insightsData?.insights;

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

  // Handle loading state for both user types
  if ((isCoach && dashboardLoading) || !user) {
    return (
      <ModernDashboardLayout activeSection="coaching" activeTab="ai-insights">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </ModernDashboardLayout>
    );
  }

  // For learners, automatically set their own ID as target
  if (isLearner && !targetUserId) {
    // Just show loading until user ID is available
    return (
      <ModernDashboardLayout activeSection="coaching" activeTab="ai-insights">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </ModernDashboardLayout>
    );
  }

  return (
    <ModernDashboardLayout activeSection="coaching" activeTab="ai-insights">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">
              {isCoach ? 'AI Coaching Insights' : 'My AI Insights'}
            </h1>
            <p className="text-muted-foreground">
              {isCoach 
                ? 'Smart analysis of your coaching sessions and coachee progress'
                : 'Personalized AI insights about your development journey'
              }
            </p>
          </div>
          <Badge variant="outline" className="flex items-center gap-2">
            <Brain className="h-4 w-4" />
            Powered by AI
          </Badge>
        </div>

        {isCoach ? (
          // Coach view: Show coachee list and selected insights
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
                  {/* Summary Card - handles both coach and learner */}
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between">
                      <div>
                        <CardTitle>
                          {isCoach ? 'Pre-Session Summary' : 'My AI Insights'}
                        </CardTitle>
                        <CardDescription>
                          {isCoach ? (
                            `For ${(insights as CoachingInsights).coachee} | ${insights.upcomingSession ? 
                              `Next session: ${new Date(insights.upcomingSession.scheduledAt).toLocaleDateString()}` : 
                              'No upcoming session scheduled'
                            }`
                          ) : (
                            `Personalized insights for your development journey${insights.upcomingSession ? 
                              ` | Next session: ${new Date(insights.upcomingSession.scheduledAt).toLocaleDateString()}` : 
                              ''
                            }`
                          )}
                        </CardDescription>
                      </div>
                      {isCoach && (
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => generateFreshSummary(selectedCoacheeId!)}
                        >
                          Refresh Summary
                        </Button>
                      )}
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <p className="text-sm">
                        {isCoach ? 
                          (insights as CoachingInsights).preSessionSummary.summary : 
                          (insights as LearnerInsights).personalSummary.summary
                        }
                      </p>
                      
                      {(() => {
                        const summaryData = isCoach ? 
                          (insights as CoachingInsights).preSessionSummary : 
                          (insights as LearnerInsights).personalSummary;
                        
                        return (
                          <>
                            {summaryData.keyPoints.length > 0 && (
                              <div>
                                <h5 className="font-medium mb-2">
                                  {isCoach ? 'Key Points to Review:' : 'Key Achievements:'}
                                </h5>
                                <ul className="text-sm space-y-1">
                                  {summaryData.keyPoints.map((point, idx) => (
                                    <li key={idx} className="flex items-start gap-2">
                                      <span className="text-primary">•</span>
                                      <span>{point}</span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}
                            
                            {summaryData.suggestedFocus.length > 0 && (
                              <div>
                                <h5 className="font-medium mb-2">
                                  {isCoach ? 'Suggested Focus Areas:' : 'Recommended Focus Areas:'}
                                </h5>
                                <div className="flex flex-wrap gap-2">
                                  {summaryData.suggestedFocus.map((focus, idx) => (
                                    <Badge key={idx} variant="secondary">{focus}</Badge>
                                  ))}
                                </div>
                              </div>
                            )}
                          </>
                        );
                      })()}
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

                  {/* Assessment Insights */}
                  {insights.assessmentInsights && insights.assessmentInsights.totalAssessments > 0 && (
                    <Card>
                      <CardHeader>
                        <CardTitle>Assessment Insights</CardTitle>
                        <CardDescription>
                          Analysis from {insights.assessmentInsights.totalAssessments} assessment{insights.assessmentInsights.totalAssessments > 1 ? 's' : ''}
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        {insights.assessmentInsights.consolidatedStrengths.length > 0 && (
                          <div>
                            <h5 className="font-medium mb-2 text-green-700">Key Strengths:</h5>
                            <div className="flex flex-wrap gap-2">
                              {insights.assessmentInsights.consolidatedStrengths.map((strength, idx) => (
                                <Badge key={idx} variant="secondary" className="bg-green-50 text-green-700 border-green-200">
                                  {strength}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        )}
                        
                        {insights.assessmentInsights.consolidatedDevelopmentAreas.length > 0 && (
                          <div>
                            <h5 className="font-medium mb-2 text-blue-700">Development Areas:</h5>
                            <div className="flex flex-wrap gap-2">
                              {insights.assessmentInsights.consolidatedDevelopmentAreas.map((area, idx) => (
                                <Badge key={idx} variant="outline" className="border-blue-200 text-blue-700">
                                  {area}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        )}

                        {insights.assessmentInsights.recentAssessments.length > 0 && (
                          <div>
                            <h5 className="font-medium mb-2">Recent Assessments:</h5>
                            <div className="space-y-2">
                              {insights.assessmentInsights.recentAssessments.map((assessment, idx) => (
                                <div key={idx} className="p-3 border rounded-lg bg-gray-50">
                                  <div className="flex justify-between items-center mb-1">
                                    <span className="font-medium text-sm">{assessment.title}</span>
                                    {assessment.overallScore && (
                                      <Badge variant="outline">{assessment.overallScore}%</Badge>
                                    )}
                                  </div>
                                  <p className="text-xs text-muted-foreground">
                                    {new Date(assessment.completedAt).toLocaleDateString()}
                                  </p>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  )}

                  {/* Focus Area Insights */}
                  {insights.focusAreaInsights && insights.focusAreaInsights.totalFocusAreas > 0 && (
                    <Card>
                      <CardHeader>
                        <CardTitle>Focus Area Insights</CardTitle>
                        <CardDescription>
                          {insights.focusAreaInsights.totalFocusAreas} development focus area{insights.focusAreaInsights.totalFocusAreas > 1 ? 's' : ''} identified
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        {insights.focusAreaInsights.highPriorityAreas.length > 0 && (
                          <div>
                            <h5 className="font-medium mb-2 text-red-700">High Priority Areas:</h5>
                            <div className="space-y-2">
                              {insights.focusAreaInsights.highPriorityAreas.map((area, idx) => (
                                <div key={idx} className="p-3 border rounded-lg bg-red-50 border-red-200">
                                  <div className="flex justify-between items-center mb-1">
                                    <span className="font-medium text-sm">{area.title}</span>
                                    <Badge variant="destructive" size="sm">High Priority</Badge>
                                  </div>
                                  {area.description && (
                                    <p className="text-xs text-muted-foreground">{area.description}</p>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {insights.focusAreaInsights.activeFocusAreas.length > 0 && (
                          <div>
                            <h5 className="font-medium mb-2">Active Focus Areas:</h5>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                              {insights.focusAreaInsights.activeFocusAreas.map((area, idx) => (
                                <div key={idx} className="p-2 border rounded bg-blue-50 border-blue-200">
                                  <div className="flex justify-between items-center">
                                    <span className="text-sm font-medium">{area.title}</span>
                                    <Badge variant="outline" size="sm" className="capitalize">
                                      {area.priority}
                                    </Badge>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  )}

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
        ) : (
          // Learner view: Show their own insights directly
          <div className="space-y-4">
            {insightsLoading ? (
              <Card>
                <CardContent className="flex items-center justify-center h-64">
                  <div className="text-center">
                    <Loader2 className="h-8 w-8 animate-spin mx-auto mb-2" />
                    <p className="text-muted-foreground">Loading your AI insights...</p>
                  </div>
                </CardContent>
              </Card>
            ) : insights ? (
              <>
                {/* Summary Card - reuse the same component */}
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between">
                    <div>
                      <CardTitle>My AI Insights</CardTitle>
                      <CardDescription>
                        Personalized insights for your development journey{insights.upcomingSession ? 
                          ` | Next session: ${new Date(insights.upcomingSession.scheduledAt).toLocaleDateString()}` : 
                          ''
                        }
                      </CardDescription>
                    </div>
                    <Button 
                      size="sm" 
                      variant="outline"
                      onClick={() => refetchInsights()}
                    >
                      Refresh
                    </Button>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <p className="text-sm">
                      {(insights as LearnerInsights).personalSummary.summary}
                    </p>
                    
                    {(insights as LearnerInsights).personalSummary.keyPoints.length > 0 && (
                      <div>
                        <h5 className="font-medium mb-2">Key Achievements:</h5>
                        <ul className="text-sm space-y-1">
                          {(insights as LearnerInsights).personalSummary.keyPoints.map((point, idx) => (
                            <li key={idx} className="flex items-start gap-2">
                              <span className="text-primary">•</span>
                              <span>{point}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    
                    {(insights as LearnerInsights).personalSummary.suggestedFocus.length > 0 && (
                      <div>
                        <h5 className="font-medium mb-2">Recommended Focus Areas:</h5>
                        <div className="flex flex-wrap gap-2">
                          {(insights as LearnerInsights).personalSummary.suggestedFocus.map((focus, idx) => (
                            <Badge key={idx} variant="secondary">{focus}</Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Personal Nudges */}
                <Card>
                  <CardHeader>
                    <CardTitle>Your Smart Nudges</CardTitle>
                    <CardDescription>
                      Personalized reminders and motivations for your development journey
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {insights.contextualNudges.map((nudge, idx) => (
                      <div key={idx} className="border rounded-lg p-3 hover:border-gray-300 cursor-pointer transition-colors"
                           onClick={() => {
                             alert(`${nudge.title}\n\n${nudge.content}\n\nType: ${nudge.type}\nPriority: ${nudge.priority}${nudge.dueInDays ? `\nDue in: ${nudge.dueInDays} days` : ''}`);
                           }}>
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
                        <div className="mt-2 text-xs text-gray-400">
                          Click to view details
                        </div>
                      </div>
                    ))}
                    
                    {insights.contextualNudges.length === 0 && (
                      <div className="text-center py-4 text-muted-foreground">
                        <Target className="h-8 w-8 mx-auto mb-2 opacity-50" />
                        <p>You're all caught up! No urgent items at this time.</p>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Personal Progress */}
                <Card>
                  <CardHeader>
                    <CardTitle>Your Progress Insights</CardTitle>
                    <CardDescription>
                      AI analysis of your development journey and growth patterns
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {insights.progressAnalysis.insights.length > 0 && (
                      <div>
                        <h5 className="font-medium mb-2 text-green-700">Your Strengths:</h5>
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
                        <h5 className="font-medium mb-2 text-blue-700">Next Steps:</h5>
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
                        <h5 className="font-medium mb-2 text-orange-700">Areas to Focus:</h5>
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
                  <Brain className="h-12 w-12 mx-auto mb-2 text-muted-foreground" />
                  <p className="text-muted-foreground">No insights available yet. Complete some coaching sessions to get started!</p>
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </div>
    </ModernDashboardLayout>
  );
}