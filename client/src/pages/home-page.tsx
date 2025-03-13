import DashboardLayout from "@/components/layout/dashboard-layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";
import { Course, Enrollment, LearningPath, HrmsProfile, CoachCohort, Assessment, Webinar, CoachingTopic } from "@shared/schema";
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

  // Regular user queries
  const { data: enrollments, isLoading: loadingEnrollments } = useQuery<Enrollment[]>({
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
                  <UsersIcon className="h-5 w-5" />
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
        <Card className="bg-gradient-to-br from-primary/10 via-background to-background border-0">
          <CardContent className="p-6">
            <div className="grid gap-6 md:grid-cols-2">
              <div>
                <h2 className="text-2xl font-bold tracking-tight">{user?.displayName}</h2>
                <p className="text-muted-foreground">{user?.username}</p>
                <div className="mt-4 space-y-2">
                  <div className="text-sm">
                    <span className="font-medium">Role:</span>{" "}
                    <Badge variant="outline" className="capitalize">
                      {user?.isAdmin ? "Admin" : "Learner"}
                    </Badge>
                  </div>
                  <div className="text-sm">
                    <span className="font-medium">Member Since:</span>{" "}
                    <span className="text-muted-foreground">
                      {new Date(user?.createdAt ?? "").toLocaleDateString()}
                    </span>
                  </div>
                </div>
              </div>

              {/* Progress Overview */}
              <div>
                <h3 className="font-semibold mb-4">Learning Progress</h3>
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-sm mb-2">
                      <span>Course Completion</span>
                      <span className="font-medium">
                        {Math.round(
                          (enrollments?.filter((e) => e.progress === 100).length || 0) /
                            (enrollments?.length || 1) *
                            100
                        )}%
                      </span>
                    </div>
                    <Progress
                      value={
                        (enrollments?.filter((e) => e.progress === 100).length || 0) /
                        (enrollments?.length || 1) *
                        100
                      }
                      className="h-2"
                    />
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <div className="grid gap-4 md:grid-cols-4">
          <Button asChild variant="outline" className="h-20">
            <Link to="/courses" className="flex items-center justify-center gap-2">
              <BookOpen className="h-5 w-5" />
              <span>Browse Courses</span>
            </Link>
          </Button>
          <Button asChild variant="outline" className="h-20">
            <Link to="/skills" className="flex items-center justify-center gap-2">
              <Award className="h-5 w-5" />
              <span>View Skills</span>
            </Link>
          </Button>
          <Button asChild variant="outline" className="h-20">
            <Link to="/learning-paths" className="flex items-center justify-center gap-2">
              <GraduationCap className="h-5 w-5" />
              <span>Learning Paths</span>
            </Link>
          </Button>
          <Button asChild variant="outline" className="h-20">
            <Link to="/user-profile" className="flex items-center justify-center gap-2">
              <UserIcon className="h-5 w-5" />
              <span>My Profile</span>
            </Link>
          </Button>
        </div>

        {/* Learning Components */}
        <div className="grid gap-6 md:grid-cols-2">
          {/* Current Courses */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Timer className="h-5 w-5" />
                My Courses
              </CardTitle>
              <CardDescription>Your active course enrollments</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {userComponents?.courses && userComponents.courses.length > 0 ? (
                  userComponents.courses.map((course) => (
                    <div key={course.id} className="space-y-1.5">
                      <div className="flex justify-between text-sm">
                        <Link
                          to={`/courses/${course.id}`}
                          className="hover:text-primary transition-colors font-medium"
                        >
                          {course.title}
                        </Link>
                        <Badge variant="secondary">
                          {enrollments?.find((e) => e.courseId === course.id)?.progress || 0}%
                        </Badge>
                      </div>
                      <Progress
                        value={enrollments?.find((e) => e.courseId === course.id)?.progress || 0}
                        className="h-1.5"
                      />
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-muted-foreground">No courses currently assigned</p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Upcoming Activities */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                Upcoming Activities
              </CardTitle>
              <CardDescription>Your scheduled assessments and webinars</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {userComponents?.assessments && userComponents.assessments.length > 0 && (
                  <div className="space-y-3">
                    <h4 className="font-medium flex items-center gap-2">
                      <CheckCircle className="h-4 w-4" />
                      Pending Assessments
                    </h4>
                    {userComponents.assessments.map((assessment) => (
                      <div key={assessment.id} className="flex justify-between items-center">
                        <div>
                          <p className="font-medium">{assessment.title}</p>
                          <p className="text-sm text-muted-foreground">{assessment.description}</p>
                        </div>
                        <Link to={`/assessments/${assessment.id}`}>
                          <Button variant="outline" size="sm">Start</Button>
                        </Link>
                      </div>
                    ))}
                  </div>
                )}

                {userComponents?.webinars && userComponents.webinars.length > 0 && (
                  <div className="space-y-3">
                    <h4 className="font-medium flex items-center gap-2">
                      <Video className="h-4 w-4" />
                      Upcoming Webinars
                    </h4>
                    {userComponents.webinars.map((webinar) => (
                      <div key={webinar.id} className="flex justify-between items-center">
                        <div>
                          <p className="font-medium">{webinar.title}</p>
                          <p className="text-sm text-muted-foreground">
                            {new Date(webinar.scheduledAt).toLocaleDateString()}
                          </p>
                        </div>
                        <Link to={`/webinars/${webinar.id}`}>
                          <Button variant="outline" size="sm">Join</Button>
                        </Link>
                      </div>
                    ))}
                  </div>
                )}

                {(!userComponents?.assessments?.length && !userComponents?.webinars?.length) && (
                  <p className="text-sm text-muted-foreground">No upcoming activities</p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}