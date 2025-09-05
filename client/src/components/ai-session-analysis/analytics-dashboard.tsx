import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
// import { AudioPlayer } from "./audio-player"
import { TranscriptViewer } from "./transcript-viewer";
import { WordChoiceTab } from "./word-choice-tab";
import { ListeningTab } from "./listening-tab";
import { DeliveryTab } from "./delivery-tab";
import type { SessionData } from "./types";
import { MessageSquare, BarChart3, RefreshCw } from "lucide-react";
import { useNavigate } from "react-router-dom";
interface AnalyticsDashboardProps {
  sessionData: SessionData;
}

export function AnalyticsDashboard({ sessionData }: AnalyticsDashboardProps) {
  const navigate = useNavigate();
  const [currentTime, setCurrentTime] = useState(0);
  const [activeTab, setActiveTab] = useState("coaching");
  const [activeAnalyticsTab, setActiveAnalyticsTab] = useState("listening");

  const handleTimeUpdate = (time: number) => {
    setCurrentTime(time);
  };

  const handleSeekToTime = (time: number) => {
    setCurrentTime(time);
  };

  const handlePracticeAgain = () => {
    navigate(-1);
  };
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b bg-card">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                  <MessageSquare className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <h1 className="text-lg font-semibold">Session complete</h1>
                  <p className="text-sm text-muted-foreground">
                    Your score was:{" "}
                    <span className="font-medium">
                      {sessionData.analytics.overallScore}%
                    </span>
                  </p>
                </div>
              </div>
            </div>
            <Button
              onClick={handlePracticeAgain}
              variant="outline"
              className="text-primary border-primary hover:bg-gray-100 hover:text-primary"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Practice Again
            </Button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-6 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Audio Player and Transcript */}
          <div className="lg:col-span-1 space-y-6">
            {/* <AudioPlayer audioUrl={sessionData.audioUrl} onTimeUpdate={handleTimeUpdate} className="w-full" /> */}

            <div>
              <h3 className="text-sm font-medium mb-3">Transcript</h3>
              <TranscriptViewer
                transcript={sessionData.transcript}
                currentTime={currentTime}
                onSeekToTime={handleSeekToTime}
              />
            </div>
          </div>

          {/* Right Column - Analytics */}
          <div className="lg:col-span-2">
            <Tabs
              value={activeTab}
              onValueChange={setActiveTab}
              className="w-full"
            >
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger
                  value="coaching"
                  className="flex items-center space-x-2"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>
                    Coaching 
                    {/* (
                    {sessionData.analytics.feedback.growthAreas.length +
                      sessionData.analytics.feedback.strengths.length}
                    ) */}
                  </span>
                </TabsTrigger>
                <TabsTrigger
                  value="analytics"
                  className="flex items-center space-x-2"
                >
                  <BarChart3 className="w-4 h-4" />
                  <span>Analytics</span>
                </TabsTrigger>
              </TabsList>

              <TabsContent value="coaching" className="mt-6">
                <CoachingTab analytics={sessionData.analytics} />
              </TabsContent>

              <TabsContent value="analytics" className="mt-6">
                <Tabs
                  value={activeAnalyticsTab}
                  onValueChange={setActiveAnalyticsTab}
                  className="w-full"
                >
                  <TabsList className="grid w-full grid-cols-3">
                    <TabsTrigger value="word-choice">Word Choice</TabsTrigger>
                    <TabsTrigger value="listening">Listening</TabsTrigger>
                    <TabsTrigger value="delivery">Delivery</TabsTrigger>
                  </TabsList>

                  <TabsContent value="word-choice" className="mt-6">
                    <WordChoiceTab analytics={sessionData.analytics} />
                  </TabsContent>

                  <TabsContent value="listening" className="mt-6">
                    <ListeningTab analytics={sessionData.analytics} />
                  </TabsContent>

                  <TabsContent value="delivery" className="mt-6">
                    <DeliveryTab analytics={sessionData.analytics} />
                  </TabsContent>
                </Tabs>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </div>
    </div>
  );
}

// Coaching Tab Component
function CoachingTab({ analytics }: { analytics: any }) {
  return (
    <div className="space-y-6">
      {/* Active Listening */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base flex items-center space-x-2">
              <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
              <span>Active Listening</span>
            </CardTitle>
            {/* <Badge variant="secondary">1/5</Badge> */}
          </div>
        </CardHeader>
        <CardContent>
          {analytics.listening.activeListening ? (
            <p className="text-sm text-muted-foreground mb-4">
              You demonstrated active listening during this conversation
            </p>
          ) : (
            <p className="text-sm text-muted-foreground mb-4">
              You did not demonstrate active listening during this conversation
            </p>
          )}
          {/* <Button variant="outline" size="sm">
            Show in-depth insights
          </Button> */}
        </CardContent>
      </Card>

      {/* Feedback Sections */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Strengths */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center space-x-2">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <span>Strength</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm">{analytics.feedback.strengths[0]}</p>
          </CardContent>
        </Card>

        {/* Growth Area */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center space-x-2">
              <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
              <span>Growth Area</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm">{analytics.feedback.growthAreas[0]}</p>
          </CardContent>
        </Card>
      </div>

      {/* Follow-up Questions */}
      {analytics?.feedback?.followUpQuestions?.length ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center space-x-2">
              <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
              <span>Follow-up Questions</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm mb-4">
              Here are some follow-up questions you should be prepared for:
            </p>
            {analytics.feedback.followUpQuestions?.map((que, idx) => (
              <div className="bg-muted p-2 rounded-lg mb-2">
                <p
                  key={`que-${idx}`}
                  className="text-sm font-medium text-center"
                >
                  {que}
                </p>
              </div>
            ))}
            {/* <div className="flex justify-center mt-4">
              <Button size="sm">Practice</Button>
            </div> */}
          </CardContent>
        </Card>
      ) : null}

      {/* Tone */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center space-x-2">
            <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
            <span>Tone</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2 mb-4">
            {analytics.delivery.tone?.map((t) => (
              <Badge>{t}</Badge>
            ))}
            {/* <Badge
              variant={
                analytics.delivery.tone === "formal" ? "default" : "secondary"
              }
            >
              Formal
            </Badge>
            <Badge
              variant={
                analytics.delivery.tone === "formal" ? "default" : "secondary"
              }
            >
              Formal
            </Badge>
            <Badge
              variant={
                analytics.delivery.tone === "conversational"
                  ? "default"
                  : "secondary"
              }
            >
              Conversational
            </Badge>
            <Badge
              variant={
                analytics.delivery.tone === "enthusiastic"
                  ? "default"
                  : "secondary"
              }
            >
              Enthusiastic
            </Badge>
            <Badge
              variant={
                analytics.delivery.tone === "monotonous"
                  ? "default"
                  : "secondary"
              }
            >
              Monotonous
            </Badge> */}
          </div>
          {/* <Button variant="outline" size="sm">
            See more
          </Button> */}
        </CardContent>
      </Card>

      {/* Summary */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center space-x-2">
            <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
            <span>Summary</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm">{analytics.feedback.summary}</p>
          {/* <Button variant="outline" size="sm" className="mt-4 bg-transparent">
            See more
          </Button> */}
        </CardContent>
      </Card>

      {/* Pronunciation */}
      {(analytics.feedback.pronunciation.issues?.length > 0 ||
        analytics.feedback.pronunciation.suggestions?.length > 0) && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center space-x-2">
              <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
              <span>Pronunciation</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {analytics.feedback.pronunciation.issues?.map((issue, idx) => (
              <p key={`issue-${idx}`} className="text-sm">
                {issue}
              </p>
            ))}

            {analytics.feedback.pronunciation.suggestions?.length > 0 && (
              <div className="mt-2 space-y-1">
                {analytics.feedback.pronunciation.suggestions.map(
                  (sugg, idx) => (
                    <p
                      key={`sugg-${idx}`}
                      className="text-sm text-muted-foreground"
                    >
                      {sugg}
                    </p>
                  ),
                )}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
