import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { 
  BookOpen, 
  Target, 
  TrendingUp, 
  Clock, 
  CheckCircle2, 
  ArrowRight,
  Sparkles,
  Users,
  Award,
  Lightbulb
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useNavigate } from "react-router-dom";

export default function EnhancedDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();

  // Fetch onboarding progress
  const { data: onboardingProgress } = useQuery({
    queryKey: ["/api/enhanced-learner/onboarding", user?.id],
    enabled: !!user?.id,
  });

  // Fetch learner profile
  const { data: learnerProfile } = useQuery({
    queryKey: ["/api/enhanced-learner/learner-profile", user?.id],
    enabled: !!user?.id,
  });

  // Fetch personalized learning paths
  const { data: learningPaths } = useQuery({
    queryKey: ["/api/enhanced-learner/learning-paths/user", user?.id],
    enabled: !!user?.id,
  });

  // Fetch AI recommendations
  const { data: recommendations } = useQuery({
    queryKey: ["/api/enhanced-learner/recommendations", user?.id],
    enabled: !!user?.id,
  });

  // Fetch learning analytics
  const { data: analytics } = useQuery({
    queryKey: ["/api/enhanced-learner/analytics", user?.id],
    enabled: !!user?.id,
  });

  const handleStartOnboarding = () => {
    navigate("/onboarding");
  };

  const isOnboardingComplete = onboardingProgress?.data?.isCompleted;
  const hasActivePaths = learningPaths?.data?.some((path: any) => path.status === 'active');

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-900">
            Welcome to Your Enhanced Learning Journey
          </h1>
          <p className="text-lg text-gray-600 mt-2">
            Personalized AI-powered learning experiences tailored just for you
          </p>
        </div>

        {/* Onboarding Status */}
        {!isOnboardingComplete && (
          <Card className="border-blue-200 bg-blue-50">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2 text-blue-900">
                <Sparkles className="w-5 h-5" />
                <span>Complete Your Learning Profile</span>
              </CardTitle>
              <CardDescription className="text-blue-700">
                Get personalized recommendations and AI-generated learning paths by completing your profile setup.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  {onboardingProgress?.data && (
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>Progress</span>
                        <span>{onboardingProgress.data.currentStep - 1} of {onboardingProgress.data.totalSteps} completed</span>
                      </div>
                      <Progress 
                        value={((onboardingProgress.data.currentStep - 1) / onboardingProgress.data.totalSteps) * 100} 
                        className="h-2"
                      />
                    </div>
                  )}
                </div>
                <Button onClick={handleStartOnboarding} className="ml-4">
                  {onboardingProgress?.data?.currentStep > 1 ? "Continue Setup" : "Start Setup"}
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Main Dashboard Grid */}
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Left Column - Learning Overview */}
          <div className="lg:col-span-2 space-y-6">
            {/* Active Learning Paths */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Target className="w-5 h-5" />
                  <span>Your Learning Paths</span>
                </CardTitle>
                <CardDescription>
                  AI-generated personalized learning journeys
                </CardDescription>
              </CardHeader>
              <CardContent>
                {hasActivePaths ? (
                  <div className="space-y-4">
                    {learningPaths?.data?.slice(0, 3).map((path: any, index: number) => (
                      <div key={index} className="p-4 border rounded-lg">
                        <div className="flex items-start justify-between mb-2">
                          <h3 className="font-semibold">{path.title}</h3>
                          <Badge variant={path.status === 'active' ? 'default' : 'secondary'}>
                            {path.status}
                          </Badge>
                        </div>
                        <p className="text-sm text-gray-600 mb-3">{path.description}</p>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-4 text-sm text-gray-500">
                            <span className="flex items-center space-x-1">
                              <Clock className="w-3 h-3" />
                              <span>{path.aiInsights?.estimatedDuration || "6-8 weeks"}</span>
                            </span>
                            <span className="flex items-center space-x-1">
                              <TrendingUp className="w-3 h-3" />
                              <span>{path.progress || 0}% complete</span>
                            </span>
                          </div>
                          <Button variant="outline" size="sm">
                            Continue Learning
                          </Button>
                        </div>
                        {path.progress !== undefined && (
                          <Progress value={path.progress} className="h-1 mt-2" />
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Target className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="font-medium text-gray-900 mb-2">No Active Learning Paths</h3>
                    <p className="text-gray-600 mb-4">
                      Complete your onboarding to get personalized learning paths.
                    </p>
                    {!isOnboardingComplete && (
                      <Button onClick={handleStartOnboarding}>
                        Get Started
                      </Button>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* AI Recommendations */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Lightbulb className="w-5 h-5" />
                  <span>AI Recommendations</span>
                </CardTitle>
                <CardDescription>
                  Personalized content suggestions based on your goals
                </CardDescription>
              </CardHeader>
              <CardContent>
                {recommendations?.data?.length > 0 ? (
                  <div className="space-y-3">
                    {recommendations.data.slice(0, 5).map((rec: any, index: number) => (
                      <div key={index} className="flex items-start space-x-3 p-3 bg-gray-50 rounded-lg">
                        <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                          {rec.type === 'course' && <BookOpen className="w-4 h-4 text-blue-600" />}
                          {rec.type === 'coaching' && <Users className="w-4 h-4 text-blue-600" />}
                          {rec.type === 'assessment' && <Target className="w-4 h-4 text-blue-600" />}
                        </div>
                        <div className="flex-1">
                          <h4 className="font-medium text-sm">{rec.title}</h4>
                          <p className="text-xs text-gray-600 mt-1">{rec.description}</p>
                          <div className="flex items-center space-x-2 mt-2">
                            <Badge variant="outline" className="text-xs">
                              {rec.type}
                            </Badge>
                            <span className="text-xs text-gray-500">
                              {rec.estimatedDuration}
                            </span>
                          </div>
                        </div>
                        <Button variant="ghost" size="sm">
                          <ArrowRight className="w-3 h-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-6">
                    <Lightbulb className="w-10 h-10 text-gray-400 mx-auto mb-3" />
                    <p className="text-gray-600">
                      Complete your profile to get AI-powered recommendations
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Profile & Analytics */}
          <div className="space-y-6">
            {/* Learning Profile */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Award className="w-5 h-5" />
                  <span>Your Profile</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {learnerProfile?.data ? (
                  <>
                    <div>
                      <h4 className="font-medium text-sm text-gray-700">Career Stage</h4>
                      <p className="text-sm capitalize">
                        {learnerProfile.data.careerStage?.replace('_', ' ')}
                      </p>
                    </div>
                    <Separator />
                    <div>
                      <h4 className="font-medium text-sm text-gray-700">Industry</h4>
                      <p className="text-sm">{learnerProfile.data.industry}</p>
                    </div>
                    <Separator />
                    <div>
                      <h4 className="font-medium text-sm text-gray-700">Current Role</h4>
                      <p className="text-sm">{learnerProfile.data.currentRole}</p>
                    </div>
                    <Separator />
                    <div>
                      <h4 className="font-medium text-sm text-gray-700">Experience</h4>
                      <p className="text-sm">{learnerProfile.data.yearsOfExperience} years</p>
                    </div>
                  </>
                ) : (
                  <div className="text-center py-4">
                    <p className="text-gray-600 mb-3">Complete your profile setup</p>
                    <Button variant="outline" size="sm" onClick={handleStartOnboarding}>
                      Setup Profile
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Learning Analytics */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <TrendingUp className="w-5 h-5" />
                  <span>Learning Analytics</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {analytics?.data ? (
                  <>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-blue-600">
                        {analytics.data.totalLearningTime || 0}
                      </div>
                      <p className="text-xs text-gray-600">Minutes Learned</p>
                    </div>
                    <Separator />
                    <div className="grid grid-cols-2 gap-4 text-center">
                      <div>
                        <div className="text-lg font-semibold">
                          {analytics.data.activeLearningDays || 0}
                        </div>
                        <p className="text-xs text-gray-600">Active Days</p>
                      </div>
                      <div>
                        <div className="text-lg font-semibold">
                          {analytics.data.completionRate || 0}%
                        </div>
                        <p className="text-xs text-gray-600">Completion Rate</p>
                      </div>
                    </div>
                    <Separator />
                    <div className="text-center">
                      <div className="text-lg font-semibold text-green-600">
                        {analytics.data.loginStreak || 0}
                      </div>
                      <p className="text-xs text-gray-600">Day Streak</p>
                    </div>
                  </>
                ) : (
                  <div className="text-center py-4">
                    <TrendingUp className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                    <p className="text-sm text-gray-600">
                      Start learning to see your analytics
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <Button 
                  variant={!isOnboardingComplete ? "default" : "outline"}
                  className="w-full justify-start" 
                  onClick={handleStartOnboarding}
                >
                  <Sparkles className="w-4 h-4 mr-2" />
                  {isOnboardingComplete ? "Review 5-Step Profile Setup" : "Start 5-Step Onboarding"}
                </Button>
                <Button variant="outline" className="w-full justify-start">
                  <BookOpen className="w-4 h-4 mr-2" />
                  Browse Courses
                </Button>
                <Button variant="outline" className="w-full justify-start">
                  <Target className="w-4 h-4 mr-2" />
                  Take Assessment
                </Button>
                <Button variant="outline" className="w-full justify-start">
                  <Users className="w-4 h-4 mr-2" />
                  Schedule Coaching
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}