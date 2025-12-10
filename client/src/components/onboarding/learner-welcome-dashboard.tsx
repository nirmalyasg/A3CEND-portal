import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import { useQuery } from "@tanstack/react-query";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  BookOpen,
  Users,
  Calendar,
  Target,
  ChevronRight,
  BookMarked,
  Video,
  ClipboardCheck,
  User,
  Compass,
  Lightbulb,
  Clock,
  CheckCircle2,
  PlayCircle,
  Sparkles,
  BarChart3,
  GraduationCap,
  BrainCircuit,
} from "lucide-react";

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
  dueDate?: string;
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
  coachName?: string;
  [key: string]: any;
}

interface Webinar {
  id: number;
  title: string;
  description?: string;
  date: string;
  [key: string]: any;
}

interface Course {
  id: number;
  title: string;
  description?: string;
  moduleCount?: number;
  [key: string]: any;
}

function NavigationCard({ 
  icon: Icon, 
  title, 
  description, 
  onClick, 
  badge 
}: { 
  icon: any; 
  title: string; 
  description: string; 
  onClick: () => void;
  badge?: string | number;
}) {
  return (
    <button
      onClick={onClick}
      className="group relative flex flex-col items-start p-5 rounded-xl border bg-card hover:bg-accent/50 hover:border-primary/30 transition-all duration-200 text-left h-full"
      data-testid={`nav-card-${title.toLowerCase().replace(/\s+/g, '-')}`}
    >
      {badge !== undefined && badge !== 0 && (
        <Badge className="absolute top-3 right-3 bg-primary text-primary-foreground">
          {badge}
        </Badge>
      )}
      <div className="p-2.5 rounded-lg bg-primary/10 text-primary mb-3 group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
        <Icon className="h-5 w-5" />
      </div>
      <h3 className="font-semibold text-base mb-1 group-hover:text-primary transition-colors">{title}</h3>
      <p className="text-sm text-muted-foreground">{description}</p>
    </button>
  );
}

function TaskItem({ 
  icon: Icon, 
  title, 
  subtitle, 
  status, 
  onClick,
  iconBgClass = "bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400"
}: { 
  icon: any; 
  title: string; 
  subtitle: string; 
  status?: string;
  onClick: () => void;
  iconBgClass?: string;
}) {
  return (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-3 p-3 rounded-lg border hover:bg-accent hover:border-primary/30 transition-all text-left group"
      data-testid={`task-${title.toLowerCase().replace(/\s+/g, '-')}`}
    >
      <div className={`p-2 rounded-lg ${iconBgClass}`}>
        <Icon className="h-4 w-4" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="font-medium text-sm group-hover:text-primary transition-colors truncate">
          {title}
        </div>
        <div className="text-xs text-muted-foreground truncate">{subtitle}</div>
      </div>
      {status && (
        <Badge variant="outline" className="text-xs shrink-0">
          {status}
        </Badge>
      )}
      <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors shrink-0" />
    </button>
  );
}

function ActivityItem({ 
  icon: Icon, 
  title, 
  time, 
  iconBgClass = "bg-green-100 dark:bg-green-950 text-green-600 dark:text-green-400"
}: { 
  icon: any; 
  title: string; 
  time: string;
  iconBgClass?: string;
}) {
  return (
    <div className="flex items-center gap-3 py-3 border-b last:border-b-0">
      <div className={`p-2 rounded-full ${iconBgClass}`}>
        <Icon className="h-3.5 w-3.5" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate">{title}</p>
        <p className="text-xs text-muted-foreground">{time}</p>
      </div>
    </div>
  );
}

function RecommendationCard({ 
  icon: Icon, 
  title, 
  description, 
  actionLabel,
  onClick 
}: { 
  icon: any; 
  title: string; 
  description: string; 
  actionLabel: string;
  onClick: () => void;
}) {
  return (
    <div className="flex items-start gap-3 p-4 rounded-lg border bg-gradient-to-br from-primary/5 to-transparent">
      <div className="p-2 rounded-lg bg-primary/10 text-primary shrink-0">
        <Icon className="h-4 w-4" />
      </div>
      <div className="flex-1 min-w-0">
        <h4 className="font-medium text-sm mb-1">{title}</h4>
        <p className="text-xs text-muted-foreground mb-2">{description}</p>
        <Button 
          variant="link" 
          size="sm" 
          className="h-auto p-0 text-xs"
          onClick={onClick}
        >
          {actionLabel} <ChevronRight className="h-3 w-3 ml-1" />
        </Button>
      </div>
    </div>
  );
}

export function LearnerWelcomeDashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const isFeatureEnabled = (featureKey: string) => {
    if (user?.isAdmin) return true;
    if (!user?.features) return false;
    return !!user.features[featureKey];
  };
  
  const { data: profileResponse } = useQuery<{ success: boolean; data: UserProfile }>({
    queryKey: ["/api/profiles", user?.id],
    enabled: !!user?.id,
  });
  
  const profile = profileResponse?.success ? profileResponse.data : null;
  
  const { data: learningPathsResponse, isLoading: learningPathsLoading } = useQuery<{ success: boolean; data: LearningPath[] }>({
    queryKey: ["/api/learning-paths-assigned"],
    enabled: !!user?.id && isFeatureEnabled('LEARNING'),
  });
  
  const learningPaths = learningPathsResponse?.success ? learningPathsResponse.data : [];
  
  const { data: coursesResponse, isLoading: coursesLoading } = useQuery<{ success: boolean; data: Course[] }>({
    queryKey: ["/api/courses/enrolled"],
    enabled: !!user?.id && isFeatureEnabled('LEARNING'),
  });
  
  const courses = coursesResponse?.success ? coursesResponse.data : [];
  
  const { data: assessmentsResponse, isLoading: assessmentsLoading } = useQuery<{ success: boolean; data: Assessment[] }>({
    queryKey: ["/api/assessments/user"],
    enabled: !!user?.id && isFeatureEnabled('ASSESSMENT'),
  });
  
  const assessments = assessmentsResponse?.success ? assessmentsResponse.data : [];
  
  const { data: coachingSessionsResponse, isLoading: coachingSessionsLoading } = useQuery<{ success: boolean; data: CoachingSession[] }>({
    queryKey: ["/api/coaching-sessions/user"],
    enabled: !!user?.id && isFeatureEnabled('COACHING'),
  });
  
  const coachingSessions = coachingSessionsResponse?.success ? coachingSessionsResponse.data : [];
  
  const { data: webinarsResponse, isLoading: webinarsLoading } = useQuery<{ success: boolean; data: Webinar[] }>({
    queryKey: ["/api/webinars/enrolled"],
    enabled: !!user?.id && isFeatureEnabled('LEARNING'),
  });
  
  const webinars = webinarsResponse?.success ? webinarsResponse.data : [];

  interface DevelopmentGoal {
    id: number;
    title: string;
    skillId?: number | null;
    competencyId?: number | null;
    status?: string;
    [key: string]: any;
  }

  interface DevelopmentPlan {
    id: number;
    title: string;
    status?: string;
    focusAreas?: string[];
    goals?: DevelopmentGoal[];
    [key: string]: any;
  }

  interface AIScenario {
    id: number;
    name: string;
    description?: string;
    skillId?: number | null;
    skillName?: string;
    skills?: { id: number; name: string }[];
    difficulty?: string;
    [key: string]: any;
  }

  const { data: developmentPlansResponse } = useQuery<DevelopmentPlan[]>({
    queryKey: ["/api/development-plans"],
    enabled: !!user?.id && isFeatureEnabled('AI_PRACTICE'),
  });
  
  const developmentPlans = Array.isArray(developmentPlansResponse) ? developmentPlansResponse : [];
  const activePlan = developmentPlans.find(p => p.status === "in_progress") || developmentPlans[0];
  const planGoals: DevelopmentGoal[] = activePlan?.goals || [];

  const { data: scenariosResponse } = useQuery<{ success: boolean; scenarios: AIScenario[] }>({
    queryKey: ["/api/avatar/get-scenarios"],
    enabled: !!user?.id && isFeatureEnabled('AI_PRACTICE'),
  });
  
  const aiScenarios: AIScenario[] = scenariosResponse?.success ? scenariosResponse.scenarios : [];

  const getRecommendedScenario = (): { scenario: AIScenario; matchReason: string } | null => {
    if (aiScenarios.length === 0) return null;

    const goalSkillIds = planGoals
      .filter(g => g.skillId)
      .map(g => g.skillId as number);
    
    const completedAssessments = assessments.filter(a => a.status === "completed");
    
    if (goalSkillIds.length > 0) {
      for (const scenario of aiScenarios) {
        if (scenario.skillId && goalSkillIds.includes(scenario.skillId)) {
          const matchingGoal = planGoals.find(g => g.skillId === scenario.skillId);
          return { 
            scenario, 
            matchReason: matchingGoal?.title || scenario.skillName || "your development goals"
          };
        }
        if (scenario.skills && scenario.skills.length > 0) {
          const matchedSkill = scenario.skills.find(s => goalSkillIds.includes(s.id));
          if (matchedSkill) {
            return { 
              scenario, 
              matchReason: matchedSkill.name || "your development goals"
            };
          }
        }
      }
    }

    if (completedAssessments.length > 0) {
      return { 
        scenario: aiScenarios[0], 
        matchReason: "your assessment insights"
      };
    }

    return { 
      scenario: aiScenarios[0], 
      matchReason: ""
    };
  };

  const pendingAssessments = assessments.filter(a => a.status === "not_started" || a.status === "in_progress");
  const upcomingSessions = coachingSessions
    .filter(s => new Date(s.startTime) > new Date())
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
  const inProgressPaths = learningPaths.filter(p => p.progress && p.progress > 0 && p.progress < 100);
  const completedPaths = learningPaths.filter(p => p.progress === 100);
  
  const isLoading = learningPathsLoading || coursesLoading || assessmentsLoading || coachingSessionsLoading || webinarsLoading;

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 17) return "Good afternoon";
    return "Good evening";
  };

  const getRecommendations = () => {
    const recs = [];
    
    if (!profile?.jobTitle || !profile?.bio) {
      recs.push({
        icon: User,
        title: "Complete Your Profile",
        description: "Add your job title and bio to get personalized recommendations",
        actionLabel: "Update profile",
        onClick: () => navigate("/user-profile"),
      });
    }
    
    if (isFeatureEnabled('ASSESSMENT') && pendingAssessments.length > 0) {
      recs.push({
        icon: ClipboardCheck,
        title: "Take Your Assessment",
        description: "Complete assessments to understand your strengths and areas for growth",
        actionLabel: "View assessments",
        onClick: () => navigate("/assessments"),
      });
    }
    
    if (isFeatureEnabled('LEARNING') && learningPaths.length === 0) {
      recs.push({
        icon: Compass,
        title: "Explore Learning Paths",
        description: "Discover structured learning journeys tailored to your goals",
        actionLabel: "Browse paths",
        onClick: () => navigate("/learning-paths"),
      });
    }
    
    if (isFeatureEnabled('COACHING') && upcomingSessions.length === 0 && coachingSessions.length === 0) {
      recs.push({
        icon: Users,
        title: "Book a Coaching Session",
        description: "Connect with a coach to accelerate your development",
        actionLabel: "Find a coach",
        onClick: () => navigate("/coaching"),
      });
    }

    if (isFeatureEnabled('LEARNING') && inProgressPaths.length > 0) {
      recs.push({
        icon: PlayCircle,
        title: "Continue Your Learning",
        description: `Pick up where you left off on "${inProgressPaths[0].title}"`,
        actionLabel: "Resume learning",
        onClick: () => navigate(`/learning-paths/${inProgressPaths[0].id}`),
      });
    }

    if (isFeatureEnabled('AI_PRACTICE') && aiScenarios.length > 0) {
      const recommendation = getRecommendedScenario();
      
      if (recommendation && recommendation.matchReason) {
        recs.push({
          icon: BrainCircuit,
          title: `Practice: ${recommendation.scenario.name}`,
          description: `Recommended based on ${recommendation.matchReason}`,
          actionLabel: "Start practice",
          onClick: () => navigate(`/avatar/practice?scenarioId=${recommendation.scenario.id}`),
        });
      } else if (recommendation) {
        recs.push({
          icon: BrainCircuit,
          title: `Try: ${recommendation.scenario.name}`,
          description: recommendation.scenario.description || "Practice real-world conversations with AI",
          actionLabel: "Start practice",
          onClick: () => navigate(`/avatar/practice?scenarioId=${recommendation.scenario.id}`),
        });
      } else {
        recs.push({
          icon: BrainCircuit,
          title: "Explore AI Practice Lab",
          description: "Practice real-world conversations with AI-powered scenarios",
          actionLabel: "Try now",
          onClick: () => navigate("/avatar/practice"),
        });
      }
    }
    
    return recs.slice(0, 3);
  };

  const getRecentActivities = () => {
    const activities = [];
    
    if (isFeatureEnabled('LEARNING') && completedPaths.length > 0) {
      activities.push({
        icon: CheckCircle2,
        title: `Completed "${completedPaths[0].title}"`,
        time: "Recently",
        iconBgClass: "bg-green-100 dark:bg-green-950 text-green-600 dark:text-green-400",
      });
    }
    
    if (isFeatureEnabled('ASSESSMENT')) {
      const completedAssessments = assessments.filter(a => a.status === "completed");
      if (completedAssessments.length > 0) {
        activities.push({
          icon: ClipboardCheck,
          title: `Completed assessment: ${completedAssessments[0].title}`,
          time: "Recently",
          iconBgClass: "bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400",
        });
      }
    }
    
    if (isFeatureEnabled('COACHING')) {
      const pastSessions = coachingSessions.filter(s => new Date(s.startTime) < new Date());
      if (pastSessions.length > 0) {
        activities.push({
          icon: Users,
          title: `Attended coaching session`,
          time: new Date(pastSessions[0].startTime).toLocaleDateString(),
          iconBgClass: "bg-purple-100 dark:bg-purple-950 text-purple-600 dark:text-purple-400",
        });
      }
    }
    
    if (isFeatureEnabled('LEARNING') && inProgressPaths.length > 0) {
      activities.push({
        icon: BookOpen,
        title: `Started "${inProgressPaths[0].title}"`,
        time: "In progress",
        iconBgClass: "bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-400",
      });
    }
    
    return activities.slice(0, 4);
  };

  const recommendations = getRecommendations();
  const recentActivities = getRecentActivities();

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Welcome Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {getGreeting()}, {user?.displayName || user?.username || "there"}!
          </h1>
          <p className="text-muted-foreground mt-1">
            Welcome to your personal learning dashboard
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => navigate("/user-profile")}
            data-testid="btn-view-profile"
          >
            <User className="h-4 w-4 mr-2" />
            View Profile
          </Button>
        </div>
      </div>

      {/* Quick Navigation Grid */}
      <div>
        <h2 className="text-lg font-semibold mb-4">Quick Navigation</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {isFeatureEnabled('ASSESSMENT') && (
            <NavigationCard
              icon={ClipboardCheck}
              title="Assessments"
              description="Skills & evaluations"
              onClick={() => navigate("/assessments")}
              badge={pendingAssessments.length > 0 ? pendingAssessments.length : undefined}
            />
          )}
          {isFeatureEnabled('COACHING') && (
            <NavigationCard
              icon={Users}
              title="Coaching"
              description="Sessions & coaches"
              onClick={() => navigate("/coaching")}
              badge={upcomingSessions.length > 0 ? upcomingSessions.length : undefined}
            />
          )}
          <NavigationCard
            icon={Target}
            title="Development Plan"
            description="Goals & objectives"
            onClick={() => navigate("/development-plan")}
          />
          {isFeatureEnabled('LEARNING') && (
            <NavigationCard
              icon={GraduationCap}
              title="Courses"
              description="E-learning content"
              onClick={() => navigate("/courses")}
              badge={courses.length > 0 ? courses.length : undefined}
            />
          )}
          {isFeatureEnabled('AI_PRACTICE') && (
            <NavigationCard
              icon={BrainCircuit}
              title="AI Practice Lab"
              description="Practice scenarios"
              onClick={() => navigate("/avatar/practice")}
            />
          )}
        </div>
      </div>

      {/* Two Column Layout: Tasks & Activities */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Upcoming Tasks & Pending Items */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Clock className="h-5 w-5 text-primary" />
              Upcoming & Pending
            </CardTitle>
            <CardDescription>Tasks that need your attention</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map(i => (
                  <div key={i} className="flex items-center gap-3 p-3 rounded-lg border animate-pulse">
                    <div className="w-10 h-10 rounded-lg bg-muted" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 bg-muted rounded w-3/4" />
                      <div className="h-3 bg-muted rounded w-1/2" />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-2">
                {isFeatureEnabled('ASSESSMENT') && pendingAssessments.slice(0, 2).map(assessment => (
                  <TaskItem
                    key={`assessment-${assessment.id}`}
                    icon={ClipboardCheck}
                    title={assessment.title}
                    subtitle={assessment.dueDate ? `Due: ${new Date(assessment.dueDate).toLocaleDateString()}` : "No due date"}
                    status={assessment.status === "in_progress" ? "In Progress" : "Pending"}
                    onClick={() => navigate("/assessments")}
                    iconBgClass="bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-400"
                  />
                ))}
                
                {isFeatureEnabled('COACHING') && upcomingSessions.slice(0, 2).map(session => (
                  <TaskItem
                    key={`session-${session.id}`}
                    icon={Users}
                    title={session.title || "Coaching Session"}
                    subtitle={`${new Date(session.startTime).toLocaleDateString()} at ${new Date(session.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`}
                    onClick={() => navigate("/coaching/sessions")}
                    iconBgClass="bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400"
                  />
                ))}
                
                {isFeatureEnabled('LEARNING') && inProgressPaths.slice(0, 2).map(path => (
                  <TaskItem
                    key={`path-${path.id}`}
                    icon={BookOpen}
                    title={path.title}
                    subtitle={`${path.progress}% complete`}
                    status="Continue"
                    onClick={() => navigate(`/learning-paths/${path.id}`)}
                    iconBgClass="bg-green-100 dark:bg-green-950 text-green-600 dark:text-green-400"
                  />
                ))}
                
                {((!isFeatureEnabled('ASSESSMENT') || pendingAssessments.length === 0) && 
                  (!isFeatureEnabled('COACHING') || upcomingSessions.length === 0) && 
                  (!isFeatureEnabled('LEARNING') || inProgressPaths.length === 0)) && (
                  <div className="text-center py-8 text-muted-foreground">
                    <CheckCircle2 className="h-10 w-10 mx-auto mb-3 opacity-50" />
                    <p className="text-sm font-medium">All caught up!</p>
                    <p className="text-xs mt-1">No pending tasks at the moment</p>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Activities */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Sparkles className="h-5 w-5 text-primary" />
              Recent Activity
            </CardTitle>
            <CardDescription>Your latest accomplishments</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map(i => (
                  <div key={i} className="flex items-center gap-3 py-3 border-b animate-pulse">
                    <div className="w-8 h-8 rounded-full bg-muted" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 bg-muted rounded w-3/4" />
                      <div className="h-3 bg-muted rounded w-1/3" />
                    </div>
                  </div>
                ))}
              </div>
            ) : recentActivities.length > 0 ? (
              <div>
                {recentActivities.map((activity, index) => (
                  <ActivityItem
                    key={index}
                    icon={activity.icon}
                    title={activity.title}
                    time={activity.time}
                    iconBgClass={activity.iconBgClass}
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <BookOpen className="h-10 w-10 mx-auto mb-3 opacity-50" />
                <p className="text-sm font-medium">No recent activity</p>
                <p className="text-xs mt-1">Start learning to see your progress here</p>
                {isFeatureEnabled('LEARNING') && (
                  <Button 
                    variant="link" 
                    size="sm" 
                    className="mt-3"
                    onClick={() => navigate("/learning-paths")}
                  >
                    Explore Learning Paths
                  </Button>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recommendations Section */}
      {recommendations.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Lightbulb className="h-5 w-5 text-primary" />
              Recommended for You
            </CardTitle>
            <CardDescription>Personalized suggestions to help you grow</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {recommendations.map((rec, index) => (
                <RecommendationCard
                  key={index}
                  icon={rec.icon}
                  title={rec.title}
                  description={rec.description}
                  actionLabel={rec.actionLabel}
                  onClick={rec.onClick}
                />
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
