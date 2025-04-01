import DashboardLayout from "@/components/layout/dashboard-layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";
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
  User as UserIcon
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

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
                    loadingCohorts || loadingCourses || loadingPaths;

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
                    <span>Course Library</span>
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

              {/* Progress Overview */}
              <div className="bg-white p-5 rounded-xl shadow-sm">
                <h3 className="font-semibold mb-4 flex items-center gap-2">
                  <Target className="h-5 w-5 text-primary" />
                  <span>Learning Progress</span>
                </h3>
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-sm mb-2">
                      <span className="text-muted-foreground">Course Completion</span>
                      <span className="font-medium bg-primary/10 text-primary px-2 py-0.5 rounded-full text-xs">
                        {Math.round(
                          (enrollments?.filter((e) => e.type === 'course' && e.progress === 100).length || 0) /
                            (enrollments?.filter(e => e.type === 'course').length || 1) *
                            100
                        )}%
                      </span>
                    </div>
                    <Progress
                      value={
                        (enrollments?.filter((e) => e.type === 'course' && e.progress === 100).length || 0) /
                        (enrollments?.filter(e => e.type === 'course').length || 1) *
                        100
                      }
                      className="h-2 bg-primary/10"
                    />
                  </div>
                  
                  <div className="mt-4 flex justify-between items-center text-sm">
                    <span className="text-muted-foreground">Active Enrollments</span>
                    <span className="font-medium">{enrollments?.filter(e => e.type === 'course').length || 0} courses</span>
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

        {/* Learning Components */}
        <div className="grid gap-6 md:grid-cols-2">
          {/* Current Courses */}
          <Card className="border border-primary/10 shadow-sm">
            <CardHeader className="bg-gradient-to-r from-primary/5 to-transparent pb-4 border-b border-primary/5">
              <CardTitle className="flex items-center gap-2 text-lg">
                <div className="bg-white p-1.5 rounded-md shadow-sm">
                  <BookOpen className="h-5 w-5 text-primary" />
                </div>
                <span>My Courses</span>
              </CardTitle>
              <CardDescription>Your active course enrollments</CardDescription>
            </CardHeader>
            <CardContent className="p-6">
              <div className="space-y-5">
                {/* Debug Info */}
                <div className="mb-4 p-2 border border-yellow-200 bg-yellow-50 rounded-md">
                  <p className="text-xs text-muted-foreground">
                    <strong>Debug Info:</strong><br/>
                    Found {enrollments?.length || 0} total enrollments,  
                    {enrollments?.filter(e => e.type === 'course').length || 0} course enrollments,
                    {enrollments?.filter(e => e.type === 'webinar').length || 0} webinar enrollments<br/>
                    
                    <strong>Course enrollments:</strong>{" "}
                    {enrollments?.filter(e => e.type === 'course')
                      .map(e => `Course ID: ${(e as any).courseId}`)
                      .join(', ') || 'None'}
                    <br/>
                    
                    <strong>Learning path components:</strong><br/>
                    Courses: {userComponents?.courses?.map(c => c.id).join(', ') || 'None'}<br/>
                    All courses from API: {allCourses?.data?.map(c => c.id).join(', ') || 'None'}
                  </p>
                </div>
                
                {enrollments && enrollments.some(e => e.type === 'course') ? (
                  <div className="space-y-4">
                    {/* Process unique course enrollments by courseId (to remove duplicates) */}
                    {Object.values(
                      // Group enrollments by courseId to remove duplicates
                      enrollments
                        .filter(enrollment => enrollment.type === 'course')
                        .reduce((acc, curr) => {
                          const courseEnrollment = curr as (CourseEnrollment & { type: 'course' });
                          // If we already have this course ID, keep only the newest one (highest ID)
                          if (!acc[courseEnrollment.courseId] || 
                              acc[courseEnrollment.courseId].id < courseEnrollment.id) {
                            acc[courseEnrollment.courseId] = courseEnrollment;
                          }
                          return acc;
                        }, {} as Record<number, CourseEnrollment & { type: 'course' }>)
                    ).map(courseEnrollment => {
                        // If we have course in userComponents or allCourses, use it, otherwise fetch it directly
                        const courseFromComponents = userComponents?.courses?.find(c => c.id === courseEnrollment.courseId);
                        const courseFromAllCourses = allCourses?.data?.find(c => c.id === courseEnrollment.courseId);
                        
                        // Use whichever course data is available
                        const course = courseFromComponents || courseFromAllCourses;
                        
                        // Get course title from course data, or use a placeholder with the course ID
                        // For better display, we'll make an API call if needed to get the real course title
                        const courseTitle = course?.title || `Course ${courseEnrollment.courseId}`;
                        
                        // Log for debugging
                        console.log("Rendering course enrollment:", courseEnrollment);
                        
                        return (
                          <div key={courseEnrollment.id} className="bg-white p-4 rounded-lg border border-primary/5 hover:shadow-md transition-shadow">
                            <div className="flex justify-between items-start mb-3">
                              <Link
                                to={`/courses/${courseEnrollment.courseId}`}
                                className="hover:text-primary transition-colors font-medium text-base"
                              >
                                {courseTitle}
                              </Link>
                              <Badge variant="outline" className="bg-primary/5 text-primary border-primary/10">
                                {courseEnrollment.progress || 0}%
                              </Badge>
                            </div>
                            <div className="text-xs text-muted-foreground mb-2">
                              Course ID: {courseEnrollment.courseId}
                            </div>
                            <div className="space-y-2">
                              <Progress
                                value={courseEnrollment.progress || 0}
                                className="h-2 bg-primary/10"
                              />
                              <div className="flex justify-between text-xs text-muted-foreground">
                                <span>Progress</span>
                                <span>{course?.difficulty || 'Intermediate'}</span>
                              </div>
                            </div>
                          </div>
                        );
                      })
                    }
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <div className="bg-primary/5 inline-flex items-center justify-center p-3 rounded-full mb-3">
                      <BookOpen className="h-6 w-6 text-primary/70" />
                    </div>
                    <p className="text-muted-foreground">No courses currently assigned</p>
                    <Button asChild variant="link" className="mt-2">
                      <Link to="/courses">Browse available courses</Link>
                    </Button>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Upcoming Activities */}
          <Card className="border border-primary/10 shadow-sm">
            <CardHeader className="bg-gradient-to-r from-primary/5 to-transparent pb-4 border-b border-primary/5">
              <CardTitle className="flex items-center gap-2 text-lg">
                <div className="bg-white p-1.5 rounded-md shadow-sm">
                  <Calendar className="h-5 w-5 text-primary" />
                </div>
                <span>Upcoming Activities</span>
              </CardTitle>
              <CardDescription>Your scheduled assessments and webinars</CardDescription>
            </CardHeader>
            <CardContent className="p-6">
              <div className="space-y-6">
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

                {/* Webinars from both enrollments and learning paths */}
                {((enrollments && enrollments.some(e => e.type === 'webinar')) || (userComponents?.webinars && userComponents.webinars.length > 0)) && (
                  <div className="space-y-4">
                    <h4 className="font-medium flex items-center gap-2 text-base">
                      <div className="bg-primary/5 p-1 rounded-md">
                        <Video className="h-4 w-4 text-primary" />
                      </div>
                      <span>Upcoming Webinars</span>
                    </h4>
                    <div className="grid gap-3">
                      {/* Show webinars from enrollments */}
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
                      
                      {/* Show webinars from learning path components that are not in enrollments */}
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

                {(!userComponents?.assessments?.length && 
                  !userComponents?.webinars?.length && 
                  !(enrollments && enrollments.some(e => e.type === 'webinar'))) && (
                  <div className="text-center py-8">
                    <div className="bg-primary/5 inline-flex items-center justify-center p-3 rounded-full mb-3">
                      <Calendar className="h-6 w-6 text-primary/70" />
                    </div>
                    <p className="text-muted-foreground">No upcoming activities</p>
                    <Button asChild variant="link" className="mt-2">
                      <Link to="/assessments">Browse assessments</Link>
                    </Button>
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