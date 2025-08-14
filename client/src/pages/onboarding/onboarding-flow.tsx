import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import Welcome from "./welcome";
import LearningPreferences from "./learning-preferences";
import CareerGoals from "./career-goals";
import SkillsAssessment from "./skills-assessment";
import PersonalizedPath from "./personalized-path";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest } from "@/lib/queryClient";
import { toast } from "@/hooks/use-toast";

export default function OnboardingFlow() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [currentStep, setCurrentStep] = useState(1);
  const [profileData, setProfileData] = useState<any>({});

  // Fetch existing onboarding progress
  const { data: onboardingProgress, isLoading } = useQuery({
    queryKey: ["/api/enhanced-learner/onboarding", user?.id],
    enabled: !!user?.id,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Initialize onboarding on component mount
  useEffect(() => {
    const initializeOnboarding = async () => {
      if (!user?.id) return;

      try {
        // Check if onboarding progress exists
        if (!onboardingProgress?.data) {
          await apiRequest("/api/enhanced-learner/onboarding/initialize", {
            method: "POST",
            body: JSON.stringify({
              userId: user.id,
              flowType: "learner",
            }),
          });
        } else {
          // Resume from where the user left off
          const progress = onboardingProgress.data;
          if (progress.currentStep) {
            setCurrentStep(progress.currentStep);
          }
          if (progress.completedStepsData) {
            setProfileData(progress.completedStepsData);
          }
        }
      } catch (error) {
        console.error("Error initializing onboarding:", error);
        toast({
          title: "Initialization Error",
          description: "There was an issue setting up your onboarding. Please refresh the page.",
          variant: "destructive",
        });
      }
    };

    if (user?.id && !isLoading) {
      initializeOnboarding();
    }
  }, [user?.id, onboardingProgress, isLoading]);

  // Redirect if user is not authenticated
  useEffect(() => {
    if (!user && !isLoading) {
      navigate("/auth");
    }
  }, [user, isLoading, navigate]);

  const handleNext = (stepData: any) => {
    setProfileData({ ...profileData, ...stepData });
    setCurrentStep(currentStep + 1);
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleComplete = async (finalData: any) => {
    try {
      // Final completion of onboarding
      await apiRequest(`/api/enhanced-learner/onboarding/${user?.id}/step`, {
        method: "PUT",
        body: JSON.stringify({
          stepNumber: 5,
          stepData: finalData,
        }),
      });

      toast({
        title: "Onboarding Complete!",
        description: "Welcome to A3cend! Your learning journey begins now.",
      });

      // Redirect to dashboard
      navigate("/dashboard");
    } catch (error) {
      console.error("Error completing onboarding:", error);
      toast({
        title: "Completion Error",
        description: "There was an issue completing your onboarding. Please try again.",
        variant: "destructive",
      });
    }
  };

  const skipOnboarding = async () => {
    try {
      if (!user?.id) return;

      await apiRequest(`/api/enhanced-learner/onboarding/${user.id}/skip-step`, {
        method: "POST",
        body: JSON.stringify({
          stepNumber: currentStep,
          reason: "User chose to skip onboarding",
        }),
      });

      toast({
        title: "Onboarding Skipped",
        description: "You can complete your profile setup later from your dashboard.",
      });

      navigate("/dashboard");
    } catch (error) {
      console.error("Error skipping onboarding:", error);
      toast({
        title: "Error",
        description: "There was an issue skipping onboarding. Please try again.",
        variant: "destructive",
      });
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading your onboarding...</p>
        </div>
      </div>
    );
  }

  // Render appropriate step component
  const renderStep = () => {
    const commonProps = {
      onNext: currentStep === 5 ? handleComplete : handleNext,
      onBack: handleBack,
      profileData,
    };

    switch (currentStep) {
      case 1:
        return (
          <Welcome
            {...commonProps}
            onboardingProgress={onboardingProgress?.data}
          />
        );
      case 2:
        return <LearningPreferences {...commonProps} />;
      case 3:
        return <CareerGoals {...commonProps} />;
      case 4:
        return <SkillsAssessment {...commonProps} />;
      case 5:
        return <PersonalizedPath {...commonProps} />;
      default:
        return <Welcome {...commonProps} onboardingProgress={onboardingProgress?.data} />;
    }
  };

  return (
    <div className="relative">
      {/* Skip Option - only show on first 4 steps */}
      {currentStep <= 4 && (
        <div className="absolute top-4 right-4 z-10">
          <button
            onClick={skipOnboarding}
            className="text-sm text-gray-500 hover:text-gray-700 underline"
          >
            Skip for now
          </button>
        </div>
      )}

      {/* Main Content */}
      {renderStep()}
    </div>
  );
}