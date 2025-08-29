import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AnalyticsDashboard } from "@/components/ai-session-analysis/analytics-dashboard";
import { Plus, BarChart3, List } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate, useSearchParams } from "react-router-dom";
import ModernDashboardLayout from "@/components/layouts/modern-dashboard-layout";
export default function SessionAnalysisPage() {
  const [searchParams] = useSearchParams();
  const [currentSession, setCurrentSession] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<"dashboard" | "sessions">(
    "dashboard",
  );
  const sessionId = searchParams.get("id");
  const navigate = useNavigate();

  const { data: sessions, isLoading } = useQuery({
    queryKey: ["sessions"],
    queryFn: async () => {
      const response = await fetch("/api/avatar/sessions");
      const data = await response.json();
      return data;
    },
  });

  const handleCreateNewSession = async () => {
    navigate("/avatar/practice");
  };

  const handleSessionSelect = (session: any) => {
    setCurrentSession(session);
    setActiveTab("dashboard");
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading your sessions...</p>
        </div>
      </div>
    );
  }

  return (
    <ModernDashboardLayout>
      <div className="">
        {/* Header */}
        <div className="border-b bg-card">
          <div className="container mx-auto px-6 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <h1 className="text-xl font-semibold">Session Analysis</h1>
                <div></div>
                {/* <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as any)}>
                <TabsList>
                  <TabsTrigger value="dashboard" className="flex items-center space-x-2">
                    <BarChart3 className="w-4 h-4" />
                    <span>Dashboard</span>
                  </TabsTrigger>
                  <TabsTrigger value="sessions" className="flex items-center space-x-2">
                    <List className="w-4 h-4" />
                    <span>Sessions</span>
                  </TabsTrigger>
                </TabsList>
              </Tabs> */}
              </div>
              <Button
                onClick={handleCreateNewSession}
                className="flex items-center space-x-2"
              >
                <Plus className="w-4 h-4" />
                <span>New Session</span>
              </Button>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="container mx-auto px-6 py-6">
          {session && <AnalyticsDashboard sessionData={session} />}
          {/* {activeTab === "dashboard" && (
          currentSession ? (
            <AnalyticsDashboard sessionData={currentSession} />
          ) : (
            <Card>
              <CardContent className="p-12 text-center">
                <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                  <BarChart3 className="w-8 h-8 text-muted-foreground" />
                </div>
                <h3 className="text-lg font-semibold mb-2">No Session Selected</h3>
                <p className="text-muted-foreground mb-6">
                  Create a new session or select an existing one to view analytics.
                </p>
                <Button onClick={handleCreateNewSession}>
                  <Plus className="w-4 h-4 mr-2" />
                  Create New Session
                </Button>
              </CardContent>
            </Card>
          )} */}
        </div>
      </div>
    </ModernDashboardLayout>
  );
}
