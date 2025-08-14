import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { 
  ArrowLeft,
  PlayCircle,
  BookOpen,
  Video,
  ClipboardList,
  Brain,
  Clock,
  Award,
  Target,
  CheckCircle
} from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface PersonalizedLearningPath {
  id: number;
  userId: number;
  title: string;
  description: string;
  pathData: {
    sequence: Array<{
      type: string;
      componentId: number;
      componentTitle: string;
      description: string;
      requiredForCompletion: boolean;
      estimatedDuration: number;
      difficulty: string;
      skills: string[];
      reasoning: string;
    }>;
    totalDuration: number;
    difficultyProgression: string;
  };
  status: string;
  progress: number;
  currentStep: number;
  aiInsights?: {
    strengths: string[];
    learningTips: string[];
    improvementAreas: string[];
    recommendedFocus: string[];
    estimatedCompletion: string;
  };
  createdAt: string;
}

const getComponentIcon = (type: string) => {
  switch (type) {
    case "course":
      return BookOpen;
    case "webinar":
      return Video;
    case "assessment":
      return ClipboardList;
    case "ai_practice":
      return Brain;
    default:
      return Target;
  }
};

const getComponentColor = (type: string) => {
  switch (type) {
    case "course":
      return "bg-blue-50 text-blue-600 border-blue-200";
    case "webinar":
      return "bg-green-50 text-green-600 border-green-200";
    case "assessment":
      return "bg-orange-50 text-orange-600 border-orange-200";
    case "ai_practice":
      return "bg-purple-50 text-purple-600 border-purple-200";
    default:
      return "bg-gray-50 text-gray-600 border-gray-200";
  }
};

export default function PersonalizedLearningPathDetails() {
  const { pathId } = useParams<{ pathId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const { data: pathResponse, isLoading, error } = useQuery<{ success: boolean; data: PersonalizedLearningPath }>({
    queryKey: ["/api/personalized-learning-paths", pathId],
    enabled: !!pathId,
    retry: 3,
    onError: (err) => {
      console.error("Error fetching personalized learning path:", err);
    },
    onSuccess: (data) => {
      console.log("Successfully fetched personalized learning path:", data);
    }
  });

  const path = pathResponse?.success ? pathResponse.data : null;

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-gray-200 rounded w-1/3"></div>
          <div className="h-64 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  if (error || !path) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Learning Path Not Found. The requested learning path could not be found.
          </AlertDescription>
        </Alert>
        <Button 
          variant="outline" 
          className="mt-4"
          onClick={() => navigate("/dashboard")}
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Dashboard
        </Button>
      </div>
    );
  }

  const totalDuration = path.pathData?.totalDuration || 0;
  const completedSteps = path.currentStep || 0;
  const totalSteps = path.pathData?.sequence?.length || 0;

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-6">
        <Button 
          variant="ghost" 
          className="mb-4"
          onClick={() => navigate("/dashboard")}
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Dashboard
        </Button>
        
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-bold mb-2">{path.title}</h1>
            <p className="text-lg text-muted-foreground mb-4">{path.description}</p>
            <div className="flex items-center gap-4 text-sm text-muted-foreground">
              <div className="flex items-center gap-1">
                <Clock className="w-4 h-4" />
                {Math.floor(totalDuration / 60)}h {totalDuration % 60}m total
              </div>
              <div className="flex items-center gap-1">
                <Target className="w-4 h-4" />
                {totalSteps} components
              </div>
              <Badge variant={path.status === "active" ? "default" : "secondary"}>
                {path.status}
              </Badge>
            </div>
          </div>
        </div>

        {/* Progress */}
        <div className="mt-6">
          <div className="flex justify-between text-sm mb-2">
            <span>Overall Progress</span>
            <span>{path.progress}% ({completedSteps}/{totalSteps} completed)</span>
          </div>
          <Progress value={path.progress} className="h-2" />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Learning Components */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="w-5 h-5" />
                Learning Components
              </CardTitle>
              <CardDescription>
                Follow this personalized sequence to achieve your learning goals
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {path.pathData.sequence.map((component, index) => {
                  const Icon = getComponentIcon(component.type);
                  const isCompleted = index < completedSteps;
                  const isCurrent = index === completedSteps;
                  const isLocked = index > completedSteps;

                  return (
                    <div
                      key={index}
                      className={`p-4 rounded-lg border transition-all ${
                        isCompleted ? "bg-green-50 border-green-200" :
                        isCurrent ? "bg-blue-50 border-blue-200 shadow-sm" :
                        "bg-gray-50 border-gray-200 opacity-60"
                      }`}
                    >
                      <div className="flex items-start gap-4">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                          isCompleted ? "bg-green-100 text-green-600" :
                          isCurrent ? "bg-blue-100 text-blue-600" :
                          "bg-gray-100 text-gray-400"
                        }`}>
                          {isCompleted ? <CheckCircle className="w-5 h-5" /> : <Icon className="w-5 h-5" />}
                        </div>
                        
                        <div className="flex-1">
                          <div className="flex items-start justify-between mb-2">
                            <div>
                              <h4 className="font-medium">{component.componentTitle}</h4>
                              <p className="text-sm text-muted-foreground">{component.description}</p>
                            </div>
                            <Badge variant="outline" className={getComponentColor(component.type)}>
                              {component.type}
                            </Badge>
                          </div>
                          
                          <div className="flex items-center gap-4 text-xs text-muted-foreground mb-2">
                            <span>{component.estimatedDuration} min</span>
                            <span className="capitalize">{component.difficulty}</span>
                            {component.requiredForCompletion && (
                              <Badge variant="secondary" className="text-xs">Required</Badge>
                            )}
                          </div>
                          
                          {component.reasoning && (
                            <p className="text-xs text-muted-foreground italic mb-3">
                              💡 {component.reasoning}
                            </p>
                          )}
                          
                          {component.skills && component.skills.length > 0 && (
                            <div className="flex flex-wrap gap-1 mb-3">
                              {component.skills.map((skill, skillIndex) => (
                                <Badge key={skillIndex} variant="outline" className="text-xs">
                                  {skill}
                                </Badge>
                              ))}
                            </div>
                          )}

                          {!isLocked && (
                            <Button
                              size="sm"
                              variant={isCurrent ? "default" : "outline"}
                              className="mt-2"
                              onClick={() => {
                                // Navigate to actual component
                                if (component.type === "course") {
                                  navigate(`/courses/${component.componentId}`);
                                } else if (component.type === "webinar") {
                                  navigate(`/webinars/${component.componentId}`);
                                } else if (component.type === "assessment") {
                                  navigate(`/assessments/${component.componentId}`);
                                } else if (component.type === "ai_practice") {
                                  navigate(`/ai-practice/${component.componentId}`);
                                }
                              }}
                            >
                              <PlayCircle className="w-4 h-4 mr-1" />
                              {isCurrent ? "Start" : isCompleted ? "Review" : "Continue"}
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* AI Insights Sidebar */}
        <div className="space-y-6">
          {path.aiInsights && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Brain className="w-5 h-5" />
                  AI Insights
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <h5 className="font-medium text-sm mb-2">Your Strengths</h5>
                  <ul className="text-xs space-y-1">
                    {path.aiInsights.strengths.map((strength, index) => (
                      <li key={index} className="flex items-center gap-2">
                        <Award className="w-3 h-3 text-green-500" />
                        {strength}
                      </li>
                    ))}
                  </ul>
                </div>
                
                <div>
                  <h5 className="font-medium text-sm mb-2">Learning Tips</h5>
                  <ul className="text-xs space-y-1">
                    {path.aiInsights.learningTips.map((tip, index) => (
                      <li key={index} className="flex items-start gap-2">
                        <Lightbulb className="w-3 h-3 text-yellow-500 mt-0.5" />
                        {tip}
                      </li>
                    ))}
                  </ul>
                </div>
                
                <div>
                  <h5 className="font-medium text-sm mb-2">Focus Areas</h5>
                  <ul className="text-xs space-y-1">
                    {path.aiInsights.recommendedFocus.map((focus, index) => (
                      <li key={index} className="flex items-center gap-2">
                        <Target className="w-3 h-3 text-blue-500" />
                        {focus}
                      </li>
                    ))}
                  </ul>
                </div>
                
                <div className="pt-2 border-t">
                  <p className="text-xs text-muted-foreground">
                    <Clock className="w-3 h-3 inline mr-1" />
                    Estimated completion: {path.aiInsights.estimatedCompletion}
                  </p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}