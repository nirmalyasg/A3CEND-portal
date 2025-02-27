import DashboardLayout from "@/components/layout/dashboard-layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";
import { Course, Enrollment, LearningPath, HrmsProfile, CoachCohort, Assessment, Webinar, CoachingTopic } from "@shared/schema";
import { Progress } from "@/components/ui/progress";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { BookOpen, GraduationCap, Award, Users, Briefcase, BookMarked, Library, Video, FileCheck, Timer } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

// Component for loading skeleton
const LoadingSkeleton = () => (
  <div className="space-y-4">
    <Skeleton className="h-8 w-3/4" />
    <Skeleton className="h-24 w-full" />
    <div className="grid gap-4 md:grid-cols-2">
      <Skeleton className="h-32 w-full" />
      <Skeleton className="h-32 w-full" />
    </div>
  </div>
);

export default function HomePage() {
  const { user } = useAuth();
  // const [location, setLocation] = useLocation(); // Removed as useLocation is no longer needed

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

  if (user?.isAdmin) {
    return (
      <DashboardLayout>
        <div className="p-6 space-y-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Admin Dashboard</h1>
            <p className="text-muted-foreground mt-2">Overview of your learning management system</p>
          </div>

          {/* Stats Overview */}
          <div className="grid gap-4 md:grid-cols-4">
            <Link to="/admin/employees">
              <Card className="hover:shadow-lg transition-all duration-200 cursor-pointer">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Employees</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{employees?.length ?? 0}</div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Active employees
                  </p>
                </CardContent>
              </Card>
            </Link>
            <Link to="/employee-cohorts">
              <Card className="hover:shadow-lg transition-all duration-200 cursor-pointer">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Active Cohorts</CardTitle>
                  <Briefcase className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {cohorts?.filter((c) => c.isActive).length ?? 0}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Total {cohorts?.length ?? 0} cohorts
                  </p>
                </CardContent>
              </Card>
            </Link>
            <Link to="/learning-paths">
              <Card className="hover:shadow-lg transition-all duration-200 cursor-pointer">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Learning Paths</CardTitle>
                  <BookMarked className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{learningPaths?.length ?? 0}</div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Active learning paths
                  </p>
                </CardContent>
              </Card>
            </Link>
            <Link to="/courses">
              <Card className="hover:shadow-lg transition-all duration-200 cursor-pointer">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Available Courses</CardTitle>
                  <Library className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{courses?.data?.length ?? 0}</div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Total courses available
                  </p>
                </CardContent>
              </Card>
            </Link>
          </div>

          {/* Admin Quick Links */}
          <div className="grid gap-6 md:grid-cols-2">
            {/* Employee Admin Quick Links */}
            <Card className="hover:shadow-md transition-all duration-200">
              <CardHeader>
                <CardTitle>Employee Administration</CardTitle>
                <CardDescription>Employee and cohort management tasks</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 md:grid-cols-2">
                  <Button asChild variant="outline" className="h-24 hover:shadow-md transition-all duration-200">
                    <Link to="/admin/employees" className="flex flex-col items-center justify-center space-y-2">
                      <Users className="h-6 w-6" />
                      <span>Employee Directory</span>
                    </Link>
                  </Button>
                  <Button asChild variant="outline" className="h-24 hover:shadow-md transition-all duration-200">
                    <Link to="/employee-cohorts" className="flex flex-col items-center justify-center space-y-2">
                      <Briefcase className="h-6 w-6" />
                      <span>Employee Cohorts</span>
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Learning Management Quick Links */}
            <Card className="hover:shadow-md transition-all duration-200">
              <CardHeader>
                <CardTitle>Learning Management</CardTitle>
                <CardDescription>Course and learning path administration</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 md:grid-cols-2">
                  <Button asChild variant="outline" className="h-24 hover:shadow-md transition-all duration-200">
                    <Link to="/courses" className="flex flex-col items-center justify-center space-y-2">
                      <BookOpen className="h-6 w-6" />
                      <span>Manage Courses</span>
                    </Link>
                  </Button>
                  <Button asChild variant="outline" className="h-24 hover:shadow-md transition-all duration-200">
                    <Link to="/learning-paths" className="flex flex-col items-center justify-center space-y-2">
                      <BookMarked className="h-6 w-6" />
                      <span>Learning Paths</span>
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  // Regular user view
  const isLoading = loadingEnrollments || loadingComponents;

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="p-6 space-y-6">
          <LoadingSkeleton />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="p-6 space-y-6">
        {/* User Profile and Learning Progress */}
        <Card className="bg-gradient-to-br from-primary/10 via-background to-background border-0 shadow-md">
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

              {/* Progress Section */}
              <div>
                <h3 className="font-semibold mb-4">Learning Progress</h3>
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-sm mb-2">
                      <span>Course Completion</span>
                      <span>
                        {Math.round(
                          (enrollments?.filter((e) => e.progress === 100).length || 0) /
                            (enrollments?.length || 1) *
                            100
                        )}%
                      </span>
                    </div>
                    <Progress
                      value={
                        (enrollments?.filter((e) => e.progress === 100).length || 0) / (enrollments?.length || 1) * 100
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
          <Button asChild variant="outline" className="h-20 hover:shadow-md transition-all duration-200">
            <Link to="/courses" className="flex items-center justify-center space-x-2">
              <BookOpen className="h-5 w-5" />
              <span>Browse Courses</span>
            </Link>
          </Button>
          <Button asChild variant="outline" className="h-20 hover:shadow-md transition-all duration-200">
            <Link to="/skills" className="flex items-center justify-center space-x-2">
              <Award className="h-5 w-5" />
              <span>View Skills</span>
            </Link>
          </Button>
          <Button asChild variant="outline" className="h-20 hover:shadow-md transition-all duration-200">
            <Link to="/learning-paths" className="flex items-center justify-center space-x-2">
              <GraduationCap className="h-5 w-5" />
              <span>Learning Paths</span>
            </Link>
          </Button>
          <Button asChild variant="outline" className="h-20 hover:shadow-md transition-all duration-200">
            <Link to="/user-profile" className="flex items-center justify-center space-x-2">
              <Users className="h-5 w-5" />
              <span>My Profile</span>
            </Link>
          </Button>
        </div>

        {/* Learning Components Grid */}
        <div className="grid gap-6 md:grid-cols-2">
          {/* Current Courses */}
          <Card className="hover:shadow-md transition-all duration-200">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-lg">My Courses</CardTitle>
                <CardDescription>Your active course enrollments</CardDescription>
              </div>
              <Timer className="h-5 w-5 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {userComponents?.courses && userComponents.courses.length > 0 ? (
                  userComponents.courses.map((course) => (
                    <div key={course.id} className="space-y-1.5">
                      <div className="flex justify-between text-sm">
                        <Link to={`/courses/${course.id}`}>
                          <span className="hover:text-primary transition-colors font-medium">{course.title}</span>
                        </Link>
                        <span className="text-muted-foreground">
                          {enrollments?.find((e) => e.courseId === course.id)?.progress || 0}%
                        </span>
                      </div>
                      <Progress
                        value={enrollments?.find((e) => e.courseId === course.id)?.progress || 0}
                        className="h-2"
                      />
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-muted-foreground">No courses currently assigned</p>
                )}
              </div>
            </CardContent>
            <CardFooter>
              <Button asChild variant="outline" className="w-full hover:shadow-sm transition-all duration-200">
                <Link to="/courses">View All Courses</Link>
              </Button>
            </CardFooter>
          </Card>
          <Card className="hover:shadow-md transition-all duration-200">
            <CardHeader>
              <CardTitle className="text-lg">Upcoming Activities</CardTitle>
              <CardDescription>Scheduled assessments and webinars</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {/* Assessments */}
                {userComponents?.assessments && userComponents.assessments.length > 0 && (
                  <div>
                    <h4 className="font-medium mb-2">Pending Assessments</h4>
                    {userComponents.assessments.map((assessment) => (
                      <div key={assessment.id} className="flex justify-between items-center mb-3">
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

                {/* Webinars */}
                {userComponents?.webinars && userComponents.webinars.length > 0 && (
                  <div>
                    <h4 className="font-medium mb-2">Upcoming Webinars</h4>
                    {userComponents.webinars.map((webinar) => (
                      <div key={webinar.id} className="flex justify-between items-center mb-3">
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
          <Card className="hover:shadow-md transition-all duration-200">
            <CardHeader>
              <CardTitle className="text-lg">Coaching Sessions</CardTitle>
              <CardDescription>Your assigned coaching topics</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {userComponents?.coachingTopics && userComponents.coachingTopics.length > 0 ? (
                  userComponents.coachingTopics.map((topic) => (
                    <div key={topic.id} className="flex justify-between items-center">
                      <div>
                        <h4 className="font-medium">{topic.name}</h4>
                        <p className="text-sm text-muted-foreground">{topic.description}</p>
                      </div>
                      <Link to={`/coaching/${topic.id}`}>
                        <Button variant="outline" size="sm">Schedule</Button>
                      </Link>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-muted-foreground">No coaching sessions currently scheduled</p>
                )}
              </div>
            </CardContent>
            <CardFooter>
              <Button asChild variant="outline" className="w-full hover:shadow-sm transition-all duration-200">
                <Link to="/coaching">View All Coaching Options</Link>
              </Button>
            </CardFooter>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}