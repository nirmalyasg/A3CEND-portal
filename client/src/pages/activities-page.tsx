import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
  ChevronDown,
  ChevronUp,
  PieChart,
  Lightbulb,
  Filter,
  X
} from "lucide-react";
import { format, isToday, isYesterday, isThisWeek, isThisMonth, startOfDay, compareDesc } from "date-fns";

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
    recentActivities: number;
    lastUpdated: string;
  }>;
  lastUpdated: string;
}

export default function ActivitiesPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedFilter, setSelectedFilter] = useState<string>("all");
  const [selectedGoal, setSelectedGoal] = useState<string>("all");
  const [expandedActivities, setExpandedActivities] = useState<Set<number>>(new Set());

  // Fetch activities with progress
  const { data: activitiesData, isLoading: isLoadingActivities } = useQuery<{
    success: boolean;
    data: ActivityWithProgress[];
  }>({
    queryKey: ["/api/activity-tracking/activities/with-progress"],
  });

  // Fetch analytics
  const { data: analyticsData, isLoading: isLoadingAnalytics } = useQuery<{
    success: boolean;
    data: ProgressAnalytics;
  }>({
    queryKey: ["/api/activity-tracking/progress/analytics"],
  });

  // Fetch insights
  const { data: insightsData, isLoading: isLoadingInsights } = useQuery<{
    success: boolean;
    data: ProgressInsights;
  }>({
    queryKey: ["/api/activity-tracking/progress/insights"],
  });

  // Fetch plans summary
  const { data: plansSummaryData, isLoading: isLoadingPlans } = useQuery<{
    success: boolean;
    data: PlanProgressSummary;
  }>({
    queryKey: ["/api/activity-tracking/progress/plans-summary"],
  });

  // Trigger AI processing mutation
  const processPendingActivities = useMutation({
    mutationFn: async () => {
      return apiRequest("/api/activity-tracking/process-pending-activities", {
        method: "POST",
      });
    },
    onSuccess: () => {
      toast({
        title: "AI Processing Started",
        description: "Your pending activities are being analyzed for goal connections.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/activity-tracking/activities/with-progress"] });
      queryClient.invalidateQueries({ queryKey: ["/api/activity-tracking/progress/analytics"] });
      queryClient.invalidateQueries({ queryKey: ["/api/activity-tracking/progress/insights"] });
    },
    onError: () => {
      toast({
        title: "Processing Failed",
        description: "Unable to process activities. Please try again.",
        variant: "destructive",
      });
    },
  });

  const activities = activitiesData?.data || [];
  const analytics = analyticsData?.data;
  const insights = insightsData?.data;
  const plansSummary = plansSummaryData?.data;

  const toggleActivityExpansion = (activityId: number) => {
    const newExpanded = new Set(expandedActivities);
    if (newExpanded.has(activityId)) {
      newExpanded.delete(activityId);
    } else {
      newExpanded.add(activityId);
    }
    setExpandedActivities(newExpanded);
  };

  // Get unique goals for filtering
  const uniqueGoals = Array.from(
    new Map(
      activities
        .flatMap(a => a.goalMappings || [])
        .map(m => [m.goalId, { id: m.goalId, title: m.goalTitle, planTitle: m.planTitle }])
    ).values()
  );

  // Filter activities
  const filteredActivities = activities.filter((activity) => {
    const typeMatch = selectedFilter === "all" || activity.activityType === selectedFilter;
    const goalMatch = selectedGoal === "all" || 
      activity.goalMappings?.some(m => m.goalId.toString() === selectedGoal);
    return typeMatch && goalMatch;
  });

  // Get unique activity types
  const activityTypes = Array.from(new Set(activities.map(a => a.activityType)));

  // Helper functions
  const getActivityConfig = (type: string) => {
    const configs: Record<string, { icon: any; color: string; label: string }> = {
      course_complete: { icon: BookOpen, color: "bg-blue-100 text-blue-800", label: "Course Completed" },
      course_completion: { icon: BookOpen, color: "bg-blue-100 text-blue-800", label: "Course Completed" },
      course_start: { icon: BookOpen, color: "bg-sky-100 text-sky-800", label: "Course Started" },
      course_progress: { icon: BookOpen, color: "bg-sky-100 text-sky-800", label: "Course Progress" },
      webinar_attend: { icon: Video, color: "bg-purple-100 text-purple-800", label: "Webinar Attended" },
      webinar_complete: { icon: CheckCircle, color: "bg-green-100 text-green-800", label: "Webinar Completed" },
      assessment_complete: { icon: Award, color: "bg-orange-100 text-orange-800", label: "Assessment Completed" },
      assessment_completion: { icon: Award, color: "bg-orange-100 text-orange-800", label: "Assessment Completed" },
      assessment_start: { icon: Award, color: "bg-amber-100 text-amber-800", label: "Assessment Started" },
      coaching_session: { icon: Users, color: "bg-teal-100 text-teal-800", label: "Coaching Session" },
      coaching_session_complete: { icon: Users, color: "bg-teal-100 text-teal-800", label: "Coaching Session" },
      coaching_session_attend: { icon: Users, color: "bg-teal-100 text-teal-800", label: "Coaching Session" },
      ai_scenario_complete: { icon: Brain, color: "bg-indigo-100 text-indigo-800", label: "AI Scenario" },
      goal_create: { icon: Target, color: "bg-pink-100 text-pink-800", label: "Goal Created" },
      goal_created: { icon: Target, color: "bg-pink-100 text-pink-800", label: "Goal Created" },
      goal_updated: { icon: Target, color: "bg-pink-100 text-pink-800", label: "Goal Updated" },
      goal_completed: { icon: CheckCircle, color: "bg-green-100 text-green-800", label: "Goal Completed" },
      login: { icon: Activity, color: "bg-gray-100 text-gray-800", label: "Login" },
      logout: { icon: Activity, color: "bg-gray-100 text-gray-800", label: "Logout" },
      profile_updated: { icon: Users, color: "bg-blue-100 text-blue-800", label: "Profile Updated" },
      learning_path_enrolled: { icon: BookOpen, color: "bg-cyan-100 text-cyan-800", label: "Learning Path Enrolled" },
      learning_path_completed: { icon: CheckCircle, color: "bg-green-100 text-green-800", label: "Learning Path Completed" },
      content_viewed: { icon: BookOpen, color: "bg-gray-100 text-gray-800", label: "Content Viewed" },
      content_downloaded: { icon: BookOpen, color: "bg-gray-100 text-gray-800", label: "Content Downloaded" },
      practice_session: { icon: Brain, color: "bg-indigo-100 text-indigo-800", label: "Practice Session" },
      reflection_entry: { icon: BookOpen, color: "bg-yellow-100 text-yellow-800", label: "Reflection Entry" },
      peer_interaction: { icon: Users, color: "bg-teal-100 text-teal-800", label: "Peer Interaction" },
      mentor_session: { icon: Users, color: "bg-teal-100 text-teal-800", label: "Mentor Session" },
      skill_assessment: { icon: Award, color: "bg-orange-100 text-orange-800", label: "Skill Assessment" },
      feedback_given: { icon: Star, color: "bg-yellow-100 text-yellow-800", label: "Feedback Given" },
      feedback_received: { icon: Star, color: "bg-yellow-100 text-yellow-800", label: "Feedback Received" },
      badge_earned: { icon: Award, color: "bg-amber-100 text-amber-800", label: "Badge Earned" },
      milestone_reached: { icon: Target, color: "bg-green-100 text-green-800", label: "Milestone Reached" },
      study_group_join: { icon: Users, color: "bg-teal-100 text-teal-800", label: "Study Group Joined" },
      study_group_participate: { icon: Users, color: "bg-teal-100 text-teal-800", label: "Study Group Activity" },
      forum_post: { icon: BookOpen, color: "bg-blue-100 text-blue-800", label: "Forum Post" },
      forum_comment: { icon: BookOpen, color: "bg-blue-100 text-blue-800", label: "Forum Comment" },
      discussion_post: { icon: BookOpen, color: "bg-blue-100 text-blue-800", label: "Discussion Post" },
      discussion_reply: { icon: BookOpen, color: "bg-blue-100 text-blue-800", label: "Discussion Reply" },
      document_uploaded: { icon: BookOpen, color: "bg-emerald-100 text-emerald-800", label: "Document Uploaded" },
      document_viewed: { icon: BookOpen, color: "bg-gray-100 text-gray-800", label: "Document Viewed" },
      document_shared: { icon: BookOpen, color: "bg-cyan-100 text-cyan-800", label: "Document Shared" },
      resource_bookmarked: { icon: Star, color: "bg-yellow-100 text-yellow-800", label: "Resource Bookmarked" },
      custom_event: { icon: Activity, color: "bg-purple-100 text-purple-800", label: "Custom Event" },
      note_created: { icon: BookOpen, color: "bg-yellow-100 text-yellow-800", label: "Note Created" },
      note_updated: { icon: BookOpen, color: "bg-yellow-100 text-yellow-800", label: "Note Updated" },
      calendar_event_created: { icon: Calendar, color: "bg-blue-100 text-blue-800", label: "Calendar Event Created" },
      calendar_event_attended: { icon: Calendar, color: "bg-green-100 text-green-800", label: "Calendar Event Attended" },
      search_activity: { icon: Activity, color: "bg-gray-100 text-gray-800", label: "Search Activity" },
      recommendation_followed: { icon: TrendingUp, color: "bg-green-100 text-green-800", label: "Recommendation Followed" },
      reminder_set: { icon: Clock, color: "bg-blue-100 text-blue-800", label: "Reminder Set" },
      reminder_completed: { icon: CheckCircle, color: "bg-green-100 text-green-800", label: "Reminder Completed" },
      other: { icon: Activity, color: "bg-gray-100 text-gray-800", label: "Activity" },
    };
    return configs[type] || { icon: Activity, color: "bg-gray-100 text-gray-800", label: type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()) };
  };

  // Group activities by date
  const getDateGroup = (timestamp: string): string => {
    try {
      const date = new Date(timestamp);
      if (isToday(date)) return "Today";
      if (isYesterday(date)) return "Yesterday";
      if (isThisWeek(date)) return "This Week";
      if (isThisMonth(date)) return "This Month";
      return format(date, "MMMM yyyy");
    } catch {
      return "Other";
    }
  };

  // Sort activities by timestamp (newest first) and group by date
  const groupActivitiesByDate = (activities: ActivityWithProgress[]) => {
    const sorted = [...activities].sort((a, b) => 
      compareDesc(new Date(a.timestamp), new Date(b.timestamp))
    );
    
    const groups: Record<string, ActivityWithProgress[]> = {};
    const groupOrder = ["Today", "Yesterday", "This Week", "This Month"];
    
    sorted.forEach(activity => {
      const group = getDateGroup(activity.timestamp);
      if (!groups[group]) {
        groups[group] = [];
      }
      groups[group].push(activity);
    });
    
    // Helper to parse "MMMM yyyy" format into a Date for comparison
    const parseMonthYear = (monthYear: string): Date | null => {
      try {
        const months: Record<string, number> = {
          'January': 0, 'February': 1, 'March': 2, 'April': 3,
          'May': 4, 'June': 5, 'July': 6, 'August': 7,
          'September': 8, 'October': 9, 'November': 10, 'December': 11
        };
        const parts = monthYear.split(' ');
        if (parts.length === 2) {
          const monthIndex = months[parts[0]];
          const year = parseInt(parts[1]);
          if (monthIndex !== undefined && !isNaN(year)) {
            return new Date(year, monthIndex, 1);
          }
        }
        return null;
      } catch {
        return null;
      }
    };
    
    // Sort groups: predefined order first, then chronological (newest first) for months
    const sortedGroupKeys = Object.keys(groups).sort((a, b) => {
      const aIndex = groupOrder.indexOf(a);
      const bIndex = groupOrder.indexOf(b);
      if (aIndex !== -1 && bIndex !== -1) return aIndex - bIndex;
      if (aIndex !== -1) return -1;
      if (bIndex !== -1) return 1;
      
      // For month names, sort chronologically (newest first)
      const aDate = parseMonthYear(a);
      const bDate = parseMonthYear(b);
      if (aDate && bDate) {
        return compareDesc(aDate, bDate); // Newest month first
      }
      if (aDate) return -1;
      if (bDate) return 1;
      return 0;
    });
    
    return { groups, sortedGroupKeys };
  };

  const { groups: activityGroups, sortedGroupKeys } = groupActivitiesByDate(filteredActivities);

  const formatTimestamp = (timestamp: string) => {
    try {
      return format(new Date(timestamp), "MMM d, yyyy 'at' h:mm a");
    } catch {
      return timestamp;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed": return "bg-green-500";
      case "in_progress": return "bg-blue-500";
      case "not_started": return "bg-gray-400";
      default: return "bg-gray-400";
    }
  };

  if (isLoadingActivities || isLoadingAnalytics || isLoadingInsights || isLoadingPlans) {
    return (
      <ModernDashboardLayout userType={user?.userType || "learner"}>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
        </div>
      </ModernDashboardLayout>
    );
  }

  return (
    <ModernDashboardLayout userType={user?.userType || "learner"}>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">My Activities</h1>
            <p className="text-gray-600 mt-1">Track all your learning activities and goal connections</p>
          </div>
          <Button
            onClick={() => processPendingActivities.mutate()}
            disabled={processPendingActivities.isPending}
            data-testid="button-process-activities"
          >
            {processPendingActivities.isPending ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Processing...
              </>
            ) : (
              <>
                <Brain className="h-4 w-4 mr-2" />
                Process Pending Activities
              </>
            )}
          </Button>
        </div>

        {/* Quick Stats */}
        {analytics && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Total Activities</p>
                    <p className="text-2xl font-bold text-gray-900">{analytics.totalActivities}</p>
                  </div>
                  <Activity className="h-8 w-8 text-blue-500" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">AI Processed</p>
                    <p className="text-2xl font-bold text-green-600">{analytics.aiProcessedActivities}</p>
                  </div>
                  <Brain className="h-8 w-8 text-green-500" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Goal Connections</p>
                    <p className="text-2xl font-bold text-purple-600">{analytics.totalGoalMappings}</p>
                  </div>
                  <Target className="h-8 w-8 text-purple-500" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Avg Goal Progress</p>
                    <p className="text-2xl font-bold text-orange-600">{Math.round(analytics.goalStats.averageProgress)}%</p>
                  </div>
                  <TrendingUp className="h-8 w-8 text-orange-500" />
                </div>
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
            {/* Filters */}
            <div className="flex flex-wrap gap-4 items-center bg-gray-50 p-4 rounded-lg border border-gray-200">
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-gray-600" />
                <span className="text-sm font-medium text-gray-700">Filters:</span>
              </div>
              
              {/* Activity Type Filter */}
              <Select value={selectedFilter} onValueChange={setSelectedFilter}>
                <SelectTrigger className="w-[200px]" data-testid="select-activity-type">
                  <SelectValue placeholder="Activity Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Activity Types</SelectItem>
                  {activityTypes.map(type => {
                    const config = getActivityConfig(type);
                    return (
                      <SelectItem key={type} value={type}>
                        {config.label}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>

              {/* Goal Filter */}
              <Select value={selectedGoal} onValueChange={setSelectedGoal}>
                <SelectTrigger className="w-[250px]" data-testid="select-goal-filter">
                  <SelectValue placeholder="Filter by Goal" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Goals</SelectItem>
                  {uniqueGoals.map(goal => (
                    <SelectItem key={goal.id} value={goal.id.toString()}>
                      {goal.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Clear Filters */}
              {(selectedFilter !== "all" || selectedGoal !== "all") && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSelectedFilter("all");
                    setSelectedGoal("all");
                  }}
                  data-testid="button-clear-filters"
                >
                  <X className="h-4 w-4 mr-1" />
                  Clear Filters
                </Button>
              )}

              <div className="ml-auto text-sm text-gray-600">
                {filteredActivities.length} {filteredActivities.length === 1 ? 'activity' : 'activities'}
              </div>
            </div>

            {/* Activities List Grouped by Date */}
            <div className="space-y-6">
              {filteredActivities.length === 0 ? (
                <Card>
                  <CardContent className="p-8 text-center">
                    <Activity className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No Activities Found</h3>
                    <p className="text-gray-600">
                      {selectedFilter !== "all" || selectedGoal !== "all"
                        ? "Try adjusting your filters to see more activities."
                        : "Start completing courses, attending webinars, or taking assessments to see your activity history here."}
                    </p>
                  </CardContent>
                </Card>
              ) : (
                sortedGroupKeys.map((dateGroup) => (
                  <div key={dateGroup} className="space-y-3" data-testid={`date-group-${dateGroup.replace(/\s+/g, '-').toLowerCase()}`}>
                    {/* Date Group Header */}
                    <div className="flex items-center gap-3 sticky top-0 bg-gray-50 py-2 px-3 rounded-lg border border-gray-200">
                      <Calendar className="h-5 w-5 text-blue-600" />
                      <h3 className="font-semibold text-gray-900">{dateGroup}</h3>
                      <Badge variant="secondary" className="text-xs">
                        {activityGroups[dateGroup].length} {activityGroups[dateGroup].length === 1 ? 'activity' : 'activities'}
                      </Badge>
                    </div>

                    {/* Activities in this date group */}
                    <div className="space-y-3 pl-2">
                      {activityGroups[dateGroup].map((activity) => {
                        const config = getActivityConfig(activity.activityType);
                        const IconComponent = config.icon;
                        const isExpanded = expandedActivities.has(activity.id);
                        
                        return (
                          <Card key={activity.id} className="hover:shadow-md transition-shadow" data-testid={`activity-card-${activity.id}`}>
                            <CardContent className="p-4">
                              {/* Compact Header Row */}
                              <div className="flex items-center justify-between gap-4">
                                <div className="flex items-center gap-3 flex-1 min-w-0">
                                  <div className={`p-2 rounded-lg ${config.color} flex-shrink-0`}>
                                    <IconComponent className="h-4 w-4" />
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <h3 className="font-medium text-gray-900 truncate">{activity.description}</h3>
                                      <Badge variant="secondary" className="text-xs flex-shrink-0">
                                        {config.label}
                                      </Badge>
                                      {activity.isAIProcessed && (
                                        <Badge className="text-xs bg-green-100 text-green-800 flex-shrink-0">
                                          <Brain className="h-3 w-3 mr-1" />
                                          AI Processed
                                        </Badge>
                                      )}
                                    </div>
                                    <p className="text-xs text-gray-500 mt-0.5">
                                      {format(new Date(activity.timestamp), "h:mm a")}
                                      {dateGroup !== "Today" && dateGroup !== "Yesterday" && (
                                        <span> on {format(new Date(activity.timestamp), "MMM d")}</span>
                                      )}
                                    </p>
                                  </div>
                                </div>

                                {/* Goal Connections Summary */}
                                {activity.goalMappings && activity.goalMappings.length > 0 && (
                                  <div className="flex items-center gap-2 flex-shrink-0">
                                    <div className="text-right">
                                      <div className="flex items-center gap-1 text-sm font-medium text-gray-700">
                                        <Target className="h-3 w-3" />
                                        {activity.goalMappings.length} {activity.goalMappings.length === 1 ? 'goal' : 'goals'}
                                      </div>
                                      <div className="text-xs text-green-600">
                                        +{activity.goalMappings.reduce((sum, m) => sum + m.progressContribution, 0)}% total
                                      </div>
                                    </div>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => toggleActivityExpansion(activity.id)}
                                      data-testid={`button-expand-${activity.id}`}
                                    >
                                      {isExpanded ? (
                                        <ChevronUp className="h-4 w-4" />
                                      ) : (
                                        <ChevronDown className="h-4 w-4" />
                                      )}
                                    </Button>
                                  </div>
                                )}
                              </div>

                              {/* Expanded Details */}
                              {isExpanded && activity.goalMappings && activity.goalMappings.length > 0 && (
                                <div className="mt-4 pt-4 border-t border-gray-200 space-y-2">
                                  {activity.goalMappings.map((mapping) => (
                                    <div key={mapping.mappingId} className="bg-gradient-to-r from-blue-50 to-green-50 border border-blue-200 rounded-lg p-3">
                                      <div className="flex items-start justify-between mb-2">
                                        <div className="flex-1 min-w-0">
                                          <Link to={`/goal/${mapping.goalId}`} className="hover:underline">
                                            <span className="font-medium text-blue-900">{mapping.goalTitle}</span>
                                          </Link>
                                          <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                                            <p className="text-xs text-gray-600">{mapping.planTitle}</p>
                                            <Badge variant="outline" className="text-xs bg-white">
                                              {mapping.goalStatus}
                                            </Badge>
                                          </div>
                                        </div>
                                        <div className="text-right flex-shrink-0">
                                          <div className="text-sm font-bold text-green-600">+{mapping.progressContribution}%</div>
                                          <div className="text-xs text-gray-500">boost</div>
                                        </div>
                                      </div>
                                      
                                      <div className="grid grid-cols-2 gap-2 mb-2">
                                        <div className="text-center bg-white rounded p-1.5">
                                          <div className="text-sm font-bold text-blue-600">{mapping.relevanceScore}%</div>
                                          <div className="text-xs text-gray-500">Relevance</div>
                                        </div>
                                        <div className="text-center bg-white rounded p-1.5">
                                          <div className="text-sm font-bold text-orange-600">{mapping.goalProgress}%</div>
                                          <div className="text-xs text-gray-500">Progress</div>
                                        </div>
                                      </div>

                                      {mapping.suggestedMilestone && (
                                        <div className="bg-yellow-50 border border-yellow-200 rounded p-2">
                                          <div className="flex items-start gap-2">
                                            <Star className="h-3 w-3 text-yellow-600 mt-0.5 flex-shrink-0" />
                                            <div className="flex-1 min-w-0">
                                              <div className="text-xs font-medium text-yellow-800">Next Milestone:</div>
                                              <p className="text-xs text-yellow-700 mt-0.5">{mapping.suggestedMilestone}</p>
                                            </div>
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              )}

                              {/* No Goal Connections */}
                              {(!activity.goalMappings || activity.goalMappings.length === 0) && activity.isAIProcessed && (
                                <div className="mt-3 bg-gray-50 border border-gray-200 rounded p-2">
                                  <div className="flex items-center gap-2">
                                    <AlertCircle className="h-3 w-3 text-gray-500 flex-shrink-0" />
                                    <p className="text-xs text-gray-600">No goal connections identified</p>
                                  </div>
                                </div>
                              )}

                              {/* Pending AI Processing */}
                              {!activity.isAIProcessed && (
                                <div className="mt-3 bg-amber-50 border border-amber-200 rounded p-2">
                                  <div className="flex items-center gap-2">
                                    <Clock className="h-3 w-3 text-amber-600 flex-shrink-0" />
                                    <p className="text-xs text-amber-700">Pending AI analysis for goal connections</p>
                                  </div>
                                </div>
                              )}
                            </CardContent>
                          </Card>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>
          </TabsContent>

          {/* Insights Tab */}
          <TabsContent value="insights" className="space-y-4">
            {insights && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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
          </TabsContent>

          {/* Plans Progress Tab */}
          <TabsContent value="plans" className="space-y-4">
            {plansSummary && (
              <div className="space-y-4">
                {plansSummary.plans.map((plan) => (
                  <Card key={plan.planId}>
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex-1">
                          <h3 className="font-semibold text-lg text-gray-900">{plan.title}</h3>
                          <p className="text-sm text-gray-600 mt-1">{plan.description}</p>
                        </div>
                        <Badge className={`${getStatusColor(plan.status)} text-white`}>
                          {plan.status}
                        </Badge>
                      </div>

                      <div className="space-y-3">
                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-sm font-medium text-gray-700">Overall Progress</span>
                            <span className="text-sm font-bold text-blue-600">{plan.progressPercent}%</span>
                          </div>
                          <Progress value={plan.progressPercent} className="h-2" />
                        </div>

                        <div className="grid grid-cols-4 gap-4 pt-3 border-t">
                          <div className="text-center">
                            <p className="text-2xl font-bold text-gray-900">{plan.goalStats.total}</p>
                            <p className="text-xs text-gray-600">Total Goals</p>
                          </div>
                          <div className="text-center">
                            <p className="text-2xl font-bold text-green-600">{plan.goalStats.completed}</p>
                            <p className="text-xs text-gray-600">Completed</p>
                          </div>
                          <div className="text-center">
                            <p className="text-2xl font-bold text-blue-600">{plan.goalStats.in_progress}</p>
                            <p className="text-xs text-gray-600">In Progress</p>
                          </div>
                          <div className="text-center">
                            <p className="text-2xl font-bold text-gray-500">{plan.goalStats.not_started}</p>
                            <p className="text-xs text-gray-600">Not Started</p>
                          </div>
                        </div>

                        {plan.recentActivities > 0 && (
                          <div className="flex items-center justify-between pt-3 border-t">
                            <div className="flex items-center gap-2">
                              <Activity className="h-4 w-4 text-blue-500" />
                              <span className="text-sm text-gray-700">{plan.recentActivities} recent activities</span>
                            </div>
                            <Link to={`/development-plan/${plan.planId}`}>
                              <Button variant="outline" size="sm">
                                View Plan
                                <ChevronRight className="h-4 w-4 ml-1" />
                              </Button>
                            </Link>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* AI Processing Tab */}
          <TabsContent value="ai-processing" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Brain className="h-5 w-5 mr-2 text-purple-500" />
                  AI Activity Processing
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Alert className="border-blue-200 bg-blue-50">
                  <Zap className="h-4 w-4" />
                  <AlertDescription>
                    <p className="font-medium mb-2">How AI Processing Works:</p>
                    <ul className="list-disc list-inside space-y-1 text-sm">
                      <li>AI analyzes your completed activities (courses, webinars, assessments, coaching sessions)</li>
                      <li>Identifies relevant connections to your development goals</li>
                      <li>Calculates progress contributions and suggests next milestones</li>
                      <li>Updates goal progress automatically based on activity relevance</li>
                    </ul>
                  </AlertDescription>
                </Alert>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Card>
                    <CardContent className="p-4 text-center">
                      <Activity className="h-8 w-8 text-blue-500 mx-auto mb-2" />
                      <p className="text-2xl font-bold text-gray-900">{analytics?.totalActivities || 0}</p>
                      <p className="text-sm text-gray-600">Total Activities</p>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent className="p-4 text-center">
                      <Brain className="h-8 w-8 text-green-500 mx-auto mb-2" />
                      <p className="text-2xl font-bold text-green-600">{analytics?.aiProcessedActivities || 0}</p>
                      <p className="text-sm text-gray-600">AI Processed</p>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent className="p-4 text-center">
                      <Clock className="h-8 w-8 text-amber-500 mx-auto mb-2" />
                      <p className="text-2xl font-bold text-amber-600">
                        {(analytics?.totalActivities || 0) - (analytics?.aiProcessedActivities || 0)}
                      </p>
                      <p className="text-sm text-gray-600">Pending</p>
                    </CardContent>
                  </Card>
                </div>

                <div className="flex items-center justify-center pt-4">
                  <Button
                    onClick={() => processPendingActivities.mutate()}
                    disabled={processPendingActivities.isPending}
                    size="lg"
                    data-testid="button-process-pending"
                  >
                    {processPendingActivities.isPending ? (
                      <>
                        <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                        Processing Activities...
                      </>
                    ) : (
                      <>
                        <Brain className="h-5 w-5 mr-2" />
                        Process Pending Activities
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </ModernDashboardLayout>
  );
}
