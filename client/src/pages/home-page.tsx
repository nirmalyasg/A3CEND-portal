import DashboardLayout from "@/components/layout/dashboard-layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";
import { Course, Enrollment, LearningPath } from "@shared/schema";
import { Progress } from "@/components/ui/progress";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { BookOpen, GraduationCap, Award } from "lucide-react";

export default function HomePage() {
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

        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Your Progress</CardTitle>
              <CardDescription>Track your course completion</CardDescription>
            </CardHeader>
            <CardContent>
              {enrollments?.map((enrollment) => {
                const course = courses?.find((c) => c.id === enrollment.courseId);
                if (!course) return null;

                return (
                  <div key={enrollment.id} className="mb-4">
                    <div className="flex justify-between mb-1">
                      <span className="text-sm font-medium">{course.title}</span>
                      <span className="text-sm text-muted-foreground">
                        {enrollment.progress}%
                      </span>
                    </div>
                    <Progress value={enrollment.progress} />
                  </div>
                );
              })}
              <Button asChild className="w-full mt-4">
                <Link href="/courses">Browse Courses</Link>
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Learning Paths</CardTitle>
              <CardDescription>Recommended paths for your career</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {learningPaths?.slice(0, 3).map((path) => (
                  <div key={path.id} className="flex items-center">
                    <div className="flex-1">
                      <h4 className="text-sm font-medium">{path.title}</h4>
                      <p className="text-sm text-muted-foreground">{path.description}</p>
                    </div>
                  </div>
                ))}
                <Button asChild variant="outline" className="w-full">
                  <Link href="/learning-paths">View All Paths</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
