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
import {CoachingTab} from "./coaching-tab";
import type { SessionData } from "./types";
import { MessageSquare, BarChart3, RefreshCw } from "lucide-react";
import { useNavigate } from "react-router-dom";
interface AnalyticsDashboardProps {
  sessionData: SessionData;
 }

export function AnalyticsDashboard({ sessionData}: AnalyticsDashboardProps) {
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
 