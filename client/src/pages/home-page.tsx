import DashboardLayout from "@/components/layout/dashboard-layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";
import { Course, Enrollment, LearningPath, HrmsProfile, CoachCohort, Assessment, Webinar, CoachingTopic } from "@shared/schema";
import { Progress } from "@/components/ui/progress";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { BookOpen, GraduationCap, Award, Users, Briefcase, BookMarked, Library, Video, FileCheck } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useState } from "react";


export default function HomePage() {
  const { user } = useAuth();
  const [location, setLocation] = useLocation();

  // Regular user queries
  const { data: enrollments } = useQuery<Enrollment[]>({
    queryKey: ["/api/enrollments"],
    enabled: !user?.isAdmin,
  });

  // Query for learning path components
  const { data: userComponents } = useQuery<{
    courses: Course[];
    assessments: Assessment[];
    webinars: Webinar[];
    coachingTopics: CoachingTopic[];
  }>({
    queryKey: [`/api/users/${user?.id}/learning-path-components`],
    enabled: !user?.isAdmin && !!user?.id,
  });

  // Admin queries remain unchanged
  const { data: employees } = useQuery<HrmsProfile[]>({
    queryKey: ["/api/employees"],
    enabled: user?.isAdmin,
  });

  const { data: cohorts } = useQuery<CoachCohort[]>({
    queryKey: ["/api/coach-cohorts"],
    enabled: user?.isAdmin,
  });

  const { data: courses } = useQuery<Course[]>({
    queryKey: ["/api/courses"],
    enabled: user?.isAdmin,
  });

  const { data: learningPaths } = useQuery<LearningPath[]>({
    queryKey: ["/api/learning-paths"],
    enabled: user?.isAdmin,
  });

  if (user?.isAdmin) {
    return (
      <DashboardLayout>
        <div className="p-6 space-y-6">
          <div>
            <h1 className="text-2xl font-bold">Admin Dashboard</h1>
            <p className="text-muted-foreground">Overview of your learning management system</p>
          </div>

          {/* Stats Overview */}
          <div className="grid gap-4 md:grid-cols-4">
            <Link href="/admin/employees">
              <Card className="hover:bg-accent transition-colors">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Employees</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{employees?.length ?? 0}</div>
                  <p className="text-xs text-muted-foreground">
                    Active employees
                  </p>
                </CardContent>
              </Card>
            </Link>

            <Link href="/employee-cohorts">
              <Card className="hover:bg-accent transition-colors">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Active Cohorts</CardTitle>
                  <Briefcase className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {cohorts?.filter(c => c.isActive).length ?? 0}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Total {cohorts?.length ?? 0} cohorts
                  </p>
                </CardContent>
              </Card>
            </Link>

            <Link href="/learning-paths">
              <Card className="hover:bg-accent transition-colors">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Learning Paths</CardTitle>
                  <BookMarked className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{learningPaths?.length ?? 0}</div>
                  <p className="text-xs text-muted-foreground">
                    Active learning paths
                  </p>
                </CardContent>
              </Card>
            </Link>

            <Link href="/courses">
              <Card className="hover:bg-accent transition-colors">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Available Courses</CardTitle>
                  <Library className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{courses?.length ?? 0}</div>
                  <p className="text-xs text-muted-foreground">
                    Total courses available
                  </p>
                </CardContent>
              </Card>
            </Link>
          </div>

          {/* Employee Admin Quick Links */}
          <Card>
            <CardHeader>
              <CardTitle>Employee Administration</CardTitle>
              <CardDescription>Employee and cohort management tasks</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-3">
                <Button asChild variant="outline" className="h-24">
                  <Link href="/admin/employees" className="flex flex-col items-center justify-center space-y-2">
                    <Users className="h-6 w-6" />
                    <span>Employee Directory</span>
                  </Link>
                </Button>
                <Button asChild variant="outline" className="h-24">
                  <Link href="/employee-cohorts" className="flex flex-col items-center justify-center space-y-2">
                    <Briefcase className="h-6 w-6" />
                    <span>Employee Cohorts</span>
                  </Link>
                </Button>
                <Button asChild variant="outline" className="h-24">
                  <Link href="/skills" className="flex flex-col items-center justify-center space-y-2">
                    <Award className="h-6 w-6" />
                    <span>Skills Management</span>
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Learning Management Quick Links */}
          <Card>
            <CardHeader>
              <CardTitle>Learning Management</CardTitle>
              <CardDescription>Course and learning path administration</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-4">
                <Button asChild variant="outline" className="h-24">
                  <Link href="/courses" className="flex flex-col items-center justify-center space-y-2">
                    <BookOpen className="h-6 w-6" />
                    <span>Manage Courses</span>
                  </Link>
                </Button>
                <Button asChild variant="outline" className="h-24">
                  <Link href="/webinars" className="flex flex-col items-center justify-center space-y-2">
                    <Video className="h-6 w-6" />
                    <span>Manage Webinars</span>
                  </Link>
                </Button>
                <Button asChild variant="outline" className="h-24">
                  <Link href="/assessments" className="flex flex-col items-center justify-center space-y-2">
                    <FileCheck className="h-6 w-6" />
                    <span>Manage Assessments</span>
                  </Link>
                </Button>
                <Button asChild variant="outline" className="h-24">
                  <Link href="/learning-paths" className="flex flex-col items-center justify-center space-y-2">
                    <BookMarked className="h-6 w-6" />
                    <span>Learning Paths</span>
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    );
  }

  // Regular user view update
  return (
    <DashboardLayout>
      <div className="p-6 space-y-6">
        {/* User Profile Section */}
        <Card>
          <CardContent className="p-6">
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <h2 className="text-2xl font-bold">{user?.displayName}</h2>
                <p className="text-muted-foreground">{user?.username}</p>
                <div className="mt-4">
                  <div className="text-sm">
                    <span className="font-medium">Role:</span>{" "}
                    <span className="text-muted-foreground capitalize">
                      {user?.isAdmin ? "Admin" : "Learner"}
                    </span>
                  </div>
                  <div className="text-sm mt-1">
                    <span className="font-medium">Member Since:</span>{" "}
                    <span className="text-muted-foreground">
                      {new Date(user?.createdAt ?? "").toLocaleDateString()}
                    </span>
                  </div>
                </div>
              </div>

              {/* Assigned Learning Paths Section */}
              <div>
                <h3 className="font-semibold mb-4">Current Learning Paths</h3>
                <div className="space-y-4">
                  {/* This section is removed because learning paths are now fetched through userComponents */}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Learning Components */}
        <div className="grid gap-6 md:grid-cols-2">
          {/* Assigned Courses */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">My Courses</CardTitle>
              <CardDescription>Courses from your learning paths</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {userComponents?.courses && userComponents.courses.length > 0 ? (
                  userComponents.courses.map((course) => (
                    <div key={course.id} className="space-y-1.5">
                      <div className="flex justify-between text-sm">
                        <Link href={`/courses/${course.id}`}>
                          <span className="hover:underline">{course.title}</span>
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
          </Card>

          {/* Assigned Assessments */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Required Assessments</CardTitle>
              <CardDescription>Assessments from your learning paths</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {userComponents?.assessments && userComponents.assessments.length > 0 ? (
                  userComponents.assessments.map((assessment) => (
                    <div key={assessment.id} className="flex justify-between items-center">
                      <div>
                        <h4 className="font-medium">{assessment.title}</h4>
                        <p className="text-sm text-muted-foreground">{assessment.description}</p>
                      </div>
                      <Link href={`/assessments/${assessment.id}`}>
                        <Button variant="outline" size="sm">Start Assessment</Button>
                      </Link>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-muted-foreground">No assessments currently assigned</p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Assigned Webinars */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Upcoming Webinars</CardTitle>
              <CardDescription>Webinars from your learning paths</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {userComponents?.webinars && userComponents.webinars.length > 0 ? (
                  userComponents.webinars.map((webinar) => (
                    <div key={webinar.id} className="flex justify-between items-center">
                      <div>
                        <h4 className="font-medium">{webinar.title}</h4>
                        <p className="text-sm text-muted-foreground">{webinar.description}</p>
                      </div>
                      <Link href={`/webinars/${webinar.id}`}>
                        <Button variant="outline" size="sm">Join Webinar</Button>
                      </Link>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-muted-foreground">No webinars currently scheduled</p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Coaching Topics */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Coaching Sessions</CardTitle>
              <CardDescription>Coaching topics from your learning paths</CardDescription>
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
                      <Link href={`/coaching/${topic.id}`}>
                        <Button variant="outline" size="sm">Schedule Session</Button>
                      </Link>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-muted-foreground">No coaching sessions currently scheduled</p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}