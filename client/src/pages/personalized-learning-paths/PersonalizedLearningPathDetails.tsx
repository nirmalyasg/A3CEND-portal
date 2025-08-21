import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams, useNavigate } from "react-router-dom";
import { useMemo, useEffect, useState } from "react";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { PersonalizedLearningPath } from "@shared/schema";
import { 
  ArrowLeft, BookOpen, Users, Award, Clock, Video, GraduationCap, 
  Users2, CheckCircle2, Edit, ExternalLink, Lightbulb, 
  CheckSquare, Circle, XCircle, AlertCircle, ChevronRight,
  Home, Mail, UserPlus, Briefcase, Settings, CreditCard, FileText, Brain, Star, Zap
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

export default function PersonalizedLearningPathDetails() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const params = useParams<{ id: string }>();
  const navigate = useNavigate();
  const pathId = params?.id ? parseInt(params.id) : null;

  const { data: pathData, isLoading } = useQuery({
    queryKey: [`/api/personalized-learning-paths/${pathId}`],
    enabled: !!pathId && !isNaN(pathId),
  });
  
  // Define path before using it in calculations
  const path = pathData as PersonalizedLearningPath;

  const getComponentIcon = (type: string) => {
    switch (type) {
      case 'course':
        return <BookOpen className="h-5 w-5 text-primary" />;
      case 'webinar':
        return <Video className="h-5 w-5 text-primary" />;
      case 'assessment':
        return <GraduationCap className="h-5 w-5 text-primary" />;
      case 'coaching_topic':
      case 'coaching_session':
        return <Users2 className="h-5 w-5 text-primary" />;
      case 'practice':
      case 'ai_practice':
        return <Brain className="h-5 w-5 text-primary" />;
      default:
        return <BookOpen className="h-5 w-5 text-primary" />;
    }
  };

  const getComponentTypeName = (type: string) => {
    switch (type) {
      case 'course':
        return 'Course';
      case 'webinar':
        return 'Webinar';
      case 'assessment':
        return 'Assessment';
      case 'coaching_topic':
        return 'Coaching Topic';
      case 'coaching_session':
        return 'Coaching Session';
      case 'practice':
      case 'ai_practice':
        return 'AI Practice';
      default:
        return 'Component';
    }
  };

  const handleComponentClick = (component: any) => {
    // Navigate to actual component
    if (component.type === "course") {
      navigate(`/courses/${component.componentId}`);
    } else if (component.type === "webinar") {
      navigate(`/webinars/${component.componentId}`);
    } else if (component.type === "assessment") {
      navigate(`/assessments/${component.componentId}`);
    } else if (component.type === "coaching_topic") {
      navigate(`/coaching-topics/${component.componentId}`);
    } else if (component.type === "coaching_session") {
      navigate(`/learning-path/component/${path.id}/${component.componentId}`);
    } else if (component.type === "practice" || component.type === "ai_practice") {
      navigate(`/avatar/practice/avatar-select?scenarioId=${component.componentId}`);
    }
  };

  if (isLoading) {
    return (
      <ModernDashboardLayout>
        <div className="w-full py-8 px-4">
          <div className="animate-pulse space-y-4">
            <div className="h-8 w-1/3 bg-muted rounded"></div>
            <div className="h-4 w-1/2 bg-muted rounded"></div>
            <div className="grid grid-cols-3 gap-4">
              <div className="h-32 bg-muted rounded"></div>
              <div className="h-32 bg-muted rounded"></div>
              <div className="h-32 bg-muted rounded"></div>
            </div>
          </div>
        </div>
      </ModernDashboardLayout>
    );
  }

  if (!path) {
    return (
      <ModernDashboardLayout>
        <div className="w-full py-8 px-4">
          <div className="text-center">
            <h1 className="text-2xl font-bold">Personalized Learning Path Not Found</h1>
            <p className="text-muted-foreground mt-2">The requested personalized learning path could not be found.</p>
            <Button onClick={() => navigate("/dashboard")} className="mt-4">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Dashboard
            </Button>
          </div>
        </div>
      </ModernDashboardLayout>
    );
  }

  return (
    <ModernDashboardLayout>
      <div className="p-6">
        {/* Breadcrumb Navigation */}
        <nav className="flex mb-6 text-sm" aria-label="Breadcrumb">
          <ol className="inline-flex items-center space-x-1 md:space-x-3">
            <li className="inline-flex items-center">
              <Button variant="link" className="p-0 h-auto text-gray-700 hover:text-primary" onClick={() => navigate("/dashboard")}>
                Dashboard
              </Button>
            </li>
            <li aria-current="page">
              <div className="flex items-center">
                <ChevronRight className="h-4 w-4 text-gray-400" />
                <span className="ml-1 text-gray-500 md:ml-2 font-medium">
                  {path.title}
                </span>
              </div>
            </li>
          </ol>
        </nav>

        {/* Learning Path Header with Title and Info Cards */}
        <div className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-lg p-6 mb-6 shadow-sm">
          <div className="flex flex-col md:flex-row justify-between items-start">
            <div className="mb-4 md:mb-0">
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-3xl font-bold">{path.title}</h1>
                <Badge variant="secondary" className="bg-white/20 text-white border-white/30">
                  <Brain className="h-3 w-3 mr-1" />
                  AI Generated
                </Badge>
                {path.generatedBy === "ai" && (
                  <Badge variant="secondary" className="bg-white/20 text-white border-white/30">
                    <Zap className="h-3 w-3 mr-1" />
                    Personalized
                  </Badge>
                )}
              </div>
              <p className="text-white/90 mt-2">{path.description}</p>
              
              {/* Quick info badges in header */}
              <div className="flex flex-wrap gap-3 mt-4">
                {path.pathData?.totalDuration && (
                  <div className="flex items-center gap-2 px-3 py-1 bg-white/20 backdrop-blur-sm rounded-md">
                    <Clock className="h-4 w-4" />
                    <span className="text-sm">{path.pathData.totalDuration} minutes</span>
                  </div>
                )}
                {path.pathData?.sequence && (
                  <div className="flex items-center gap-2 px-3 py-1 bg-white/20 backdrop-blur-sm rounded-md">
                    <GraduationCap className="h-4 w-4" />
                    <span className="text-sm">{path.pathData.sequence.length} components</span>
                  </div>
                )}
                <div className="flex items-center gap-2 px-3 py-1 bg-white/20 backdrop-blur-sm rounded-md">
                  <CheckCircle2 className="h-4 w-4" />
                  <span className="text-sm capitalize">{path.status || "active"}</span>
                </div>
                {path.progress !== undefined && (
                  <div className="flex items-center gap-2 px-3 py-1 bg-white/20 backdrop-blur-sm rounded-md">
                    <Star className="h-4 w-4" />
                    <span className="text-sm">{path.progress}% Complete</span>
                  </div>
                )}
              </div>
            </div>
            
            {/* Right side buttons */}
            <div className="flex items-center gap-2">
              <Button 
                variant="secondary"
                onClick={() => navigate("/dashboard")}
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Dashboard
              </Button>
            </div>
          </div>
        </div>

        {/* AI Insights Section */}
        {path.aiInsights && (
          <Card className="mb-8 border-l-4 border-l-indigo-500">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Brain className="h-5 w-5 text-indigo-600" />
                AI Insights & Recommendations
              </CardTitle>
              <CardDescription>
                Personalized insights based on your profile, assessments, and goals
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid md:grid-cols-3 gap-6">
                {/* Strengths */}
                {path.aiInsights.strengths && path.aiInsights.strengths.length > 0 && (
                  <div>
                    <h4 className="font-medium text-green-700 mb-3 flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4" />
                      Your Strengths
                    </h4>
                    <div className="space-y-2">
                      {path.aiInsights.strengths.map((strength, index) => (
                        <div key={index} className="text-sm bg-green-50 p-2 rounded border-l-2 border-green-300">
                          {strength}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Improvement Areas */}
                {path.aiInsights.improvementAreas && path.aiInsights.improvementAreas.length > 0 && (
                  <div>
                    <h4 className="font-medium text-orange-700 mb-3 flex items-center gap-2">
                      <AlertCircle className="h-4 w-4" />
                      Development Areas
                    </h4>
                    <div className="space-y-2">
                      {path.aiInsights.improvementAreas.map((area, index) => (
                        <div key={index} className="text-sm bg-orange-50 p-2 rounded border-l-2 border-orange-300">
                          {area}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Recommended Focus */}
                {path.aiInsights.recommendedFocus && path.aiInsights.recommendedFocus.length > 0 && (
                  <div>
                    <h4 className="font-medium text-blue-700 mb-3 flex items-center gap-2">
                      <Lightbulb className="h-4 w-4" />
                      Recommended Focus
                    </h4>
                    <div className="space-y-2">
                      {path.aiInsights.recommendedFocus.map((focus, index) => (
                        <div key={index} className="text-sm bg-blue-50 p-2 rounded border-l-2 border-blue-300">
                          {focus}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Learning Tips */}
              {path.aiInsights.learningTips && path.aiInsights.learningTips.length > 0 && (
                <div className="bg-indigo-50 p-4 rounded-lg border">
                  <h4 className="font-medium text-indigo-700 mb-3 flex items-center gap-2">
                    <Star className="h-4 w-4" />
                    Learning Tips
                  </h4>
                  <ul className="space-y-2">
                    {path.aiInsights.learningTips.map((tip, index) => (
                      <li key={index} className="text-sm flex items-start gap-2">
                        <div className="w-1.5 h-1.5 bg-indigo-600 rounded-full mt-2 flex-shrink-0"></div>
                        {tip}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Estimated Completion */}
              {path.aiInsights.estimatedCompletion && (
                <div className="bg-purple-50 p-4 rounded-lg border">
                  <h4 className="font-medium text-purple-700 mb-2 flex items-center gap-2">
                    <Clock className="h-4 w-4" />
                    Estimated Completion Time
                  </h4>
                  <p className="text-sm text-purple-600">{path.aiInsights.estimatedCompletion}</p>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Progress Overview */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Learning Progress</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span>Overall Progress</span>
                  <span>{path.progress || 0}%</span>
                </div>
                <Progress value={path.progress || 0} />
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                <div className="bg-blue-50 p-3 rounded">
                  <div className="text-2xl font-bold text-blue-600">{path.pathData?.sequence?.length || 0}</div>
                  <div className="text-sm text-muted-foreground">Total Components</div>
                </div>
                <div className="bg-green-50 p-3 rounded">
                  <div className="text-2xl font-bold text-green-600">
                    {Math.floor(((path.progress || 0) / 100) * (path.pathData?.sequence?.length || 0))}
                  </div>
                  <div className="text-sm text-muted-foreground">Completed</div>
                </div>
                <div className="bg-orange-50 p-3 rounded">
                  <div className="text-2xl font-bold text-orange-600">
                    {(path.pathData?.sequence?.length || 0) - Math.floor(((path.progress || 0) / 100) * (path.pathData?.sequence?.length || 0))}
                  </div>
                  <div className="text-sm text-muted-foreground">Remaining</div>
                </div>
                <div className="bg-purple-50 p-3 rounded">
                  <div className="text-2xl font-bold text-purple-600">{path.pathData?.totalDuration || 0}m</div>
                  <div className="text-sm text-muted-foreground">Total Duration</div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Learning Components */}
        <div className="grid grid-cols-1 gap-6">
          <div className="w-full">
            {path.pathData?.sequence && path.pathData.sequence.length > 0 ? (
              <Card className="shadow-md hover:shadow-lg transition-shadow">
                <CardHeader className="bg-accent/10 border-b">
                  <CardTitle className="flex items-center gap-2">
                    <BookOpen className="h-5 w-5 text-primary" /> 
                    Learning Path Components
                  </CardTitle>
                  <CardDescription>Follow this sequence for optimal learning outcomes</CardDescription>
                </CardHeader>
                <CardContent className="p-6">
                  <ScrollArea className="h-[600px] pr-4">
                    <div className="space-y-4">
                      {path.pathData.sequence.map((component, index) => (
                        <div key={index} 
                             className="group relative p-4 border rounded-lg hover:shadow-md transition-all cursor-pointer bg-white hover:bg-gray-50"
                             onClick={() => handleComponentClick(component)}>
                          <div className="flex items-start gap-4">
                            {/* Step Number */}
                            <div className="flex-shrink-0 w-8 h-8 bg-primary text-white rounded-full flex items-center justify-center text-sm font-medium">
                              {index + 1}
                            </div>
                            
                            {/* Component Icon */}
                            <div className="flex-shrink-0">
                              {getComponentIcon(component.type)}
                            </div>
                            
                            {/* Component Details */}
                            <div className="flex-1 min-w-0">
                              <div className="flex items-start justify-between">
                                <div className="flex-1">
                                  <h3 className="font-semibold text-lg mb-1 group-hover:text-primary transition-colors">
                                    {component.componentTitle}
                                  </h3>
                                  <p className="text-muted-foreground text-sm mb-3 line-clamp-2">
                                    {component.description}
                                  </p>
                                  
                                  {/* Badges */}
                                  <div className="flex flex-wrap gap-2 mb-3">
                                    <Badge variant="outline">
                                      {getComponentTypeName(component.type)}
                                    </Badge>
                                    <Badge variant="secondary">
                                      {component.estimatedDuration}min
                                    </Badge>
                                    {component.difficulty && (
                                      <Badge variant="outline" className="capitalize">
                                        {component.difficulty}
                                      </Badge>
                                    )}
                                    {component.requiredForCompletion && (
                                      <Badge variant="destructive" className="text-xs">
                                        Required
                                      </Badge>
                                    )}
                                  </div>

                                  {/* Skills */}
                                  {component.skills && component.skills.length > 0 && (
                                    <div className="mb-2">
                                      <p className="text-xs text-muted-foreground mb-1">Skills:</p>
                                      <div className="flex flex-wrap gap-1">
                                        {component.skills.map((skill, skillIndex) => (
                                          <Badge key={skillIndex} variant="outline" className="text-xs">
                                            {skill}
                                          </Badge>
                                        ))}
                                      </div>
                                    </div>
                                  )}

                                  {/* Reasoning */}
                                  {component.reasoning && (
                                    <div className="bg-blue-50 p-3 rounded text-sm">
                                      <p className="text-blue-800">
                                        <strong>Why this component:</strong> {component.reasoning}
                                      </p>
                                    </div>
                                  )}
                                </div>
                                
                                {/* Arrow indicator */}
                                <div className="flex-shrink-0 ml-4">
                                  <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent className="text-center py-12">
                  <BookOpen className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No Components Found</h3>
                  <p className="text-muted-foreground">This learning path doesn't have any components yet.</p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </ModernDashboardLayout>
  );
}