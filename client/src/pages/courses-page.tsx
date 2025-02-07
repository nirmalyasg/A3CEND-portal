import { useState } from "react";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { useQuery } from "@tanstack/react-query";
import { Course } from "@shared/schema";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Loader2 } from "lucide-react";

// Interface for learning path components response
interface LearningPathComponents {
  courses: Course[];
  assessments: any[];
  webinars: any[];
  coachingTopics: any[];
}

export default function CoursesPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);

  // Query for all courses (admin only)
  const { data: allCourses, isLoading: isLoadingAllCourses } = useQuery<Course[]>({
    queryKey: ["/api/courses"],
    enabled: user?.isAdmin,
  });

  // For regular users, get only assigned courses from their learning paths
  const { data: learningPathComponents, isLoading: isLoadingComponents } = useQuery<LearningPathComponents>({
    queryKey: [`/api/users/${user?.id}/learning-path-components`],
    enabled: !user?.isAdmin && !!user?.id,
  });

  // Use the appropriate courses based on user type
  const courses = user?.isAdmin ? allCourses : learningPathComponents?.courses || [];
  const isLoading = user?.isAdmin ? isLoadingAllCourses : isLoadingComponents;

  console.log("Current user:", user);
  console.log("Learning path components:", learningPathComponents);
  console.log("Courses to display:", courses);

  return (
    <DashboardLayout>
      <div className="p-6">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold">Courses</h1>
            <p className="text-muted-foreground">
              {user?.isAdmin
                ? "Browse and manage available courses"
                : "Your assigned courses from learning paths"
              }
            </p>
          </div>
        </div>

        {isLoading ? (
          <div className="flex justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : !courses || courses.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-muted-foreground">
              {user?.isAdmin
                ? "No courses have been created yet"
                : "You don't have any courses assigned in your learning paths"
              }
            </p>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {courses.map((course) => (
              <Card key={course.id}>
                <CardHeader>
                  <CardTitle>{course.title}</CardTitle>
                  <CardDescription>{course.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2 text-sm">
                    <p><span className="font-medium">Category:</span> {course.category}</p>
                    <p><span className="font-medium">Difficulty:</span> {course.difficulty}</p>
                    <p><span className="font-medium">Format:</span> {course.format}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}