import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Brain, 
  MessageSquare, 
  Bell, 
  TrendingUp, 
  FileText, 
  Settings,
  CheckCircle,
  Clock,
  AlertCircle,
  Sparkles,
  Target,
  Calendar
} from "lucide-react";
import { format } from "date-fns";
import { useState } from "react";

interface AiDashboardData {
  recentSummaries: Array<{
    id: number;
    sessionId: number;
    summaryContent: string;
    sentiment: "positive" | "neutral" | "negative";
    createdAt: string;
    sessionTopic: string;
  }>;
  pendingQuestions: Array<{
    id: number;
    questionText: string;
    questionType: string;
    createdAt: string;
  }>;
  activeNudges: Array<{
    id: number;
    title: string;
    content: string;
    nudgeType: string;
    priority: "low" | "medium" | "high";
    scheduledFor: string;
  }>;
  currentWeekSnapshot: {
    id: number;
    snapshotData: {
      sessions: {
        count: number;
        totalDuration: number;
        topics: string[];
        completionRate: number;
      };
      goals: {
        totalGoals: number;
        activeGoals: number;
        completedGoals: number;
        averageProgress: number;
      };
      actionItems: {
        total: number;
        completed: number;
        overdue: number;
        completionRate: number;
      };
      engagement: {
        score: number;
        loginDays: number;
        activeDays: number;
      };
      aiTip: string;
      recommendations: string[];
    };
  } | null;
  stats: {
    totalSummaries: number;
    pendingQuestions: number;
    activeNudges: number;
    hasWeeklySnapshot: boolean;
  };
}

export function AiAssistantDashboard() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("overview");

  // Fetch AI dashboard data
  const { data: dashboardData, isLoading } = useQuery<{ dashboard: AiDashboardData }>({
    queryKey: ["/api/ai-assistant/dashboard"],
  });

  // Mutation to mark nudge as seen
  const markNudgeSeenMutation = useMutation({
    mutationFn: async (nudgeId: number) => {
      const response = await fetch(`/api/ai-assistant/nudges/${nudgeId}/seen`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ai-assistant/dashboard"] });
    },
  });

  // Mutation to answer a question
  const answerQuestionMutation = useMutation({
    mutationFn: async ({ questionId, answer }: { questionId: number; answer: string }) => {
      const response = await fetch(`/api/ai-assistant/questions/${questionId}/answer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answer }),
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ai-assistant/dashboard"] });
    },
  });

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5" />
            AI Coaching Assistant
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center p-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const dashboard = dashboardData?.dashboard;

  if (!dashboard) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5" />
            AI Coaching Assistant
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">No AI assistant data available.</p>
        </CardContent>
      </Card>
    );
  }

  const getSentimentColor = (sentiment: string) => {
    switch (sentiment) {
      case "positive": return "bg-green-100 text-green-800";
      case "negative": return "bg-red-100 text-red-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high": return "bg-red-100 text-red-800";
      case "medium": return "bg-yellow-100 text-yellow-800";
      default: return "bg-blue-100 text-blue-800";
    }
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Brain className="h-5 w-5" />
          AI Coaching Assistant
          <Badge variant="secondary" className="ml-auto">
            <Sparkles className="h-3 w-3 mr-1" />
            Beta
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="summaries">Summaries</TabsTrigger>
            <TabsTrigger value="insights">Insights</TabsTrigger>
            <TabsTrigger value="nudges">Nudges</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-4">
            {/* Quick Stats */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-blue-50 p-3 rounded-lg">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-blue-600" />
                  <span className="text-sm font-medium">Summaries</span>
                </div>
                <p className="text-2xl font-bold text-blue-900">{dashboard.stats.totalSummaries}</p>
              </div>
              <div className="bg-purple-50 p-3 rounded-lg">
                <div className="flex items-center gap-2">
                  <MessageSquare className="h-4 w-4 text-purple-600" />
                  <span className="text-sm font-medium">Questions</span>
                </div>
                <p className="text-2xl font-bold text-purple-900">{dashboard.stats.pendingQuestions}</p>
              </div>
              <div className="bg-orange-50 p-3 rounded-lg">
                <div className="flex items-center gap-2">
                  <Bell className="h-4 w-4 text-orange-600" />
                  <span className="text-sm font-medium">Nudges</span>
                </div>
                <p className="text-2xl font-bold text-orange-900">{dashboard.stats.activeNudges}</p>
              </div>
              <div className="bg-green-50 p-3 rounded-lg">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-green-600" />
                  <span className="text-sm font-medium">Weekly</span>
                </div>
                <p className="text-2xl font-bold text-green-900">
                  {dashboard.stats.hasWeeklySnapshot ? "Ready" : "Pending"}
                </p>
              </div>
            </div>

            {/* Weekly Snapshot */}
            {dashboard.currentWeekSnapshot && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Calendar className="h-4 w-4" />
                    This Week's Progress
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <h4 className="font-medium text-sm">Sessions</h4>
                      <p className="text-2xl font-bold">{dashboard.currentWeekSnapshot.snapshotData.sessions.count}</p>
                      <p className="text-xs text-muted-foreground">
                        {dashboard.currentWeekSnapshot.snapshotData.sessions.totalDuration} min total
                      </p>
                    </div>
                    <div className="space-y-2">
                      <h4 className="font-medium text-sm">Goal Progress</h4>
                      <p className="text-2xl font-bold">
                        {Math.round(dashboard.currentWeekSnapshot.snapshotData.goals.averageProgress)}%
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {dashboard.currentWeekSnapshot.snapshotData.goals.activeGoals} active goals
                      </p>
                    </div>
                    <div className="space-y-2">
                      <h4 className="font-medium text-sm">Action Items</h4>
                      <p className="text-2xl font-bold">
                        {Math.round(dashboard.currentWeekSnapshot.snapshotData.actionItems.completionRate)}%
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {dashboard.currentWeekSnapshot.snapshotData.actionItems.completed} / {dashboard.currentWeekSnapshot.snapshotData.actionItems.total} completed
                      </p>
                    </div>
                  </div>
                  
                  {dashboard.currentWeekSnapshot.snapshotData.aiTip && (
                    <div className="mt-4 p-3 bg-blue-50 rounded-lg">
                      <h4 className="font-medium text-sm mb-2 flex items-center gap-2">
                        <Sparkles className="h-4 w-4" />
                        AI Tip for This Week
                      </h4>
                      <p className="text-sm">{dashboard.currentWeekSnapshot.snapshotData.aiTip}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Active Nudges Preview */}
            {dashboard.activeNudges.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Bell className="h-4 w-4" />
                    Active Nudges
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {dashboard.activeNudges.slice(0, 3).map((nudge) => (
                      <div key={nudge.id} className="flex items-start justify-between p-3 bg-gray-50 rounded-lg">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h4 className="font-medium text-sm">{nudge.title}</h4>
                            <Badge className={getPriorityColor(nudge.priority)} variant="secondary">
                              {nudge.priority}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">{nudge.content}</p>
                          <p className="text-xs text-muted-foreground mt-1">
                            {format(new Date(nudge.scheduledFor), "MMM d, h:mm a")}
                          </p>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => markNudgeSeenMutation.mutate(nudge.id)}
                        >
                          <CheckCircle className="h-3 w-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="summaries" className="space-y-4">
            <div className="space-y-4">
              {dashboard.recentSummaries.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">No session summaries available yet.</p>
              ) : (
                dashboard.recentSummaries.map((summary) => (
                  <Card key={summary.id}>
                    <CardContent className="pt-4">
                      <div className="flex items-start justify-between mb-2">
                        <h4 className="font-medium">{summary.sessionTopic}</h4>
                        <Badge className={getSentimentColor(summary.sentiment)} variant="secondary">
                          {summary.sentiment}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground mb-2">{summary.summaryContent}</p>
                      <p className="text-xs text-muted-foreground">
                        {format(new Date(summary.createdAt), "MMM d, yyyy")}
                      </p>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </TabsContent>

          <TabsContent value="insights" className="space-y-4">
            <div className="space-y-4">
              {dashboard.pendingQuestions.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">No reflection questions available.</p>
              ) : (
                dashboard.pendingQuestions.map((question) => (
                  <Card key={question.id}>
                    <CardContent className="pt-4">
                      <div className="flex items-start justify-between mb-2">
                        <h4 className="font-medium text-sm">Reflection Question</h4>
                        <Badge variant="outline">{question.questionType}</Badge>
                      </div>
                      <p className="text-sm mb-4">{question.questionText}</p>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          onClick={() => {
                            const answer = prompt("Your reflection:");
                            if (answer) {
                              answerQuestionMutation.mutate({ questionId: question.id, answer });
                            }
                          }}
                        >
                          Reflect
                        </Button>
                        <Button size="sm" variant="outline">
                          Skip
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </TabsContent>

          <TabsContent value="nudges" className="space-y-4">
            <div className="space-y-4">
              {dashboard.activeNudges.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">No active nudges.</p>
              ) : (
                dashboard.activeNudges.map((nudge) => (
                  <Card key={nudge.id}>
                    <CardContent className="pt-4">
                      <div className="flex items-start justify-between mb-2">
                        <h4 className="font-medium">{nudge.title}</h4>
                        <div className="flex gap-2">
                          <Badge className={getPriorityColor(nudge.priority)} variant="secondary">
                            {nudge.priority}
                          </Badge>
                          <Badge variant="outline">{nudge.nudgeType}</Badge>
                        </div>
                      </div>
                      <p className="text-sm text-muted-foreground mb-2">{nudge.content}</p>
                      <div className="flex items-center justify-between">
                        <p className="text-xs text-muted-foreground">
                          <Clock className="h-3 w-3 inline mr-1" />
                          {format(new Date(nudge.scheduledFor), "MMM d, h:mm a")}
                        </p>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => markNudgeSeenMutation.mutate(nudge.id)}
                          >
                            Mark as Seen
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}