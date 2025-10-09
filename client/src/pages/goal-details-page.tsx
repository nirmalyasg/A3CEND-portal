import { useParams, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { 
  Target, 
  ArrowLeft, 
  TrendingUp, 
  Calendar,
  Activity,
  CheckCircle,
  Clock,
  Brain,
  Zap,
  BookOpen,
  Video,
  Users,
  Award
} from "lucide-react";
import { format } from "date-fns";

interface GoalDetails {
  id: number;
  title: string;
  description: string;
  status: string;
  priority: string;
  progress: number;
  targetDate: string;
  planId: number;
  planTitle: string;
  createdAt: string;
}

interface LinkedActivity {
  id: number;
  activityType: string;
  description: string;
  timestamp: string;
  duration?: number;
  progressContribution: number;
  relevanceScore: number;
  aiInsights?: string;
  metadata?: any;
}

const ACTIVITY_CONFIGS: Record<string, { icon: any; color: string; label: string }> = {
  course_complete: { icon: BookOpen, color: "bg-green-100 text-green-800", label: "Course" },
  webinar_attend: { icon: Video, color: "bg-orange-100 text-orange-800", label: "Webinar" },
  coaching_session_attend: { icon: Users, color: "bg-indigo-100 text-indigo-800", label: "Coaching" },
  assessment_complete: { icon: CheckCircle, color: "bg-purple-100 text-purple-800", label: "Assessment" },
  ai_scenario_complete: { icon: Brain, color: "bg-blue-100 text-blue-800", label: "AI Scenario" },
  goal_create: { icon: Target, color: "bg-teal-100 text-teal-800", label: "Goal Created" },
};

export default function GoalDetailsPage() {
  const params = useParams();
  const goalId = params.goalId;
  const { user } = useAuth();

  console.log('[Goal Details] Page loaded with goalId:', goalId);
  console.log('[Goal Details] Full params:', params);
  console.log('[Goal Details] User:', user);

  // Simple render test
  if (!goalId) {
    return (
      <ModernDashboardLayout userType={user?.userType || "learner"}>
        <div className="p-8">
          <h1 className="text-2xl font-bold text-red-600">ERROR: No goal ID found in URL</h1>
          <p>Params: {JSON.stringify(params)}</p>
        </div>
      </ModernDashboardLayout>
    );
  }

  // Fetch goal details
  const { data: goalResponse, isLoading: isLoadingGoal, error: goalError } = useQuery<{ success: boolean; data: GoalDetails }>({
    queryKey: [`/api/activity-tracking/goals/${goalId}/details`],
    enabled: !!goalId,
  });

  // Fetch linked activities
  const { data: activitiesResponse, isLoading: isLoadingActivities } = useQuery<{ 
    success: boolean; 
    data: { activities: LinkedActivity[]; totalContribution: number; activityCount: number }
  }>({
    queryKey: [`/api/activity-tracking/goals/${goalId}/activities`],
    enabled: !!goalId,
  });

  console.log('[Goal Details] Goal response:', goalResponse);
  console.log('[Goal Details] Goal error:', goalError);
  console.log('[Goal Details] Loading:', isLoadingGoal);

  const goal = goalResponse?.data;
  const activitiesData = activitiesResponse?.data;

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed": return "bg-green-500";
      case "in_progress": return "bg-blue-500";
      case "not_started": return "bg-gray-400";
      default: return "bg-gray-400";
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high": return "bg-red-100 text-red-800";
      case "medium": return "bg-yellow-100 text-yellow-800";
      case "low": return "bg-green-100 text-green-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  if (isLoadingGoal) {
    return (
      <ModernDashboardLayout userType={user?.userType || "learner"}>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <Activity className="h-12 w-12 text-gray-400 mx-auto mb-4 animate-pulse" />
            <p className="text-gray-600">Loading goal details...</p>
          </div>
        </div>
      </ModernDashboardLayout>
    );
  }

  if (!goal) {
    return (
      <ModernDashboardLayout userType={user?.userType || "learner"}>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <Target className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600">Goal not found</p>
          </div>
        </div>
      </ModernDashboardLayout>
    );
  }

  return (
    <ModernDashboardLayout userType={user?.userType || "learner"}>
      <div className="space-y-6">
        {/* Header with Back Button */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Link href={`/development-plan/${goal.planId}`}>
              <Button variant="outline" size="sm">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Plan
              </Button>
            </Link>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">{goal.title}</h1>
              <p className="text-sm text-gray-600 mt-1">From: {goal.planTitle}</p>
            </div>
          </div>
          <Badge className={`${getStatusColor(goal.status)} text-white border-0`}>
            {goal.status === "in_progress" ? "In Progress" : goal.status === "not_started" ? "Not Started" : "Completed"}
          </Badge>
        </div>

        {/* Goal Overview Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Target className="h-5 w-5 mr-2 text-blue-500" />
              Goal Overview
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {goal.description && (
              <div>
                <h3 className="text-sm font-medium text-gray-700 mb-1">Description</h3>
                <p className="text-gray-600">{goal.description}</p>
              </div>
            )}
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <h3 className="text-sm font-medium text-gray-700 mb-1">Progress</h3>
                <div className="flex items-center space-x-2">
                  <Progress value={goal.progress} className="flex-1" />
                  <span className="text-sm font-bold text-blue-600">{goal.progress}%</span>
                </div>
              </div>
              
              <div>
                <h3 className="text-sm font-medium text-gray-700 mb-1">Priority</h3>
                <Badge className={getPriorityColor(goal.priority)}>
                  {goal.priority && goal.priority.charAt(0).toUpperCase() + goal.priority.slice(1)}
                </Badge>
              </div>
              
              {goal.targetDate && (
                <div>
                  <h3 className="text-sm font-medium text-gray-700 mb-1">Target Date</h3>
                  <div className="flex items-center space-x-1 text-gray-600">
                    <Calendar className="h-4 w-4" />
                    <span className="text-sm">{format(new Date(goal.targetDate), "MMM dd, yyyy")}</span>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Progress Summary Card */}
        {activitiesData && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <TrendingUp className="h-5 w-5 mr-2 text-green-500" />
                Progress Summary
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="text-center p-4 bg-blue-50 rounded-lg">
                  <Activity className="h-8 w-8 text-blue-600 mx-auto mb-2" />
                  <div className="text-2xl font-bold text-blue-600">{activitiesData.activityCount}</div>
                  <div className="text-sm text-gray-600">Linked Activities</div>
                </div>
                <div className="text-center p-4 bg-green-50 rounded-lg">
                  <Zap className="h-8 w-8 text-green-600 mx-auto mb-2" />
                  <div className="text-2xl font-bold text-green-600">{activitiesData.totalContribution}%</div>
                  <div className="text-sm text-gray-600">Total Contribution</div>
                </div>
                <div className="text-center p-4 bg-purple-50 rounded-lg">
                  <Award className="h-8 w-8 text-purple-600 mx-auto mb-2" />
                  <div className="text-2xl font-bold text-purple-600">{goal.progress}%</div>
                  <div className="text-sm text-gray-600">Current Progress</div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Linked Activities */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Activity className="h-5 w-5 mr-2 text-blue-500" />
              Activities Contributing to This Goal
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoadingActivities ? (
              <div className="text-center py-8">
                <Activity className="h-8 w-8 text-gray-400 mx-auto mb-2 animate-pulse" />
                <p className="text-gray-600">Loading activities...</p>
              </div>
            ) : !activitiesData?.activities || activitiesData.activities.length === 0 ? (
              <div className="text-center py-8">
                <Activity className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No Activities Yet</h3>
                <p className="text-gray-600">
                  Complete courses, attend webinars, or engage in AI scenarios to contribute to this goal's progress.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {activitiesData.activities.map((activity) => {
                  const config = ACTIVITY_CONFIGS[activity.activityType] || { 
                    icon: Activity, 
                    color: "bg-gray-100 text-gray-800", 
                    label: activity.activityType 
                  };
                  const IconComponent = config.icon;
                  
                  return (
                    <div key={activity.id} className="border-l-4 border-blue-500 bg-blue-50 rounded-r-lg p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex items-start space-x-3 flex-1">
                          <div className={`p-2 rounded-full ${config.color}`}>
                            <IconComponent className="h-4 w-4" />
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center space-x-2 mb-1">
                              <h4 className="font-medium text-gray-900">{activity.description}</h4>
                              <Badge variant="secondary" className="text-xs">
                                {config.label}
                              </Badge>
                            </div>
                            <div className="flex items-center space-x-4 text-sm text-gray-600">
                              <div className="flex items-center space-x-1">
                                <Clock className="h-3 w-3" />
                                <span>{format(new Date(activity.timestamp), "MMM dd, yyyy")}</span>
                              </div>
                              {activity.duration && activity.duration > 0 && (
                                <span>{activity.duration} mins</span>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center space-x-4">
                          <div className="text-right">
                            <div className="text-sm font-bold text-green-600">+{activity.progressContribution}%</div>
                            <div className="text-xs text-gray-500">progress</div>
                          </div>
                          <div className="text-right">
                            <div className="text-sm font-bold text-blue-600">{activity.relevanceScore}%</div>
                            <div className="text-xs text-gray-500">relevance</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </ModernDashboardLayout>
  );
}
