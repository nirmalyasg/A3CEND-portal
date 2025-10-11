import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import { useQuery } from "@tanstack/react-query";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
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
import { LearnerOnboardingGuide } from "./learner-onboarding-guide";
import { PersonalizedLearningJourneyDashboard } from "@/components/dashboard/personalized-learning-journey-dashboard";
import {
  AlertCircle,
  BookOpen,
  Users,
  Calendar,
  GraduationCap,
  Target,
  ChevronRight,
  BookMarked,
  Video,
  FileText,
  PlusCircle,
  Award,
  ArrowRight,
  ClipboardCheck,
  User,
  Compass
} from "lucide-react";
import { BadgeCheck } from "lucide-react";

// Define interfaces for the data we'll be using
interface UserProfile {
  id?: number;
  userId?: number;
  displayName?: string;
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

interface Course {
  id: number;
  title: string;
  description?: string;
  moduleCount?: number;
  [key: string]: any;
}

interface LearningPath {
  id: number;
  title: string;
  description?: string;
  progress?: number;
  componentCount?: number;
  [key: string]: any;
}

interface CoachingSession {
  id: number;
  title?: string;
  startTime: string;
  endTime: string;
  [key: string]: any;
}

interface Webinar {
  id: number;
  title: string;
  description?: string;
  date: string;
  [key: string]: any;
}

// Helper function to calculate overall progress
function calculateOverallProgress(assessments: Assessment[] = [], learningPaths: LearningPath[] = []): number {
  if (assessments.length === 0 && learningPaths.length === 0) {
    return 0;
  }
  
  // Calculate assessment progress
  const assessmentProgress = assessments.reduce((sum, assessment) => {
    if (assessment.status === "completed") return sum + 100;
    if (assessment.status === "in_progress") return sum + 50;
    return sum;
  }, 0);
  
  // Calculate learning path progress
  const learningPathProgress = learningPaths.reduce((sum, path) => {
    return sum + (path.progress || 0);
  }, 0);
  
  // Calculate total possible progress
  const totalAssessmentPossible = assessments.length * 100;
  const totalLearningPathPossible = learningPaths.length * 100;
  
  // Calculate overall percentage
  const totalProgress = assessmentProgress + learningPathProgress;
  const totalPossible = totalAssessmentPossible + totalLearningPathPossible;
  
  return totalPossible > 0 ? Math.round((totalProgress / totalPossible) * 100) : 0;
}

export function LearnerWelcomeDashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [showAllActivities, setShowAllActivities] = useState(false);
  
  // Fetch user profile
  const { data: profileResponse } = useQuery<{ success: boolean; data: UserProfile }>({
    queryKey: ["/api/profiles", user?.id],
    enabled: !!user?.id,
  });
  
  const profile = profileResponse?.success ? profileResponse.data : null;
  
  // Fetch learning paths
  const { data: learningPathsResponse, isLoading: learningPathsLoading } = useQuery<{ success: boolean; data: LearningPath[] }>({
    queryKey: ["/api/learning-paths-assigned"],
    enabled: !!user?.id,
  });
  
  const learningPaths = learningPathsResponse?.success ? learningPathsResponse.data : [];
  
  // Fetch courses
  const { data: coursesResponse, isLoading: coursesLoading } = useQuery<{ success: boolean; data: Course[] }>({
    queryKey: ["/api/courses/enrolled"],
    enabled: !!user?.id,
  });
  
  const courses = coursesResponse?.success ? coursesResponse.data : [];
  
  // Fetch assessments
  const { data: assessmentsResponse, isLoading: assessmentsLoading } = useQuery<{ success: boolean; data: Assessment[] }>({
    queryKey: ["/api/assessments/user"],
    enabled: !!user?.id,
  });
  
  const assessments = assessmentsResponse?.success ? assessmentsResponse.data : [];
  
  // Fetch coaching sessions
  const { data: coachingSessionsResponse, isLoading: coachingSessionsLoading } = useQuery<{ success: boolean; data: CoachingSession[] }>({
    queryKey: ["/api/coaching-sessions/user"],
    enabled: !!user?.id,
  });
  
  const coachingSessions = coachingSessionsResponse?.success ? coachingSessionsResponse.data : [];
  
  // Fetch webinars
  const { data: webinarsResponse, isLoading: webinarsLoading } = useQuery<{ success: boolean; data: Webinar[] }>({
    queryKey: ["/api/webinars/enrolled"],
    enabled: !!user?.id,
  });
  
  const webinars = webinarsResponse?.success ? webinarsResponse.data : [];

  // Calculate next actions based on user's current state
  const getNextActions = () => {
    const actions = [];
    
    // Check for pending assessments
    const pendingAssessments = assessments.filter(a => a.status === "not_started" || a.status === "in_progress");
    if (pendingAssessments.length > 0) {
      actions.push({
        title: "Complete Your Assessment",
        description: `${pendingAssessments.length} assessment${pendingAssessments.length > 1 ? 's' : ''} waiting`,
        icon: ClipboardCheck,
        action: () => navigate("/assessments"),
        priority: "high"
      });
    }

    // Check for upcoming coaching sessions
    const upcomingSessions = coachingSessions.filter(s => new Date(s.startTime) > new Date());
    if (upcomingSessions.length > 0) {
      const nextSession = upcomingSessions.sort((a, b) => 
        new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
      )[0];
      actions.push({
        title: "Upcoming Coaching Session",
        description: `Next session on ${new Date(nextSession.startTime).toLocaleDateString()}`,
        icon: Users,
        action: () => navigate("/coaching/sessions"),
        priority: "medium"
      });
    }

    // Check for learning paths in progress
    const inProgressPaths = learningPaths.filter(p => p.progress && p.progress > 0 && p.progress < 100);
    if (inProgressPaths.length > 0) {
      actions.push({
        title: "Continue Learning Path",
        description: `Resume "${inProgressPaths[0].title}"`,
        icon: BookMarked,
        action: () => navigate(`/learning-paths/${inProgressPaths[0].id}`),
        priority: "medium"
      });
    }

    // If no specific actions, suggest exploration
    if (actions.length === 0) {
      if (learningPaths.length === 0) {
        actions.push({
          title: "Explore Learning Paths",
          description: "Start your learning journey",
          icon: Compass,
          action: () => navigate("/learning-paths"),
          priority: "low"
        });
      }
      if (!profile?.jobTitle || !profile?.bio) {
        actions.push({
          title: "Complete Your Profile",
          description: "Help us personalize your experience",
          icon: User,
          action: () => navigate("/user-profile"),
          priority: "high"
        });
      }
    }

    return actions;
  };

  const nextActions = getNextActions();
  const isLoading = learningPathsLoading || coursesLoading || assessmentsLoading || coachingSessionsLoading;

  return (
    <div className="space-y-6">
      {/* Personalized Learning Journey Dashboard */}
      <PersonalizedLearningJourneyDashboard />
      
      {/* Welcome Header with Key Stats */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-2xl">Welcome back, {user?.displayName || user?.username}!</CardTitle>
              <CardDescription className="mt-1">Here's your learning overview</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard
              icon={BookMarked}
              label="Learning Paths"
              value={learningPaths.length}
              isLoading={learningPathsLoading}
              onClick={() => navigate("/learning-paths")}
            />
            <StatCard
              icon={BookOpen}
              label="Courses"
              value={courses.length}
              isLoading={coursesLoading}
              onClick={() => navigate("/courses")}
            />
            <StatCard
              icon={ClipboardCheck}
              label="Assessments"
              value={assessments.length}
              isLoading={assessmentsLoading}
              onClick={() => navigate("/assessments")}
            />
            <StatCard
              icon={Users}
              label="Sessions"
              value={coachingSessions.filter(s => new Date(s.startTime) > new Date()).length}
              isLoading={coachingSessionsLoading}
              onClick={() => navigate("/coaching/sessions")}
            />
          </div>
        </CardContent>
      </Card>

      {/* Next Actions Section - Prominently displayed */}
      {isLoading ? (
        <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2">
              <Target className="h-5 w-5 text-primary" />
              What's Next?
            </CardTitle>
            <CardDescription>Loading your recommended next steps...</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {[1, 2].map(i => (
                <div key={i} className="w-full flex items-center gap-4 p-4 rounded-lg border animate-pulse">
                  <div className="p-2 rounded-lg bg-muted w-12 h-12" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-muted rounded w-3/4" />
                    <div className="h-3 bg-muted rounded w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      ) : nextActions.length > 0 ? (
        <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2">
              <Target className="h-5 w-5 text-primary" />
              What's Next?
            </CardTitle>
            <CardDescription>Your recommended next steps</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {nextActions.slice(0, 3).map((action, index) => (
                <button
                  key={index}
                  onClick={action.action}
                  className="w-full flex items-center gap-4 p-4 rounded-lg border bg-background hover:bg-accent hover:border-primary/30 transition-all group"
                  data-testid={`action-${action.title.toLowerCase().replace(/\s+/g, '-')}`}
                >
                  <div className={`p-2 rounded-lg ${
                    action.priority === "high" ? "bg-red-100 dark:bg-red-950 text-red-600 dark:text-red-400" :
                    action.priority === "medium" ? "bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400" :
                    "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400"
                  }`}>
                    <action.icon className="h-5 w-5" />
                  </div>
                  <div className="flex-1 text-left">
                    <div className="font-medium group-hover:text-primary transition-colors">{action.title}</div>
                    <div className="text-sm text-muted-foreground">{action.description}</div>
                  </div>
                  <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
                </button>
              ))}
            </div>
          </CardContent>
        </Card>
      ) : null}

      {/* Quick Access - Simplified */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">Quick Access</CardTitle>
          <CardDescription>Navigate to key features</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <QuickAccessItem 
              icon={User} 
              label="My Profile"
              onClick={() => navigate("/user-profile")}
            />
            <QuickAccessItem 
              icon={Target} 
              label="Goals"
              onClick={() => navigate("/development-plan")}
            />
            <QuickAccessItem 
              icon={Award} 
              label="Skills"
              onClick={() => navigate("/skills")}
            />
            <QuickAccessItem 
              icon={Calendar} 
              label="Calendar"
              onClick={() => navigate("/coaching/sessions")}
            />
          </div>
        </CardContent>
      </Card>

      {/* Learning Progress & Activity */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* In Progress Section */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2">
              <BookOpen className="h-5 w-5" />
              In Progress
            </CardTitle>
            <CardDescription>Continue where you left off</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {learningPathsLoading ? (
                <div className="space-y-3">
                  {[1, 2].map(i => (
                    <div key={i} className="p-3 rounded-lg border animate-pulse">
                      <div className="h-4 bg-muted rounded w-3/4 mb-2" />
                      <div className="h-3 bg-muted rounded w-1/2" />
                    </div>
                  ))}
                </div>
              ) : (
                <>
                  {learningPaths
                    .filter(p => p.progress && p.progress > 0 && p.progress < 100)
                    .slice(0, 3)
                    .map(path => (
                      <button
                        key={path.id}
                        onClick={() => navigate(`/learning-paths/${path.id}`)}
                        className="w-full p-3 rounded-lg border hover:bg-accent hover:border-primary/30 transition-all text-left group"
                        data-testid={`in-progress-path-${path.id}`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-medium text-sm group-hover:text-primary transition-colors">
                            {path.title}
                          </span>
                          <span className="text-xs text-muted-foreground">{path.progress}%</span>
                        </div>
                        <Progress value={path.progress || 0} className="h-1.5" />
                      </button>
                    ))}
                  {learningPaths.filter(p => p.progress && p.progress > 0 && p.progress < 100).length === 0 && (
                    <div className="text-center py-6 text-muted-foreground">
                      <BookOpen className="h-10 w-10 mx-auto mb-2 opacity-50" />
                      <p className="text-sm">No learning paths in progress</p>
                      <Button 
                        variant="link" 
                        className="mt-2"
                        onClick={() => navigate("/learning-paths")}
                      >
                        Explore learning paths
                      </Button>
                    </div>
                  )}
                </>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Upcoming Activities */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Upcoming Activities
            </CardTitle>
            <CardDescription>Your scheduled events</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {coachingSessionsLoading || webinarsLoading ? (
                <div className="space-y-3">
                  {[1, 2].map(i => (
                    <div key={i} className="p-3 rounded-lg border animate-pulse">
                      <div className="h-4 bg-muted rounded w-3/4 mb-2" />
                      <div className="h-3 bg-muted rounded w-1/2" />
                    </div>
                  ))}
                </div>
              ) : (
                <>
                  {(() => {
                    const upcomingSessions = coachingSessions
                      .filter(s => new Date(s.startTime) > new Date())
                      .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())
                      .slice(0, 2);
                    
                    const upcomingWebinars = webinars
                      .filter(w => new Date(w.date) > new Date())
                      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
                      .slice(0, 1);

                    const allUpcoming = [...upcomingSessions, ...upcomingWebinars]
                      .sort((a, b) => {
                        const dateA = new Date('startTime' in a ? a.startTime : a.date);
                        const dateB = new Date('startTime' in b ? b.startTime : b.date);
                        return dateA.getTime() - dateB.getTime();
                      })
                      .slice(0, 3);

                    if (allUpcoming.length === 0) {
                      return (
                        <div className="text-center py-6 text-muted-foreground">
                          <Calendar className="h-10 w-10 mx-auto mb-2 opacity-50" />
                          <p className="text-sm">No upcoming activities</p>
                          <div className="flex justify-center gap-2 mt-2">
                            <Button 
                              variant="link" 
                              size="sm"
                              onClick={() => navigate("/coaching")}
                            >
                              Book a session
                            </Button>
                            <Button 
                              variant="link" 
                              size="sm"
                              onClick={() => navigate("/webinars")}
                            >
                              Join webinars
                            </Button>
                          </div>
                        </div>
                      );
                    }

                    return allUpcoming.map((item, index) => {
                      const isSession = 'startTime' in item;
                      const date = new Date(isSession ? item.startTime : item.date);
                      
                      return (
                        <button
                          key={index}
                          onClick={() => navigate(isSession ? `/coaching/sessions/${item.id}` : `/webinars/${item.id}`)}
                          className="w-full flex items-center gap-3 p-3 rounded-lg border hover:bg-accent hover:border-primary/30 transition-all text-left group"
                          data-testid={`upcoming-${isSession ? 'session' : 'webinar'}-${item.id}`}
                        >
                          <div className={`p-2 rounded-lg ${isSession ? 'bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400' : 'bg-purple-100 dark:bg-purple-950 text-purple-600 dark:text-purple-400'}`}>
                            {isSession ? <Users className="h-4 w-4" /> : <Video className="h-4 w-4" />}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="font-medium text-sm group-hover:text-primary transition-colors truncate">
                              {isSession ? (item.title || "Coaching Session") : item.title}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {date.toLocaleDateString()} at {date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </div>
                          </div>
                        </button>
                      );
                    });
                  })()}
                </>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
      
      {/* Main Dashboard Tabs */}
      {/* <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid grid-cols-3 w-full lg:w-auto bg-[#04aac4]/10">
          <TabsTrigger 
            value="overview" 
            className="data-[state=active]:bg-[#04aac4] data-[state=active]:text-white"
          >
            Getting Started
          </TabsTrigger>
          <TabsTrigger 
            value="progress"
            className="data-[state=active]:bg-[#04aac4] data-[state=active]:text-white"
          >
            My Progress
          </TabsTrigger>
          <TabsTrigger 
            value="recommended"
            className="data-[state=active]:bg-[#04aac4] data-[state=active]:text-white"
          >
            Recommended
          </TabsTrigger>
        </TabsList>
        
         <TabsContent value="overview" className="space-y-6">
          <div className="text-center py-8">
            <p className="text-lg text-muted-foreground">Welcome to your learning dashboard!</p>
            <p className="text-sm text-muted-foreground mt-2">Use the tabs above to explore your progress and recommended content.</p>
          </div>
        </TabsContent>
        
         <TabsContent value="progress" className="space-y-6">
           <Card className="col-span-full mb-2">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg flex items-center">
                <Award className="mr-2 h-5 w-5 text-[#fa6793]" />
                <span className="text-[#028096]">My Development Progress</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {(coursesLoading && !courses) ? (
                <div className="space-y-4">
                  <div className="h-4 bg-muted rounded w-full animate-pulse"></div>
                  <div className="h-12 bg-muted rounded w-full animate-pulse"></div>
                </div>
              ) : !(courses && courses.length >= 0) && !(assessments && assessments.length >= 0) && 
                  !(learningPaths && learningPaths.length >= 0) && !(coachingSessions && coachingSessions.length >= 0) ? (
                <div className="text-center py-2 text-muted-foreground">
                  <p>Could not load progress data</p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                     <div className="text-center p-4 bg-[#04aac4]/10 rounded-lg">
                      <div className="text-3xl font-bold mb-1 text-[#028096]">
                        {assessmentsLoading ? 
                          <span className="text-lg opacity-50">Loading...</span> : 
                          assessmentsError ? 
                            <span className="text-lg opacity-50">-</span> : 
                            assessments?.length || 0
                        }
                      </div>
                      <div className="text-sm text-[#028096]/80">Assessments</div>
                    </div>
                    
                     <div className="text-center p-4 bg-[#fa6793]/10 rounded-lg">
                      <div className="text-3xl font-bold mb-1 text-[#fa6793]">
                        {learningPathsLoading ? 
                          <span className="text-lg opacity-50">Loading...</span> : 
                          learningPathsError ? 
                            <span className="text-lg opacity-50">-</span> : 
                            learningPaths?.length || 0
                        }
                      </div>
                      <div className="text-sm text-[#fa6793]/80">Learning Paths</div>
                    </div>
                    
                     <div className="text-center p-4 bg-[#fa6793]/10 rounded-lg">
                      <div className="text-3xl font-bold mb-1 text-[#fa6793]">
                        {coursesLoading ? 
                          <span className="text-lg opacity-50">Loading...</span> : 
                          coursesError ? 
                            <span className="text-lg opacity-50">-</span> : 
                            courses?.length || 0
                        }
                      </div>
                      <div className="text-sm text-[#fa6793]/80">Courses</div>
                    </div>
                    
                     <div className="text-center p-4 bg-[#fa6793]/10 rounded-lg">
                      <div className="text-3xl font-bold mb-1 text-[#fa6793]">
                        {coachingSessionsLoading ? 
                          <span className="text-lg opacity-50">Loading...</span> : 
                          coachingSessionsError ? 
                            <span className="text-lg opacity-50">-</span> : 
                            (coachingSessions?.filter(s => new Date(s.startTime) > new Date())?.length || 0)
                        }
                      </div>
                      <div className="text-sm text-[#fa6793]/80">Upcoming Sessions</div>
                    </div>
                  </div>
                  
                   {(!assessmentsError || !learningPathsError) && (
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Overall Development Progress</span>
                        <span className="font-medium">
                          {calculateOverallProgress(
                            assessmentsError ? [] : assessments || [], 
                            learningPathsError ? [] : learningPaths || []
                          )}%
                        </span>
                      </div>
                      <Progress 
                        value={calculateOverallProgress(
                          assessmentsError ? [] : assessments || [], 
                          learningPathsError ? [] : learningPaths || []
                        )} 
                        className="h-2" 
                      />
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
          
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
             <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-lg flex items-center">
                  <GraduationCap className="mr-2 h-5 w-5 text-[#fa6793]" />
                  <span className="text-[#028096]">Assessment Progress</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {assessmentsLoading ? (
                    // Loading state
                    <div className="space-y-4">
                      {[1, 2, 3].map((i) => (
                        <div key={i} className="space-y-2">
                          <div className="flex justify-between">
                            <div className="h-4 bg-muted rounded w-24 animate-pulse"></div>
                            <div className="h-4 bg-muted rounded w-16 animate-pulse"></div>
                          </div>
                          <div className="h-2 bg-muted rounded w-full animate-pulse"></div>
                        </div>
                      ))}
                    </div>
                  ) : assessmentsError ? (
                    // Error state
                    <div className="text-center py-4 text-muted-foreground">
                      <AlertCircle className="h-10 w-10 mx-auto mb-2 opacity-50 text-destructive" />
                      <p>Could not load assessments</p>
                      <Button 
                        variant="link" 
                        className="mt-1"
                        onClick={() => navigate("/assessments")}
                      >
                        Try again
                      </Button>
                    </div>
                  ) : assessments && assessments.length > 0 ? (
                    // Data available
                    assessments.map((assessment, index) => (
                      <div key={index} className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">{assessment.title}</span>
                          <span className="font-medium capitalize">
                            {assessment.status || "Not Started"}
                          </span>
                        </div>
                        <Progress 
                          value={
                            assessment.status === "completed" 
                              ? 100 
                              : assessment.status === "in_progress" 
                                ? 50 
                                : 0
                          } 
                          className="h-2"
                        />
                      </div>
                    ))
                  ) : (
                    // No data available
                    <div className="text-center py-4 text-muted-foreground">
                      <ClipboardCheck className="h-10 w-10 mx-auto mb-2 opacity-70 text-[#fa6793]" />
                      <p>No assessments assigned yet</p>
                      <Button 
                        variant="link" 
                        className="mt-1"
                        onClick={() => navigate("/assessments")}
                      >
                        View available assessments
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
              <CardFooter>
                <Button 
                  variant="outline" 
                  className="w-full hover:bg-[#ff97a6]/10 hover:text-[#fa6793] hover:border-[#fa6793]" 
                  onClick={() => navigate("/assessments")}
                >
                  View All Assessments
                </Button>
              </CardFooter>
            </Card>
            
             <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-lg flex items-center">
                  <BookMarked className="mr-2 h-5 w-5 text-[#fa6793]" />
                  <span className="text-[#028096]">Learning Paths</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {learningPathsLoading ? (
                    // Loading state
                    <div className="space-y-4">
                      {[1, 2, 3].map((i) => (
                        <div key={i} className="space-y-2">
                          <div className="flex justify-between">
                            <div className="h-4 bg-muted rounded w-32 animate-pulse"></div>
                            <div className="h-4 bg-muted rounded w-20 animate-pulse"></div>
                          </div>
                          <div className="h-2 bg-muted rounded w-full animate-pulse"></div>
                        </div>
                      ))}
                    </div>
                  ) : learningPathsError ? (
                    // Error state
                    <div className="text-center py-4 text-muted-foreground">
                      <AlertCircle className="h-10 w-10 mx-auto mb-2 opacity-50 text-destructive" />
                      <p>Could not load learning paths</p>
                      <Button 
                        variant="link" 
                        className="mt-1"
                        onClick={() => navigate("/learning-paths")}
                      >
                        Try again
                      </Button>
                    </div>
                  ) : learningPaths && learningPaths.length > 0 ? (
                    // Data available
                    learningPaths.slice(0, 3).map((path, index) => (
                      <div key={index} className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">{path.title}</span>
                          <span className="font-medium">
                            {path.progress || 0}% Complete
                          </span>
                        </div>
                        <Progress value={path.progress || 0} className="h-2" />
                      </div>
                    ))
                  ) : (
                    // No data available
                    <div className="text-center py-4 text-muted-foreground">
                      <Compass className="h-10 w-10 mx-auto mb-2 opacity-70 text-[#fa6793]" />
                      <p>No learning paths assigned</p>
                      <Button 
                        variant="link" 
                        className="mt-1"
                        onClick={() => navigate("/learning-paths")}
                      >
                        Explore learning paths
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
              <CardFooter>
                <Button 
                  variant="outline" 
                  className="w-full hover:bg-[#ff97a6]/10 hover:text-[#fa6793] hover:border-[#fa6793]" 
                  onClick={() => navigate("/learning-paths")}
                >
                  View All Learning Paths
                </Button>
              </CardFooter>
            </Card>
            
             <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-lg flex items-center">
                  <Calendar className="mr-2 h-5 w-5 text-[#fa6793]" />
                  <span className="text-[#028096]">Upcoming Events</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {coachingSessionsLoading || webinarsLoading ? (
                    // Loading state
                    <div className="space-y-4">
                      {[1, 2].map((i) => (
                        <div key={i} className="flex justify-between items-center p-2 rounded-lg border">
                          <div className="w-full">
                            <div className="h-4 bg-muted rounded w-40 mb-2 animate-pulse"></div>
                            <div className="h-3 bg-muted rounded w-24 animate-pulse"></div>
                          </div>
                          <div className="h-8 bg-muted rounded w-16 animate-pulse"></div>
                        </div>
                      ))}
                    </div>
                  ) : coachingSessionsError && webinarsError ? (
                    // Error state
                    <div className="text-center py-4 text-muted-foreground">
                      <AlertCircle className="h-10 w-10 mx-auto mb-2 opacity-50 text-destructive" />
                      <p>Could not load upcoming events</p>
                      <div className="flex justify-center gap-2 mt-2">
                        <Button 
                          variant="link" 
                          size="sm"
                          onClick={() => navigate("/coaching")}
                        >
                          Find a coach
                        </Button>
                        <Button 
                          variant="link" 
                          size="sm"
                          onClick={() => navigate("/webinars")}
                        >
                          Browse webinars
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <>
                       {coachingSessions && coachingSessions.length > 0 && coachingSessions.filter(s => new Date(s.startTime) > new Date()).length > 0 ? (
                        coachingSessions
                          .filter(s => new Date(s.startTime) > new Date())
                          .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())
                          .slice(0, 2)
                          .map((session, index) => (
                            <div key={index} className="flex justify-between items-center p-2 rounded-lg border">
                              <div>
                                <p className="font-medium text-sm">{session.title || "Coaching Session"}</p>
                                <p className="text-xs text-muted-foreground">
                                  {new Date(session.startTime).toLocaleDateString()} at{" "}
                                  {new Date(session.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </p>
                              </div>
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                className="text-[#fa6793] hover:bg-[#ff97a6]/10"
                                onClick={() => navigate(`/coaching/sessions/${session.id}`)}
                              >
                                View
                              </Button>
                            </div>
                          ))
                      ) : (
                        <>
                           {webinars && webinars.length > 0 && webinars.filter(w => new Date(w.date) > new Date()).length > 0 ? (
                            webinars
                              .filter(w => new Date(w.date) > new Date())
                              .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
                              .slice(0, 2)
                              .map((webinar, index) => (
                                <div key={index} className="flex justify-between items-center p-2 rounded-lg border">
                                  <div>
                                    <p className="font-medium text-sm">{webinar.title}</p>
                                    <p className="text-xs text-muted-foreground">
                                      {new Date(webinar.date).toLocaleDateString()} at{" "}
                                      {new Date(webinar.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </p>
                                  </div>
                                  <Button 
                                    variant="ghost" 
                                    size="sm" 
                                    className="text-[#fa6793] hover:bg-[#ff97a6]/10"
                                    onClick={() => navigate(`/webinars/${webinar.id}`)}
                                  >
                                    View
                                  </Button>
                                </div>
                              ))
                          ) : (
                            <div className="text-center py-4 text-muted-foreground">
                              <Calendar className="h-10 w-10 mx-auto mb-2 opacity-70 text-[#fa6793]" />
                              <p>No upcoming events</p>
                              <div className="flex justify-center gap-2 mt-2">
                                <Button 
                                  variant="link" 
                                  size="sm"
                                  className="text-[#fa6793] hover:underline"
                                  onClick={() => navigate("/coaching")}
                                >
                                  Find a coach
                                </Button>
                                <Button 
                                  variant="link" 
                                  size="sm"
                                  className="text-[#fa6793] hover:underline"
                                  onClick={() => navigate("/webinars")}
                                >
                                  Browse webinars
                                </Button>
                              </div>
                            </div>
                          )}
                        </>
                      )}
                    </>
                  )}
                </div>
              </CardContent>
              <CardFooter className="flex justify-between">
                <Button 
                  variant="outline" 
                  className="hover:bg-[#ff97a6]/10 hover:text-[#fa6793] hover:border-[#fa6793]" 
                  onClick={() => navigate("/coaching/sessions")}
                >
                  Coaching Sessions
                </Button>
                <Button 
                  variant="outline" 
                  className="hover:bg-[#ff97a6]/10 hover:text-[#fa6793] hover:border-[#fa6793]" 
                  onClick={() => navigate("/webinars")}
                >
                  Webinars
                </Button>
              </CardFooter>
            </Card>
          </div>
        </TabsContent>
        
         <TabsContent value="recommended" className="space-y-6">
          <div className="grid gap-6 col-span-full w-full">
             <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <BookOpen className="mr-2 h-5 w-5 text-[#fa6793]" />
                  <span className="text-[#028096]">Recommended Content</span>
                </CardTitle>
                <CardDescription>
                  Courses and resources based on your development goals
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {coursesLoading ? (
                    // Loading state
                    <div className="space-y-4">
                      {[1, 2].map((i) => (
                        <Card key={i} className="hover:bg-secondary/5">
                          <CardHeader className="p-4">
                            <div className="h-5 bg-muted rounded w-40 mb-2 animate-pulse"></div>
                            <div className="h-4 bg-muted rounded w-full animate-pulse"></div>
                            <div className="h-4 bg-muted rounded w-3/4 mt-1 animate-pulse"></div>
                          </CardHeader>
                          <CardFooter className="p-4 pt-0 flex justify-between">
                            <div className="h-4 bg-muted rounded w-24 animate-pulse"></div>
                            <div className="h-8 bg-muted rounded w-24 animate-pulse"></div>
                          </CardFooter>
                        </Card>
                      ))}
                    </div>
                  ) : coursesError ? (
                    // Error state
                    <div className="text-center py-8 text-muted-foreground">
                      <AlertCircle className="h-12 w-12 mx-auto mb-3 opacity-40 text-destructive" />
                      <p className="mb-2">Could not load course recommendations</p>
                      <Button onClick={() => navigate("/courses")}>
                        Browse All Courses
                      </Button>
                    </div>
                  ) : courses && courses.length > 0 ? (
                    // Data available
                    courses.slice(0, 3).map((course, index) => (
                      <Card key={index} className="cursor-pointer hover:bg-secondary/5" onClick={() => navigate(`/courses/${course.id}`)}>
                        <CardHeader className="p-4">
                          <CardTitle className="text-base">{course.title}</CardTitle>
                          <CardDescription className="line-clamp-2">
                            {course.description || "A comprehensive course to help you develop new skills."}
                          </CardDescription>
                        </CardHeader>
                        <CardFooter className="p-4 pt-0 flex justify-between">
                          <div className="flex items-center text-sm text-muted-foreground">
                            <FileText className="mr-1 h-4 w-4" />
                            <span>{course.moduleCount || 'Multiple'} modules</span>
                          </div>
                          <Button variant="ghost" size="sm" className="text-[#fa6793] hover:bg-[#ff97a6]/10">
                            View Course <ChevronRight className="ml-1 h-4 w-4" />
                          </Button>
                        </CardFooter>
                      </Card>
                    ))
                  ) : (
                    // No data available
                    <div className="text-center py-8 text-muted-foreground">
                      <BookOpen className="h-12 w-12 mx-auto mb-3 opacity-70 text-[#fa6793]" />
                      <p className="mb-2">Create a development plan to get course recommendations</p>
                      <Button 
                        className="bg-[#fa6793] hover:bg-[#ff97a6] text-white border-none"
                        onClick={() => navigate("/development-plan")}
                      >
                        Set Development Goals
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
              {courses && courses.length > 0 && (
                <CardFooter>
                  <Button 
                    variant="outline" 
                    className="w-full hover:bg-[#ff97a6]/10 hover:text-[#fa6793] hover:border-[#fa6793]" 
                    onClick={() => navigate("/courses")}
                  >
                    Browse All Content
                  </Button>
                </CardFooter>
              )}
            </Card>
          </div>
        </TabsContent>
      </Tabs> */}
    </div>
  );
}

// Stat card component for dashboard metrics
function StatCard({ 
  icon: Icon, 
  label, 
  value,
  isLoading,
  onClick 
}: { 
  icon: React.ElementType; 
  label: string; 
  value: number;
  isLoading?: boolean;
  onClick: () => void;
}) {
  return (
    <button 
      className="flex flex-col items-start p-4 rounded-lg border bg-card hover:bg-accent hover:border-primary/30 transition-all group text-left"
      onClick={onClick}
      data-testid={`stat-${label.toLowerCase().replace(/\s+/g, '-')}`}
    >
      <div className="flex items-center justify-between w-full mb-2">
        <Icon className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
        {isLoading ? (
          <div className="h-8 w-12 bg-muted rounded animate-pulse" />
        ) : (
          <span className="text-2xl font-bold group-hover:text-primary transition-colors">{value}</span>
        )}
      </div>
      <span className="text-sm text-muted-foreground group-hover:text-foreground transition-colors">{label}</span>
    </button>
  );
}

// Quick access item component
function QuickAccessItem({ 
  icon: Icon, 
  label, 
  description,
  onClick 
}: { 
  icon: React.ElementType; 
  label: string; 
  description?: string;
  onClick: () => void;
}) {
  return (
    <button 
      className="flex flex-col items-center text-center gap-2 p-3 rounded-lg border bg-card hover:bg-accent hover:border-primary/30 transition-all group"
      onClick={onClick}
      data-testid={`quick-access-${label.toLowerCase().replace(/\s+/g, '-')}`}
    >
      <div className="p-2 rounded-lg bg-primary/10 group-hover:bg-primary/20 transition-colors">
        <Icon className="h-5 w-5 text-primary" />
      </div>
      <span className="font-medium text-sm group-hover:text-primary transition-colors">{label}</span>
      {description && <p className="text-xs text-muted-foreground">{description}</p>}
    </button>
  );
}