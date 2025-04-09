import DashboardLayout from "@/components/layout/dashboard-layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useEffect, useMemo } from "react";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { apiRequest, queryClient } from "@/lib/queryClient";
import {
  BookOpen,
  GraduationCap,
  Award,
  Users,
  Briefcase,
  BookText,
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
  ExternalLink,
  BarChart,
  Settings,
  Headphones,
  FileText,
  Network
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { Skeleton } from "@/components/ui/skeleton";
import MyAssignedCoaches from "@/components/coaching/my-assigned-coaches";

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
  
  // No debug logging in production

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
  
  // Get user stats data for the personal stats section
  const { data: userStatsResponse } = useQuery<{
    success: boolean;
    data: {
      goals: {
        total: number;
        completed: number;
        inProgress: number;
        status: string;
        averageProgress: number;
      };
      plans: {
        total: number;
        active: number;
        completed: number;
        inProgress: number;
      };
    };
  }>({
    queryKey: ["/api/user-stats"],
    enabled: !user?.isAdmin && !!user?.id,
  });
  
  // Get assessment assignments data
  const { data: assessmentAssignmentsData } = useQuery<{
    success: boolean;
    data: {
      id: number;
      status: string;
      createdAt: string;
      completedAt?: string;
    }[];
  }>({
    queryKey: ["/api/assessment-assignments"],
    enabled: !user?.isAdmin && !!user?.id,
  });
  
  // Get 360-degree assessment assignments specifically
  const { data: assessment360AssignmentsData } = useQuery<{
    success: boolean;
    data: {
      id: number;
      status: string;
      createdAt: string;
      expiresAt?: string;
      completedAt?: string;
      assessment?: {
        id: number;
        title: string;
        description?: string;
        type: string;
      };
    }[];
  }>({
    queryKey: ["/api/assessments-360/user/assignments"],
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
  
  // Fetch coaching session notes directly for action items
  const { data: coachingSessions } = useQuery<{
    success: boolean;
    data: {
      id: number;
      notes: string;
      sessionNotes?: SessionNote[];
    }[];
  }>({
    queryKey: ["/api/coaching-sessions"],  
    enabled: !user?.isAdmin && !!user?.id,
  });
  
  // Fetch action items directly from the direct-notes API
  const { data: sessionActionItems, isLoading: loadingActionItems } = useQuery<{ success: boolean; data: SessionNote[] }>({
    queryKey: ["/api/direct-notes"],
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
      // Invalidate both notes API queries to refetch the data
      queryClient.invalidateQueries({ queryKey: ["/api/coaching-sessions/all-notes"] });
      queryClient.invalidateQueries({ queryKey: ["/api/direct-notes"] });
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
                    loadingCohorts || loadingCourses || loadingPaths || loadingActionItems;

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
    // Harmonized admin dashboard menu sections - matching IDs and labels from dashboard-layout.tsx
    const adminNavSections = [
      {
        id: "dashboard",
        label: "Dashboard",
        icon: BarChart,
        items: [
          { to: "/admin/dashboard", label: "Overview", icon: BarChart },
          { to: "/admin/analytics", label: "Analytics", icon: BarChart }
        ]
      },
      {
        id: "learning",
        label: "Learning",
        icon: BookOpen,
        items: [
          { to: "/courses", label: "Manage Courses", icon: BookOpen },
          { to: "/webinars", label: "Manage Webinars", icon: Video },
          { to: "/learning-paths", label: "Learning Paths", icon: BookText }
        ]
      },
      {
        id: "assessments", // This matches the ID in dashboard-layout.tsx
        label: "Assessments", // This matches the label in dashboard-layout.tsx
        icon: Award,
        items: [
          { to: "/assessments", label: "Assessments", icon: Award },
          { to: "/development-plan", label: "Development Plan", icon: Target }
        ]
      },
      {
        id: "coaching",
        label: "Coaching",
        icon: Headphones,
        items: [
          { to: "/coaching-sessions", label: "Coaching Sessions", icon: Calendar },
          { to: "/coaching-admin", label: "Coaches", icon: Users }
        ]
      },
      {
        id: "content-management",
        label: "Content Management",
        icon: FileText,
        items: [
          { to: "/courses", label: "Manage Courses", icon: BookOpen },
          { to: "/webinars", label: "Manage Webinars", icon: Video },
          { to: "/course-enrollments", label: "Course Enrollments", icon: Users },
          { to: "/webinar-enrollments", label: "Webinar Enrollments", icon: Users }
        ]
      },
      {
        id: "people",
        label: "People",
        icon: Users,
        items: [
          { to: "/admin/employees", label: "Employees", icon: Users },
          { to: "/employee-cohorts", label: "Cohorts", icon: Users }
        ]
      },
      {
        id: "configuration", // This matches the ID in dashboard-layout.tsx
        label: "Configuration", // This matches the label in dashboard-layout.tsx
        icon: Settings,
        items: [
          { to: "/teams-config", label: "Teams Integration", icon: Settings },
          { to: "/email-test", label: "Email Configuration", icon: Settings },
          { to: "/skill-framework", label: "Skill Framework", icon: Network },
          { to: "/skill-management", label: "Skill Management", icon: Settings }
        ]
      }
    ];
    
    return (
      <DashboardLayout navSections={adminNavSections} initialActiveSection="learning">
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
                icon={BookText}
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
                    <BookText className="h-6 w-6" />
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

              {/* Development Stats (formerly Personal Stats) */}
              <div className="bg-white p-5 rounded-xl shadow-sm">
                <h3 className="font-semibold mb-4 flex items-center gap-2">
                  <Target className="h-5 w-5 text-primary" />
                  <span>Development Stats</span>
                </h3>
                <div className="space-y-4">
                  {/* 360° Assessment - only show if assigned */}
                  {assessment360AssignmentsData?.success && assessment360AssignmentsData.data.length > 0 ? (
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">360° Assessment</span>
                        <span className="font-medium">
                          {assessment360AssignmentsData.data[0].status === 'pending' ? 'Pending' : 'In Progress'}
                        </span>
                      </div>
                      <Progress 
                        value={assessment360AssignmentsData.data[0].status === 'pending' ? 0 : 50} 
                        className="h-2 bg-primary/10"
                      />
                    </div>
                  ) : null}
                  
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
        <div className="grid gap-4 md:grid-cols-2">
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

        {/* My Assigned Coaches Section */}
        <MyAssignedCoaches />

        <div className="grid gap-6 md:grid-cols-1">
          {/* Combined Dashboard - Activities and Actions */}
          <Card className="border border-primary/10 shadow-sm">
            <CardHeader className="bg-gradient-to-r from-primary/5 to-transparent pb-4 border-b border-primary/5">
              <CardTitle className="flex items-center gap-2 text-lg">
                <div className="bg-white p-1.5 rounded-md shadow-sm">
                  <Calendar className="h-5 w-5 text-primary" />
                </div>
                <span>My Actions</span>
              </CardTitle>
              <CardDescription>View and manage your action items from coaching sessions</CardDescription>
            </CardHeader>
            <CardContent className="p-6">

            
              {/* Empty state when no activities or actions are found */}
              {(!userComponents?.assessments?.length && 
                !userComponents?.webinars?.length && 
                !(enrollments && enrollments.some(e => e.type === 'webinar')) && 
                (!coachingSessionsData?.data || coachingSessionsData.data.length === 0) &&
                (!sessionActionItems?.data || sessionActionItems.data.length === 0)) ? (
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
              ) : (
                <Tabs defaultValue="actions" className="w-full">
                  <TabsList className="grid grid-cols-3 mb-4">
                    <TabsTrigger value="actions">Action Items</TabsTrigger>
                    <TabsTrigger value="upcoming">Upcoming Sessions</TabsTrigger>
                    <TabsTrigger value="assessments">Assessments & Webinars</TabsTrigger>
                  </TabsList>
                  
                  {/* Action Items Tab */}
                  <TabsContent value="actions" className="space-y-4">
                    {sessionActionItems?.data && sessionActionItems.data
                      .filter((note: SessionNote) => (note.noteType === 'action_item' || note.isAction) && !note.actionCompleted)
                      .length > 0 ? (
                      <>
                        <h4 className="font-medium flex items-center gap-2 text-base">
                          <div className="bg-primary/5 p-1 rounded-md">
                            <ClipboardList className="h-4 w-4 text-primary" />
                          </div>
                          <span>Action Items</span>
                        </h4>
                        <div className="grid gap-3">
                          {sessionActionItems.data
                            .filter((note: SessionNote) => (note.noteType === 'action_item' || note.isAction) && !note.actionCompleted)
                            .sort((a: SessionNote, b: SessionNote) => {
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
                            .map((note: SessionNote) => {
                              const dueDate = note.actionDueDate ? new Date(note.actionDueDate) : null;
                              const isPastDue = dueDate && dueDate < new Date();
                              const isToday = dueDate && dueDate.toDateString() === new Date().toDateString();
                              
                              return (
                                <Link
                                  to={`/coaching/actions/${note.id}`}
                                  key={note.id}
                                >
                                  <div 
                                    className={`flex justify-between items-center border p-3 rounded-lg bg-white hover:shadow-md transition-shadow cursor-pointer ${
                                      isPastDue ? 'border-red-100' : isToday ? 'border-yellow-100' : 'border-primary/5'
                                    }`}
                                  >
                                    <div className="flex items-start gap-3">
                                      <div>
                                        <div className="flex items-start gap-2">
                                          <div className="font-medium">{note.content}</div>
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
                                </Link>
                              );
                            })
                          }
                        </div>
                        
                        {/* Recently Completed Actions */}
                        {sessionActionItems.data
                          .filter((note: SessionNote) => (note.noteType === 'action_item' || note.isAction) && note.actionCompleted)
                          .length > 0 && (
                          <div className="space-y-4 mt-8">
                            <h4 className="font-medium flex items-center gap-2 text-base">
                              <div className="bg-primary/5 p-1 rounded-md">
                                <CheckSquare className="h-4 w-4 text-primary" />
                              </div>
                              <span>Recently Completed</span>
                            </h4>
                            <div className="grid gap-3">
                              {sessionActionItems.data
                                .filter((note: SessionNote) => (note.noteType === 'action_item' || note.isAction) && note.actionCompleted)
                                .sort((a: SessionNote, b: SessionNote) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
                                .slice(0, 3) // Show only the 3 most recently completed action items
                                .map((note: SessionNote) => (
                                  <Link
                                    to={`/coaching/actions/${note.id}`}
                                    key={note.id}
                                  >
                                    <div 
                                      className="flex justify-between items-center border border-green-100 p-3 rounded-lg bg-white hover:shadow-md transition-shadow cursor-pointer"
                                    >
                                      <div className="flex items-start gap-3">
                                        <div>
                                          <div className="font-medium line-through text-muted-foreground">
                                            {note.content}
                                          </div>
                                          
                                          {note.session && (
                                            <div className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                                              <MessageSquare className="h-3 w-3" />
                                              <span>{note.session.topic || 'Coaching Session'}</span>
                                            </div>
                                          )}
                                        </div>
                                      </div>
                                    </div>
                                  </Link>
                                ))
                              }
                            </div>
                          </div>
                        )}
                        
                        <div className="flex justify-end mt-4">
                          <Button asChild variant="outline" size="sm">
                            <Link to="/coaching/notes-and-actions" className="flex items-center gap-1">
                              <ExternalLink className="h-4 w-4" />
                              <span>View All Actions</span>
                            </Link>
                          </Button>
                        </div>
                      </>
                    ) : (
                      <div className="text-center py-8">
                        <div className="bg-primary/5 inline-flex items-center justify-center p-3 rounded-full mb-3">
                          <ClipboardList className="h-6 w-6 text-primary/70" />
                        </div>
                        <h3 className="text-lg font-medium mb-1">No Action Items</h3>
                        <p className="text-sm text-muted-foreground mb-4">
                          You don't have any pending action items
                        </p>
                      </div>
                    )}
                  </TabsContent>
                  
                  {/* Upcoming Sessions Tab */}
                  <TabsContent value="upcoming" className="space-y-4">
                    {/* Upcoming Coaching Sessions */}
                    {coachingSessionsData?.data && coachingSessionsData.data
                      .filter(session => 
                        ['scheduled', 'confirmed'].includes(session.status.toLowerCase()) && 
                        new Date(session.scheduledAt) > new Date()
                      )
                      .length > 0 ? (
                      <>
                        <h4 className="font-medium flex items-center gap-2 text-base">
                          <div className="bg-primary/5 p-1 rounded-md">
                            <UserIcon className="h-4 w-4 text-primary" />
                          </div>
                          <span>Upcoming Coaching Sessions</span>
                        </h4>
                        <div className="grid gap-3">
                          {coachingSessionsData.data
                            .filter(session => 
                              ['scheduled', 'confirmed'].includes(session.status.toLowerCase()) && 
                              new Date(session.scheduledAt) > new Date()
                            )
                            .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime())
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
                      </>
                    ) : (
                      <div className="text-center py-8">
                        <div className="bg-primary/5 inline-flex items-center justify-center p-3 rounded-full mb-3">
                          <UserIcon className="h-6 w-6 text-primary/70" />
                        </div>
                        <h3 className="text-lg font-medium mb-1">No Upcoming Sessions</h3>
                        <p className="text-sm text-muted-foreground mb-4">
                          You don't have any scheduled coaching sessions
                        </p>
                        <Button asChild variant="outline" size="sm">
                          <Link to="/coaching" className="flex items-center gap-2">
                            <UserIcon className="h-4 w-4" />
                            <span>Find a Coach</span>
                          </Link>
                        </Button>
                      </div>
                    )}
                  </TabsContent>
                  

                  
                  {/* Assessments & Webinars Tab */}
                  <TabsContent value="assessments" className="space-y-8">
                    {/* Check if user has either regular assessments or 360 assessments */}
                    {((userComponents?.assessments && userComponents.assessments.length > 0) || 
                      (assessment360AssignmentsData?.success && assessment360AssignmentsData.data.length > 0)) ? (
                      <div className="space-y-4">
                        <h4 className="font-medium flex items-center gap-2 text-base">
                          <div className="bg-primary/5 p-1 rounded-md">
                            <GraduationCap className="h-4 w-4 text-primary" />
                          </div>
                          <span>Pending Assessments</span>
                        </h4>
                        <div className="grid gap-3">
                          {/* 360-degree assessments */}
                          {assessment360AssignmentsData?.success && assessment360AssignmentsData.data
                            .filter(assignment => assignment.status === 'pending' || assignment.status === 'in_progress')
                            .map((assignment) => (
                              <div key={`360-${assignment.id}`} className="border border-primary/5 p-3 rounded-lg bg-white hover:shadow-sm">
                                <div className="flex justify-between items-center mb-2">
                                  <div>
                                    <div className="flex items-center gap-2">
                                      <p className="font-medium">{assignment.assessment?.title || "360° Leadership Assessment"}</p>
                                      <Badge className="bg-blue-50 text-blue-600 hover:bg-blue-50 border border-blue-200">360°</Badge>
                                    </div>
                                    <p className="text-sm text-muted-foreground line-clamp-1">
                                      {assignment.assessment?.description || "Comprehensive leadership evaluation"}
                                    </p>
                                  </div>
                                  <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100 border border-amber-200">
                                    {assignment.status === 'pending' ? 'Pending' : 'In Progress'}
                                  </Badge>
                                </div>
                                <div className="mt-2">
                                  <div className="flex justify-between text-xs text-muted-foreground mb-1">
                                    <span>Progress</span>
                                    <span>{assignment.status === 'pending' ? '0%' : '50%'}</span>
                                  </div>
                                  <Progress value={assignment.status === 'pending' ? 0 : 50} className="h-2" />
                                </div>
                                <div className="mt-3 flex justify-end">
                                  <Link to={`/assessment-assignments/${assignment.id}`}>
                                    <Button variant="outline" size="sm" className="border-primary/20 hover:bg-primary/5 hover:text-primary">
                                      {assignment.status === 'pending' ? 'Start' : 'Continue'}
                                    </Button>
                                  </Link>
                                </div>
                              </div>
                          ))}

                          {/* Regular assessments from learning paths */}
                          {userComponents?.assessments && userComponents.assessments.map((assessment) => (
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
                    ) : (
                      <div className="text-center py-6">
                        <div className="bg-primary/5 inline-flex items-center justify-center p-2 rounded-full mb-2">
                          <GraduationCap className="h-5 w-5 text-primary/70" />
                        </div>
                        <h3 className="text-base font-medium mb-1">No Pending Assessments</h3>
                        <p className="text-sm text-muted-foreground mb-3">
                          You don't have any assessments to complete
                        </p>
                        <Button asChild variant="outline" size="sm">
                          <Link to="/assessments" className="flex items-center gap-2">
                            <GraduationCap className="h-4 w-4" />
                            <span>Browse Assessments</span>
                          </Link>
                        </Button>
                      </div>
                    )}
                  
                    {/* Webinars - only show if assigned to user */}
                    {((enrollments && enrollments.some(e => e.type === 'webinar')) || 
                      (userComponents?.webinars && userComponents.webinars.length > 0)) ? (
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
                            ?.filter(enrollment => 
                              enrollment.type === 'webinar' && 
                              // Check if the webinar is in the future
                              (userComponents?.webinars?.find(w => w.id === (enrollment as WebinarEnrollmentWithType).webinarId)?.scheduledAt ?
                                new Date(userComponents.webinars.find(w => w.id === (enrollment as WebinarEnrollmentWithType).webinarId)?.scheduledAt || '') > new Date() : 
                                true) // If we can't find the scheduledAt, still show it
                            )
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
                            ?.filter(webinar => 
                              // Only show webinars not already in enrollments and scheduled in the future
                              !enrollments?.some(e => e.type === 'webinar' && (e as WebinarEnrollmentWithType).webinarId === webinar.id) &&
                              new Date(webinar.scheduledAt) > new Date()
                            )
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
                    ) : (
                      <div className="text-center py-6">
                        <div className="bg-primary/5 inline-flex items-center justify-center p-2 rounded-full mb-2">
                          <Video className="h-5 w-5 text-primary/70" />
                        </div>
                        <h3 className="text-base font-medium mb-1">No Upcoming Webinars</h3>
                        <p className="text-sm text-muted-foreground mb-3">
                          You don't have any webinars scheduled
                        </p>
                        <Button asChild variant="outline" size="sm">
                          <Link to="/webinars" className="flex items-center gap-2">
                            <Video className="h-4 w-4" />
                            <span>Browse Webinars</span>
                          </Link>
                        </Button>
                      </div>
                    )}
                  </TabsContent>
                </Tabs>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}