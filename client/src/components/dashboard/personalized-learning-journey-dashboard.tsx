import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  User, 
  Target, 
  Brain, 
  BookOpen, 
  Users, 
  Calendar, 
  Award, 
  TrendingUp,
  ChevronRight,
  ChevronDown,
  Plus,
  CheckCircle,
  Clock,
  AlertCircle,
  Lightbulb,
  Compass,
  Zap,
  ArrowRight,
  PlayCircle,
  BookMarked,
  Video,
  MessageSquare,
  ClipboardList,
  Star,
  Settings
} from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface LearnerProfile {
  id?: number;
  userId?: number;
  careerStage?: string;
  currentRole?: string;
  industry?: string;
  yearsOfExperience?: number;
  learningStyle?: string;
  preferredPace?: string;
  timeAvailability?: string;
  learningGoals?: string[];
  careerGoals?: string[];
  targetRoles?: string[];
  skillGaps?: string[];
  interests?: string[];
  motivations?: string[];
  challenges?: string[];
  isComplete?: boolean;
  completedSections?: string[];
}

interface Assessment {
  id: number;
  title: string;
  status?: "not_started" | "in_progress" | "completed" | "expired";
  description?: string;
  results?: any;
}

interface DevelopmentPlan {
  id: number;
  title: string;
  description?: string;
  status?: "draft" | "in_progress" | "completed";
  focusAreas?: string[];
  progress?: number;
  aiRecommendations?: {
    recommendedLearningPaths?: number[];
    suggestedSkills?: string[];
    personalizationReason?: string;
    confidenceScore?: number;
  };
  personalizedContent?: {
    courses?: number[];
    webinars?: number[];
    assessments?: number[];
    coachingTopics?: string[];
  };
}

interface PersonalizedLearningPath {
  id: number;
  title: string;
  description: string;
  progress: number;
  status: string;
  pathData?: {
    sequence: {
      type: string;
      componentId: number;
      componentTitle: string;
      description: string;
      requiredForCompletion: boolean;
      estimatedDuration: number;
      difficulty: string;
      skills: string[];
      reasoning: string;
    }[];
    totalDuration: number;
    difficultyProgression: string;
  };
  aiInsights?: {
    strengths: string[];
    improvementAreas: string[];
    recommendedFocus: string[];
    learningTips: string[];
    estimatedCompletion: string;
  };
}

interface LearningRecommendation {
  id: number;
  type: string;
  title: string;
  description?: string;
  reasoning: string;
  confidence?: number;
  priority?: string;
}

// Step completion helper with more detailed analysis
const getStepCompletion = (profile: any, assessments: Assessment[], developmentPlans: DevelopmentPlan[]) => {
  // Step 1: Profile completion - check for key profile fields
  const hasBasicProfile = profile?.displayName && profile?.bio;
  const hasJobTitle = profile?.jobTitle;
  const hasSkills = profile?.skills && profile?.skills.length > 0;
  const profileComplete = hasBasicProfile && hasJobTitle && hasSkills;
  
  // Step 2: Assessment completion - check for completed assessments
  const completedAssessments = assessments.filter(a => a.status === "completed");
  const hasCompletedAssessment = completedAssessments.length > 0;
  
  // Step 3: Development plans - check for active goals
  const hasActivePlans = developmentPlans.some(p => p.status === "in_progress" || p.status === "completed");
  
  return { 
    step1Complete: profileComplete, 
    step2Complete: hasCompletedAssessment, 
    step3Complete: hasActivePlans,
    profileMissing: {
      basicInfo: !hasBasicProfile,
      jobTitle: !hasJobTitle,
      skills: !hasSkills
    },
    assessmentSummary: {
      completed: completedAssessments.length,
      total: assessments.length,
      pending: assessments.filter(a => a.status === "not_started" || a.status === "in_progress").length
    },
    plansSummary: {
      total: developmentPlans.length,
      active: developmentPlans.filter(p => p.status === "in_progress").length,
      completed: developmentPlans.filter(p => p.status === "completed").length
    }
  };
};

export function PersonalizedLearningJourneyDashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("journey");

  // Fetch user profile (using learner-profiles endpoint)
  const { data: profileResponse, isLoading: profileLoading } = useQuery<{ success: boolean; data: any }>({
    queryKey: ["/api/learner-profiles", user?.id],
    enabled: !!user?.id,
  });

  const profile = profileResponse?.success ? profileResponse.data : null;

  // Fetch assessments
  const { data: assessmentsResponse, isLoading: assessmentsLoading } = useQuery<{ success: boolean; data: Assessment[] }>({
    queryKey: ["/api/assessments/user"],
    enabled: !!user?.id,
  });

  const assessments = assessmentsResponse?.success ? assessmentsResponse.data : [];

  // Fetch development plans
  const { data: developmentPlansResponse, isLoading: plansLoading } = useQuery<{ success: boolean; data: DevelopmentPlan[] }>({
    queryKey: ["/api/development-plans"],
    enabled: !!user?.id,
  });

  const developmentPlans = developmentPlansResponse?.success ? developmentPlansResponse.data : [];

  // Fetch personalized learning paths (AI-generated ones)
  const { data: personalizedPathsResponse, isLoading: pathsLoading } = useQuery({
    queryKey: ["/api/personalized-learning-paths"],
    enabled: !!user?.id,
  });

  // State for filtering paths
  const [showOnlySaved, setShowOnlySaved] = useState(true);
  const [showOnlyLatest, setShowOnlyLatest] = useState(true);

  // Process personalized paths with filtering
  const personalizedPaths = useMemo(() => {
    if (!personalizedPathsResponse?.success || !personalizedPathsResponse?.data) return [];
    
    let paths = personalizedPathsResponse.data;
    
    // Filter by saved status (active status means saved)
    if (showOnlySaved) {
      paths = paths.filter((path: any) => path.status === "active");
    }
    
    // Show only the latest path if enabled
    if (showOnlyLatest && paths.length > 0) {
      paths = [paths[0]]; // Since paths are already ordered by createdAt desc from the backend
    }
        
    return paths;
  }, [personalizedPathsResponse, showOnlySaved, showOnlyLatest]);

  // Fetch AI recommendations
  const { data: recommendationsResponse, isLoading: recommendationsLoading } = useQuery<{ success: boolean; data: LearningRecommendation[] }>({
    queryKey: ["/api/learning-recommendations"],
    enabled: !!user?.id,
  });

  const recommendations = recommendationsResponse?.success ? recommendationsResponse.data : [];

  // Save/Remove mutations for personalized learning paths
  const savePathMutation = useMutation({
    mutationFn: async (pathId: number) => {
      const response = await apiRequest(`/api/personalized-learning-paths/${pathId}/save`, {
        method: "PATCH",
      });
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/personalized-learning-paths"] });
    },
    onError: (error) => {
      console.error("Error saving learning path:", error);
    },
  });

  const removePathMutation = useMutation({
    mutationFn: async (pathId: number) => {
      const response = await apiRequest(`/api/personalized-learning-paths/${pathId}/remove`, {
        method: "PATCH",
      });
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/personalized-learning-paths"] });
    },
    onError: (error) => {
      console.error("Error removing learning path:", error);
    },
  });

  // State for AI insights and learning path generation
  const [isGeneratingInsights, setIsGeneratingInsights] = useState(false);
  const [aiInsights, setAiInsights] = useState<any>(null);
  const [showInsightsPreview, setShowInsightsPreview] = useState(false);

  // Generate AI Insights mutation
  const generateAIInsightsMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("/api/ai-insights/comprehensive", {
        method: "POST",
      });
      return response;
    },
    onSuccess: (data) => {
      setAiInsights(data.data);
      setShowInsightsPreview(true);
    },
    onError: (error) => {
      console.error("Error generating AI insights:", error);
    },
  });

  // Generate AI Learning Path mutation
  const generateLearningPathMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("/api/generate-personalized-learning-path", {
        method: "POST",
        body: JSON.stringify({ userId: user?.id }),
      });
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/personalized-learning-paths"] });
      queryClient.invalidateQueries({ queryKey: ["/api/learning-recommendations"] });
      setShowInsightsPreview(false); // Hide insights after generating path
    },
  });

  // Enhanced generation process: Generate insights first, then learning path
  const handleEnhancedGeneration = async () => {
    try {
      setIsGeneratingInsights(true);
      await generateAIInsightsMutation.mutateAsync();
    } catch (error) {
      console.error("Failed to generate AI insights:", error);
    } finally {
      setIsGeneratingInsights(false);
    }
  };

  const { 
    step1Complete, 
    step2Complete, 
    step3Complete, 
    profileMissing, 
    assessmentSummary, 
    plansSummary 
  } = getStepCompletion(profile, assessments, developmentPlans);
  const overallProgress = [step1Complete, step2Complete, step3Complete].filter(Boolean).length * 33.33;

  const isLoading = profileLoading || assessmentsLoading || plansLoading || pathsLoading;

  if (isLoading) {
    return (
      <div className="space-y-6 p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-300 rounded w-1/3"></div>
          <div className="h-32 bg-gray-300 rounded"></div>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="h-24 bg-gray-300 rounded"></div>
            <div className="h-24 bg-gray-300 rounded"></div>
            <div className="h-24 bg-gray-300 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <Card className="bg-gradient-to-r from-primary/10 to-primary/5 border-primary/20">
        <CardHeader>
          <CardTitle className="text-2xl text-primary">Your Personalized Learning Journey</CardTitle>
          <CardDescription className="text-base">
            AI-powered learning path tailored to your profile, skills assessment, and career goals
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center space-x-4 mb-4">
            <div className="flex-1">
              <div className="flex justify-between text-sm mb-2">
                <span>Journey Progress</span>
                <span>{Math.round(overallProgress)}% Complete</span>
              </div>
              <Progress value={overallProgress} className="h-2" />
            </div>
          </div>
          
          {/* 3-Step Progress Flow */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
            {/* Step 1: Profile Setup */}
            <Card className={`cursor-pointer transition-colors ${
              step1Complete ? 'border-green-200 bg-green-50/50' : 'border-yellow-200 bg-yellow-50/50'
            }`} onClick={() => navigate("/profile")}>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3 mb-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                    step1Complete ? "bg-green-100 text-green-600" : "bg-yellow-100 text-yellow-600"
                  }`}>
                    <User className="h-4 w-4" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold">Profile Setup</h3>
                    <p className="text-sm text-muted-foreground">Complete your information</p>
                  </div>
                  <div className="text-xs text-center">
                    <div className={`font-semibold ${step1Complete ? 'text-green-600' : 'text-yellow-600'}`}>
                      Step 1
                    </div>
                  </div>
                </div>
                {step1Complete ? (
                  <div className="space-y-2">
                    <p className="text-sm text-green-600 font-medium">✓ Profile completed</p>
                    <div className="text-xs text-muted-foreground space-y-1">
                      <p>✓ Basic information</p>
                      <p>✓ Job title and role</p>
                      <p>✓ Skills and expertise</p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <p className="text-sm text-yellow-600 font-medium">Profile incomplete</p>
                    <div className="text-xs space-y-1">
                      {profileMissing.basicInfo && (
                        <p className="text-red-600">• Missing: Basic information</p>
                      )}
                      {profileMissing.jobTitle && (
                        <p className="text-red-600">• Missing: Job title</p>
                      )}
                      {profileMissing.skills && (
                        <p className="text-red-600">• Missing: Skills and expertise</p>
                      )}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Step 2: Skills Assessment */}
            <Card className={`cursor-pointer transition-colors ${
              step2Complete ? 'border-green-200 bg-green-50/50' : 
              step1Complete ? 'border-blue-200 bg-blue-50/50' : 'border-gray-200 bg-gray-50/50 opacity-60'
            }`} onClick={() => step1Complete && navigate("/assessments")}>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3 mb-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                    step2Complete ? "bg-green-100 text-green-600" : 
                    step1Complete ? "bg-blue-100 text-blue-600" : "bg-gray-100 text-gray-400"
                  }`}>
                    <Brain className="h-4 w-4" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold">Skills Assessment</h3>
                    <p className="text-sm text-muted-foreground">Identify strengths & gaps</p>
                  </div>
                  <div className="text-xs text-center">
                    <div className={`font-semibold ${
                      step2Complete ? 'text-green-600' : step1Complete ? 'text-blue-600' : 'text-gray-400'
                    }`}>
                      Step 2
                    </div>
                  </div>
                </div>
                {step2Complete ? (
                  <div className="space-y-2">
                    <p className="text-sm text-green-600 font-medium">✓ {assessmentSummary.completed} assessment{assessmentSummary.completed !== 1 ? 's' : ''} completed</p>
                    <div className="text-xs text-muted-foreground">
                      <p>Ready for personalized recommendations</p>
                    </div>
                  </div>
                ) : step1Complete ? (
                  <div className="space-y-2">
                    <p className="text-sm text-blue-600 font-medium">Ready to assess skills</p>
                    <div className="text-xs space-y-1">
                      <p>{assessmentSummary.total} assessment{assessmentSummary.total !== 1 ? 's' : ''} available</p>
                      {assessmentSummary.pending > 0 && (
                        <p className="text-orange-600">• {assessmentSummary.pending} pending</p>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <p className="text-sm text-gray-500">Complete profile first</p>
                    <div className="text-xs text-gray-400">
                      <p>Locked until Step 1 is done</p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Step 3: Learning Goals */}
            <Card className={`cursor-pointer transition-colors ${
              step3Complete ? 'border-green-200 bg-green-50/50' : 
              step2Complete ? 'border-blue-200 bg-blue-50/50' : 'border-gray-200 bg-gray-50/50 opacity-60'
            }`} onClick={() => step2Complete && navigate("/development-plan")}>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3 mb-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                    step3Complete ? "bg-green-100 text-green-600" : 
                    step2Complete ? "bg-blue-100 text-blue-600" : "bg-gray-100 text-gray-400"
                  }`}>
                    <Target className="h-4 w-4" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold">Learning Goals</h3>
                    <p className="text-sm text-muted-foreground">Set development objectives</p>
                  </div>
                  <div className="text-xs text-center">
                    <div className={`font-semibold ${
                      step3Complete ? 'text-green-600' : step2Complete ? 'text-blue-600' : 'text-gray-400'
                    }`}>
                      Step 3
                    </div>
                  </div>
                </div>
                {step3Complete ? (
                  <div className="space-y-2">
                    <p className="text-sm text-green-600 font-medium">✓ {plansSummary.active} active goal{plansSummary.active !== 1 ? 's' : ''}</p>
                    <div className="text-xs text-muted-foreground">
                      <p>{plansSummary.completed} completed • {plansSummary.total} total</p>
                    </div>
                  </div>
                ) : step2Complete ? (
                  <div className="space-y-2">
                    <p className="text-sm text-blue-600 font-medium">Ready to set goals</p>
                    <div className="text-xs text-blue-600">
                      <p>Create your development plan</p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <p className="text-sm text-gray-500">Complete assessment first</p>
                    <div className="text-xs text-gray-400">
                      <p>Locked until Step 2 is done</p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </CardContent>
      </Card>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="journey">My Journey</TabsTrigger>
          <TabsTrigger value="recommendations">AI Recommendations</TabsTrigger>
          <TabsTrigger value="progress">Progress</TabsTrigger>
          <TabsTrigger value="insights">Insights</TabsTrigger>
        </TabsList>

        <TabsContent value="journey" className="space-y-6">
          {/* AI Insights Preview */}
          {showInsightsPreview && aiInsights && (
            <Card className="border-green-200 bg-green-50/50">
              <CardHeader>
                <CardTitle className="flex items-center text-green-700">
                  <Lightbulb className="w-5 h-5 mr-2" />
                  AI Insights Summary - Ready to Generate Learning Path
                </CardTitle>
                <CardDescription>
                  Comprehensive analysis of your profile, assessments, and goals
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {aiInsights.summary && (
                  <>
                    {/* Focus Areas */}
                    {aiInsights.summary.synthesizedRecommendations?.focusAreas && (
                      <div className="grid md:grid-cols-3 gap-4">
                        <div>
                          <h4 className="font-medium text-sm text-green-700 mb-2">Recommended Focus Areas</h4>
                          <div className="space-y-1">
                            {aiInsights.summary.synthesizedRecommendations.focusAreas.map((area: string, idx: number) => (
                              <Badge key={idx} variant="outline" className="bg-white">
                                {area}
                              </Badge>
                            ))}
                          </div>
                        </div>
                        <div>
                          <h4 className="font-medium text-sm text-green-700 mb-2">Key Strengths</h4>
                          <div className="space-y-1">
                            {aiInsights.summary.assessmentInsights?.strengthsToLeverage?.map((strength: string, idx: number) => (
                              <div key={idx} className="text-sm text-green-600">• {strength}</div>
                            ))}
                          </div>
                        </div>
                        <div>
                          <h4 className="font-medium text-sm text-green-700 mb-2">Development Areas</h4>
                          <div className="space-y-1">
                            {aiInsights.summary.profileSummary?.developmentNeeds?.map((need: string, idx: number) => (
                              <div key={idx} className="text-sm text-green-600">• {need}</div>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                    
                    {/* Learning Approach */}
                    {aiInsights.summary.synthesizedRecommendations?.learningApproach && (
                      <div className="bg-white p-3 rounded-md border">
                        <h4 className="font-medium text-sm text-green-700 mb-1">Recommended Learning Approach</h4>
                        <p className="text-sm text-green-600">{aiInsights.summary.synthesizedRecommendations.learningApproach}</p>
                      </div>
                    )}
                  </>
                )}
                
                <div className="flex items-center justify-between pt-2">
                  <div className="text-sm text-green-600">
                    Ready to create your personalized learning path based on these insights
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowInsightsPreview(false)}
                    >
                      Close Preview
                    </Button>
                    <Button
                      onClick={() => generateLearningPathMutation.mutate()}
                      disabled={generateLearningPathMutation.isPending}
                      className="bg-green-600 hover:bg-green-700"
                    >
                      <Zap className="w-4 h-4 mr-2" />
                      {generateLearningPathMutation.isPending ? "Creating Path..." : "Generate Learning Path"}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Personalized Learning Paths */}
          {personalizedPaths.length > 0 ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">Your AI-Generated Learning Paths</h3>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleEnhancedGeneration}
                    disabled={isGeneratingInsights || generateLearningPathMutation.isPending}
                  >
                    <Brain className="w-4 h-4 mr-2" />
                    {isGeneratingInsights ? "Analyzing..." : "Enhanced AI Generation"}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => generateLearningPathMutation.mutate()}
                    disabled={generateLearningPathMutation.isPending}
                  >
                    <Zap className="w-4 h-4 mr-2" />
                    {generateLearningPathMutation.isPending ? "Generating..." : "Quick Generate"}
                  </Button>
                </div>
              </div>

              {/* Filter Controls */}
              <div className="flex items-center gap-4 p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="showOnlySaved"
                    checked={showOnlySaved}
                    onChange={(e) => setShowOnlySaved(e.target.checked)}
                    className="rounded"
                  />
                  <label htmlFor="showOnlySaved" className="text-sm">Show only saved paths</label>
                </div>
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="showOnlyLatest"
                    checked={showOnlyLatest}
                    onChange={(e) => setShowOnlyLatest(e.target.checked)}
                    className="rounded"
                  />
                  <label htmlFor="showOnlyLatest" className="text-sm">Show only latest</label>
                </div>
                <div className="text-xs text-muted-foreground">
                  {personalizedPathsResponse?.data ? `${personalizedPathsResponse.data.length} total paths` : 'No paths'}
                </div>
              </div>
              
              <div className="grid gap-4">
                {personalizedPaths.map((path) => (
                  <PersonalizedPathCard 
                    key={path.id} 
                    path={path} 
                    onSave={() => savePathMutation.mutate(path.id)}
                    onRemove={() => removePathMutation.mutate(path.id)}
                    isSaving={savePathMutation.isPending}
                    isRemoving={removePathMutation.isPending}
                  />
                ))}
              </div>
            </div>
          ) : (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                <Compass className="w-12 h-12 text-muted-foreground mb-4" />
                <h3 className="font-semibold mb-2">Ready to Create Your Learning Path?</h3>
                <p className="text-muted-foreground mb-4 max-w-md">
                  Complete your profile and assessment to generate a personalized AI-powered learning journey.
                </p>
                <div className="space-x-2">
                  {!step1Complete && (
                    <Button onClick={() => navigate("/user-profile")}>
                      <User className="w-4 h-4 mr-2" />
                      Complete Profile
                    </Button>
                  )}
                  {step1Complete && !step2Complete && (
                    <Button onClick={() => navigate("/assessments")}>
                      <Brain className="w-4 h-4 mr-2" />
                      Take Assessment
                    </Button>
                  )}
                  {step2Complete && (
                    <div className="flex gap-2">
                      <Button
                        onClick={handleEnhancedGeneration}
                        disabled={isGeneratingInsights || generateLearningPathMutation.isPending}
                      >
                        <Brain className="w-4 h-4 mr-2" />
                        {isGeneratingInsights ? "Analyzing Profile..." : "Enhanced AI Generation"}
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => generateLearningPathMutation.mutate()}
                        disabled={generateLearningPathMutation.isPending}
                      >
                        <Zap className="w-4 h-4 mr-2" />
                        {generateLearningPathMutation.isPending ? "Generating..." : "Quick Generate"}
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="recommendations" className="space-y-6">
          <RecommendationsSection recommendations={recommendations} />
        </TabsContent>

        <TabsContent value="progress" className="space-y-6">
          <ProgressOverview 
            profile={profile} 
            assessments={assessments} 
            developmentPlans={developmentPlans}
            personalizedPaths={personalizedPaths}
          />
        </TabsContent>

        <TabsContent value="insights" className="space-y-6">
          <LearningInsights 
            profile={profile}
            assessments={assessments}
            personalizedPaths={personalizedPaths}
            recommendations={recommendations}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}

// Step Card Component
const StepCard = ({ 
  step, 
  title, 
  description, 
  icon: Icon, 
  completed, 
  onClick, 
  status 
}: {
  step: number;
  title: string;
  description: string;
  icon: any;
  completed: boolean;
  onClick: () => void;
  status: "completed" | "active" | "pending" | "locked";
}) => {
  const getStatusColors = () => {
    switch (status) {
      case "completed":
        return "border-green-200 bg-green-50 text-green-700 hover:bg-green-100";
      case "active":
        return "border-primary bg-primary/5 text-primary hover:bg-primary/10 cursor-pointer";
      case "pending":
        return "border-gray-200 bg-gray-50 text-gray-600 hover:bg-gray-100 cursor-pointer";
      case "locked":
        return "border-gray-100 bg-gray-25 text-gray-400 cursor-not-allowed";
      default:
        return "border-gray-200 bg-white text-gray-600";
    }
  };

  return (
    <Card 
      className={`transition-all ${getStatusColors()}`}
      onClick={status !== "locked" ? onClick : undefined}
    >
      <CardContent className="p-4">
        <div className="flex items-start space-x-3">
          <div className="flex-shrink-0">
            {completed ? (
              <CheckCircle className="w-6 h-6 text-green-600" />
            ) : (
              <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center text-xs font-bold ${
                status === "active" ? "border-primary text-primary bg-primary/10" : 
                status === "locked" ? "border-gray-300 text-gray-300" : "border-gray-400 text-gray-400"
              }`}>
                {step}
              </div>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="font-medium truncate">{title}</h4>
            <p className="text-sm mt-1 opacity-80">{description}</p>
          </div>
          {status === "active" && <ChevronRight className="w-4 h-4 flex-shrink-0" />}
        </div>
      </CardContent>
    </Card>
  );
};

// Personalized Path Card Component
interface PersonalizedPathCardProps {
  path: PersonalizedLearningPath;
  onSave: () => void;
  onRemove: () => void;
  isSaving: boolean;
  isRemoving: boolean;
}

const PersonalizedPathCard = ({ path, onSave, onRemove, isSaving, isRemoving }: PersonalizedPathCardProps) => {
  const navigate = useNavigate();
  const [showAllComponents, setShowAllComponents] = useState(false);
  
  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <CardTitle 
              className="text-lg hover:text-primary cursor-pointer transition-colors"
              onClick={() => navigate(`/learning-paths/${path.id}`)}
            >
              {path.title}
            </CardTitle>
            <CardDescription>{path.description}</CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant={path.status === "active" ? "default" : "secondary"}>
              {path.status}
            </Badge>
            {path.status === "active" ? (
              <Button 
                variant="outline" 
                size="sm"
                onClick={onRemove}
                disabled={isRemoving}
              >
                {isRemoving ? "Removing..." : "Remove"}
              </Button>
            ) : (
              <Button 
                variant="outline" 
                size="sm"
                onClick={onSave}
                disabled={isSaving}
              >
                {isSaving ? "Saving..." : "Save"}
              </Button>
            )}
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => navigate(`/learning-paths/${path.id}`)}
            >
              View Details
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {path.pathData && (
          <div className="space-y-4">
            {/* Progress */}
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span>Progress</span>
                <span>{path.progress}%</span>
              </div>
              <Progress value={path.progress} />
            </div>

            {/* Learning Components Preview - Interactive */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h5 className="font-medium">Learning Components</h5>
                <Button variant="ghost" size="sm" onClick={() => setShowAllComponents(!showAllComponents)}>
                  {showAllComponents ? "Show Less" : "View All"}
                  <ChevronDown className={`w-4 h-4 ml-1 transition-transform ${showAllComponents ? "rotate-180" : ""}`} />
                </Button>
              </div>
              <div className="space-y-2">
                {(showAllComponents ? path.pathData.sequence : path.pathData.sequence.slice(0, 3)).map((component, index) => (
                  <div key={index} 
                       className="flex items-center justify-between p-3 bg-white rounded-lg border hover:shadow-sm transition-all cursor-pointer group"
                       onClick={() => {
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
                           navigate(`/learning-path/component/${path.id}/${index}`);
                         } else if (component.type === "practice" || component.type === "ai_practice") {
                           navigate(`/avatar/practice/avatar-select?scenarioId=${component.componentId}`);
                         }
                       }}>
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-xs font-medium">
                        {index + 1}
                      </div>
                      <div className="flex items-center space-x-3">
                        {component.type === "course" && <BookOpen className="w-4 h-4 text-blue-600" />}
                        {component.type === "webinar" && <Video className="w-4 h-4 text-green-600" />}
                        {component.type === "assessment" && <ClipboardList className="w-4 h-4 text-orange-600" />}
                        {component.type === "coaching_topic" && <MessageSquare className="w-4 h-4 text-purple-600" />}
                        {component.type === "coaching_session" && <User className="w-4 h-4 text-purple-600" />}
                        {(component.type === "practice" || component.type === "ai_practice") && <Brain className="w-4 h-4 text-indigo-600" />}
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-left">{component.componentTitle}</p>
                          <div className="flex items-center gap-2 mt-1">
                            <Badge variant="outline" className="text-xs">
                              {component.type}
                            </Badge>
                            <span className="text-xs text-muted-foreground">
                              {component.estimatedDuration}min
                            </span>
                            {component.difficulty && (
                              <Badge variant="secondary" className="text-xs">
                                {component.difficulty}
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      {component.requiredForCompletion && (
                        <Badge variant="outline" className="text-xs text-orange-600 border-orange-200">
                          Required
                        </Badge>
                      )}
                      <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-blue-600 transition-colors" />
                    </div>
                  </div>
                ))}
                {!showAllComponents && path.pathData.sequence.length > 3 && (
                  <div className="text-center py-2">
                    <Button variant="ghost" size="sm" onClick={() => setShowAllComponents(true)}>
                      +{path.pathData.sequence.length - 3} more components
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </CardContent>
      <CardFooter className="flex gap-2">
        <Button 
          variant="outline"
          onClick={() => {
            // TODO: Add path customization functionality
            console.log("Customize path:", path.id);
          }}
        >
          <User className="w-4 h-4 mr-2" />
          Customize Path
        </Button>
        <Button 
          className="flex-1"
          onClick={() => {
            // Navigate to the regular learning path details page
            navigate(`/learning-paths/${path.id}`);
          }}
        >
          <PlayCircle className="w-4 w-4 mr-2" />
          Start Learning Path
        </Button>
      </CardFooter>
    </Card>
  );
};

// Recommendations Section Component
const RecommendationsSection = ({ recommendations }: { recommendations: LearningRecommendation[] }) => {
  if (recommendations.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12 text-center">
          <Lightbulb className="w-12 h-12 text-muted-foreground mb-4" />
          <h3 className="font-semibold mb-2">No Recommendations Yet</h3>
          <p className="text-muted-foreground">
            Complete your profile and assessments to get personalized AI recommendations.
          </p>
        </CardContent>
      </Card>
    );
  }

  const groupedRecommendations = recommendations.reduce((groups, rec) => {
    const key = rec.priority || "medium";
    if (!groups[key]) groups[key] = [];
    groups[key].push(rec);
    return groups;
  }, {} as Record<string, LearningRecommendation[]>);

  return (
    <div className="space-y-6">
      {Object.entries(groupedRecommendations).map(([priority, recs]) => (
        <div key={priority}>
          <h3 className="font-semibold mb-4 flex items-center">
            {priority === "high" && <Star className="w-4 h-4 mr-2 text-orange-500" />}
            {priority === "medium" && <TrendingUp className="w-4 h-4 mr-2 text-blue-500" />}
            {priority === "low" && <Clock className="w-4 h-4 mr-2 text-gray-500" />}
            {priority.charAt(0).toUpperCase() + priority.slice(1)} Priority
          </h3>
          <div className="grid gap-4">
            {recs.map((rec) => (
              <Card key={rec.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-4">
                  <div className="flex items-start space-x-3">
                    <div className="flex-1">
                      <h4 className="font-medium">{rec.title}</h4>
                      <p className="text-sm text-muted-foreground mt-1">{rec.description}</p>
                      <p className="text-sm mt-2 text-blue-600">{rec.reasoning}</p>
                      {rec.confidence && (
                        <div className="mt-2">
                          <Badge variant="outline" className="text-xs">
                            {rec.confidence}% confidence
                          </Badge>
                        </div>
                      )}
                    </div>
                    <Button size="sm" variant="outline">
                      <ArrowRight className="w-4 h-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};

// Progress Overview Component
const ProgressOverview = ({ 
  profile, 
  assessments, 
  developmentPlans, 
  personalizedPaths 
}: {
  profile: LearnerProfile | null;
  assessments: Assessment[];
  developmentPlans: DevelopmentPlan[];
  personalizedPaths: PersonalizedLearningPath[];
}) => {
  const completedAssessments = assessments.filter(a => a.status === "completed").length;
  const activePlans = developmentPlans.filter(p => p.status === "in_progress").length;
  const activePaths = personalizedPaths.filter(p => p.status === "active").length;

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Learning Statistics</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex justify-between">
            <span>Profile Completion</span>
            <span className="font-medium">{profile?.isComplete ? "100%" : "Incomplete"}</span>
          </div>
          <div className="flex justify-between">
            <span>Assessments Completed</span>
            <span className="font-medium">{completedAssessments}</span>
          </div>
          <div className="flex justify-between">
            <span>Active Development Plans</span>
            <span className="font-medium">{activePlans}</span>
          </div>
          <div className="flex justify-between">
            <span>Learning Paths in Progress</span>
            <span className="font-medium">{activePaths}</span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Recent Activity</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {profile?.isComplete && (
              <div className="flex items-center space-x-3">
                <CheckCircle className="w-4 h-4 text-green-600" />
                <span className="text-sm">Profile completed</span>
              </div>
            )}
            {completedAssessments > 0 && (
              <div className="flex items-center space-x-3">
                <CheckCircle className="w-4 h-4 text-green-600" />
                <span className="text-sm">{completedAssessments} assessments completed</span>
              </div>
            )}
            {activePaths > 0 && (
              <div className="flex items-center space-x-3">
                <PlayCircle className="w-4 h-4 text-blue-600" />
                <span className="text-sm">{activePaths} learning paths active</span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

// Learning Insights Component
const LearningInsights = ({ 
  profile, 
  assessments, 
  personalizedPaths, 
  recommendations 
}: {
  profile: LearnerProfile | null;
  assessments: Assessment[];
  personalizedPaths: PersonalizedLearningPath[];
  recommendations: LearningRecommendation[];
}) => {
  const aiInsights = personalizedPaths.find(p => p.aiInsights)?.aiInsights;

  return (
    <div className="space-y-6">
      {aiInsights ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Brain className="w-5 h-5 mr-2" />
              AI Learning Insights
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {aiInsights.strengths && aiInsights.strengths.length > 0 && (
              <div>
                <h4 className="font-medium text-green-700 mb-2">Your Strengths</h4>
                <div className="space-y-1">
                  {aiInsights.strengths.map((strength, index) => (
                    <div key={index} className="flex items-center space-x-2">
                      <CheckCircle className="w-4 h-4 text-green-600" />
                      <span className="text-sm">{strength}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {aiInsights.improvementAreas && aiInsights.improvementAreas.length > 0 && (
              <div>
                <h4 className="font-medium text-orange-700 mb-2">Areas for Development</h4>
                <div className="space-y-1">
                  {aiInsights.improvementAreas.map((area, index) => (
                    <div key={index} className="flex items-center space-x-2">
                      <TrendingUp className="w-4 h-4 text-orange-600" />
                      <span className="text-sm">{area}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {aiInsights.learningTips && aiInsights.learningTips.length > 0 && (
              <div>
                <h4 className="font-medium text-blue-700 mb-2">Learning Tips</h4>
                <div className="space-y-1">
                  {aiInsights.learningTips.map((tip, index) => (
                    <div key={index} className="flex items-center space-x-2">
                      <Lightbulb className="w-4 h-4 text-blue-600" />
                      <span className="text-sm">{tip}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <Brain className="w-12 h-12 text-muted-foreground mb-4" />
            <h3 className="font-semibold mb-2">AI Insights Coming Soon</h3>
            <p className="text-muted-foreground">
              Generate your personalized learning path to unlock AI-powered insights and recommendations.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};