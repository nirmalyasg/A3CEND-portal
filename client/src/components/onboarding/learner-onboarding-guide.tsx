import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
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
import {
  ChevronRight,
  FileText,
  Target,
  GraduationCap,
  BookOpen,
  Users,
  Calendar,
  CheckCircle2,
  ArrowRight,
  ClipboardCheck
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

// Define interfaces for the data we'll be using
interface UserProfile {
  id?: number;
  userId?: number;
  bio?: string;
  jobTitle?: string;
  skills?: any[];
  [key: string]: any;
}

interface Assessment {
  id: number;
  title: string;
  status?: "not_started" | "in_progress" | "completed" | "expired";
  [key: string]: any;
}

interface DevelopmentPlan {
  id: number;
  userId: number;
  title: string;
  goals?: DevelopmentGoal[];
  [key: string]: any;
}

interface DevelopmentGoal {
  id: number;
  planId: number;
  title: string;
  [key: string]: any;
}

interface LearningPath {
  id: number;
  title: string;
  description?: string;
  progress?: number;
  [key: string]: any;
}

interface CoachingSession {
  id: number;
  title?: string;
  startTime: string;
  endTime: string;
  [key: string]: any;
}

interface OnboardingStep {
  id: string;
  title: string;
  description: string;
  icon: React.ElementType;
  path: string;
  completionCheck: () => boolean;
}

export function LearnerOnboardingGuide() {
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const [currentStep, setCurrentStep] = useState<string>("profile");

  // Fetch user profile data
  const { data: profileResponse } = useQuery<{ success: boolean; data: UserProfile }>({
    queryKey: ["/api/profiles", user?.id],
    enabled: !!user?.id,
  });

  const profile = profileResponse?.success ? profileResponse.data : null;

  // Fetch user assessments
  const { data: assessmentsResponse } = useQuery<{ success: boolean; data: Assessment[] }>({
    queryKey: ["/api/assessments/user", user?.id],
    enabled: !!user?.id,
  });

  const assessments = assessmentsResponse?.success ? assessmentsResponse.data : [];

  // Fetch development plan
  const { data: developmentPlanResponse } = useQuery<{ success: boolean; data: DevelopmentPlan }>({
    queryKey: ["/api/development-plans", user?.id],
    enabled: !!user?.id,
  });

  const developmentPlan = developmentPlanResponse?.success ? developmentPlanResponse.data : null;

  // Fetch assigned learning paths
  const { data: learningPathsResponse } = useQuery<{ success: boolean; data: LearningPath[] }>({
    queryKey: ["/api/learning-paths/assigned", user?.id],
    enabled: !!user?.id,
  });

  const learningPaths = learningPathsResponse?.success ? learningPathsResponse.data : [];

  // Fetch coaching sessions
  const { data: coachingSessionsResponse } = useQuery<{ success: boolean; data: CoachingSession[] }>({
    queryKey: ["/api/coaching-sessions/user", user?.id],
    enabled: !!user?.id,
  });

  const coachingSessions = coachingSessionsResponse?.success ? coachingSessionsResponse.data : [];

  // Define onboarding steps
  const onboardingSteps: OnboardingStep[] = [
    {
      id: "profile",
      title: "Complete Your Profile",
      description: "Update your personal information and preferences",
      icon: FileText,
      path: "/user-profile",
      completionCheck: () => {
        return profile?.bio && profile?.jobTitle ? true : false;
      }
    },
    {
      id: "assessment",
      title: "Take Your Assessment",
      description: "Complete your skills assessment to identify development areas",
      icon: ClipboardCheck,
      path: "/assessments",
      completionCheck: () => {
        return assessments?.some(a => a.status === "completed") || false;
      }
    },
    {
      id: "development-plan",
      title: "Create Development Plan",
      description: "Set your career goals and development objectives",
      icon: Target,
      path: "/development-plan",
      completionCheck: () => {
        return developmentPlan?.goals && developmentPlan.goals.length > 0 || false;
      }
    },
    {
      id: "learning-paths",
      title: "Explore Learning Paths",
      description: "Follow recommended learning paths based on your assessment",
      icon: GraduationCap,
      path: "/learning-paths",
      completionCheck: () => {
        return Array.isArray(learningPaths) && learningPaths.length > 0 || false;
      }
    },
    {
      id: "content",
      title: "Access Learning Content",
      description: "Browse courses, webinars, and resources",
      icon: BookOpen,
      path: "/courses",
      completionCheck: () => false // This is typically not tracked for completion
    },
    {
      id: "coaching",
      title: "Schedule Coaching Sessions",
      description: "Connect with coaches for personalized guidance",
      icon: Users,
      path: "/coaching",
      completionCheck: () => {
        return Array.isArray(coachingSessions) && coachingSessions.length > 0 || false;
      }
    }
  ];

  // Calculate progress
  const completedSteps = onboardingSteps.filter(step => step.completionCheck()).length;
  const progress = Math.round((completedSteps / onboardingSteps.length) * 100);

  // Determine current step based on which step is not completed yet
  useEffect(() => {
    const notCompletedStep = onboardingSteps.find(step => !step.completionCheck());
    if (notCompletedStep) {
      setCurrentStep(notCompletedStep.id);
    }
  }, [profile, assessments, developmentPlan, learningPaths, coachingSessions]);

  return (
    <Card className="border-primary/20">
      <CardHeader className="bg-primary/5 rounded-t-lg">
        <div className="flex justify-between items-center">
          <div>
            <CardTitle className="text-xl">Your Development Journey</CardTitle>
            <CardDescription>
              Follow these steps to take full advantage of the platform
            </CardDescription>
          </div>
          <Badge variant="outline" className="font-medium">
            {progress}% Complete
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="pt-6">
        <div className="mb-4">
          <Progress value={progress} className="h-2" />
        </div>

        <div className="space-y-4 mt-6">
          {onboardingSteps.map((step, index) => {
            const isCompleted = step.completionCheck();
            const isActive = currentStep === step.id;
            const isNext = !isCompleted && !onboardingSteps.slice(0, index).some(s => !s.completionCheck());

            return (
              <div key={step.id} className={`relative ${index !== onboardingSteps.length - 1 ? 'pb-4' : ''}`}>
                {/* Connecting line between steps */}
                {index !== onboardingSteps.length - 1 && (
                  <div className="absolute left-3.5 top-7 bottom-0 w-0.5 bg-muted-foreground/20" />
                )}

                <div className={`flex items-start gap-4 ${isActive ? 'opacity-100' : 'opacity-80'}`}>
                  <div className={`rounded-full p-1.5 ${isCompleted ? 'bg-green-100 text-green-700' : isActive ? 'bg-primary/20 text-primary' : 'bg-muted text-muted-foreground'}`}>
                    {isCompleted ? (
                      <CheckCircle2 className="h-5 w-5" />
                    ) : (
                      <step.icon className="h-5 w-5" />
                    )}
                  </div>

                  <div className="flex-1">
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className={`text-base font-medium ${isActive ? 'text-primary' : ''}`}>
                          {step.title}
                        </h3>
                        <p className="text-sm text-muted-foreground mt-1">
                          {step.description}
                        </p>
                      </div>

                      <Button 
                        variant={isCompleted ? "outline" : "default"} 
                        size="sm"
                        onClick={() => setLocation(step.path)}
                        className="min-w-20"
                      >
                        {isCompleted ? (
                          "Review"
                        ) : isNext ? (
                          "Start"
                        ) : (
                          <>
                            Continue
                            <ChevronRight className="h-4 w-4 ml-1" />
                          </>
                        )}
                      </Button>
                    </div>

                    {isActive && !isCompleted && (
                      <Alert className="mt-3 bg-primary/5 border-primary/20">
                        <step.icon className="h-4 w-4" />
                        <AlertTitle>Next Step</AlertTitle>
                        <AlertDescription className="flex justify-between items-center">
                          <span>
                            This is your current focus area for development
                          </span>
                          <Button 
                            size="sm" 
                            onClick={() => setLocation(step.path)}
                            className="mt-2"
                          >
                            Continue
                            <ArrowRight className="h-3 w-3 ml-1" />
                          </Button>
                        </AlertDescription>
                      </Alert>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
      <CardFooter className="bg-muted/30 flex justify-between">
        <p className="text-sm text-muted-foreground">
          Your progress is automatically tracked as you use the platform
        </p>
        <Button variant="ghost" size="sm" onClick={() => setLocation("/user-profile")}>
          View Full Profile
        </Button>
      </CardFooter>
    </Card>
  );
}