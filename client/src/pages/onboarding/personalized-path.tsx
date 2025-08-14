import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { 
  ChevronLeft, 
  ChevronRight, 
  Sparkles, 
  BookOpen, 
  Users, 
  Target, 
  Clock,
  TrendingUp,
  CheckCircle2,
  Lightbulb
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface PersonalizedPathProps {
  onNext: (data: any) => void;
  onBack: () => void;
  profileData: any;
}

interface LearningPath {
  id?: number;
  title: string;
  description: string;
  aiInsights: {
    skillGaps: string[];
    recommendedFocus: string[];
    learningStyle: string;
    estimatedDuration: string;
    confidenceScore: number;
  };
  pathStructure: {
    phases: Array<{
      name: string;
      duration: string;
      components: string[];
      objectives?: string[];
    }>;
  };
  adaptiveRules: {
    progressThresholds: {
      slow: number;
      normal: number;
      fast: number;
    };
    adaptationTriggers: string[];
    recommendationRefreshDays: number;
  };
}

export default function PersonalizedPath({ onNext, onBack, profileData }: PersonalizedPathProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isGenerating, setIsGenerating] = useState(false);
  const [isActivating, setIsActivating] = useState(false);
  const [generatedPath, setGeneratedPath] = useState<LearningPath | null>(null);

  useEffect(() => {
    generateLearningPath();
  }, []);

  const generateLearningPath = async () => {
    if (!user?.id) return;

    setIsGenerating(true);
    try {
      const response = await apiRequest("/api/enhanced-learner/learning-paths/generate", {
        method: "POST",
        body: JSON.stringify({
          userId: user.id,
          assessmentResults: profileData.skillsAssessment,
          careerGoals: profileData.careerGoals?.shortTermGoals.concat(profileData.careerGoals?.longTermGoals),
          learningPreferences: profileData.learningPreferences,
        }),
      });

      if (response.success && response.data) {
        setGeneratedPath(response.data);
        toast({
          title: "Learning Path Generated!",
          description: "Your personalized learning journey has been created using AI insights.",
        });
      }
    } catch (error) {
      console.error("Error generating learning path:", error);
      toast({
        title: "Generation Failed",
        description: "We'll create a basic learning path for you to get started.",
        variant: "destructive",
      });
      
      // Fallback path
      setGeneratedPath({
        title: `Learning Journey for ${profileData.firstName}`,
        description: "A personalized learning path based on your profile and goals",
        aiInsights: {
          skillGaps: profileData.skillsAssessment?.skillGaps?.map((gap: any) => gap.skill) || ["Leadership", "Communication"],
          recommendedFocus: ["Professional Development", "Skill Building"],
          learningStyle: profileData.learningStyle || "mixed",
          estimatedDuration: "3-6 months",
          confidenceScore: 0.75
        },
        pathStructure: {
          phases: [
            {
              name: "Foundation Building",
              duration: "4-6 weeks",
              components: ["courses", "assessments"],
              objectives: ["Establish baseline skills", "Complete initial assessments"]
            },
            {
              name: "Skill Development",
              duration: "8-10 weeks",
              components: ["courses", "practice", "coaching"],
              objectives: ["Develop core competencies", "Apply new skills"]
            },
            {
              name: "Application & Mastery",
              duration: "4-6 weeks",
              components: ["projects", "assessments", "webinars"],
              objectives: ["Demonstrate mastery", "Achieve learning goals"]
            }
          ]
        },
        adaptiveRules: {
          progressThresholds: { slow: 60, normal: 80, fast: 95 },
          adaptationTriggers: ["assessment_score", "engagement_level", "feedback"],
          recommendationRefreshDays: 14
        }
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const activateLearningPath = async () => {
    if (!user?.id || !generatedPath) return;

    setIsActivating(true);
    try {
      if (generatedPath.id) {
        // Activate existing path
        await apiRequest(`/api/enhanced-learner/learning-paths/${generatedPath.id}/activate`, {
          method: "PUT",
        });
      }

      // Complete onboarding step
      await apiRequest(`/api/enhanced-learner/onboarding/${user.id}/step`, {
        method: "PUT",
        body: JSON.stringify({
          stepNumber: 5,
          stepData: { activatedPath: generatedPath },
        }),
      });

      toast({
        title: "Learning Path Activated!",
        description: "Your personalized learning journey is now ready. Let's get started!",
      });

      onNext({ ...profileData, activatedPath: generatedPath });
    } catch (error) {
      console.error("Error activating learning path:", error);
      toast({
        title: "Activation Failed",
        description: "Please try again or contact support.",
        variant: "destructive",
      });
    } finally {
      setIsActivating(false);
    }
  };

  const getComponentIcon = (component: string) => {
    const icons = {
      courses: <BookOpen className="w-4 h-4" />,
      assessments: <Target className="w-4 h-4" />,
      coaching: <Users className="w-4 h-4" />,
      practice: <TrendingUp className="w-4 h-4" />,
      webinars: <Lightbulb className="w-4 h-4" />,
      projects: <CheckCircle2 className="w-4 h-4" />,
    };
    return icons[component as keyof typeof icons] || <BookOpen className="w-4 h-4" />;
  };

  const getComponentLabel = (component: string) => {
    const labels = {
      courses: "Courses",
      assessments: "Assessments",
      coaching: "1:1 Coaching",
      practice: "Practice Exercises",
      webinars: "Live Webinars",
      projects: "Real Projects",
    };
    return labels[component as keyof typeof labels] || component;
  };

  if (isGenerating) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
        <div className="max-w-2xl mx-auto">
          <div className="mb-8">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center">
                  <Sparkles className="w-4 h-4 text-white" />
                </div>
                <span className="text-sm font-medium text-gray-700">Step 5 of 5</span>
              </div>
              <Badge variant="secondary">Generating Your Path</Badge>
            </div>
            <Progress value={100} className="h-2" />
          </div>

          <Card className="text-center">
            <CardHeader>
              <div className="w-16 h-16 rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 mx-auto mb-4 flex items-center justify-center animate-pulse">
                <Sparkles className="w-8 h-8 text-white" />
              </div>
              <CardTitle className="text-2xl">Creating Your Personalized Learning Path</CardTitle>
              <CardDescription className="text-base">
                Our AI is analyzing your profile, goals, and preferences to craft the perfect learning journey for you...
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-center space-x-2 text-sm text-gray-600">
                  <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce"></div>
                  <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                  <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                </div>
                <p className="text-sm text-gray-600">This may take a few moments...</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (!generatedPath) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
        <div className="max-w-2xl mx-auto text-center">
          <Card>
            <CardContent className="pt-6">
              <p>Failed to generate learning path. Please try again.</p>
              <Button onClick={generateLearningPath} className="mt-4">
                Try Again
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
      <div className="max-w-4xl mx-auto">
        {/* Progress Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <span className="text-sm font-medium text-gray-700">Step 5 of 5</span>
            </div>
            <Badge variant="secondary">Your Personalized Path</Badge>
          </div>
          <Progress value={100} className="h-2" />
        </div>

        {/* Path Overview */}
        <Card className="mb-6">
          <CardHeader>
            <div className="flex items-start justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 flex items-center justify-center">
                  <Sparkles className="w-6 h-6 text-white" />
                </div>
                <div>
                  <CardTitle className="text-xl">{generatedPath.title}</CardTitle>
                  <CardDescription className="mt-1">{generatedPath.description}</CardDescription>
                </div>
              </div>
              <Badge variant="outline" className="flex items-center space-x-1">
                <TrendingUp className="w-3 h-3" />
                <span>{Math.round(generatedPath.aiInsights.confidenceScore * 100)}% match</span>
              </Badge>
            </div>
          </CardHeader>
        </Card>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* AI Insights */}
          <div className="lg:col-span-1">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center space-x-2">
                  <Lightbulb className="w-5 h-5" />
                  <span>AI Insights</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <h4 className="font-medium mb-2">Key Focus Areas</h4>
                  <div className="space-y-1">
                    {generatedPath.aiInsights.skillGaps.slice(0, 3).map((skill, index) => (
                      <Badge key={index} variant="secondary" className="mr-1 mb-1">
                        {skill}
                      </Badge>
                    ))}
                  </div>
                </div>

                <Separator />

                <div>
                  <h4 className="font-medium mb-2">Learning Style</h4>
                  <p className="text-sm text-gray-600 capitalize">
                    {generatedPath.aiInsights.learningStyle.replace('_', ' ')}
                  </p>
                </div>

                <Separator />

                <div>
                  <h4 className="font-medium mb-2 flex items-center space-x-1">
                    <Clock className="w-4 h-4" />
                    <span>Duration</span>
                  </h4>
                  <p className="text-sm text-gray-600">
                    {generatedPath.aiInsights.estimatedDuration}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Learning Journey */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Your Learning Journey</CardTitle>
                <CardDescription>
                  A phased approach designed specifically for your goals and learning style
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  {generatedPath.pathStructure.phases.map((phase, index) => (
                    <div key={index} className="relative">
                      {index < generatedPath.pathStructure.phases.length - 1 && (
                        <div className="absolute left-6 top-12 w-0.5 h-16 bg-gray-200"></div>
                      )}
                      
                      <div className="flex items-start space-x-4">
                        <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                          <span className="text-blue-600 font-semibold">{index + 1}</span>
                        </div>
                        
                        <div className="flex-1">
                          <div className="flex items-center justify-between mb-2">
                            <h3 className="font-semibold text-gray-900">{phase.name}</h3>
                            <Badge variant="outline" className="text-xs">
                              {phase.duration}
                            </Badge>
                          </div>
                          
                          <div className="flex flex-wrap gap-2 mb-3">
                            {phase.components.map((component, compIndex) => (
                              <div key={compIndex} className="flex items-center space-x-1 bg-gray-50 px-2 py-1 rounded text-xs">
                                {getComponentIcon(component)}
                                <span>{getComponentLabel(component)}</span>
                              </div>
                            ))}
                          </div>
                          
                          {phase.objectives && (
                            <ul className="text-sm text-gray-600 space-y-1">
                              {phase.objectives.map((objective, objIndex) => (
                                <li key={objIndex} className="flex items-start space-x-2">
                                  <CheckCircle2 className="w-3 h-3 mt-0.5 text-green-500 flex-shrink-0" />
                                  <span>{objective}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Adaptive Features */}
        <Card className="mt-6">
          <CardHeader>
            <CardTitle className="text-lg">Adaptive Learning Features</CardTitle>
            <CardDescription>
              Your path will automatically adjust based on your progress and preferences
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-3 gap-4">
              <div className="text-center p-4 bg-blue-50 rounded-lg">
                <TrendingUp className="w-8 h-8 text-blue-600 mx-auto mb-2" />
                <h4 className="font-medium mb-1">Progress Tracking</h4>
                <p className="text-sm text-gray-600">Continuous monitoring and personalized recommendations</p>
              </div>
              
              <div className="text-center p-4 bg-green-50 rounded-lg">
                <Target className="w-8 h-8 text-green-600 mx-auto mb-2" />
                <h4 className="font-medium mb-1">Smart Adjustments</h4>
                <p className="text-sm text-gray-600">Adapts difficulty and pace based on your performance</p>
              </div>
              
              <div className="text-center p-4 bg-purple-50 rounded-lg">
                <Lightbulb className="w-8 h-8 text-purple-600 mx-auto mb-2" />
                <h4 className="font-medium mb-1">AI Recommendations</h4>
                <p className="text-sm text-gray-600">New content suggested every {generatedPath.adaptiveRules.recommendationRefreshDays} days</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Navigation */}
        <div className="flex justify-between mt-8">
          <Button variant="outline" onClick={onBack}>
            <ChevronLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
          <Button onClick={activateLearningPath} disabled={isActivating} className="min-w-40">
            {isActivating ? "Activating..." : "Start My Learning Journey"}
            <ChevronRight className="w-4 h-4 ml-2" />
          </Button>
        </div>
      </div>
    </div>
  );
}