import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  CheckCircle, 
  Circle, 
  ArrowRight, 
  User, 
  FileText, 
  Target, 
  Brain, 
  BookOpen,
  AlertCircle,
  Lightbulb
} from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { LearningPreferencesSection } from '../user-profile/LearningPreferencesSection';
import { AssessmentInsightsCard } from '../assessment-insights/AssessmentInsightsCard';
import { PersonalizedLearningRecommendations } from '../assessment-insights/PersonalizedLearningRecommendations';

interface JourneyStep {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  status: 'completed' | 'current' | 'locked';
  component?: React.ReactNode;
}

interface AssessmentResult {
  id: number;
  type: string;
  completedAt: string;
  insights?: any;
}

interface DevelopmentPlan {
  id: number;
  title: string;
  description: string;
  status: string;
  focusAreas: string[];
  aiRecommendations?: any;
}

interface LearningComponent {
  id: number;
  title: string;
  type: 'course' | 'webinar' | 'assessment';
  description: string;
  duration?: number;
  difficulty?: string;
}

export default function LearningJourneyFlow() {
  const [currentStep, setCurrentStep] = useState<string>('profile');
  const [completedSteps, setCompletedSteps] = useState<string[]>([]);
  const queryClient = useQueryClient();

  // Fetch user profile and preferences
  const { data: user } = useQuery({
    queryKey: ['/api/user'],
  });

  // Fetch user assessments
  const { data: assessments = [] } = useQuery<AssessmentResult[]>({
    queryKey: ['/api/assessments/user'],
  });

  // Fetch development plans
  const { data: developmentPlans = [] } = useQuery<DevelopmentPlan[]>({
    queryKey: ['/api/development-plans'],
  });

  // Fetch available learning components
  const { data: learningComponentsData } = useQuery({
    queryKey: ['/api/learning-components'],
  });
  
  const learningComponents = learningComponentsData?.data || {
    courses: [],
    webinars: [],
    assessments: [],
    coachingTopics: []
  };

  // Generate AI recommendations
  const generateRecommendations = useMutation({
    mutationFn: async () => {
      const response = await apiRequest('/api/personalized-learning/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          includeUserPreferences: true,
          includeAssessmentInsights: true,
          includeExistingComponents: true,
          learningComponents: learningComponents
        })
      });
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/personalized-learning'] });
      queryClient.invalidateQueries({ queryKey: ['/api/development-plans'] });
    }
  });

  // Determine step completion status
  useEffect(() => {
    const completed: string[] = [];
    
    // Profile step - check if user has preferences set
    if (user?.preferences && Object.keys(user.preferences).length > 4) {
      completed.push('profile');
    }
    
    // Assessment step - check if user has completed assessments
    if (assessments.length > 0) {
      completed.push('assessments');
    }
    
    // Development step - check if user has development plans
    if (developmentPlans.length > 0) {
      completed.push('development');
    }
    
    // AI insights step - check if AI recommendations exist
    if (developmentPlans.some(plan => plan.aiRecommendations)) {
      completed.push('ai-insights');
    }
    
    if (developmentPlans.some(plan => plan.personalizedContent)) {
      completed.push('recommendations');
    }
    
    setCompletedSteps(completed);
    
    // Set current step to first incomplete step
    const stepOrder = ['profile', 'assessments', 'development', 'ai-insights', 'recommendations'];
    const nextStep = stepOrder.find(step => !completed.includes(step));
    if (nextStep) {
      setCurrentStep(nextStep);
    }
  }, [user, assessments, developmentPlans]);

  const getStepStatus = (stepId: string): 'completed' | 'current' | 'locked' => {
    if (completedSteps.includes(stepId)) return 'completed';
    if (stepId === currentStep) return 'current';
    return 'locked';
  };

  const steps: JourneyStep[] = [
    {
      id: 'profile',
      title: 'Complete Your Profile',
      description: 'Set up your learning preferences and career goals',
      icon: <User className="w-5 h-5" />,
      status: getStepStatus('profile'),
      component: <LearningPreferencesSection />
    },
    {
      id: 'assessments',
      title: 'Take Assessments',
      description: 'Complete skill and competency assessments to identify your strengths',
      icon: <FileText className="w-5 h-5" />,
      status: getStepStatus('assessments'),
      component: (
        <div className="space-y-4">
          {assessments.length > 0 ? (
            <div>
              <h3 className="text-lg font-semibold mb-3">Your Assessment Results</h3>
              <AssessmentInsightsCard />
            </div>
          ) : (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertCircle className="w-5 h-5 text-amber-500" />
                  No Assessments Completed
                </CardTitle>
                <CardDescription>
                  Take your first assessment to get personalized insights
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button onClick={() => window.location.href = '/assessments'}>
                  Take Assessment
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      )
    },
    {
      id: 'development',
      title: 'Create Development Plan',
      description: 'Define your goals and focus areas based on assessment insights',
      icon: <Target className="w-5 h-5" />,
      status: getStepStatus('development'),
      component: (
        <div className="space-y-4">
          {developmentPlans.length > 0 ? (
            <div>
              <h3 className="text-lg font-semibold mb-3">Your Development Plans</h3>
              {developmentPlans.map((plan) => (
                <Card key={plan.id} className="mb-3">
                  <CardHeader>
                    <CardTitle>{plan.title}</CardTitle>
                    <CardDescription>{plan.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      {plan.focusAreas.map((area, index) => (
                        <Badge key={index} variant="secondary">{area}</Badge>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertCircle className="w-5 h-5 text-amber-500" />
                  No Development Plan Created
                </CardTitle>
                <CardDescription>
                  Create a development plan based on your assessment insights
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button onClick={() => window.location.href = '/development-plan'}>
                  Create Development Plan
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      )
    },
    {
      id: 'ai-insights',
      title: 'Generate AI Insights',
      description: 'Get AI-powered insights and recommendations based on your progress',
      icon: <Brain className="w-5 h-5" />,
      status: getStepStatus('ai-insights'),
      component: (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Lightbulb className="w-5 h-5 text-blue-500" />
                AI-Powered Insights
              </CardTitle>
              <CardDescription>
                Generate personalized insights based on your profile, assessments, and goals
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button 
                onClick={() => generateRecommendations.mutate()}
                disabled={generateRecommendations.isPending}
                className="w-full"
              >
                {generateRecommendations.isPending ? 'Generating...' : 'Generate AI Insights'}
              </Button>
            </CardContent>
          </Card>
        </div>
      )
    },
    {
      id: 'recommendations',
      title: 'Personalized Learning Path',
      description: 'Get AI-generated learning recommendations tailored to your needs',
      icon: <BookOpen className="w-5 h-5" />,
      status: getStepStatus('recommendations'),
      component: <PersonalizedLearningRecommendations />
    }
  ];

  const progressPercentage = (completedSteps.length / steps.length) * 100;

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Your Learning Journey</h1>
        <p className="text-muted-foreground mb-4">
          Follow these steps to create your personalized learning experience
        </p>
        
        {/* Progress Bar */}
        <div className="mb-6">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm font-medium">Overall Progress</span>
            <span className="text-sm text-muted-foreground">
              {completedSteps.length} of {steps.length} completed
            </span>
          </div>
          <Progress value={progressPercentage} className="h-2" />
        </div>

        {/* Step Navigation */}
        <div className="flex items-center space-x-4 mb-8 overflow-x-auto pb-2">
          {steps.map((step, index) => (
            <div key={step.id} className="flex items-center space-x-2">
              <Button
                variant={step.status === 'current' ? 'default' : step.status === 'completed' ? 'secondary' : 'ghost'}
                size="sm"
                onClick={() => step.status !== 'locked' && setCurrentStep(step.id)}
                disabled={step.status === 'locked'}
                className="flex items-center space-x-2 whitespace-nowrap"
              >
                {step.status === 'completed' ? (
                  <CheckCircle className="w-4 h-4" />
                ) : (
                  <Circle className="w-4 h-4" />
                )}
                {step.icon}
                <span className="hidden sm:inline">{step.title}</span>
              </Button>
              {index < steps.length - 1 && (
                <ArrowRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Current Step Content */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            {steps.find(s => s.id === currentStep)?.icon}
            <span>{steps.find(s => s.id === currentStep)?.title}</span>
          </CardTitle>
          <CardDescription>
            {steps.find(s => s.id === currentStep)?.description}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {steps.find(s => s.id === currentStep)?.component}
        </CardContent>
      </Card>

      {/* Next Steps */}
      {currentStep !== 'recommendations' && (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Next Steps</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">
              Complete the current step to unlock the next part of your learning journey.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}