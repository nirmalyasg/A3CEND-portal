import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from "recharts";

import DashboardLayout from "@/components/layout/dashboard-layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";
import { Course, Enrollment, LearningPath, HrmsProfile, CoachCohort, Assessment, Webinar, CoachingTopic } from "@shared/schema";
import { Progress } from "@/components/ui/progress";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { BookOpen, GraduationCap, Award, CalendarDays, Users, Briefcase, BookMarked, Library, Video, FileCheck, Settings } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";

// Add interface for learning path assignment response
interface LearningPathAssignmentResponse {
  learningPaths: LearningPath[];
  components: {
    courses: Course[];
    assessments: Assessment[];
    webinars: Webinar[];
    coachingTopics: CoachingTopic[];
  };
}

export default function HomePage() {
  const { user } = useAuth();

  // Regular user queries
  const { data: enrollments } = useQuery<Enrollment[]>({
    queryKey: ["/api/enrollments"],
    enabled: !user?.isAdmin,
  });

  // Add query for assigned learning paths
  const { data: assignedContent } = useQuery<LearningPathAssignmentResponse>({
    queryKey: ["/api/learning-paths/assigned", user?.id],
    enabled: !user?.isAdmin && !!user?.id,
  });

  const { data: courses } = useQuery<Course[]>({
    queryKey: ["/api/courses"],
  });

  const { data: learningPaths } = useQuery<LearningPath[]>({
    queryKey: ["/api/learning-paths"],
  });

  // Admin-specific queries
  const { data: employees } = useQuery<HrmsProfile[]>({
    queryKey: ["/api/employees"],
    enabled: user?.isAdmin,
  });

  const { data: cohorts } = useQuery<CoachCohort[]>({
    queryKey: ["/api/coach-cohorts"],
    enabled: user?.isAdmin,
  });

  // Calculate department statistics
  const departmentStats = employees?.reduce((acc: Record<string, number>, emp) => {
    if (emp.department) {
      acc[emp.department] = (acc[emp.department] || 0) + 1;
    }
    return acc;
  }, {});

  const departmentData = Object.entries(departmentStats || {}).map(([name, value]) => ({
    name,
    value,
  }));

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
                    Across {Object.keys(departmentStats || {}).length} departments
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

          {/* Department Distribution Chart */}
          <Card>
            <CardHeader>
              <CardTitle>Employee Distribution by Department</CardTitle>
              <CardDescription>
                Overview of employee distribution across departments
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={departmentData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="value" fill="#8884d8" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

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

          {/* Coaching Admin Quick Links */}
          <Card>
            <CardHeader>
              <CardTitle>Coaching Administration</CardTitle>
              <CardDescription>Manage coaching programs and assignments</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-3">
                <Button asChild variant="outline" className="h-24">
                  <Link href="/coaching/admin" className="flex flex-col items-center justify-center space-y-2">
                    <Settings className="h-6 w-6" />
                    <span>Coaching Settings</span>
                  </Link>
                </Button>
                <Button asChild variant="outline" className="h-24">
                  <Link href="/coaching" className="flex flex-col items-center justify-center space-y-2">
                    <Users className="h-6 w-6" />
                    <span>Coach Directory</span>
                  </Link>
                </Button>
                <Button asChild variant="outline" className="h-24">
                  <Link href="/coaching/sessions" className="flex flex-col items-center justify-center space-y-2">
                    <CalendarDays className="h-6 w-6" />
                    <span>Session Management</span>
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    );
  }

  // Regular user view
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
                <h3 className="font-semibold mb-4">Assigned Learning Paths</h3>
                <div className="space-y-4">
                  {assignedContent?.learningPaths.map((path) => (
                    <Card key={path.id} className="p-4">
                      <h4 className="font-medium">{path.title}</h4>
                      <p className="text-sm text-muted-foreground mb-2">{path.description}</p>
                      <Link href={`/learning-paths/${path.id}`}>
                        <Button variant="outline" size="sm">View Details</Button>
                      </Link>
                    </Card>
                  ))}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Learning Components */}
        <div className="grid gap-6 md:grid-cols-2">
          {/* Courses */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Assigned Courses</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {assignedContent?.components.courses.map((course) => (
                  <div key={course.id} className="space-y-1.5">
                    <div className="flex justify-between text-sm">
                      <span>{course.title}</span>
                      <span className="text-muted-foreground">
                        {enrollments?.find((e) => e.courseId === course.id)?.progress || 0}%
                      </span>
                    </div>
                    <Progress
                      value={enrollments?.find((e) => e.courseId === course.id)?.progress || 0}
                      className="h-2"
                    />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Assessments */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Required Assessments</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {assignedContent?.components.assessments.map((assessment) => (
                  <div key={assessment.id} className="flex justify-between items-center">
                    <div>
                      <h4 className="font-medium">{assessment.title}</h4>
                      <p className="text-sm text-muted-foreground">{assessment.description}</p>
                    </div>
                    <Button variant="outline" size="sm">Start Assessment</Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Webinars and Coaching */}
        <div className="grid gap-6 md:grid-cols-2">
          {/* Webinars */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Upcoming Webinars</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {assignedContent?.components.webinars.map((webinar) => (
                  <div key={webinar.id} className="flex justify-between items-center">
                    <div>
                      <h4 className="font-medium">{webinar.title}</h4>
                      <p className="text-sm text-muted-foreground">
                        {new Date(webinar.scheduledAt).toLocaleDateString()}
                      </p>
                    </div>
                    <Button variant="outline" size="sm">Join</Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Coaching Topics */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Coaching Sessions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {assignedContent?.components.coachingTopics.map((topic) => (
                  <div key={topic.id} className="flex justify-between items-center">
                    <div>
                      <h4 className="font-medium">{topic.name}</h4>
                      <p className="text-sm text-muted-foreground">{topic.description}</p>
                    </div>
                    <Button variant="outline" size="sm">Schedule</Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>


        {/* Stats Overview */}
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Courses</CardTitle>
              <BookOpen className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{courses?.length ?? 0}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Learning Paths</CardTitle>
              <GraduationCap className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{learningPaths?.length ?? 0}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Completed Courses</CardTitle>
              <Award className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {enrollments?.filter((e) => e.completed).length ?? 0}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Upcoming Activities */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarDays className="h-5 w-5" />
              Upcoming Activities
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {/* Sample activities - these would come from an API */}
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium">Leadership Coaching Session</h4>
                  <p className="text-sm text-muted-foreground">2024-02-15</p>
                </div>
                <span className="text-sm text-muted-foreground">Scheduled</span>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium">Complete 360° Assessment</h4>
                  <p className="text-sm text-muted-foreground">2024-02-22</p>
                </div>
                <span className="text-sm text-muted-foreground">Pending</span>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium">Strategic Planning Workshop</h4>
                  <p className="text-sm text-muted-foreground">2024-03-01</p>
                </div>
                <Button size="sm" variant="outline">Register</Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}