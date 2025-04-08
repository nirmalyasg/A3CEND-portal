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
  const [activeTab, setActiveTab] = useState("overview");
  
  // Debugging initial render
  console.log("LearnerWelcomeDashboard rendering");
  
  // Fetch user profile
  const { data: profileResponse } = useQuery<{ success: boolean; data: UserProfile }>({
    queryKey: ["/api/profiles", user?.id],
    enabled: !!user?.id,
  });
  
  // Extract profile from response
  const profile = profileResponse?.success ? profileResponse.data : null;
  
  // Fetch learning paths - use the dashboard endpoint path
  const { data: learningPathsResponse, isLoading: learningPathsLoading, isError: learningPathsError } = useQuery<{ success: boolean; data: LearningPath[] }>({
    queryKey: ["/api/learning-paths/assigned", user?.id],
    enabled: !!user?.id,
  });
  
  // Extract learning paths from response
  const learningPaths = learningPathsResponse?.success ? learningPathsResponse.data : [];
  console.log("Learning paths loaded:", learningPaths);
  
  // Fetch courses
  const { data: coursesResponse, isLoading: coursesLoading, isError: coursesError } = useQuery<{ success: boolean; data: Course[] }>({
    queryKey: ["/api/courses/enrolled", user?.id],
    enabled: !!user?.id,
  });
  
  // Extract courses from response
  const courses = coursesResponse?.success ? coursesResponse.data : [];
  
  // Fetch assessments
  const { data: assessmentsResponse, isLoading: assessmentsLoading, isError: assessmentsError } = useQuery<{ success: boolean; data: Assessment[] }>({
    queryKey: ["/api/assessments/user", user?.id],
    enabled: !!user?.id,
  });
  
  // Extract assessments from response
  const assessments = assessmentsResponse?.success ? assessmentsResponse.data : [];
  
  // Fetch coaching sessions
  const { data: coachingSessionsResponse, isLoading: coachingSessionsLoading, isError: coachingSessionsError } = useQuery<{ success: boolean; data: CoachingSession[] }>({
    queryKey: ["/api/coaching-sessions", user?.id],
    enabled: !!user?.id,
  });
  
  // Extract coaching sessions from response
  const coachingSessions = coachingSessionsResponse?.success ? coachingSessionsResponse.data : [];
  console.log("Coaching sessions loaded:", coachingSessions);
  
  // Fetch webinars
  const { data: webinarsResponse, isLoading: webinarsLoading, isError: webinarsError } = useQuery<{ success: boolean; data: Webinar[] }>({
    queryKey: ["/api/webinars/enrolled", user?.id],
    enabled: !!user?.id,
  });
  
  // Extract webinars from response
  const webinars = webinarsResponse?.success ? webinarsResponse.data : [];
  
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {/* Welcome Card */}
        <Card className="col-span-2 overflow-hidden border-none bg-gradient-to-r from-primary/20 to-primary/5">
          <CardHeader className="pb-2">
            <CardTitle className="text-2xl">Welcome back, {profile?.displayName || user?.username}</CardTitle>
            <CardDescription className="text-base text-primary/80">
              Your learning journey towards professional development continues
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-2">
              <QuickAccessItem 
                icon={User} 
                label="My Profile"
                description="View and update your profile"
                onClick={() => navigate("/user-profile")}
              />
              <QuickAccessItem 
                icon={Target} 
                label="Development Plan"
                description="Set your professional goals"
                onClick={() => navigate("/development-plan")}
              />
              <QuickAccessItem 
                icon={ClipboardCheck} 
                label="Assessments"
                description="Discover your strengths"
                onClick={() => navigate("/assessments")}
              />
              <QuickAccessItem 
                icon={Users} 
                label="Coaching"
                description="Connect with coaches"
                onClick={() => navigate("/coaching")}
              />
            </div>
          </CardContent>
        </Card>
      </div>
      
      {/* Main Dashboard Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid grid-cols-3 w-full lg:w-auto">
          <TabsTrigger value="overview">Getting Started</TabsTrigger>
          <TabsTrigger value="progress">My Progress</TabsTrigger>
          <TabsTrigger value="recommended">Recommended</TabsTrigger>
        </TabsList>
        
        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          <LearnerOnboardingGuide />
        </TabsContent>
        
        {/* Progress Tab */}
        <TabsContent value="progress" className="space-y-6">
          {/* Progress Summary Section */}
          <Card className="col-span-full mb-2">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg flex items-center">
                <Award className="mr-2 h-5 w-5 text-primary" />
                My Development Progress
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
                    {/* Assessment Card */}
                    <div className="text-center p-4 bg-primary/5 rounded-lg">
                      <div className="text-3xl font-bold mb-1">
                        {assessmentsLoading ? 
                          <span className="text-lg opacity-50">Loading...</span> : 
                          assessmentsError ? 
                            <span className="text-lg opacity-50">-</span> : 
                            assessments?.length || 0
                        }
                      </div>
                      <div className="text-sm text-muted-foreground">Assessments</div>
                    </div>
                    
                    {/* Learning Paths Card */}
                    <div className="text-center p-4 bg-primary/5 rounded-lg">
                      <div className="text-3xl font-bold mb-1">
                        {learningPathsLoading ? 
                          <span className="text-lg opacity-50">Loading...</span> : 
                          learningPathsError ? 
                            <span className="text-lg opacity-50">-</span> : 
                            learningPaths?.length || 0
                        }
                      </div>
                      <div className="text-sm text-muted-foreground">Learning Paths</div>
                    </div>
                    
                    {/* Courses Card */}
                    <div className="text-center p-4 bg-primary/5 rounded-lg">
                      <div className="text-3xl font-bold mb-1">
                        {coursesLoading ? 
                          <span className="text-lg opacity-50">Loading...</span> : 
                          coursesError ? 
                            <span className="text-lg opacity-50">-</span> : 
                            courses?.length || 0
                        }
                      </div>
                      <div className="text-sm text-muted-foreground">Courses</div>
                    </div>
                    
                    {/* Upcoming Sessions Card */}
                    <div className="text-center p-4 bg-primary/5 rounded-lg">
                      <div className="text-3xl font-bold mb-1">
                        {coachingSessionsLoading ? 
                          <span className="text-lg opacity-50">Loading...</span> : 
                          coachingSessionsError ? 
                            <span className="text-lg opacity-50">-</span> : 
                            (coachingSessions?.filter(s => new Date(s.startTime) > new Date())?.length || 0)
                        }
                      </div>
                      <div className="text-sm text-muted-foreground">Upcoming Sessions</div>
                    </div>
                  </div>
                  
                  {/* Overall Progress Bar - show only if we have data for assessments OR learning paths */}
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
            {/* Assessment Progress */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-lg flex items-center">
                  <GraduationCap className="mr-2 h-5 w-5 text-primary" />
                  Assessment Progress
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
                      <ClipboardCheck className="h-10 w-10 mx-auto mb-2 opacity-50" />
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
                <Button variant="outline" className="w-full" onClick={() => navigate("/assessments")}>
                  View All Assessments
                </Button>
              </CardFooter>
            </Card>
            
            {/* Learning Path Progress */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-lg flex items-center">
                  <BookMarked className="mr-2 h-5 w-5 text-primary" />
                  Learning Paths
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
                      <Compass className="h-10 w-10 mx-auto mb-2 opacity-50" />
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
                <Button variant="outline" className="w-full" onClick={() => navigate("/learning-paths")}>
                  View All Learning Paths
                </Button>
              </CardFooter>
            </Card>
            
            {/* Upcoming Events */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-lg flex items-center">
                  <Calendar className="mr-2 h-5 w-5 text-primary" />
                  Upcoming Events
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
                      {/* Coaching Sessions */}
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
                              <Button variant="ghost" size="sm" onClick={() => navigate(`/coaching/sessions/${session.id}`)}>
                                View
                              </Button>
                            </div>
                          ))
                      ) : (
                        <>
                          {/* Webinars as alternative */}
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
                                  <Button variant="ghost" size="sm" onClick={() => navigate(`/webinars/${webinar.id}`)}>
                                    View
                                  </Button>
                                </div>
                              ))
                          ) : (
                            <div className="text-center py-4 text-muted-foreground">
                              <Calendar className="h-10 w-10 mx-auto mb-2 opacity-50" />
                              <p>No upcoming events</p>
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
                          )}
                        </>
                      )}
                    </>
                  )}
                </div>
              </CardContent>
              <CardFooter className="flex justify-between">
                <Button variant="outline" onClick={() => navigate("/coaching/sessions")}>
                  Coaching Sessions
                </Button>
                <Button variant="outline" onClick={() => navigate("/webinars")}>
                  Webinars
                </Button>
              </CardFooter>
            </Card>
          </div>
        </TabsContent>
        
        {/* Recommended Tab */}
        <TabsContent value="recommended" className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2">
            {/* Recommended Learning Paths */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <BookMarked className="mr-2 h-5 w-5 text-primary" />
                  Recommended Paths
                </CardTitle>
                <CardDescription>
                  Learning paths aligned with your skills and goals
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {learningPathsLoading ? (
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
                  ) : learningPathsError ? (
                    // Error state
                    <div className="text-center py-8 text-muted-foreground">
                      <AlertCircle className="h-12 w-12 mx-auto mb-3 opacity-40 text-destructive" />
                      <p className="mb-2">Could not load learning paths</p>
                      <Button onClick={() => navigate("/learning-paths")}>
                        Browse Learning Paths
                      </Button>
                    </div>
                  ) : learningPaths && learningPaths.length > 0 ? (
                    // Data available
                    learningPaths.slice(0, 3).map((path, index) => (
                      <Card key={index} className="cursor-pointer hover:bg-secondary/5" onClick={() => navigate(`/learning-paths/${path.id}`)}>
                        <CardHeader className="p-4">
                          <CardTitle className="text-base">{path.title}</CardTitle>
                          <CardDescription className="line-clamp-2">
                            {path.description || "A structured learning journey to help develop your skills."}
                          </CardDescription>
                        </CardHeader>
                        <CardFooter className="p-4 pt-0 flex justify-between">
                          <div className="flex items-center text-sm text-muted-foreground">
                            <BookOpen className="mr-1 h-4 w-4" />
                            <span>{path.componentCount || '5'} resources</span>
                          </div>
                          <Button variant="ghost" size="sm">
                            View Path <ChevronRight className="ml-1 h-4 w-4" />
                          </Button>
                        </CardFooter>
                      </Card>
                    ))
                  ) : (
                    // No data available
                    <div className="text-center py-8 text-muted-foreground">
                      <Compass className="h-12 w-12 mx-auto mb-3 opacity-40" />
                      <p className="mb-2">Complete your assessment to get personalized recommendations</p>
                      <Button onClick={() => navigate("/assessments")}>
                        Go to Assessments
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
              {learningPaths && learningPaths.length > 0 && (
                <CardFooter>
                  <Button variant="outline" className="w-full" onClick={() => navigate("/learning-paths")}>
                    View All Learning Paths
                  </Button>
                </CardFooter>
              )}
            </Card>
            
            {/* Recommended Content */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <BookOpen className="mr-2 h-5 w-5 text-primary" />
                  Recommended Content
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
                          <Button variant="ghost" size="sm">
                            View Course <ChevronRight className="ml-1 h-4 w-4" />
                          </Button>
                        </CardFooter>
                      </Card>
                    ))
                  ) : (
                    // No data available
                    <div className="text-center py-8 text-muted-foreground">
                      <BookOpen className="h-12 w-12 mx-auto mb-3 opacity-40" />
                      <p className="mb-2">Create a development plan to get course recommendations</p>
                      <Button onClick={() => navigate("/development-plan")}>
                        Set Development Goals
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
              {courses && courses.length > 0 && (
                <CardFooter>
                  <Button variant="outline" className="w-full" onClick={() => navigate("/courses")}>
                    Browse All Content
                  </Button>
                </CardFooter>
              )}
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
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
  description: string;
  onClick: () => void;
}) {
  return (
    <div 
      className="flex flex-col items-center text-center gap-1 p-3 rounded-lg bg-white/50 cursor-pointer hover:bg-white/80 transition-colors"
      onClick={onClick}
    >
      <div className="bg-primary/10 p-2 rounded-full">
        <Icon className="h-5 w-5 text-primary" />
      </div>
      <h3 className="font-medium text-sm">{label}</h3>
      <p className="text-xs text-muted-foreground">{description}</p>
    </div>
  );
}