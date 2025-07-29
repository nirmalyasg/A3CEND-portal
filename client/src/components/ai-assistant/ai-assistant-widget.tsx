import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Brain, 
  MessageSquare, 
  Bell, 
  TrendingUp, 
  ArrowRight,
  Sparkles
} from "lucide-react";
import { Link } from "react-router-dom";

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
  stats: {
    totalSummaries: number;
    pendingQuestions: number;
    activeNudges: number;
    hasWeeklySnapshot: boolean;
  };
}

export function AiAssistantWidget() {
  // Fetch AI dashboard data
  const { data: dashboardData, isLoading } = useQuery<{ dashboard: AiDashboardData }>({
    queryKey: ["/api/ai-assistant/dashboard"],
  });

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5" />
            AI Assistant
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center p-4">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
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
            AI Assistant
            <Badge variant="secondary" className="ml-auto">
              <Sparkles className="h-3 w-3 mr-1" />
              New
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-4">
            <p className="text-muted-foreground mb-4">
              Your AI coaching assistant is ready to help enhance your coaching experience.
            </p>
            <Link to="/ai-assistant">
              <Button className="w-full">
                Get Started
                <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    );
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high": return "bg-red-100 text-red-800";
      case "medium": return "bg-yellow-100 text-yellow-800";
      default: return "bg-blue-100 text-blue-800";
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Brain className="h-5 w-5" />
          AI Assistant
          <Badge variant="secondary" className="ml-auto">
            <Sparkles className="h-3 w-3 mr-1" />
            Active
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Quick Stats */}
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="p-2 bg-blue-50 rounded">
            <p className="text-lg font-bold text-blue-900">{dashboard.stats.totalSummaries}</p>
            <p className="text-xs text-blue-600">Summaries</p>
          </div>
          <div className="p-2 bg-purple-50 rounded">
            <p className="text-lg font-bold text-purple-900">{dashboard.stats.pendingQuestions}</p>
            <p className="text-xs text-purple-600">Questions</p>
          </div>
          <div className="p-2 bg-orange-50 rounded">
            <p className="text-lg font-bold text-orange-900">{dashboard.stats.activeNudges}</p>
            <p className="text-xs text-orange-600">Nudges</p>
          </div>
        </div>

        {/* Latest Activity */}
        <div className="space-y-3">
          {dashboard.recentSummaries.length > 0 && (
            <div>
              <h4 className="font-medium text-sm mb-2 flex items-center gap-1">
                <MessageSquare className="h-3 w-3" />
                Latest Summary
              </h4>
              <div className="p-2 bg-gray-50 rounded text-sm">
                <p className="text-muted-foreground line-clamp-2">
                  {dashboard.recentSummaries[0].summaryContent}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {dashboard.recentSummaries[0].sessionTopic}
                </p>
              </div>
            </div>
          )}

          {dashboard.activeNudges.length > 0 && (
            <div>
              <h4 className="font-medium text-sm mb-2 flex items-center gap-1">
                <Bell className="h-3 w-3" />
                Active Nudge
              </h4>
              <div className="p-2 bg-gray-50 rounded text-sm">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-medium">{dashboard.activeNudges[0].title}</span>
                  <Badge className={getPriorityColor(dashboard.activeNudges[0].priority)} variant="secondary">
                    {dashboard.activeNudges[0].priority}
                  </Badge>
                </div>
                <p className="text-muted-foreground line-clamp-2">
                  {dashboard.activeNudges[0].content}
                </p>
              </div>
            </div>
          )}

          {dashboard.pendingQuestions.length > 0 && (
            <div>
              <h4 className="font-medium text-sm mb-2 flex items-center gap-1">
                <TrendingUp className="h-3 w-3" />
                Reflection Question
              </h4>
              <div className="p-2 bg-gray-50 rounded text-sm">
                <p className="text-muted-foreground line-clamp-2">
                  {dashboard.pendingQuestions[0].questionText}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* View All Button */}
        <Link to="/ai-assistant">
          <Button variant="outline" className="w-full">
            View Full Dashboard
            <ArrowRight className="h-4 w-4 ml-2" />
          </Button>
        </Link>
      </CardContent>
    </Card>
  );
}