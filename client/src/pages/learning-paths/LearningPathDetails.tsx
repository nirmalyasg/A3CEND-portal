import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams, useNavigate } from "react-router-dom";
import { useMemo, useEffect, useState } from "react";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { LearningPath } from "@shared/schema";
import { 
  ArrowLeft, BookOpen, Users, Award, Clock, Video, GraduationCap, 
  Users2, CheckCircle2, Edit, ExternalLink, Lightbulb, 
  CheckSquare, Circle, XCircle, AlertCircle, ChevronRight,
  Home, Mail, UserPlus, Briefcase, Settings, CreditCard, FileText, Brain
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { AssignLearningPathDialog } from "@/components/dialogs/assign-learning-path-dialog";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

export default function LearningPathDetails() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const params = useParams<{ id: string }>();
  const navigate = useNavigate();
  const pathId = params?.id ? parseInt(params.id) : null;

  const isCoach = user?.userType === "coach";
  const isCoachingCompany = user?.userType === "coaching_company";

  // Create simple navigation for coaching companies
  const createCoachingCompanyNav = () => [
    {
      id: "overview",
      label: "Company Dashboard", 
      icon: Home,
      items: [
        {
          to: "/coaching-company/dashboard?tab=overview",
          onClick: () => navigate("/coaching-company/dashboard?tab=overview"),
          label: "Company Overview",
          icon: Home,
          active: false,
        },
      ],
    },
    {
      id: "coaches",
      label: "Coach Management",
      icon: Users,
      items: [
        {
          to: "/coaching-company/dashboard?tab=coaches",
          onClick: () => navigate("/coaching-company/dashboard?tab=coaches"),
          label: "My Coaches",
          icon: Users,
          active: false,
        },
        {
          to: "/coaching-company/dashboard?tab=invitations",
          onClick: () => navigate("/coaching-company/dashboard?tab=invitations"),
          label: "Invitations",
          icon: Mail,
          active: false,
        },
        {
          to: "/coaching-company/dashboard?tab=coachees",
          onClick: () => navigate("/coaching-company/dashboard?tab=coachees"),
          label: "My Coachees",
          icon: UserPlus,
          active: false,
        },
      ],
    },
    {
      id: "engagements",
      label: "Business Center",
      icon: Briefcase,
      items: [
        {
          to: "/coaching-company/dashboard?tab=engagements",
          onClick: () => navigate("/coaching-company/dashboard?tab=engagements"),
          label: "Engagements",
          icon: Briefcase,
          active: false,
        },
        {
          to: "/coaching-company/dashboard?tab=clients",
          onClick: () => navigate("/coaching-company/dashboard?tab=clients"),
          label: "Clients",
          icon: Users,
          active: false,
        },
        {
          to: "/coaching-company/dashboard?tab=invoices",
          onClick: () => navigate("/coaching-company/dashboard?tab=invoices"),
          label: "Invoices",
          icon: Settings,
          active: false,
        },
      ],
    },
    {
      id: "financial",
      label: "Financial Management",
      icon: CreditCard,
      items: [
        {
          to: "/coaching-company/dashboard?tab=payment-gateways",
          label: "Payments",
          icon: CreditCard,
        },
        {
          to: "/coaching-company/dashboard?tab=invoices",
          label: "Invoices",
          icon: FileText,
        },
      ],
    },
    {
      id: "learning",
      label: "Learning Management",
      icon: BookOpen,
      active: true,
      items: [
        {
          to: "/coaching-company/dashboard?tab=learning-paths",
          onClick: () => navigate("/coaching-company/dashboard?tab=learning-paths"),
          label: "Learning Paths",
          icon: BookOpen,
          active: true,
        },
        {
          to: "/coaching-company/dashboard?tab=content",
          onClick: () => navigate("/coaching-company/dashboard?tab=content"),
          label: "Content Library",
          icon: BookOpen,
          active: false,
        },
        {
          to: "/coaching-company/dashboard?tab=assessments",
          onClick: () => navigate("/coaching-company/dashboard?tab=assessments"),
          label: "Assessments",
          icon: GraduationCap,
          active: false,
        },
      ],
    },
  ];

  const navSections = isCoachingCompany ? createCoachingCompanyNav() : undefined;

  const { data: pathData, isLoading } = useQuery({
    queryKey: [`/api/learning-paths/${pathId}`],
    enabled: !!pathId && !isNaN(pathId),
  });
  
  // Fetch skills for skill mapping display
  const { data: skills } = useQuery<{id: number, name: string}[]>({
    queryKey: ['/api/skill-framework/skills'],
    enabled: !!pathId
  });

  // Interface to type our progress data
  interface ComponentProgress {
    id: number;
    learningPathId: number;
    userId: number;
    componentType: string;
    componentId: number;
    completionStatus: 'not_started' | 'in_progress' | 'completed';
    score?: number;
    completedAt?: string;
    notes?: string;
  }

  // Fetch component progress if user is logged in
  const { 
    data: componentProgressData, 
    refetch: refetchComponentProgress,
    isRefetching: isRefetchingProgress 
  } = useQuery<ComponentProgress[]>({
    queryKey: [`/api/learning-paths/${pathId}/progress/${user?.id}`],
    enabled: !!pathId && !!user?.id,
    refetchOnWindowFocus: false,
    staleTime: 0, // Consider data stale immediately
  });
  
  // Create a memoized version of the component progress data to avoid re-renders
  const componentProgress = useMemo(() => {
    return componentProgressData || [];
  }, [componentProgressData]);
  
  // Define path before using it in calculations
  const path = pathData as LearningPath & { 
    assignments?: { 
      employeeAssignments: any[],
      cohortAssignments: any[] 
    },
    componentDetails?: {
      courses: any[],
      webinars: any[],
      assessments: any[],
      coachingTopics: any[]
    }
  };
  
  // Track overall progress percentage
  const [overallProgressPercentage, setOverallProgressPercentage] = useState<number>(0);
  
  // Calculate and update the overall progress when dependencies change
  useEffect(() => {
    // Keep this calculation for proper component update functionality even though we don't display the progress bar
    if (!componentProgress || !pathData) {
      setOverallProgressPercentage(0);
      return;
    }
    
    const components = pathData.components as { sequence?: any[] } || {};
    const sequence = components.sequence || [];
    
    // Use pathData directly instead of path to avoid timing issues
    const totalComponents = sequence.length || 1;
    const completedComponents = componentProgress.filter(p => p.completionStatus === 'completed').length;
    const percentage = Math.round((completedComponents / totalComponents) * 100);
    
    console.log(`Progress calculation: ${completedComponents} completed out of ${totalComponents} = ${percentage}%`);
    setOverallProgressPercentage(percentage);
  }, [componentProgress, pathData]);

  const getComponentDetails = (component: { type: string; componentId: number }) => {
    if (!path.componentDetails) {
      console.log(`No componentDetails available for path`);
      return null;
    }

    console.log(`Looking for component of type ${component.type} with id ${component.componentId}`);
    
    let result = null;
    
    switch (component.type) {
      case 'course':
        result = path.componentDetails.courses?.find(c => c.id === component.componentId);
        break;
      case 'webinar':
        result = path.componentDetails.webinars?.find(w => w.id === component.componentId);
        break;
      case 'assessment':
        result = path.componentDetails.assessments?.find(a => a.id === component.componentId);
        break;
      case 'coaching_cohort':
        result = path.componentDetails.coachingTopics?.find(c => c.id === component.componentId);
        break;
      case 'practice_scenario':
      case 'practice':
        result = path.componentDetails.practiceScenarios?.find(ps => ps.id === component.componentId);
        break;
      case 'coaching_session':
        result = path.componentDetails.coachingSessions?.find(cs => cs.id === component.componentId);
        break;
    }
    
    console.log(`Found component details:`, result ? 'Yes' : 'No');
    return result;
  };

  // Mutations for updating component progress
  const updateComponentProgressMutation = useMutation({
    mutationFn: async (data: {
      componentType: string;
      componentId: number;
      completionStatus: 'completed' | 'in_progress' | 'not_started';
      score?: number;
      notes?: string;
    }) => {
      if (!pathId || !user?.id) {
        throw new Error('Missing path ID or user ID');
      }
      
      // Make sure componentType matches the expected enum values
      // Server expects: 'course', 'webinar', 'assessment', 'coaching_cohort'
      let validComponentType = data.componentType;
      if (validComponentType !== 'course' && 
          validComponentType !== 'webinar' && 
          validComponentType !== 'assessment' && 
          validComponentType !== 'coaching_cohort') {
        console.error(`Invalid component type: ${validComponentType}`);
        throw new Error(`Invalid component type: ${validComponentType}`);
      }
      
      // Log exactly what we're sending
      console.log('Sending progress update with data:', {
        componentType: validComponentType,
        componentId: data.componentId,
        completionStatus: data.completionStatus,
        userId: user.id,
        learningPathId: pathId
      });
      
      // Use fetch directly for debugging
      try {
        const response = await fetch(`/api/learning-paths/${pathId}/progress`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            componentType: validComponentType,
            componentId: data.componentId,
            completionStatus: data.completionStatus,
            userId: user.id,
            learningPathId: pathId
          })
        });
        
        if (!response.ok) {
          const errorData = await response.json();
          console.error('API error:', errorData);
          throw new Error(errorData.message || 'Failed to update progress');
        }
        
        return await response.json();
      } catch (error) {
        console.error('Error in fetch:', error);
        throw error;
      }
    },
    onSuccess: (data) => {
      // Invalidate queries to refresh data
      queryClient.invalidateQueries({ queryKey: [`/api/learning-paths/${pathId}/progress/${user?.id}`] });
      queryClient.invalidateQueries({ queryKey: [`/api/learning-paths/${pathId}`] });
      
      // Explicitly refetch component progress
      refetchComponentProgress();
      
      console.log("Progress updated successfully:", data);
      
      toast({
        title: "Progress updated",
        description: "Your progress has been updated successfully.",
      });
    },
    onError: (error) => {
      console.error('Error updating progress:', error);
      toast({
        title: "Failed to update progress",
        description: "There was an error updating your progress. Please try again.",
        variant: "destructive"
      });
    }
  });

  // Get the completion status of a component
  const getComponentStatus = (componentType: string, componentId: number) => {
    if (!componentProgress || componentProgress.length === 0) {
      console.log(`No component progress available for ${componentType}/${componentId}`);
      return 'not_started';
    }
    
    console.log('Component progress data:', componentProgress);
    
    const progress = componentProgress.find(
      (p) => p.componentType === componentType && p.componentId === componentId
    );
    
    console.log(`Found progress for ${componentType}/${componentId}:`, progress);
    
    return progress?.completionStatus || 'not_started';
  };

  // Handle marking a component as complete
  const handleUpdateProgress = (
    e: React.MouseEvent, 
    componentType: string, 
    componentId: number, 
    status: 'completed' | 'in_progress' | 'not_started'
  ) => {
    e.stopPropagation(); // Prevent navigation when clicking the status buttons
    
    console.log('Updating progress with data:', { 
      componentType, 
      componentId, 
      completionStatus: status 
    });
    
    // Ensure componentType is one of the valid types
    let validType = componentType;
    if (componentType === 'course' || 
        componentType === 'webinar' || 
        componentType === 'assessment' || 
        componentType === 'coaching_cohort' ||
        componentType === 'practice_scenario' ||
        componentType === 'practice' ||
        componentType === 'coaching_session') {
      
      updateComponentProgressMutation.mutate({
        componentType: validType,
        componentId,
        completionStatus: status
      });
    } else {
      console.error(`Invalid component type: ${componentType}. Valid types are: course, webinar, assessment, coaching_cohort, practice_scenario, coaching_session`);
      toast({
        title: "Failed to update progress",
        description: `Invalid component type: ${componentType}`,
        variant: "destructive"
      });
    }
  };

  const getComponentIcon = (type: string) => {
    switch (type) {
      case 'course':
        return <BookOpen className="h-5 w-5 text-primary" />;
      case 'webinar':
        return <Video className="h-5 w-5 text-primary" />;
      case 'assessment':
        return <GraduationCap className="h-5 w-5 text-primary" />;
      case 'coaching_cohort':
        return <Users2 className="h-5 w-5 text-primary" />;
      case 'practice_scenario':
      case 'practice':
        return <Brain className="h-5 w-5 text-primary" />;
      case 'coaching_session':
        return <Users className="h-5 w-5 text-primary" />;
      default:
        return <BookOpen className="h-5 w-5 text-primary" />;
    }
  };
  
  // Return status icon based on completion status
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckSquare className="h-5 w-5 text-green-500" />;
      case 'in_progress':
        return <Circle className="h-5 w-5 text-yellow-500" />;
      case 'not_started':
        return <Circle className="h-5 w-5 text-gray-300" />;
      default:
        return <Circle className="h-5 w-5 text-gray-300" />;
    }
  };

  if (isLoading) {
    return (
      <ModernDashboardLayout 
        navSections={navSections}
        initialActiveSection={isCoachingCompany ? "learning" : undefined}
      >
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
      <ModernDashboardLayout 
        navSections={navSections}
        initialActiveSection={isCoachingCompany ? "learning" : undefined}
      >
        <div className="w-full py-8 px-4">
          <div className="text-center">
            <h1 className="text-2xl font-bold">Learning Path Not Found</h1>
            <p className="text-muted-foreground mt-2">The requested learning path could not be found.</p>
            <Button onClick={() => navigate("/learning-paths")} className="mt-4">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Learning Paths
            </Button>
          </div>
        </div>
      </ModernDashboardLayout>
    );
  }


  return (
    <ModernDashboardLayout 
      navSections={navSections}
      initialActiveSection={isCoachingCompany ? "learning" : undefined}
    >
      <div className="p-6">
        {/* Breadcrumb Navigation */}
        <nav className="flex mb-6 text-sm" aria-label="Breadcrumb">
          <ol className="inline-flex items-center space-x-1 md:space-x-3">
            <li className="inline-flex items-center">
              <Button variant="link" className="p-0 h-auto text-gray-700 hover:text-primary" onClick={() => navigate("/dashboard")}>
                Dashboard
              </Button>
            </li>
            <li>
              <div className="flex items-center">
                <ChevronRight className="h-4 w-4 text-gray-400" />
                <Button variant="link" className="p-0 ml-1 h-auto text-gray-700 hover:text-primary" onClick={() => navigate("/learning-paths")}>
                  Learning Paths
                </Button>
              </div>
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
        <div className="bg-[#04aac4] text-white rounded-lg p-6 mb-6 shadow-sm">
          <div className="flex flex-col md:flex-row justify-between items-start">
            <div className="mb-4 md:mb-0">
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-3xl font-bold">{path.title}</h1>
                {path.title?.includes("AI-Generated") && (
                  <Badge variant="secondary" className="bg-white/20 text-white border-white/30">
                    <Brain className="h-3 w-3 mr-1" />
                    AI Generated
                  </Badge>
                )}
              </div>
              <p className="text-white/90 mt-2">{path.description}</p>
              
              {/* Quick info badges in header */}
              <div className="flex flex-wrap gap-3 mt-4">
                {path.estimatedDuration && path.estimatedDuration > 0 && (
                  <div className="flex items-center gap-2 px-3 py-1 bg-white/20 backdrop-blur-sm rounded-md">
                    <Clock className="h-4 w-4" />
                    <span className="text-sm">{path.estimatedDuration} minutes</span>
                  </div>
                )}
                {path.components?.sequence && (
                  <div className="flex items-center gap-2 px-3 py-1 bg-white/20 backdrop-blur-sm rounded-md">
                    <GraduationCap className="h-4 w-4" />
                    <span className="text-sm">{path.components.sequence.length} components</span>
                  </div>
                )}
                <div className="flex items-center gap-2 px-3 py-1 bg-white/20 backdrop-blur-sm rounded-md">
                  <CheckCircle2 className="h-4 w-4" />
                  <span className="text-sm capitalize">{path.status || "draft"}</span>
                </div>
              </div>
            </div>
            
            {/* Right side buttons */}
            <div className="flex items-center gap-2">
              {user?.isAdmin && (
                <>
                  <Button 
                    variant="secondary"
                    onClick={() => navigate(`/learning-paths/edit/${path.id}`)}
                  >
                    <Edit className="h-4 w-4 mr-2" />
                    Edit
                  </Button>
                  <AssignLearningPathDialog pathId={path.id} />
                </>
              )}
            </div>
          </div>
        </div>

        {path.objectives && path.objectives.length > 0 && (
          <Card className="mb-8">
            <CardHeader>
              <CardTitle>Learning Objectives</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="list-disc list-inside space-y-2">
                {path.objectives.map((objective, index) => (
                  <li key={index}>{objective}</li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}
        
        {/* Skills Section */}
        {path.skillIds && path.skillIds.length > 0 && (
          <Card className="mb-8">
            <CardHeader className="flex flex-row items-center space-x-4">
              <Lightbulb className="h-5 w-5 text-primary" />
              <CardTitle>Skills</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {path.skillIds.map((skillId) => {
                  // Find skill name from skills data
                  const skill = skills?.find((s: {id: number, name: string}) => s.id === skillId);
                  return (
                    <Badge key={skillId} variant="secondary">
                      {skill?.name || `Skill ID: ${skillId}`}
                    </Badge>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Progress card removed as requested */}

        <div className="grid grid-cols-1 gap-6">
          <div className="w-full">
            {path.components?.sequence && path.components.sequence.length > 0 ? (
              <Card className="shadow-md hover:shadow-lg transition-shadow">
                <CardHeader className="bg-gradient-to-r from-primary/5 to-primary/10 border-b">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        <BookOpen className="h-5 w-5 text-primary" /> 
                        Learning Journey Components
                      </CardTitle>
                      <CardDescription>Complete each component to progress through your personalized learning path</CardDescription>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <span>{path.components.sequence.filter(c => c.requiredForCompletion).length} Required</span>
                      <span>•</span>
                      <span>{path.components.sequence.length} Total</span>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-6">
                  <ScrollArea className="h-[700px]">
                    <div className="space-y-6">
                      {path.components.sequence.map((component, index) => {
                        const details = getComponentDetails(component);
                        const title = details?.title || details?.name || `${component.type.replace('_', ' ')} (ID: ${component.componentId})`;
                        
                        // Determine link path based on component type
                        let linkPath = "";
                        switch (component.type) {
                          case 'course':
                            linkPath = `/courses/${component.componentId}`;
                            break;
                          case 'webinar':
                            linkPath = `/webinars/${component.componentId}`;
                            break;
                          case 'assessment':
                            linkPath = `/assessments/${component.componentId}`;
                            break;
                          case 'coaching_cohort':
                            linkPath = `/coaching-cohorts/${component.componentId}`;
                            break;
                          case 'practice_scenario':
                          case 'practice':
                            linkPath = `/avatar/practice/avatar-select?scenarioId=${component.componentId}`;
                            break;
                          case 'coaching_session':
                            // Navigate to coach profile instead of session directly
                            const coachingSession = details as any;
                            const coachId = coachingSession?.coachId || component.componentId;
                            linkPath = `/coaching/profile/${coachId}`;
                            break;
                          default:
                            linkPath = "";
                        }
                        
                        const status = getComponentStatus(component.type, component.componentId);
                        const statusText = 
                          status === 'completed' ? 'Completed' : 
                          status === 'in_progress' ? 'In Progress' : 'Not Started';
                      
                        return (
                          <div 
                            key={`${component.type}-${component.componentId}-${index}`}
                            className={`relative group rounded-xl border-2 transition-all duration-300 hover:shadow-lg ${
                              status === 'completed' 
                                ? 'bg-gradient-to-r from-green-50 to-emerald-50 border-green-200 hover:from-green-100 hover:to-emerald-100' 
                                : status === 'in_progress' 
                                ? 'bg-gradient-to-r from-yellow-50 to-amber-50 border-yellow-200 hover:from-yellow-100 hover:to-amber-100' 
                                : 'bg-gradient-to-r from-gray-50 to-slate-50 border-gray-200 hover:from-gray-100 hover:to-slate-100 hover:border-gray-300'
                            }`}
                          >
                            {/* Progress indicator line */}
                            <div className={`absolute left-6 top-16 w-0.5 h-full ${
                              index === path.components.sequence.length - 1 ? 'hidden' : ''
                            } ${
                              status === 'completed' ? 'bg-green-300' : 'bg-gray-200'
                            }`}></div>

                            <div className="flex items-start p-6">
                              {/* Step number and status */}
                              <div className="flex flex-col items-center mr-6 z-10">
                                <div className={`w-12 h-12 rounded-full border-2 flex items-center justify-center font-bold text-sm mb-2 ${
                                  status === 'completed' 
                                    ? 'bg-green-500 border-green-500 text-white' 
                                    : status === 'in_progress'
                                    ? 'bg-yellow-500 border-yellow-500 text-white'
                                    : 'bg-white border-gray-300 text-gray-700'
                                }`}>
                                  {status === 'completed' ? (
                                    <CheckCircle2 className="h-6 w-6" />
                                  ) : (
                                    index + 1
                                  )}
                                </div>
                              </div>

                              {/* Component icon */}
                              <div className="flex-shrink-0 mr-6">
                                <div className="w-16 h-16 bg-white rounded-xl shadow-sm border-2 border-gray-100 flex items-center justify-center group-hover:shadow-md transition-shadow">
                                  <div className="scale-150">
                                    {getComponentIcon(component.type)}
                                  </div>
                                </div>
                              </div>

                              {/* Content */}
                              <div className="flex-grow min-w-0">
                                <div className="flex items-start justify-between mb-3">
                                  <div className="flex-grow">
                                    <h3 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-primary transition-colors">
                                      {title}
                                    </h3>
                                    
                                    {/* Meta information */}
                                    <div className="flex items-center gap-4 mb-3">
                                      <Badge variant="outline" className={`capitalize font-medium ${
                                        component.type === 'course' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                                        component.type === 'webinar' ? 'bg-purple-50 text-purple-700 border-purple-200' :
                                        component.type === 'assessment' ? 'bg-orange-50 text-orange-700 border-orange-200' :
                                        component.type === 'practice' ? 'bg-green-50 text-green-700 border-green-200' :
                                        component.type === 'coaching_session' ? 'bg-pink-50 text-pink-700 border-pink-200' :
                                        'bg-gray-50 text-gray-700 border-gray-200'
                                      }`}>
                                        {component.type.replace('_', ' ')}
                                      </Badge>
                                      
                                      <div className="flex items-center gap-1 text-sm text-gray-600 bg-white px-3 py-1 rounded-full border">
                                        <Clock className="h-4 w-4" />
                                        {component.estimatedDuration || 60} min
                                      </div>
                                      
                                      {component.requiredForCompletion && (
                                        <Badge className="bg-red-100 text-red-800 border-red-200">
                                          <AlertCircle className="h-3 w-3 mr-1" />
                                          Required
                                        </Badge>
                                      )}

                                      {status === 'completed' && (
                                        <Badge className="bg-green-100 text-green-800 border-green-200">
                                          <CheckCircle2 className="h-3 w-3 mr-1" />
                                          Completed
                                        </Badge>
                                      )}
                                    </div>
                                    
                                    {/* Description */}
                                    {details?.description && (
                                      <p className="text-gray-700 leading-relaxed mb-4 text-base">
                                        {details.description}
                                      </p>
                                    )}
                                    
                                    {/* AI reasoning if available */}
                                    {component.reasoning && (
                                      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg p-4 mb-4">
                                        <div className="flex items-start gap-3">
                                          <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                                            <Brain className="h-4 w-4 text-blue-600" />
                                          </div>
                                          <div>
                                            <p className="font-medium text-blue-900 mb-1 text-sm">AI Recommendation</p>
                                            <p className="text-blue-800 text-sm leading-relaxed">{component.reasoning}</p>
                                          </div>
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                </div>
                                
                                {/* Action buttons */}
                                <div className="flex items-center gap-3 pt-2">
                                  <Button
                                    size="default"
                                    disabled={status === 'completed'}
                                    className={status === 'completed' ? 'bg-green-500 text-white' : ''}
                                    onClick={() => linkPath && navigate(linkPath)}
                                  >
                                    {status === 'completed' ? (
                                      <>
                                        <CheckCircle2 className="h-4 w-4 mr-2" />
                                        Completed
                                      </>
                                    ) : (
                                      <>
                                        <ExternalLink className="h-4 w-4 mr-2" />
                                        {status === 'in_progress' ? 'Continue' : 'Start'}
                                      </>
                                    )}
                                  </Button>
                                  
                                  {user?.id && status !== 'completed' && (
                                    <div className="flex items-center gap-2">
                                      <Button
                                        variant="outline"
                                        size="default"
                                        onClick={(e) => handleUpdateProgress(e, component.type, component.componentId, 'in_progress')}
                                        disabled={status === 'in_progress'}
                                        className={status === 'in_progress' ? 'bg-yellow-100 border-yellow-300' : ''}
                                      >
                                        <Circle className="h-4 w-4 mr-2" />
                                        {status === 'in_progress' ? 'In Progress' : 'Mark as Started'}
                                      </Button>
                                      <Button
                                        variant="outline"
                                        size="default"
                                        onClick={(e) => handleUpdateProgress(e, component.type, component.componentId, 'completed')}
                                        className="border-green-300 text-green-700 hover:bg-green-50"
                                      >
                                        <CheckSquare className="h-4 w-4 mr-2" />
                                        Mark Complete
                                      </Button>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </ScrollArea>
                </CardContent>
              </Card>
            ) : (
              <Card className="shadow-md">
                <CardHeader className="bg-gradient-to-r from-primary/5 to-primary/10 border-b">
                  <CardTitle className="flex items-center gap-2">
                    <BookOpen className="h-5 w-5 text-primary" />
                    Learning Journey Components
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-center py-12 text-muted-foreground">
                    <div className="mx-auto w-20 h-20 bg-gradient-to-br from-primary/10 to-primary/20 rounded-full flex items-center justify-center mb-6">
                      <BookOpen className="h-10 w-10 text-primary" />
                    </div>
                    <h3 className="text-lg font-semibold mb-2 text-gray-900">No Components Yet</h3>
                    <p className="text-muted-foreground max-w-md mx-auto">This learning path doesn't have any components assigned yet. Components will appear here once they're added to the learning journey.</p>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {user?.isAdmin && path.assignments && (
            <Card>
              <CardHeader>
                <CardTitle>Assignments</CardTitle>
                <CardDescription>Employees and cohorts assigned to this path</CardDescription>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[500px] pr-4">
                  {path.assignments.employeeAssignments?.length > 0 && (
                    <>
                      <h3 className="font-semibold mb-4">Individual Assignments</h3>
                      <div className="space-y-4">
                        {path.assignments.employeeAssignments.map((assignment: any) => (
                          <div key={assignment.id} className="p-4 border rounded-lg">
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="font-medium">{assignment.employee.name}</p>
                                <p className="text-sm text-muted-foreground">{assignment.employee.email}</p>
                              </div>
                              <Progress value={assignment.progress || 0} className="w-20" />
                            </div>
                            <div className="mt-2 text-sm">
                              <p>Assigned: {new Date(assignment.assignedAt).toLocaleDateString()}</p>
                              {assignment.completedAt && (
                                <p>Completed: {new Date(assignment.completedAt).toLocaleDateString()}</p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  )}

                  {path.assignments.cohortAssignments?.length > 0 && (
                    <>
                      <Separator className="my-6" />
                      <h3 className="font-semibold mb-4">Cohort Assignments</h3>
                      <div className="space-y-4">
                        {path.assignments.cohortAssignments.map((assignment: any) => (
                          <div key={assignment.id} className="p-4 border rounded-lg">
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="font-medium">{assignment.cohort.name}</p>
                                <p className="text-sm text-muted-foreground">{assignment.cohort.description}</p>
                              </div>
                            </div>
                            <div className="mt-2 text-sm">
                              <p>Assigned: {new Date(assignment.assignedAt).toLocaleDateString()}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  )}

                  {(!path.assignments.employeeAssignments?.length && !path.assignments.cohortAssignments?.length) && (
                    <div className="text-center py-8 text-muted-foreground">
                      No assignments found for this learning path
                    </div>
                  )}
                </ScrollArea>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </ModernDashboardLayout>
  );
}