import React, { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Sparkles, 
  BookOpen, 
  Users, 
  Target, 
  Clock, 
  ArrowRight, 
  Star,
  Lightbulb,
  TrendingUp,
  CheckCircle,
  ExternalLink,
  Brain,
  MapPin
} from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";

interface PersonalizedRecommendation {
  id: number;
  type: "course" | "webinar" | "learning_path" | "coaching" | "assessment";
  title: string;
  description: string;
  relevanceScore: number;
  estimatedDuration: string;
  difficultyLevel: "beginner" | "intermediate" | "advanced";
  skills: string[];
  aiReason: string;
  url?: string;
}

interface LearningPathSuggestion {
  id: number;
  title: string;
  description: string;
  skillsIncluded: string[];
  estimatedWeeks: number;
  completionRate: number;
  aiPersonalizationReason: string;
}

interface PersonalizedLearningData {
  userProfile: {
    learningStyle?: string;
    careerGoals?: string[];
    currentSkillLevel?: string;
    preferredPace?: string;
  };
  assessmentBasedRecommendations: PersonalizedRecommendation[];
  suggestedLearningPaths: LearningPathSuggestion[];
  skillGapAnalysis: {
    currentSkills: string[];
    targetSkills: string[];
    gapSkills: string[];
    priorityOrder: string[];
  };
  confidenceScore: number;
  lastGeneratedAt: string;
}

interface PersonalizedLearningRecommendationsProps {
  userId?: number;
  assessmentInsights?: any;
  onRecommendationSelect?: (recommendation: PersonalizedRecommendation) => void;
}

export function PersonalizedLearningRecommendations({
  userId,
  assessmentInsights,
  onRecommendationSelect
}: PersonalizedLearningRecommendationsProps) {
  const [activeTab, setActiveTab] = useState("recommendations");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch personalized learning recommendations
  const { data: personalizedData, isLoading, error } = useQuery({
    queryKey: ["/api/personalized-learning", userId],
    enabled: !!userId,
  });

  // Generate new recommendations based on assessment insights
  const generateRecommendationsMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("/api/personalized-learning/generate", {
        method: "POST",
        body: JSON.stringify({
          userId,
          assessmentInsights,
          includeUserPreferences: true
        })
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/personalized-learning"] });
      toast({
        title: "Recommendations Updated",
        description: "Your personalized learning recommendations have been refreshed based on your latest assessment."
      });
    },
    onError: (error) => {
      toast({
        title: "Generation Failed",
        description: "Unable to generate new recommendations. Please try again.",
        variant: "destructive"
      });
    }
  });

  const handleGenerateRecommendations = () => {
    generateRecommendationsMutation.mutate();
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center space-x-2">
            <Sparkles className="h-5 w-5 text-primary" />
            <CardTitle>AI-Powered Learning Recommendations</CardTitle>
          </div>
          <CardDescription>Generating personalized recommendations...</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error || !personalizedData) {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center space-x-2">
            <Sparkles className="h-5 w-5 text-primary" />
            <CardTitle>AI-Powered Learning Recommendations</CardTitle>
          </div>
          <CardDescription>Personalized suggestions based on your assessments and learning preferences</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <Brain className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground mb-4">
              No personalized recommendations available yet.
            </p>
            <Button onClick={handleGenerateRecommendations} disabled={generateRecommendationsMutation.isPending}>
              <Sparkles className="h-4 w-4 mr-2" />
              {generateRecommendationsMutation.isPending ? "Generating..." : "Generate Recommendations"}
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  const data = personalizedData as PersonalizedLearningData;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Sparkles className="h-5 w-5 text-primary" />
            <CardTitle>AI-Powered Learning Recommendations</CardTitle>
          </div>
          <Button 
            size="sm" 
            variant="outline" 
            onClick={handleGenerateRecommendations}
            disabled={generateRecommendationsMutation.isPending}
          >
            <Sparkles className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>
        <CardDescription>
          Personalized suggestions based on your assessment results and learning preferences
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="recommendations">Recommendations</TabsTrigger>
            <TabsTrigger value="learning-paths">Learning Paths</TabsTrigger>
            <TabsTrigger value="skill-gaps">Skill Analysis</TabsTrigger>
          </TabsList>

          <TabsContent value="recommendations" className="space-y-4">
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm text-muted-foreground">
                Based on your assessment insights and learning style
              </p>
              <Badge variant="secondary">
                Confidence: {Math.round(data.confidenceScore * 100)}%
              </Badge>
            </div>
            
            <div className="space-y-3">
              {data.assessmentBasedRecommendations?.map((rec) => (
                <Card key={rec.id} className="border-l-4 border-l-primary">
                  <CardContent className="pt-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-2 mb-2">
                          {rec.type === "course" && <BookOpen className="h-4 w-4 text-blue-500" />}
                          {rec.type === "webinar" && <Users className="h-4 w-4 text-green-500" />}
                          {rec.type === "learning_path" && <MapPin className="h-4 w-4 text-purple-500" />}
                          {rec.type === "coaching" && <Target className="h-4 w-4 text-orange-500" />}
                          {rec.type === "assessment" && <CheckCircle className="h-4 w-4 text-pink-500" />}
                          <h4 className="font-semibold">{rec.title}</h4>
                          <Badge variant="outline" size="sm">
                            {rec.relevanceScore}% match
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground mb-2">{rec.description}</p>
                        <div className="flex items-center space-x-4 text-xs text-muted-foreground mb-2">
                          <span className="flex items-center">
                            <Clock className="h-3 w-3 mr-1" />
                            {rec.estimatedDuration}
                          </span>
                          <Badge variant="secondary" size="sm">
                            {rec.difficultyLevel}
                          </Badge>
                        </div>
                        <div className="flex flex-wrap gap-1 mb-2">
                          {rec.skills?.slice(0, 3).map((skill) => (
                            <Badge key={skill} variant="outline" size="sm">
                              {skill}
                            </Badge>
                          ))}
                        </div>
                        <div className="bg-muted/50 p-2 rounded text-xs">
                          <Lightbulb className="h-3 w-3 inline mr-1" />
                          <strong>AI Insight:</strong> {rec.aiReason}
                        </div>
                      </div>
                      <div className="ml-4">
                        <Button 
                          size="sm" 
                          onClick={() => onRecommendationSelect?.(rec)}
                          className="mb-2"
                        >
                          <ArrowRight className="h-4 w-4" />
                        </Button>
                        {rec.url && (
                          <Button size="sm" variant="outline" asChild>
                            <Link href={rec.url}>
                              <ExternalLink className="h-4 w-4" />
                            </Link>
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="learning-paths" className="space-y-4">
            <div className="space-y-3">
              {data.suggestedLearningPaths?.map((path) => (
                <Card key={path.id}>
                  <CardContent className="pt-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h4 className="font-semibold mb-2">{path.title}</h4>
                        <p className="text-sm text-muted-foreground mb-3">{path.description}</p>
                        <div className="grid grid-cols-2 gap-4 mb-3">
                          <div>
                            <p className="text-xs font-medium">Duration</p>
                            <p className="text-sm">{path.estimatedWeeks} weeks</p>
                          </div>
                          <div>
                            <p className="text-xs font-medium">Success Rate</p>
                            <div className="flex items-center space-x-2">
                              <Progress value={path.completionRate} className="flex-1" />
                              <span className="text-sm">{path.completionRate}%</span>
                            </div>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-1 mb-2">
                          {path.skillsIncluded?.slice(0, 4).map((skill) => (
                            <Badge key={skill} variant="secondary" size="sm">
                              {skill}
                            </Badge>
                          ))}
                        </div>
                        <div className="bg-blue-50 p-2 rounded text-xs">
                          <TrendingUp className="h-3 w-3 inline mr-1 text-blue-600" />
                          <strong>Personalized for you:</strong> {path.aiPersonalizationReason}
                        </div>
                      </div>
                      <Button size="sm" asChild>
                        <Link href={`/learning-paths/${path.id}`}>
                          View Path
                        </Link>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="skill-gaps" className="space-y-4">
            <div className="grid gap-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Current Skills</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {data.skillGapAnalysis?.currentSkills?.map((skill) => (
                      <Badge key={skill} variant="default" className="bg-green-100 text-green-800">
                        <CheckCircle className="h-3 w-3 mr-1" />
                        {skill}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Target Skills for Career Goals</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {data.skillGapAnalysis?.targetSkills?.map((skill) => (
                      <Badge key={skill} variant="outline" className="border-blue-200 text-blue-700">
                        <Target className="h-3 w-3 mr-1" />
                        {skill}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Priority Skill Gaps</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {data.skillGapAnalysis?.priorityOrder?.map((skill, index) => (
                      <div key={skill} className="flex items-center justify-between p-2 bg-muted/50 rounded">
                        <div className="flex items-center space-x-2">
                          <span className="text-xs font-medium bg-primary text-primary-foreground rounded-full h-5 w-5 flex items-center justify-center">
                            {index + 1}
                          </span>
                          <span>{skill}</span>
                        </div>
                        <Badge variant="secondary" size="sm">High Priority</Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>

        <div className="mt-4 pt-4 border-t">
          <p className="text-xs text-muted-foreground">
            Last updated: {new Date(data.lastGeneratedAt).toLocaleDateString()}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}