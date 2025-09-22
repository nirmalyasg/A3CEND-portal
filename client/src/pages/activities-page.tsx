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
  Zap
} from "lucide-react";
import { format } from "date-fns";

interface UserActivity {
  id: number;
  activityType: string;
  description: string;
  metadata?: any;
  duration: number;
  sourceSystem: string;
  timestamp: string;
  createdAt: string;
}

interface GoalMapping {
  id: number;
  goalId: number;
  activityId: number;
  relevanceScore: number;
  progressContribution: number;
  aiInsights: string;
  mappingSource: string;
  isActive: boolean;
  createdAt: string;
  goal?: {
    id: number;
    title: string;
    description: string;
    status: string;
    priority: string;
  };
}

interface ActivityWithGoals extends UserActivity {
  goalMappings?: GoalMapping[];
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

  // Fetch user activities
  const { data: activitiesResponse, isLoading: isLoadingActivities } = useQuery<{success: boolean; data: UserActivity[]}>({
    queryKey: ["/api/activity-tracking/activities"],
    enabled: !!user?.id,
  });

  // Fetch goal mappings for activities
  const { data: goalMappingsResponse, isLoading: isLoadingMappings } = useQuery<{success: boolean; data: GoalMapping[]}>({
    queryKey: ["/api/activity-tracking/goal-mappings"],
    enabled: !!user?.id,
  });

  // Fetch weekly summary
  const { data: weeklySummary } = useQuery({
    queryKey: ["/api/activity-tracking/summary/week"],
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
      
      // Refresh the goal mappings and activity data to show new AI connections
      queryClient.invalidateQueries({ queryKey: ["/api/activity-tracking/goal-mappings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/activity-tracking/activities"] });
      queryClient.invalidateQueries({ queryKey: ["/api/activity-tracking/summary/week"] });
    },
    onError: (error: any) => {
      toast({
        title: "AI Processing Failed",
        description: error.message || "Unable to process activities with AI",
        variant: "destructive"
      });
    },
  });

  // Extract the actual data arrays from the API responses
  const activities = activitiesResponse?.data || [];
  const goalMappings = goalMappingsResponse?.data || [];

  // Combine activities with their goal mappings
  const activitiesWithGoals: ActivityWithGoals[] = (activities || []).map(activity => ({
    ...activity,
    goalMappings: (goalMappings || []).filter(mapping => mapping.activityId === activity.id)
  }));

  // Filter activities by type
  const filteredActivities = selectedFilter === "all" 
    ? activitiesWithGoals 
    : activitiesWithGoals.filter(activity => activity.activityType === selectedFilter);

  // Get unique activity types for filter
  const activityTypes = [...new Set((activities || []).map(a => a.activityType))];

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

  if (isLoadingActivities || isLoadingMappings) {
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
          <h1 className="text-3xl font-bold text-gray-900">Activity Tracking</h1>
          <p className="text-gray-600 mt-2">
            View your learning activities and see how they contribute to your development goals
          </p>
        </div>

        {/* Weekly Summary Cards */}
        {weeklySummary && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">This Week</p>
                    <p className="text-2xl font-bold">{weeklySummary?.data?.totalActivities || 0}</p>
                  </div>
                  <Activity className="h-8 w-8 text-blue-500" />
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Goals Updated</p>
                    <p className="text-2xl font-bold">{weeklySummary?.data?.goalsUpdated || 0}</p>
                  </div>
                  <Target className="h-8 w-8 text-green-500" />
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Learning Hours</p>
                    <p className="text-2xl font-bold">{Math.round((weeklySummary?.data?.totalDuration || 0) / 60)}</p>
                  </div>
                  <Clock className="h-8 w-8 text-purple-500" />
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">AI Insights</p>
                    <p className="text-2xl font-bold">{(goalMappings || []).length}</p>
                  </div>
                  <Brain className="h-8 w-8 text-orange-500" />
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        <Tabs defaultValue="activities" className="space-y-6">
          <TabsList>
            <TabsTrigger value="activities" data-testid="tab-activities">Activity History</TabsTrigger>
            <TabsTrigger value="goal-links" data-testid="tab-goal-links">Goal Connections</TabsTrigger>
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

            {/* Activities List */}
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
                          <div className="flex items-start space-x-4">
                            <div className={`p-2 rounded-full ${config.color}`}>
                              <IconComponent className="h-5 w-5" />
                            </div>
                            <div className="flex-1">
                              <div className="flex items-center space-x-2 mb-2">
                                <h3 className="font-semibold text-gray-900">{activity.description}</h3>
                                <Badge variant="secondary" className="text-xs">
                                  {config.label}
                                </Badge>
                              </div>
                              
                              <div className="flex items-center space-x-4 text-sm text-gray-500 mb-3">
                                <div className="flex items-center space-x-1">
                                  <Calendar className="h-4 w-4" />
                                  <span>{formatTimestamp(activity.timestamp)}</span>
                                </div>
                                {activity.duration > 0 && (
                                  <div className="flex items-center space-x-1">
                                    <Clock className="h-4 w-4" />
                                    <span>{activity.duration} min</span>
                                  </div>
                                )}
                                <Badge variant="outline" className="text-xs">
                                  {activity.sourceSystem}
                                </Badge>
                              </div>

                              {/* Metadata Display */}
                              {activity.metadata && Object.keys(activity.metadata).length > 0 && (
                                <div className="bg-gray-50 rounded p-3 mb-3">
                                  <h4 className="text-sm font-medium text-gray-700 mb-2">Details:</h4>
                                  <div className="grid grid-cols-2 gap-2 text-sm">
                                    {Object.entries(activity.metadata).map(([key, value]) => (
                                      <div key={key}>
                                        <span className="text-gray-500 capitalize">{key.replace(/([A-Z])/g, ' $1')}:</span>
                                        <span className="ml-1 text-gray-900">{String(value)}</span>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {/* Goal Mappings */}
                              {activity.goalMappings && activity.goalMappings.length > 0 && (
                                <div className="space-y-2">
                                  <h4 className="text-sm font-medium text-gray-700 flex items-center">
                                    <Target className="h-4 w-4 mr-1" />
                                    Connected Development Goals:
                                  </h4>
                                  {activity.goalMappings.map((mapping) => (
                                    <div key={mapping.id} className="bg-blue-50 border border-blue-200 rounded p-3">
                                      <div className="flex items-center justify-between mb-2">
                                        <span className="font-medium text-blue-900">
                                          {mapping.goalTitle || `Goal #${mapping.goalId}`}
                                        </span>
                                        <div className="flex items-center space-x-2">
                                          <Badge variant="outline" className="text-xs bg-white">
                                            {mapping.confidenceScore || 0}% confidence
                                          </Badge>
                                          <Badge variant="outline" className="text-xs bg-white">
                                            +{mapping.contributionScore || 0}% progress
                                          </Badge>
                                        </div>
                                      </div>
                                      {mapping.aiInsights && (
                                        <p className="text-sm text-blue-700">
                                          <Brain className="h-3 w-3 inline mr-1" />
                                          {mapping.aiInsights}
                                        </p>
                                      )}
                                    </div>
                                  ))}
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

          <TabsContent value="goal-links" className="space-y-4">
            {/* AI Processing Trigger */}
            <Card className="border-dashed border-2 border-orange-200 bg-orange-50">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-orange-900 mb-1">
                      Generate Intelligent Goal Connections
                    </h3>
                    <p className="text-sm text-orange-700">
                      Let AI analyze your activities and automatically create smart connections to your development goals
                    </p>
                  </div>
                  <Button
                    onClick={() => aiProcessingMutation.mutate()}
                    disabled={aiProcessingMutation.isPending}
                    className="ml-4 bg-orange-600 hover:bg-orange-700"
                    data-testid="button-process-ai"
                  >
                    {aiProcessingMutation.isPending ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Processing...
                      </>
                    ) : (
                      <>
                        <Zap className="h-4 w-4 mr-2" />
                        Process with AI
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Goal Connections View */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Brain className="h-5 w-5 mr-2 text-blue-500" />
                  Current AI Goal Connections
                </CardTitle>
                <p className="text-sm text-gray-600">
                  See how your activities automatically contribute to your development goals through AI analysis
                </p>
              </CardHeader>
              <CardContent>
                {(goalMappings || []).length === 0 ? (
                  <div className="text-center py-8">
                    <Brain className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No Goal Connections Yet</h3>
                    <p className="text-gray-600">
                      Complete activities to see AI-generated connections to your development goals appear here.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {goalMappings.map((mapping) => {
                      const relatedActivity = activities?.find(a => a.id === mapping.activityId);
                      const config = relatedActivity ? getActivityConfig(relatedActivity.activityType) : null;
                      
                      return (
                        <div key={mapping.id} className="border rounded-lg p-4 hover:bg-gray-50 transition-colors">
                          <div className="flex items-start justify-between mb-3">
                            <div>
                              <h3 className="font-semibold text-gray-900 mb-1">
                                {mapping.goalTitle || `Development Goal #${mapping.goalId}`}
                              </h3>
                              <p className="text-sm text-gray-600">
                                {mapping.goalDescription}
                              </p>
                            </div>
                            <Badge 
                              variant={mapping.goalPriority === 'high' ? 'destructive' : 'secondary'}
                              className="ml-2"
                            >
                              {mapping.goalPriority || 'medium'} priority
                            </Badge>
                          </div>
                          
                          <div className="flex items-center space-x-3 mb-3">
                            <ArrowRight className="h-4 w-4 text-gray-400" />
                            <div className="flex items-center space-x-2">
                              {config && <config.icon className="h-4 w-4 text-gray-500" />}
                              <span className="text-sm text-gray-700">
                                {relatedActivity?.description}
                              </span>
                            </div>
                          </div>
                          
                          <div className="grid grid-cols-3 gap-4 mb-3">
                            <div className="text-center">
                              <div className="text-lg font-bold text-blue-600">{mapping.confidenceScore || 0}%</div>
                              <div className="text-xs text-gray-500">Confidence</div>
                            </div>
                            <div className="text-center">
                              <div className="text-lg font-bold text-green-600">+{mapping.contributionScore || 0}%</div>
                              <div className="text-xs text-gray-500">Progress</div>
                            </div>
                            <div className="text-center">
                              <div className="text-lg font-bold text-purple-600">
                                AI
                              </div>
                              <div className="text-xs text-gray-500">Source</div>
                            </div>
                          </div>
                          
                          {mapping.relevanceReason && (
                            <div className="bg-blue-50 border border-blue-200 rounded p-3">
                              <div className="flex items-start space-x-2">
                                <Brain className="h-4 w-4 text-blue-600 mt-0.5" />
                                <div>
                                  <div className="text-sm font-medium text-blue-800 mb-1">AI Insight:</div>
                                  <p className="text-sm text-blue-700">{mapping.relevanceReason}</p>
                                </div>
                              </div>
                            </div>
                          )}
                          
                          <div className="text-xs text-gray-500 mt-3">
                            Connected on {formatTimestamp(mapping.createdAt)}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </ModernDashboardLayout>
  );
}