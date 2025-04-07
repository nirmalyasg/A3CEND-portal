import DashboardLayout from "@/components/layout/dashboard-layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useEffect } from "react";
import { 
  Course, 
  LearningPath, 
  HrmsProfile, 
  CoachCohort, 
  Assessment, 
  Webinar, 
  CoachingTopic,
  CourseEnrollment,
  WebinarEnrollment,
  CourseEnrollmentWithType,
  WebinarEnrollmentWithType
} from "@shared/schema";
import { Progress } from "@/components/ui/progress";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { apiRequest, queryClient } from "@/lib/queryClient";
import {
  BookOpen,
  GraduationCap,
  Award,
  Users,
  Briefcase,
  BookMarked,
  Library,
  Video,
  Timer,
  Calendar,
  CheckCircle,
  Clock,
  Target,
  User as UserIcon,
  ClipboardList,
  CheckSquare,
  AlertCircle,
  MessageSquare,
  ExternalLink
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { Skeleton } from "@/components/ui/skeleton";

const LoadingSkeleton = () => (
  <div className="space-y-4">
    <Skeleton className="h-32 w-full rounded-lg" />
    <div className="grid gap-4 md:grid-cols-4">
      <Skeleton className="h-32 w-full rounded-lg" />
      <Skeleton className="h-32 w-full rounded-lg" />
      <Skeleton className="h-32 w-full rounded-lg" />
      <Skeleton className="h-32 w-full rounded-lg" />
    </div>
  </div>
);

const StatsCard = ({ title, value, description, icon: Icon }: {
  title: string;
  value: string | number;
  description?: string;
  icon: any;
}) => (
  <Card className="hover:shadow-lg transition-shadow">
    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
      <CardTitle className="text-sm font-medium">{title}</CardTitle>
      <Icon className="h-4 w-4 text-muted-foreground" />
    </CardHeader>
    <CardContent>
      <div className="text-2xl font-bold">{value}</div>
      {description && (
        <p className="text-xs text-muted-foreground mt-1">{description}</p>
      )}
    </CardContent>
  </Card>
);

// Define SessionNote interface
interface SessionNote {
  id: number;
  sessionId: number;
  authorId: number;
  content: string;
  noteType?: 'note' | 'key_point' | 'action_item';
  timestamp: string;
  isPrivate: boolean;
  isAction?: boolean;
  actionDueDate?: string;
  actionCompleted?: boolean;
  author?: {
    id: number;
    displayName: string;
    profileImage?: string;
  };
  session?: {
    id: number;
    topic?: string;
    scheduledAt: string;
  };
}

export default function HomePage() {
  const { user } = useAuth();
  
  // Redirect coach users to the coach dashboard
  if (user?.userType === 'coach') {
    window.location.href = '/coach-dashboard';
    return null;
  }
  
  // Add a debugging effect to log API responses
  useEffect(() => {
    // Function to fetch and log API data directly
    const fetchAndLogData = async () => {
      try {
        console.log('Fetching enrollments and courses data for debugging...');
        const enrollmentsResponse = await fetch('/api/enrollments');
        const enrollmentsData = await enrollmentsResponse.json();
        console.log('Direct API call to /api/enrollments returned:', enrollmentsData);
        
        const coursesResponse = await fetch('/api/courses');
        const coursesData = await coursesResponse.json();
        console.log('Direct API call to /api/courses returned:', coursesData);
        
        if (user?.id) {
          const componentsResponse = await fetch(`/api/learning-paths/components/${user.id}`);
          const componentsData = await componentsResponse.json();
          console.log('Direct API call to learning-paths/components returned:', componentsData);
        }
      } catch (error) {
        console.error('Error in debug API calls:', error);
      }
    };
    
    if (user && !user.isAdmin) {
      fetchAndLogData();
    }
  }, [user]);

  // Regular user queries
  const { data: enrollments, isLoading: loadingEnrollments } = useQuery<
    (CourseEnrollmentWithType | WebinarEnrollmentWithType)[]
  >({
    queryKey: ["/api/enrollments"],
    enabled: !user?.isAdmin,
  });

  // Query for learning path components
  const { data: userComponents, isLoading: loadingComponents } = useQuery<{
    courses: Course[];
    assessments: Assessment[];
    webinars: Webinar[];
    coachingTopics: CoachingTopic[];
  }>({
    queryKey: [`/api/learning-paths/components/${user?.id}`],
    enabled: !user?.isAdmin && !!user?.id,
  });
  
  // For debugging - get all courses to make sure we have them available
  const { data: allCourses, isLoading: loadingAllCourses } = useQuery<{
    success: boolean;
    data: Course[];
  }>({
    queryKey: ["/api/courses"],
    enabled: !user?.isAdmin && !!user?.id,
  });
  
  // Fetch session notes and action items
  const { data: allNotesData, isLoading: loadingNotes } = useQuery<{
    success: boolean;
    data: SessionNote[];
  }>({
    queryKey: ["/api/coaching-sessions/all-notes"],
    enabled: !user?.isAdmin && !!user?.id,
  });
  
  // Fetch upcoming coaching sessions
  const { data: coachingSessionsData, isLoading: loadingCoachingSessions } = useQuery<{
    success: boolean;
    data: {
      id: number;
      coachId: number;
      employeeId: string;
      topic: string;
      scheduledAt: string;
      duration: number;
      status: string;
      notes: string;
      coach: {
        id: number;
        name: string;
        email: string;
        profileImage?: string;
      };
    }[];
  }>({
    queryKey: ["/api/coaching-sessions"],
    enabled: !user?.isAdmin && !!user?.id,
  });
  
  // Fetch user statistics
  const { data: userStatsResponse, isLoading: isLoadingStats } = useQuery<{ 
    success: boolean, 
    data: {
      assessments: {
        total: number,
        completed: number,
        status: string
      },
      plans: {
        total: number,
        draft: number,
        inProgress: number,
        completed: number,
        active: number
      },
      goals: {
        total: number,
        notStarted: number,
        inProgress: number,
        completed: number,
        averageProgress: number,
        status: string
      }
    }
  }>({
    queryKey: ['/api/user-stats'],
    enabled: !!user?.id,
  });
  
  // Fetch user's 360 assessment assignments
  const { data: assessmentAssignmentsData, isLoading: isLoadingAssessments } = useQuery<{ 
    success: boolean, 
    data: Array<{
      id: number;
      status: string;
      completedAt?: string;
      report?: {
        id: number;
      }
    }>
  }>({
    queryKey: ['/api/assessments-360/user/assignments'],
    enabled: !!user?.id,
  });
  
  // Mutation for toggling action item completion status
  const toggleActionCompleteMutation = useMutation({
    mutationFn: async ({ id, completed }: { id: number, completed: boolean }) => {
      return apiRequest(`/api/notes/${id}/complete`, {
        method: 'PATCH',
        body: JSON.stringify({ completed })
        // The content-type header is automatically added by apiRequest when body is JSON
      });
    },
    onSuccess: () => {
      // Invalidate the all-notes query to refetch the data
      queryClient.invalidateQueries({ queryKey: ["/api/coaching-sessions/all-notes"] });
    },
  });

  // Admin queries
  const { data: employees, isLoading: loadingEmployees } = useQuery<HrmsProfile[]>({
    queryKey: ["/api/employees"],
    enabled: user?.isAdmin,
  });

  const { data: cohorts, isLoading: loadingCohorts } = useQuery<CoachCohort[]>({
    queryKey: ["/api/coach-cohorts"],
    enabled: user?.isAdmin,
  });

  const { data: courses, isLoading: loadingCourses } = useQuery<{ success: boolean; data: Course[] }>({
    queryKey: ["/api/courses"],
    enabled: user?.isAdmin,
  });

  const { data: learningPaths, isLoading: loadingPaths } = useQuery<LearningPath[]>({
    queryKey: ["/api/learning-paths"],
    enabled: user?.isAdmin,
  });

  const isLoading = loadingEnrollments || loadingComponents || loadingEmployees ||
                    loadingCohorts || loadingCourses || loadingPaths || loadingNotes ||
                    isLoadingStats || isLoadingAssessments || loadingCoachingSessions;

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="p-6">
          <LoadingSkeleton />
        </div>
      </DashboardLayout>
    );
  }

  if (user?.isAdmin) {
    return (
      <DashboardLayout>
        <div className="p-6 space-y-6">
          {/* Header */}
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Admin Dashboard</h1>
            <p className="text-muted-foreground mt-2">
              Comprehensive overview of your learning management system
            </p>
          </div>

          {/* Stats Overview */}
          <div className="grid gap-4 md:grid-cols-4">
            <Link to="/admin/employees">
              <StatsCard
                title="Total Employees"
                value={employees?.length ?? 0}
                description="Active employees"
                icon={Users}
              />
            </Link>
            <Link to="/employee-cohorts">
              <StatsCard
                title="Active Cohorts"
                value={cohorts?.filter((c) => c.isActive).length ?? 0}
                description={`Total ${cohorts?.length ?? 0} cohorts`}
                icon={Briefcase}
              />
            </Link>
            <Link to="/learning-paths">
              <StatsCard
                title="Learning Paths"
                value={learningPaths?.length ?? 0}
                description="Active learning paths"
                icon={BookMarked}
              />
            </Link>
            <Link to="/courses">
              <StatsCard
                title="Available Courses"
                value={courses?.data?.length ?? 0}
                description="Total courses available"
                icon={Library}
              />
            </Link>
          </div>

          {/* Quick Access Cards */}
          <div className="grid gap-6 md:grid-cols-2">
            {/* Employee Management */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  Employee Management
                </CardTitle>
                <CardDescription>Quick access to employee administration</CardDescription>
              </CardHeader>
              <CardContent className="grid gap-4 md:grid-cols-2">
                <Button asChild variant="outline" className="h-24">
                  <Link to="/admin/employees" className="flex flex-col items-center justify-center gap-2">
                    <Users className="h-6 w-6" />
                    <span>Employee Directory</span>
                  </Link>
                </Button>
                <Button asChild variant="outline" className="h-24">
                  <Link to="/employee-cohorts" className="flex flex-col items-center justify-center gap-2">
                    <Briefcase className="h-6 w-6" />
                    <span>Manage Cohorts</span>
                  </Link>
                </Button>
              </CardContent>
            </Card>

            {/* Learning Management */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BookOpen className="h-5 w-5" />
                  Learning Management
                </CardTitle>
                <CardDescription>Manage courses and learning paths</CardDescription>
              </CardHeader>
              <CardContent className="grid gap-4 md:grid-cols-2">
                <Button asChild variant="outline" className="h-24">
                  <Link to="/courses" className="flex flex-col items-center justify-center gap-2">
                    <Library className="h-6 w-6" />
                    <span>Content Library</span>
                  </Link>
                </Button>
                <Button asChild variant="outline" className="h-24">
                  <Link to="/learning-paths" className="flex flex-col items-center justify-center gap-2">
                    <BookMarked className="h-6 w-6" />
                    <span>Learning Paths</span>
                  </Link>
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  // Regular user view
  return (
    <DashboardLayout>
      <div className="p-6 space-y-6">
        {/* Welcome Card */}
        <Card className="bg-gradient-to-br from-primary/20 via-primary/5 to-background border-0 shadow-md overflow-hidden relative">
          <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 rounded-full -mr-16 -mt-16 z-0"></div>
          <div className="absolute bottom-0 left-0 w-24 h-24 bg-primary/10 rounded-full -ml-12 -mb-12 z-0"></div>
          <CardContent className="p-8 relative z-10">
            <div className="grid gap-8 md:grid-cols-2">
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <div className="bg-white p-2 rounded-full shadow-sm">
                    <UserIcon className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold tracking-tight bg-gradient-to-r from-primary to-primary/70 bg-clip-text text-transparent">
                      {user?.displayName}
                    </h2>
                    <p className="text-muted-foreground text-sm">{user?.username}</p>
                  </div>
                </div>
                <div className="mt-6 space-y-3 ml-2">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="capitalize border-primary/20 bg-primary/5 text-primary">
                      {user?.isAdmin ? "Admin" : "Learner"}
                    </Badge>
                    <span className="text-sm text-muted-foreground">
                      Member since {new Date(user?.createdAt ?? "").toLocaleDateString()}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <CheckCircle className="h-4 w-4 text-primary/70" />
                    <span>
                      {enrollments?.filter((e) => e.type === 'course' && e.progress === 100).length || 0} courses completed
                    </span>
                  </div>
                </div>
              </div>

              {/* Learning Progress */}
              <div className="bg-white p-5 rounded-xl shadow-sm">
                <h3 className="font-semibold mb-4 flex items-center gap-2">
                  <Target className="h-5 w-5 text-primary" />
                  <span>Learning Progress</span>
                </h3>
                <div className="space-y-4">
                  {/* Assessment Completion */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">360° Assessment</span>
                      <span className="font-medium">
                        {(assessmentAssignmentsData?.data?.some(a => a.status === "completed") 
                          ? "Completed" 
                          : assessmentAssignmentsData?.data?.some(a => a.status === "in_progress") 
                            ? "In Progress" 
                            : "Not Started")}
                      </span>
                    </div>
                    <Progress 
                      value={
                        assessmentAssignmentsData?.data?.some(a => a.status === "completed")
                          ? 100 
                          : assessmentAssignmentsData?.data?.some(a => a.status === "in_progress")
                            ? 50 
                            : 0
                      } 
                      className="h-2 bg-primary/10"
                    />
                  </div>
                  
                  {/* Goals Progress */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Goals Progress</span>
                      <span className="font-medium">{userStatsResponse?.data?.goals.status || "In Progress"}</span>
                    </div>
                    <Progress 
                      value={userStatsResponse?.data?.goals.averageProgress || 0} 
                      className="h-2 bg-primary/10"
                    />
                  </div>
                  
                  {/* Development Plans */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Development Plans</span>
                      <span className="font-medium">
                        {userStatsResponse?.data?.plans.active ? `${userStatsResponse.data.plans.active} Active` : "None"}
                      </span>
                    </div>
                    <Progress 
                      value={userStatsResponse?.data?.plans.total ? 
                        Math.round((userStatsResponse.data.plans.inProgress / userStatsResponse.data.plans.total) * 100) : 0
                      } 
                      className="h-2 bg-primary/10"
                    />
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <div className="grid gap-4 md:grid-cols-3">
          <Button asChild variant="outline" className="h-20 card-hover bg-white">
            <Link to="/courses" className="flex items-center justify-center gap-3">
              <div className="bg-primary/10 p-2 rounded-full">
                <BookOpen className="h-5 w-5 text-primary" />
              </div>
              <span className="font-medium">Browse Courses</span>
            </Link>
          </Button>
          <Button asChild variant="outline" className="h-20 card-hover bg-white">
            <Link to="/learning-paths" className="flex items-center justify-center gap-3">
              <div className="bg-primary/10 p-2 rounded-full">
                <GraduationCap className="h-5 w-5 text-primary" />
              </div>
              <span className="font-medium">Learning Paths</span>
            </Link>
          </Button>
          <Button asChild variant="outline" className="h-20 card-hover bg-white">
            <Link to="/user-profile" className="flex items-center justify-center gap-3">
              <div className="bg-primary/10 p-2 rounded-full">
                <UserIcon className="h-5 w-5 text-primary" />
              </div>
              <span className="font-medium">My Profile</span>
            </Link>
          </Button>
        </div>

        <div className="grid gap-6 md:grid-cols-1">
          {/* Combined Dashboard - Activities and Actions */}
          <Card className="border border-primary/10 shadow-sm">
            <CardHeader className="bg-gradient-to-r from-primary/5 to-transparent pb-4 border-b border-primary/5">
              <CardTitle className="flex items-center gap-2 text-lg">
                <div className="bg-white p-1.5 rounded-md shadow-sm">
                  <Calendar className="h-5 w-5 text-primary" />
                </div>
                <span>My Dashboard</span>
              </CardTitle>
              <CardDescription>Your upcoming activities and action items from coaching sessions</CardDescription>
            </CardHeader>
            <CardContent className="p-6">
              <div className="space-y-6">
                {/* Debug Info */}
                <div className="mb-4 p-2 border border-yellow-200 bg-yellow-50 rounded-md">
                  <p className="text-xs text-muted-foreground">
                    <strong>Debug Info:</strong><br/>
                    Found {allNotesData?.data?.length || 0} total notes,
                    {allNotesData?.data?.filter(note => 
                      note.noteType === 'action_item' || note.isAction
                    ).length || 0} action items
                  </p>
                </div>
              
                {/* Upcoming Coaching Sessions */}
                {coachingSessionsData?.data && coachingSessionsData.data
                  .filter(session => ['scheduled', 'confirmed'].includes(session.status.toLowerCase()))
                  .length > 0 && (
                  <div className="space-y-4">
                    <h4 className="font-medium flex items-center gap-2 text-base">
                      <div className="bg-primary/5 p-1 rounded-md">
                        <UserIcon className="h-4 w-4 text-primary" />
                      </div>
                      <span>Upcoming Coaching Sessions</span>
                    </h4>
                    <div className="grid gap-3">
                      {coachingSessionsData.data
                        .filter(session => ['scheduled', 'confirmed'].includes(session.status.toLowerCase()))
                        .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime())
                        .slice(0, 3) // Show only the 3 nearest upcoming sessions
                        .map((session) => (
                          <div key={session.id} className="flex justify-between items-center border border-primary/5 p-3 rounded-lg bg-white hover:shadow-sm">
                            <div>
                              <p className="font-medium">{session.topic || 'Coaching Session'}</p>
                              <p className="text-sm text-muted-foreground">
                                {new Date(session.scheduledAt).toLocaleDateString()} {new Date(session.scheduledAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})} 
                                {session.coach && <span> - {session.coach.name}</span>}
                              </p>
                            </div>
                            <Link to={`/coaching/sessions/${session.id}`}>
                              <Button variant="outline" size="sm" className="border-primary/20 hover:bg-primary/5 hover:text-primary">
                                Join
                              </Button>
                            </Link>
                          </div>
                        ))
                      }
                    </div>
                  </div>
                )}

                {/* Pending Action Items */}
                {allNotesData?.data && allNotesData.data
                  .filter(note => (note.noteType === 'action_item' || note.isAction) && !note.actionCompleted)
                  .length > 0 && (
                  <div className="space-y-4">
                    <h4 className="font-medium flex items-center gap-2 text-base">
                      <div className="bg-primary/5 p-1 rounded-md">
                        <ClipboardList className="h-4 w-4 text-primary" />
                      </div>
                      <span>Action Items</span>
                    </h4>
                    <div className="grid gap-3">
                      {allNotesData.data
                        .filter(note => (note.noteType === 'action_item' || note.isAction) && !note.actionCompleted)
                        .sort((a, b) => {
                          // Sort by due date (if available) then by timestamp
                          if (a.actionDueDate && b.actionDueDate) {
                            return new Date(a.actionDueDate).getTime() - new Date(b.actionDueDate).getTime();
                          } else if (a.actionDueDate) {
                            return -1; // a has due date, b doesn't
                          } else if (b.actionDueDate) {
                            return 1; // b has due date, a doesn't
                          } else {
                            return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
                          }
                        })
                        .slice(0, 3) // Show only the 3 most recent/urgent pending action items
                        .map(note => {
                          const dueDate = note.actionDueDate ? new Date(note.actionDueDate) : null;
                          const isPastDue = dueDate && dueDate < new Date();
                          const isToday = dueDate && dueDate.toDateString() === new Date().toDateString();
                          
                          return (
                            <div 
                              key={note.id} 
                              className={`flex justify-between items-center border p-3 rounded-lg bg-white hover:shadow-sm ${
                                isPastDue ? 'border-red-100' : isToday ? 'border-yellow-100' : 'border-primary/5'
                              }`}
                            >
                              <div className="flex items-start gap-3">
                                <Checkbox 
                                  id={`action-${note.id}`}
                                  checked={note.actionCompleted}
                                  onCheckedChange={(checked) => {
                                    toggleActionCompleteMutation.mutate({
                                      id: note.id,
                                      completed: !!checked
                                    });
                                  }}
                                  className="mt-1"
                                />
                                <div>
                                  <div className="flex items-start gap-2">
                                    <label 
                                      htmlFor={`action-${note.id}`}
                                      className="font-medium"
                                    >
                                      {note.content}
                                    </label>
                                    {isPastDue && (
                                      <Badge variant="outline" className="bg-red-50 text-red-500 border-red-100 ml-2">
                                        Overdue
                                      </Badge>
                                    )}
                                    {isToday && !isPastDue && (
                                      <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-100 ml-2">
                                        Today
                                      </Badge>
                                    )}
                                  </div>
                                  
                                  <div className="text-xs text-muted-foreground mt-1 flex flex-wrap gap-x-3">
                                    {note.session && (
                                      <div className="flex items-center gap-1">
                                        <MessageSquare className="h-3 w-3" />
                                        <span>{note.session.topic || 'Coaching Session'}</span>
                                      </div>
                                    )}
                                    
                                    {dueDate && (
                                      <div className={`flex items-center gap-1 ${
                                        isPastDue ? 'text-red-500' : 'text-muted-foreground'
                                      }`}>
                                        <Calendar className="h-3 w-3" />
                                        <span>Due: {dueDate.toLocaleDateString()}</span>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })
                      }
                      <div className="flex justify-end mt-1">
                        <Button asChild variant="link" size="sm" className="text-xs h-6 px-2">
                          <Link to="/coaching/notes-and-actions" className="flex items-center gap-1">
                            <ExternalLink className="h-3 w-3" />
                            <span>View All Actions</span>
                          </Link>
                        </Button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Assessments - only show if assigned to user */}
                {userComponents?.assessments && userComponents.assessments.length > 0 && (
                  <div className="space-y-4">
                    <h4 className="font-medium flex items-center gap-2 text-base">
                      <div className="bg-primary/5 p-1 rounded-md">
                        <GraduationCap className="h-4 w-4 text-primary" />
                      </div>
                      <span>Pending Assessments</span>
                    </h4>
                    <div className="grid gap-3">
                      {userComponents.assessments.map((assessment) => (
                        <div key={assessment.id} className="flex justify-between items-center border border-primary/5 p-3 rounded-lg bg-white hover:shadow-sm">
                          <div>
                            <p className="font-medium">{assessment.title}</p>
                            <p className="text-sm text-muted-foreground line-clamp-1">{assessment.description}</p>
                          </div>
                          <Link to={`/assessments/${assessment.id}`}>
                            <Button variant="outline" size="sm" className="border-primary/20 hover:bg-primary/5 hover:text-primary">
                              Start
                            </Button>
                          </Link>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Webinars - only show if assigned to user */}
                {((enrollments && enrollments.some(e => e.type === 'webinar')) || 
                  (userComponents?.webinars && userComponents.webinars.length > 0)) && (
                  <div className="space-y-4">
                    <h4 className="font-medium flex items-center gap-2 text-base">
                      <div className="bg-primary/5 p-1 rounded-md">
                        <Video className="h-4 w-4 text-primary" />
                      </div>
                      <span>Upcoming Webinars</span>
                    </h4>
                    <div className="grid gap-3">
                      {/* Show webinars from user enrollments */}
                      {enrollments
                        ?.filter(enrollment => enrollment.type === 'webinar')
                        .map(enrollment => {
                          // We know this is a webinar enrollment
                          const webinarEnrollment = enrollment as (WebinarEnrollment & { type: 'webinar' });
                          // Find the webinar in userComponents if available
                          const webinar = userComponents?.webinars?.find(w => w.id === webinarEnrollment.webinarId);
                          
                          // Get webinar title from webinar data, or use a placeholder with the webinar ID
                          const webinarTitle = webinar?.title || `Webinar ${webinarEnrollment.webinarId}`;
                          
                          return (
                            <div key={`enrollment-${webinarEnrollment.id}`} className="flex justify-between items-center border border-primary/5 p-3 rounded-lg bg-white hover:shadow-sm">
                              <div>
                                <p className="font-medium">{webinarTitle}</p>
                                <p className="text-sm text-muted-foreground">
                                  {webinar?.scheduledAt ? 
                                    `${new Date(webinar.scheduledAt).toLocaleDateString()} - ${webinar.format || 'Online'}` :
                                    `Status: ${webinarEnrollment.attendanceStatus || 'Enrolled'}`
                                  }
                                </p>
                              </div>
                              <Link to={`/webinars/${webinarEnrollment.webinarId}`}>
                                <Button variant="outline" size="sm" className="border-primary/20 hover:bg-primary/5 hover:text-primary">
                                  Join
                                </Button>
                              </Link>
                            </div>
                          );
                        })
                      }
                      
                      {/* Show webinars from learning path components that are assigned to the user */}
                      {userComponents?.webinars
                        ?.filter(webinar => !enrollments?.some(e => e.type === 'webinar' && (e as WebinarEnrollmentWithType).webinarId === webinar.id))
                        .map(webinar => (
                          <div key={`component-${webinar.id}`} className="flex justify-between items-center border border-primary/5 p-3 rounded-lg bg-white hover:shadow-sm">
                            <div>
                              <p className="font-medium">{webinar.title}</p>
                              <p className="text-sm text-muted-foreground">
                                {new Date(webinar.scheduledAt).toLocaleDateString()} - {webinar.format}
                              </p>
                            </div>
                            <Link to={`/webinars/${webinar.id}`}>
                              <Button variant="outline" size="sm" className="border-primary/20 hover:bg-primary/5 hover:text-primary">
                                Join
                              </Button>
                            </Link>
                          </div>
                        ))
                      }
                    </div>
                  </div>
                )}

                {/* Recently Completed Actions */}
                {allNotesData?.data && allNotesData.data
                  .filter(note => (note.noteType === 'action_item' || note.isAction) && note.actionCompleted)
                  .length > 0 && (
                  <div className="space-y-4">
                    <h4 className="font-medium flex items-center gap-2 text-base">
                      <div className="bg-primary/5 p-1 rounded-md">
                        <CheckSquare className="h-4 w-4 text-primary" />
                      </div>
                      <span>Recently Completed</span>
                    </h4>
                    <div className="grid gap-3">
                      {allNotesData.data
                        .filter(note => (note.noteType === 'action_item' || note.isAction) && note.actionCompleted)
                        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
                        .slice(0, 2) // Show only the 2 most recently completed action items
                        .map(note => (
                          <div 
                            key={note.id} 
                            className="flex justify-between items-center border border-green-100 p-3 rounded-lg bg-white hover:shadow-sm"
                          >
                            <div className="flex items-start gap-3">
                              <Checkbox 
                                id={`action-${note.id}`}
                                checked={true}
                                onCheckedChange={(checked) => {
                                  toggleActionCompleteMutation.mutate({
                                    id: note.id,
                                    completed: !!checked
                                  });
                                }}
                                className="mt-1 bg-green-500"
                              />
                              <div>
                                <label 
                                  htmlFor={`action-${note.id}`}
                                  className="font-medium line-through text-muted-foreground"
                                >
                                  {note.content}
                                </label>
                                
                                {note.session && (
                                  <div className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                                    <MessageSquare className="h-3 w-3" />
                                    <span>{note.session.topic || 'Coaching Session'}</span>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        ))
                      }
                    </div>
                  </div>
                )}

                {/* Empty state when no activities or actions are found */}
                {(!userComponents?.assessments?.length && 
                  !userComponents?.webinars?.length && 
                  !(enrollments && enrollments.some(e => e.type === 'webinar')) && 
                  (!coachingSessionsData?.data || coachingSessionsData.data.length === 0) &&
                  (!allNotesData?.data || !allNotesData.data.some(note => note.noteType === 'action_item' || note.isAction))) && (
                  <div className="text-center py-8">
                    <div className="bg-primary/5 inline-flex items-center justify-center p-3 rounded-full mb-3">
                      <Calendar className="h-6 w-6 text-primary/70" />
                    </div>
                    <h3 className="text-lg font-medium mb-1">No Activities</h3>
                    <p className="text-sm text-muted-foreground mb-4">
                      You don't have any upcoming activities or action items
                    </p>
                    <div className="flex justify-center gap-2">
                      <Button asChild variant="outline" size="sm">
                        <Link to="/assessments" className="flex items-center gap-2">
                          <GraduationCap className="h-4 w-4" />
                          <span>Browse Assessments</span>
                        </Link>
                      </Button>
                      <Button asChild variant="outline" size="sm">
                        <Link to="/coaching" className="flex items-center gap-2">
                          <UserIcon className="h-4 w-4" />
                          <span>Find a Coach</span>
                        </Link>
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}