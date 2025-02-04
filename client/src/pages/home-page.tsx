import DashboardLayout from "@/components/layout/dashboard-layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";
import { Course, Enrollment, LearningPath } from "@shared/schema";
import { Progress } from "@/components/ui/progress";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { BookOpen, GraduationCap, Award, CalendarDays } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";

export default function HomePage() {
  const { user } = useAuth();
  const { data: enrollments } = useQuery<Enrollment[]>({
    queryKey: ["/api/enrollments"],
  });

  const { data: courses } = useQuery<Course[]>({
    queryKey: ["/api/courses"],
  });

  const { data: learningPaths } = useQuery<LearningPath[]>({
    queryKey: ["/api/learning-paths"],
  });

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
              <div>
                <h3 className="font-semibold mb-4">Learning Progress</h3>
                <div className="space-y-4">
                  {enrollments?.map((enrollment) => {
                    const course = courses?.find((c) => c.id === enrollment.courseId);
                    if (!course) return null;

                    return (
                      <div key={enrollment.id} className="space-y-1.5">
                        <div className="flex justify-between text-sm">
                          <span>{course.title}</span>
                          <span className="text-muted-foreground">{enrollment.progress}%</span>
                        </div>
                        <Progress value={enrollment.progress} className="h-2" />
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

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