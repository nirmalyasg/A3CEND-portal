import DashboardLayout from "@/components/layout/dashboard-layout";
import { AiAssistantDashboard } from "@/components/ai-assistant/ai-assistant-dashboard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Brain, 
  Settings, 
  MessageSquare, 
  Target,
  Bell,
  Activity,
  TrendingUp,
  Calendar,
  Save,
  Sparkles
} from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

interface AiSettings {
  id: number;
  enableSessionSummaries: boolean;
  enableReflectiveQuestions: boolean;
  enableGoalNudges: boolean;
  enableWeeklySnapshots: boolean;
  summaryStyle: string;
  questionFrequency: string;
  nudgeFrequency: string;
  preferences: {
    summaryFormat: string;
    focusAreas: string[];
    reminderTiming: string;
    communicationStyle: string;
  };
}

export default function AiAssistantPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("dashboard");

  // Fetch AI settings
  const { data: settingsData, isLoading: settingsLoading } = useQuery<{ settings: AiSettings | null }>({
    queryKey: ["/api/ai-assistant/settings"],
  });

  // Settings form state
  const [settings, setSettings] = useState<Partial<AiSettings>>({});

  // Update settings mutation
  const updateSettingsMutation = useMutation({
    mutationFn: async (newSettings: Partial<AiSettings>) => {
      const response = await fetch("/api/ai-assistant/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newSettings),
      });
      if (!response.ok) throw new Error("Failed to update settings");
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Settings updated",
        description: "Your AI assistant preferences have been saved.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/ai-assistant/settings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/ai-assistant/dashboard"] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update settings. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Test AI functionality mutation
  const testAiMutation = useMutation({
    mutationFn: async (testType: string) => {
      const response = await fetch(`/api/ai-assistant/test/${testType}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      if (!response.ok) throw new Error("Test failed");
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Test successful",
        description: data.message || "AI functionality is working correctly.",
      });
    },
    onError: () => {
      toast({
        title: "Test failed",
        description: "AI functionality test failed. Please check your configuration.",
        variant: "destructive",
      });
    },
  });

  const currentSettings = settingsData?.settings || settings;

  const handleSettingChange = (key: keyof AiSettings, value: any) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  const handlePreferenceChange = (key: string, value: any) => {
    setSettings(prev => ({
      ...prev,
      preferences: {
        ...prev.preferences,
        [key]: value
      }
    }));
  };

  const saveSettings = () => {
    updateSettingsMutation.mutate(settings);
  };

  return (
    <DashboardLayout>
      <div className="container mx-auto p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <Brain className="h-8 w-8" />
              AI Coaching Assistant
            </h1>
            <p className="text-muted-foreground">
              Enhance your coaching experience with AI-powered insights and automation
            </p>
          </div>
          <Badge variant="secondary" className="flex items-center gap-1">
            <Sparkles className="h-3 w-3" />
            Beta Feature
          </Badge>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
            <TabsTrigger value="settings">Settings</TabsTrigger>
            <TabsTrigger value="analytics">Analytics</TabsTrigger>
          </TabsList>

          <TabsContent value="dashboard" className="space-y-6">
            <AiAssistantDashboard />
          </TabsContent>

          <TabsContent value="settings" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Core Features */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Settings className="h-5 w-5" />
                    Core Features
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Session Summaries</Label>
                      <p className="text-sm text-muted-foreground">
                        Automatically generate AI summaries after coaching sessions
                      </p>
                    </div>
                    <Switch
                      checked={currentSettings.enableSessionSummaries || false}
                      onCheckedChange={(checked) => handleSettingChange('enableSessionSummaries', checked)}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Reflective Questions</Label>
                      <p className="text-sm text-muted-foreground">
                        Generate personalized reflection questions
                      </p>
                    </div>
                    <Switch
                      checked={currentSettings.enableReflectiveQuestions || false}
                      onCheckedChange={(checked) => handleSettingChange('enableReflectiveQuestions', checked)}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Goal Nudges</Label>
                      <p className="text-sm text-muted-foreground">
                        Smart reminders and goal progress nudges
                      </p>
                    </div>
                    <Switch
                      checked={currentSettings.enableGoalNudges || false}
                      onCheckedChange={(checked) => handleSettingChange('enableGoalNudges', checked)}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Weekly Snapshots</Label>
                      <p className="text-sm text-muted-foreground">
                        Weekly progress and insights reports
                      </p>
                    </div>
                    <Switch
                      checked={currentSettings.enableWeeklySnapshots || false}
                      onCheckedChange={(checked) => handleSettingChange('enableWeeklySnapshots', checked)}
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Preferences */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <MessageSquare className="h-5 w-5" />
                    Preferences
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label>Summary Style</Label>
                    <select
                      className="w-full border border-input bg-background px-3 py-2 text-sm ring-offset-background rounded-md"
                      value={currentSettings.summaryStyle || "detailed"}
                      onChange={(e) => handleSettingChange('summaryStyle', e.target.value)}
                    >
                      <option value="brief">Brief</option>
                      <option value="detailed">Detailed</option>
                      <option value="action-focused">Action-Focused</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <Label>Question Frequency</Label>
                    <select
                      className="w-full border border-input bg-background px-3 py-2 text-sm ring-offset-background rounded-md"
                      value={currentSettings.questionFrequency || "weekly"}
                      onChange={(e) => handleSettingChange('questionFrequency', e.target.value)}
                    >
                      <option value="daily">Daily</option>
                      <option value="weekly">Weekly</option>
                      <option value="bi-weekly">Bi-Weekly</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <Label>Nudge Frequency</Label>
                    <select
                      className="w-full border border-input bg-background px-3 py-2 text-sm ring-offset-background rounded-md"
                      value={currentSettings.nudgeFrequency || "smart"}
                      onChange={(e) => handleSettingChange('nudgeFrequency', e.target.value)}
                    >
                      <option value="minimal">Minimal</option>
                      <option value="smart">Smart</option>
                      <option value="frequent">Frequent</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <Label>Communication Style</Label>
                    <select
                      className="w-full border border-input bg-background px-3 py-2 text-sm ring-offset-background rounded-md"
                      value={currentSettings.preferences?.communicationStyle || "supportive"}
                      onChange={(e) => handlePreferenceChange('communicationStyle', e.target.value)}
                    >
                      <option value="supportive">Supportive</option>
                      <option value="direct">Direct</option>
                      <option value="analytical">Analytical</option>
                      <option value="motivational">Motivational</option>
                    </select>
                  </div>
                </CardContent>
              </Card>

              {/* Advanced Settings */}
              <Card className="lg:col-span-2">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Target className="h-5 w-5" />
                    Focus Areas & Advanced Settings
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label>Focus Areas (comma-separated)</Label>
                    <Textarea
                      placeholder="e.g., Leadership, Communication, Time Management"
                      value={currentSettings.preferences?.focusAreas?.join(', ') || ''}
                      onChange={(e) => {
                        const areas = e.target.value.split(',').map(s => s.trim()).filter(Boolean);
                        handlePreferenceChange('focusAreas', areas);
                      }}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Reminder Timing</Label>
                      <select
                        className="w-full border border-input bg-background px-3 py-2 text-sm ring-offset-background rounded-md"
                        value={currentSettings.preferences?.reminderTiming || "morning"}
                        onChange={(e) => handlePreferenceChange('reminderTiming', e.target.value)}
                      >
                        <option value="morning">Morning (9 AM)</option>
                        <option value="afternoon">Afternoon (2 PM)</option>
                        <option value="evening">Evening (6 PM)</option>
                      </select>
                    </div>

                    <div className="space-y-2">
                      <Label>Summary Format</Label>
                      <select
                        className="w-full border border-input bg-background px-3 py-2 text-sm ring-offset-background rounded-md"
                        value={currentSettings.preferences?.summaryFormat || "narrative"}
                        onChange={(e) => handlePreferenceChange('summaryFormat', e.target.value)}
                      >
                        <option value="narrative">Narrative</option>
                        <option value="bullet-points">Bullet Points</option>
                        <option value="structured">Structured</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex justify-between pt-4">
                    <div className="space-x-2">
                      <Button
                        variant="outline"
                        onClick={() => testAiMutation.mutate('summary')}
                        disabled={testAiMutation.isPending}
                      >
                        Test Summary
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => testAiMutation.mutate('question')}
                        disabled={testAiMutation.isPending}
                      >
                        Test Questions
                      </Button>
                    </div>
                    <Button
                      onClick={saveSettings}
                      disabled={updateSettingsMutation.isPending}
                      className="flex items-center gap-2"
                    >
                      <Save className="h-4 w-4" />
                      Save Settings
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="analytics" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-2">
                    <Activity className="h-4 w-4 text-blue-600" />
                    <span className="text-sm font-medium">AI Usage</span>
                  </div>
                  <p className="text-2xl font-bold text-blue-900">87%</p>
                  <p className="text-xs text-muted-foreground">This month</p>
                </CardContent>
              </Card>
              
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-green-600" />
                    <span className="text-sm font-medium">Insights Generated</span>
                  </div>
                  <p className="text-2xl font-bold text-green-900">24</p>
                  <p className="text-xs text-muted-foreground">Last 7 days</p>
                </CardContent>
              </Card>
              
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-2">
                    <Bell className="h-4 w-4 text-orange-600" />
                    <span className="text-sm font-medium">Nudges Sent</span>
                  </div>
                  <p className="text-2xl font-bold text-orange-900">12</p>
                  <p className="text-xs text-muted-foreground">This week</p>
                </CardContent>
              </Card>
              
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-purple-600" />
                    <span className="text-sm font-medium">Snapshots</span>
                  </div>
                  <p className="text-2xl font-bold text-purple-900">4</p>
                  <p className="text-xs text-muted-foreground">Generated</p>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>AI Performance Metrics</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-sm">Summary Accuracy</span>
                      <span className="text-sm">92%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div className="bg-blue-600 h-2 rounded-full" style={{ width: '92%' }}></div>
                    </div>
                  </div>
                  
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-sm">Question Relevance</span>
                      <span className="text-sm">88%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div className="bg-green-600 h-2 rounded-full" style={{ width: '88%' }}></div>
                    </div>
                  </div>
                  
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-sm">Nudge Effectiveness</span>
                      <span className="text-sm">76%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div className="bg-purple-600 h-2 rounded-full" style={{ width: '76%' }}></div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}