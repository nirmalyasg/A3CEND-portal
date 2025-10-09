import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Activity, 
  Target, 
  Calendar, 
  Clock, 
  TrendingUp, 
  BookOpen, 
  Users, 
  Video, 
  CheckCircle,
  Loader2,
  ArrowRight,
  Brain,
  Zap,
  BarChart3,
  Award,
  AlertCircle,
  Star,
  ChevronRight,
  PieChart,
  Lightbulb
} from "lucide-react";
import { format } from "date-fns";

// Enhanced interfaces for unified progress API
interface ActivityGoalMapping {
  mappingId: number;
  goalId: number;
  goalTitle: string;
  goalProgress: number;
  goalStatus: string;
  planId: number;
  planTitle: string;
  relevanceScore: number;
  progressContribution: number;
  confidenceScore: number;
  aiInsights: string;
  suggestedMilestone: string;
  mappingSource: string;
}

interface ActivityWithProgress {
  id: number;
  activityType: string;
  description: string;
  metadata?: any;
  timestamp: string;
  isAIProcessed: boolean;
  aiInsights?: string;
  goalMappings: ActivityGoalMapping[];
}

interface ProgressAnalytics {
  totalActivities: number;
  aiProcessedActivities: number;
  totalGoalMappings: number;
  planStats: {
    total: number;
    draft: number;
    in_progress: number;
    completed: number;
    averageProgress: number;
  };
  goalStats: {
    total: number;
    not_started: number;
    in_progress: number;
    completed: number;
    averageProgress: number;
  };
  lastUpdated: string;
}

interface ProgressInsights {
  recentAIInsights: Array<{
    goalId: number;
    goalTitle: string;
    aiInsights: string;
    suggestedMilestone: string;
    confidenceScore: number;
    timestamp: string;
  }>;
  goalsNeedingAttention: Array<{
    goalId: number;
    goalTitle: string;
    planTitle: string;
    progress: number;
    status: string;
    reason: string;
  }>;
  activityPatterns: Array<{
    activityType: string;
    count: number;
    lastActivity: string;
  }>;
  recommendations: string[];
  lastUpdated: string;
}

interface PlanProgressSummary {
  plans: Array<{
    planId: number;
    title: string;
    description: string;
    status: string;
    progressPercent: number;
    goalStats: {
      total: number;
      completed: number;
      in_progress: number;
      not_started: number;
    };
    contributingActivities: number;
    createdAt: string;
    updatedAt: string;
    completedDate?: string;
  }>;
  totalPlans: number;
  averageProgress: number;
  lastUpdated: string;
}

// Activity type configurations
const ACTIVITY_CONFIGS = {
  login: { icon: Users, color: "bg-blue-100 text-blue-800", label: "Login" },
  course_complete: { icon: BookOpen, color: "bg-green-100 text-green-800", label: "Course Completed" },
  assessment_complete: { icon: CheckCircle, color: "bg-purple-100 text-purple-800", label: "Assessment Completed" },
  webinar_attend: { icon: Video, color: "bg-orange-100 text-orange-800", label: "Webinar Attended" },
  webinar_complete: { icon: Video, color: "bg-orange-100 text-orange-800", label: "Webinar Completed" },
  coaching_session_attend: { icon: Users, color: "bg-indigo-100 text-indigo-800", label: "Coaching Session" },
};

export default function ActivitiesPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedFilter, setSelectedFilter] = useState<string>("all");

  // Fetch activities with progress data using new unified API
  const { data: activitiesResponse, isLoading: isLoadingActivities } = useQuery<{success: boolean; data: ActivityWithProgress[]}>({
    queryKey: ["/api/activity-tracking/activities/with-progress"],
    enabled: !!user?.id,
  });

  // Fetch comprehensive progress analytics
  const { data: analyticsResponse, isLoading: isLoadingAnalytics } = useQuery<{success: boolean; data: ProgressAnalytics}>({
    queryKey: ["/api/activity-tracking/progress/analytics"],
    enabled: !!user?.id,
  });

  // Fetch AI insights and recommendations
  const { data: insightsResponse, isLoading: isLoadingInsights } = useQuery<{success: boolean; data: ProgressInsights}>({
    queryKey: ["/api/activity-tracking/progress/insights"],
    enabled: !!user?.id,
  });

  // Fetch plans progress summary
  const { data: plansResponse, isLoading: isLoadingPlans } = useQuery<{success: boolean; data: PlanProgressSummary}>({
    queryKey: ["/api/activity-tracking/progress/plans-summary"],
    enabled: !!user?.id,
  });

  // AI Processing mutation
  const aiProcessingMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest('/api/activity-tracking/process-pending-activities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
    },
    onSuccess: (data) => {
      toast({
        title: "AI Processing Complete!",
        description: `Successfully processed ${data.data?.totalProcessed || 0} activities with intelligent goal connections.`,
        variant: "default"
      });
      
      // Refresh all unified progress data
      queryClient.invalidateQueries({ queryKey: ["/api/activity-tracking/activities/with-progress"] });
      queryClient.invalidateQueries({ queryKey: ["/api/activity-tracking/progress/analytics"] });
      queryClient.invalidateQueries({ queryKey: ["/api/activity-tracking/progress/insights"] });
      queryClient.invalidateQueries({ queryKey: ["/api/activity-tracking/progress/plans-summary"] });
    },
    onError: (error: any) => {
      toast({
        title: "AI Processing Failed",
        description: error.message || "Unable to process activities with AI",
        variant: "destructive"
      });
    },
  });

  // Historical data backfill mutation
  const backfillMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest('/api/activity-tracking/backfill-historical-activities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
    },
    onSuccess: (data) => {
      toast({
        title: "Historical Data Backfilled!",
        description: `Successfully created ${data.data?.summary?.totalActivities || 0} activity records from your historical completions.`,
        variant: "default"
      });
      
      // Refresh all unified progress data
      queryClient.invalidateQueries({ queryKey: ["/api/activity-tracking/activities/with-progress"] });
      queryClient.invalidateQueries({ queryKey: ["/api/activity-tracking/progress/analytics"] });
      queryClient.invalidateQueries({ queryKey: ["/api/activity-tracking/progress/insights"] });
      queryClient.invalidateQueries({ queryKey: ["/api/activity-tracking/progress/plans-summary"] });
    },
    onError: (error: any) => {
      toast({
        title: "Backfill Failed",
        description: error.message || "Unable to backfill historical activities",
        variant: "destructive"
      });
    },
  });

  // Extract data from API responses
  const activities = activitiesResponse?.data || [];
  const analytics = analyticsResponse?.data;
  const insights = insightsResponse?.data;
  const plansData = plansResponse?.data;

  // Filter activities by type
  const filteredActivities = selectedFilter === "all" 
    ? activities 
    : activities.filter(activity => activity.activityType === selectedFilter);

  // Get unique activity types for filter
  const activityTypes = [...new Set(activities.map(a => a.activityType))];

  const getActivityConfig = (activityType: string) => {
    return ACTIVITY_CONFIGS[activityType] || {
      icon: Activity,
      color: "bg-gray-100 text-gray-800",
      label: activityType.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())
    };
  };

  const formatTimestamp = (timestamp: string) => {
    if (!timestamp) {
      return "Date not available";
    }
    
    try {
      const date = new Date(timestamp);
      if (isNaN(date.getTime())) {
        return "Invalid date";
      }
      return format(date, "MMM d, yyyy 'at' h:mm a");
    } catch (error) {
      console.warn("Error formatting timestamp:", timestamp, error);
      return "Date not available";
    }
  };

  const isLoading = isLoadingActivities || isLoadingAnalytics || isLoadingInsights || isLoadingPlans;

  if (isLoading) {
    return (
      <ModernDashboardLayout>
        <div className="flex justify-center items-center min-h-[50vh]">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </ModernDashboardLayout>
    );
  }

  return (
    <ModernDashboardLayout>
      <div className="p-6">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900">Comprehensive Activity Dashboard</h1>
          <p className="text-gray-600 mt-2">
            Track your learning activities with AI-powered goal connections and real-time progress insights
          </p>
        </div>

        {/* Enhanced Analytics Overview Cards */}
        {analytics && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Total Activities</p>
                    <p className="text-2xl font-bold">{analytics.totalActivities}</p>
                    <p className="text-xs text-green-600">
                      {analytics.aiProcessedActivities} AI processed
                    </p>
                  </div>
                  <Activity className="h-8 w-8 text-blue-500" />
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Goal Connections</p>
                    <p className="text-2xl font-bold">{analytics.totalGoalMappings}</p>
                    <p className="text-xs text-blue-600">
                      AI-generated mappings
                    </p>
                  </div>
                  <Target className="h-8 w-8 text-green-500" />
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Plans Progress</p>
                    <p className="text-2xl font-bold">{analytics.planStats.averageProgress}%</p>
                    <p className="text-xs text-purple-600">
                      {analytics.planStats.in_progress} in progress
                    </p>
                  </div>
                  <PieChart className="h-8 w-8 text-purple-500" />
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Goals Progress</p>
                    <p className="text-2xl font-bold">{analytics.goalStats.averageProgress}%</p>
                    <p className="text-xs text-orange-600">
                      {analytics.goalStats.completed} completed
                    </p>
                  </div>
                  <BarChart3 className="h-8 w-8 text-orange-500" />
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* AI Insights & Recommendations Section */}
        {insights && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            {/* AI Recommendations */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Lightbulb className="h-5 w-5 mr-2 text-yellow-500" />
                  AI Recommendations
                </CardTitle>
              </CardHeader>
              <CardContent>
                {insights.recommendations.length > 0 ? (
                  <div className="space-y-2">
                    {insights.recommendations.map((rec, index) => (
                      <Alert key={index} className="border-yellow-200 bg-yellow-50">
                        <AlertCircle className="h-4 w-4" />
                        <AlertDescription className="text-sm">{rec}</AlertDescription>
                      </Alert>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500 text-sm">No recommendations available</p>
                )}
              </CardContent>
            </Card>

            {/* Goals Needing Attention */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <AlertCircle className="h-5 w-5 mr-2 text-red-500" />
                  Goals Needing Attention
                </CardTitle>
              </CardHeader>
              <CardContent>
                {insights.goalsNeedingAttention.length > 0 ? (
                  <div className="space-y-3">
                    {insights.goalsNeedingAttention.slice(0, 3).map((goal) => (
                      <div key={goal.goalId} className="flex items-center justify-between p-3 bg-red-50 rounded-lg border border-red-200">
                        <div>
                          <p className="font-medium text-red-900">{goal.goalTitle}</p>
                          <p className="text-sm text-red-700">{goal.planTitle}</p>
                          <p className="text-xs text-red-600">{goal.reason}</p>
                        </div>
                        <div className="text-right">
                          <Progress value={goal.progress} className="w-16 h-2" />
                          <p className="text-xs text-red-600 mt-1">{goal.progress}%</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500 text-sm">All goals are on track!</p>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        <Tabs defaultValue="activities" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="activities" data-testid="tab-activities">Activities</TabsTrigger>
            <TabsTrigger value="insights" data-testid="tab-insights">AI Insights</TabsTrigger>
            <TabsTrigger value="plans" data-testid="tab-plans">Plans Progress</TabsTrigger>
            <TabsTrigger value="ai-processing" data-testid="tab-ai-processing">AI Processing</TabsTrigger>
          </TabsList>

          <TabsContent value="activities" className="space-y-4">
            {/* Activity Filter */}
            <div className="flex flex-wrap gap-2 mb-4">
              <Button
                variant={selectedFilter === "all" ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedFilter("all")}
                data-testid="filter-all"
              >
                All Activities
              </Button>
              {activityTypes.map(type => {
                const config = getActivityConfig(type);
                return (
                  <Button
                    key={type}
                    variant={selectedFilter === type ? "default" : "outline"}
                    size="sm"
                    onClick={() => setSelectedFilter(type)}
                    data-testid={`filter-${type}`}
                  >
                    {config.label}
                  </Button>
                );
              })}
            </div>

            {/* Enhanced Activities List with Progress */}
            <div className="space-y-4">
              {filteredActivities.length === 0 ? (
                <Card>
                  <CardContent className="p-8 text-center">
                    <Activity className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No Activities Yet</h3>
                    <p className="text-gray-600">
                      Start completing courses, attending webinars, or taking assessments to see your activity history here.
                    </p>
                  </CardContent>
                </Card>
              ) : (
                filteredActivities.map((activity) => {
                  const config = getActivityConfig(activity.activityType);
                  const IconComponent = config.icon;
                  
                  return (
                    <Card key={activity.id} className="hover:shadow-md transition-shadow">
                      <CardContent className="p-6">
                        <div className="flex items-start justify-between">
                          <div className="flex items-start space-x-4 flex-1">
                            <div className={`p-2 rounded-full ${config.color}`}>
                              <IconComponent className="h-5 w-5" />
                            </div>
                            <div className="flex-1">
                              <div className="flex items-center justify-between mb-2">
                                <div className="flex items-center space-x-2">
                                  <h3 className="font-semibold text-gray-900">{activity.description}</h3>
                                  <Badge variant="secondary" className="text-xs">
                                    {config.label}
                                  </Badge>
                                  {activity.isAIProcessed && (
                                    <Badge className="text-xs bg-green-100 text-green-800">
                                      <Brain className="h-3 w-3 mr-1" />
                                      AI Processed
                                    </Badge>
                                  )}
                                </div>
                                <div className="text-sm text-gray-500">
                                  {formatTimestamp(activity.timestamp)}
                                </div>
                              </div>
                              
                              {/* Activity AI Insights */}
                              {activity.aiInsights && (
                                <div className="bg-purple-50 border border-purple-200 rounded p-3 mb-3">
                                  <div className="flex items-start space-x-2">
                                    <Brain className="h-4 w-4 text-purple-600 mt-0.5" />
                                    <div>
                                      <div className="text-sm font-medium text-purple-800 mb-1">Activity AI Analysis:</div>
                                      <p className="text-sm text-purple-700">{activity.aiInsights}</p>
                                    </div>
                                  </div>
                                </div>
                              )}

                              {/* Enhanced Goal Mappings with Progress Impact */}
                              {activity.goalMappings && activity.goalMappings.length > 0 && (
                                <div className="space-y-3">
                                  <h4 className="text-sm font-medium text-gray-700 flex items-center">
                                    <Target className="h-4 w-4 mr-1" />
                                    Goal Connections & Progress Impact ({activity.goalMappings.length})
                                  </h4>
                                  {activity.goalMappings.map((mapping) => (
                                    <div key={mapping.mappingId} className="bg-gradient-to-r from-blue-50 to-green-50 border border-blue-200 rounded-lg p-4">
                                      <div className="flex items-start justify-between mb-3">
                                        <div className="flex-1">
                                          <div className="flex items-center space-x-2 mb-1">
                                            <span className="font-medium text-blue-900">
                                              {mapping.goalTitle}
                                            </span>
                                            <Badge variant="outline" className="text-xs bg-white">
                                              {mapping.goalStatus}
                                            </Badge>
                                          </div>
                                          <p className="text-xs text-gray-600">{mapping.planTitle}</p>
                                        </div>
                                        <div className="text-right">
                                          <div className="text-sm font-bold text-green-600">
                                            +{mapping.progressContribution}%
                                          </div>
                                          <div className="text-xs text-gray-500">progress boost</div>
                                        </div>
                                      </div>
                                      
                                      <div className="grid grid-cols-3 gap-3 mb-3">
                                        <div className="text-center bg-white rounded p-2">
                                          <div className="text-sm font-bold text-blue-600">{mapping.relevanceScore}%</div>
                                          <div className="text-xs text-gray-500">Relevance</div>
                                        </div>
                                        <div className="text-center bg-white rounded p-2">
                                          <div className="text-sm font-bold text-purple-600">{mapping.confidenceScore}%</div>
                                          <div className="text-xs text-gray-500">Confidence</div>
                                        </div>
                                        <div className="text-center bg-white rounded p-2">
                                          <div className="text-sm font-bold text-orange-600">{mapping.goalProgress}%</div>
                                          <div className="text-xs text-gray-500">Goal Progress</div>
                                        </div>
                                      </div>

                                      {mapping.aiInsights && (
                                        <div className="bg-white/60 border border-blue-200 rounded p-3">
                                          <div className="flex items-start space-x-2">
                                            <Lightbulb className="h-4 w-4 text-yellow-600 mt-0.5" />
                                            <div>
                                              <div className="text-sm font-medium text-blue-800 mb-1">AI Connection Insight:</div>
                                              <p className="text-sm text-blue-700">{mapping.aiInsights}</p>
                                            </div>
                                          </div>
                                        </div>
                                      )}

                                      {mapping.suggestedMilestone && (
                                        <div className="bg-yellow-50 border border-yellow-200 rounded p-3 mt-2">
                                          <div className="flex items-start space-x-2">
                                            <Star className="h-4 w-4 text-yellow-600 mt-0.5" />
                                            <div>
                                              <div className="text-sm font-medium text-yellow-800 mb-1">Suggested Next Milestone:</div>
                                              <p className="text-sm text-yellow-700">{mapping.suggestedMilestone}</p>
                                            </div>
                                          </div>
                                        </div>
                                      )}
                                      
                                      <div className="flex items-center justify-between mt-3">
                                        <Badge variant="outline" className="text-xs">
                                          {mapping.mappingSource}
                                        </Badge>
                                        <div className="flex items-center space-x-1">
                                          <ChevronRight className="h-3 w-3 text-gray-400" />
                                          <span className="text-xs text-gray-500">View Goal Details</span>
                                        </div>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}

                              {/* No Goal Connections */}
                              {(!activity.goalMappings || activity.goalMappings.length === 0) && activity.isAIProcessed && (
                                <div className="bg-gray-50 border border-gray-200 rounded p-3">
                                  <div className="flex items-center space-x-2">
                                    <AlertCircle className="h-4 w-4 text-gray-500" />
                                    <p className="text-sm text-gray-600">
                                      No goal connections found by AI analysis. This activity may not directly relate to your current development goals.
                                    </p>
                                  </div>
                                </div>
                              )}

                              {/* Pending AI Processing */}
                              {!activity.isAIProcessed && (
                                <div className="bg-orange-50 border border-orange-200 rounded p-3">
                                  <div className="flex items-center space-x-2">
                                    <Clock className="h-4 w-4 text-orange-500" />
                                    <p className="text-sm text-orange-700">
                                      Pending AI analysis for goal connections. Use the "AI Processing" tab to process pending activities.
                                    </p>
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })
              )}
            </div>
          </TabsContent>

          {/* AI Insights Tab */}
          <TabsContent value="insights" className="space-y-6">
            {/* Recent AI Insights */}
            {insights && insights.recentAIInsights.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Brain className="h-5 w-5 mr-2 text-blue-500" />
                    Recent AI Insights
                  </CardTitle>
                  <p className="text-sm text-gray-600">
                    Latest AI-generated insights from your activity analysis
                  </p>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {insights.recentAIInsights.map((insight, index) => (
                      <div key={index} className="bg-gradient-to-r from-blue-50 to-purple-50 border border-blue-200 rounded-lg p-4">
                        <div className="flex items-start justify-between mb-2">
                          <h4 className="font-medium text-blue-900">{insight.goalTitle}</h4>
                          <Badge className="bg-purple-100 text-purple-800 text-xs">
                            {insight.confidenceScore}% confidence
                          </Badge>
                        </div>
                        <p className="text-sm text-blue-700 mb-3">{insight.aiInsights}</p>
                        {insight.suggestedMilestone && (
                          <div className="bg-white/60 rounded p-3">
                            <div className="flex items-start space-x-2">
                              <Star className="h-4 w-4 text-yellow-600 mt-0.5" />
                              <div>
                                <div className="text-sm font-medium text-gray-800 mb-1">Next Milestone:</div>
                                <p className="text-sm text-gray-700">{insight.suggestedMilestone}</p>
                              </div>
                            </div>
                          </div>
                        )}
                        <div className="text-xs text-gray-500 mt-2">
                          Generated on {formatTimestamp(insight.timestamp)}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Activity Patterns */}
            {insights && insights.activityPatterns.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <TrendingUp className="h-5 w-5 mr-2 text-green-500" />
                    Your Activity Patterns (Last 30 Days)
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {insights.activityPatterns.map((pattern) => {
                      const config = getActivityConfig(pattern.activityType);
                      const IconComponent = config.icon;
                      return (
                        <div key={pattern.activityType} className="bg-green-50 border border-green-200 rounded-lg p-4">
                          <div className="flex items-center space-x-3 mb-2">
                            <div className={`p-2 rounded-full ${config.color}`}>
                              <IconComponent className="h-4 w-4" />
                            </div>
                            <div>
                              <div className="font-medium text-green-900">{config.label}</div>
                              <div className="text-sm text-green-700">{pattern.count} activities</div>
                            </div>
                          </div>
                          <div className="text-xs text-green-600">
                            Last: {formatTimestamp(pattern.lastActivity)}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Plans Progress Tab */}
          <TabsContent value="plans" className="space-y-6">
            {plansData && (
              <div className="space-y-6">
                {/* Overall Progress Summary */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center">
                      <Award className="h-5 w-5 mr-2 text-purple-500" />
                      Development Plans Overview
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                      <div className="text-center">
                        <div className="text-3xl font-bold text-purple-600">{plansData.totalPlans}</div>
                        <div className="text-sm text-gray-600">Total Plans</div>
                      </div>
                      <div className="text-center">
                        <div className="text-3xl font-bold text-green-600">{plansData.averageProgress}%</div>
                        <div className="text-sm text-gray-600">Average Progress</div>
                      </div>
                      <div className="text-center">
                        <div className="text-3xl font-bold text-blue-600">
                          {plansData.plans.filter(p => p.status === 'completed').length}
                        </div>
                        <div className="text-sm text-gray-600">Completed</div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Individual Plan Progress */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {plansData.plans.map((plan) => (
                    <Card key={plan.planId}>
                      <CardHeader>
                        <div className="flex items-start justify-between">
                          <div>
                            <CardTitle className="text-lg">{plan.title}</CardTitle>
                            <p className="text-sm text-gray-600 mt-1">{plan.description}</p>
                          </div>
                          <Badge 
                            variant={plan.status === 'completed' ? 'default' : plan.status === 'in_progress' ? 'secondary' : 'outline'}
                          >
                            {plan.status}
                          </Badge>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-4">
                          {/* Progress Bar */}
                          <div>
                            <div className="flex justify-between items-center mb-2">
                              <span className="text-sm font-medium">Overall Progress</span>
                              <span className="text-sm text-gray-600">{plan.progressPercent}%</span>
                            </div>
                            <Progress value={plan.progressPercent} className="h-2" />
                          </div>

                          {/* Goal Statistics */}
                          <div className="grid grid-cols-3 gap-3">
                            <div className="text-center bg-gray-50 rounded p-3">
                              <div className="text-lg font-bold text-gray-900">{plan.goalStats.total}</div>
                              <div className="text-xs text-gray-600">Total Goals</div>
                            </div>
                            <div className="text-center bg-green-50 rounded p-3">
                              <div className="text-lg font-bold text-green-600">{plan.goalStats.completed}</div>
                              <div className="text-xs text-gray-600">Completed</div>
                            </div>
                            <div className="text-center bg-blue-50 rounded p-3">
                              <div className="text-lg font-bold text-blue-600">{plan.contributingActivities}</div>
                              <div className="text-xs text-gray-600">Activities</div>
                            </div>
                          </div>

                          <div className="text-xs text-gray-500">
                            Created: {formatTimestamp(plan.createdAt)}
                            {plan.completedDate && ` • Completed: ${formatTimestamp(plan.completedDate)}`}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )}
          </TabsContent>

          {/* AI Processing Tab */}
          <TabsContent value="ai-processing" className="space-y-6">
            {/* Historical Data Backfill */}
            <Card className="border-dashed border-2 border-blue-200 bg-blue-50">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-blue-900 mb-2">
                      <Activity className="h-5 w-5 inline mr-2" />
                      Load Historical Activities
                    </h3>
                    <p className="text-sm text-blue-700 mb-3">
                      Import all your past completions (courses, assessments, coaching sessions, AI scenarios, webinars, goals) to ensure a complete activity timeline.
                    </p>
                    <div className="text-xs text-blue-600">
                      {analytics && analytics.totalActivities > 0 ? (
                        <span>You have {analytics.totalActivities} activities tracked. Backfilling will add any missing historical completions.</span>
                      ) : (
                        <span>This will create activity records for all your historical completions and queue them for AI processing.</span>
                      )}
                    </div>
                  </div>
                  <Button
                    onClick={() => backfillMutation.mutate()}
                    disabled={backfillMutation.isPending}
                    size="lg"
                    className="ml-4 bg-blue-600 hover:bg-blue-700"
                    data-testid="button-backfill-activities"
                  >
                    {backfillMutation.isPending ? (
                      <>
                        <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                        Loading...
                      </>
                    ) : (
                      <>
                        <Activity className="h-5 w-5 mr-2" />
                        Load Historical Data
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* AI Processing Trigger */}
            <Card className="border-dashed border-2 border-orange-200 bg-orange-50">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-orange-900 mb-2">
                      <Zap className="h-5 w-5 inline mr-2" />
                      AI Activity Processing
                    </h3>
                    <p className="text-sm text-orange-700 mb-3">
                      Analyze your recent activities with AI to automatically discover connections to your development goals and track progress contributions.
                    </p>
                    <div className="text-xs text-orange-600">
                      {analytics && (
                        <span>
                          {analytics.totalActivities - analytics.aiProcessedActivities} activities pending AI analysis
                        </span>
                      )}
                    </div>
                  </div>
                  <Button
                    onClick={() => aiProcessingMutation.mutate()}
                    disabled={aiProcessingMutation.isPending}
                    size="lg"
                    className="ml-4 bg-orange-600 hover:bg-orange-700"
                    data-testid="button-process-ai"
                  >
                    {aiProcessingMutation.isPending ? (
                      <>
                        <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                        Processing...
                      </>
                    ) : (
                      <>
                        <Brain className="h-5 w-5 mr-2" />
                        Process with AI
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Processing Status */}
            {analytics && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-600">Total Activities</p>
                        <p className="text-2xl font-bold">{analytics.totalActivities}</p>
                      </div>
                      <Activity className="h-8 w-8 text-blue-500" />
                    </div>
                  </CardContent>
                </Card>
                
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-600">AI Processed</p>
                        <p className="text-2xl font-bold text-green-600">{analytics.aiProcessedActivities}</p>
                      </div>
                      <CheckCircle className="h-8 w-8 text-green-500" />
                    </div>
                  </CardContent>
                </Card>
                
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-600">Pending Analysis</p>
                        <p className="text-2xl font-bold text-orange-600">
                          {analytics.totalActivities - analytics.aiProcessedActivities}
                        </p>
                      </div>
                      <Clock className="h-8 w-8 text-orange-500" />
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            {/* What AI Processing Does */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Brain className="h-5 w-5 mr-2 text-blue-500" />
                  How AI Activity Analysis Works
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div className="flex items-start space-x-3">
                      <div className="bg-blue-100 rounded-full p-2">
                        <Target className="h-4 w-4 text-blue-600" />
                      </div>
                      <div>
                        <h4 className="font-medium text-gray-900">Goal Connection Discovery</h4>
                        <p className="text-sm text-gray-600">
                          AI analyzes your activities and intelligently maps them to your development goals based on relevance and impact.
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-start space-x-3">
                      <div className="bg-green-100 rounded-full p-2">
                        <TrendingUp className="h-4 w-4 text-green-600" />
                      </div>
                      <div>
                        <h4 className="font-medium text-gray-900">Progress Calculation</h4>
                        <p className="text-sm text-gray-600">
                          Automatically calculates how much each activity contributes to your goal progress based on significance and quality.
                        </p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="space-y-4">
                    <div className="flex items-start space-x-3">
                      <div className="bg-purple-100 rounded-full p-2">
                        <Lightbulb className="h-4 w-4 text-purple-600" />
                      </div>
                      <div>
                        <h4 className="font-medium text-gray-900">Insight Generation</h4>
                        <p className="text-sm text-gray-600">
                          Generates personalized insights about your learning patterns and suggests next steps for optimal progress.
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-start space-x-3">
                      <div className="bg-yellow-100 rounded-full p-2">
                        <Star className="h-4 w-4 text-yellow-600" />
                      </div>
                      <div>
                        <h4 className="font-medium text-gray-900">Milestone Suggestions</h4>
                        <p className="text-sm text-gray-600">
                          Recommends specific milestones and next actions to maintain momentum toward your goals.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </ModernDashboardLayout>
  );
}