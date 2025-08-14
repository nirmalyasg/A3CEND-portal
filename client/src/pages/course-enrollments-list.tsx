import { useState, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, ArrowLeft, Calendar, Users, BookMarked } from "lucide-react";
import AssignCourseForm from "@/components/courses/AssignCourseForm";
import { format } from "date-fns";

// Define types
interface Course {
  id: number;
  title: string;
  description: string;
  category: string;
  difficulty: string;
  format: string;
  skillIds: number[];
  estimatedDuration?: number;
  isActive: boolean;
}

interface CourseEnrollment {
  id: number;
  courseId: number;
  employeeId: string;
  status: string;
  progress: number;
  completedAt: string | null;
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
  employee?: {
    firstName: string;
    lastName: string;
    email: string;
    jobTitle?: string;
  };
  user?: {
    id: number;
    username: string;
    displayName?: string;
    email: string;
  };
}

function formatDate(dateString: string | null) {
  if (!dateString) return "Not set";
  return format(new Date(dateString), "MMM d, yyyy");
}

function getStatusBadge(status: string) {
  switch (status) {
    case "assigned":
      return <Badge variant="outline">Assigned</Badge>;
    case "in_progress":
      return <Badge variant="secondary">In Progress</Badge>;
    case "completed":
      return <Badge className="bg-green-500 text-white">Completed</Badge>;
    case "overdue":
      return <Badge variant="destructive">Overdue</Badge>;
    default:
      return <Badge variant="outline">{status}</Badge>;
  }
}

export default function CourseEnrollmentsList() {
  const params = useParams<{ id: string }>();
  const courseId = params.id ? parseInt(params.id) : 0;
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();
  const [enrollments, setEnrollments] = useState<CourseEnrollment[]>([]);

  // Fetch the course details
  const { data: courseData, isLoading: loadingCourse } = useQuery<Course>({
    queryKey: [`/api/courses/${courseId}`],
    enabled: !!courseId && user?.isAdmin === true,
  });

  // Fetch enrollments for this course
  const { data: enrollmentsData, isLoading: loadingEnrollments } = useQuery<
    CourseEnrollment[]
  >({
    queryKey: [`/api/enrollments/courses/${courseId}`],
    enabled: !!courseId && user?.isAdmin === true,
  });

  useEffect(() => {
    if (enrollmentsData) {
      setEnrollments(enrollmentsData);
    }
  }, [enrollmentsData]);

  const isLoading = loadingCourse || loadingEnrollments;

  if (isLoading) {
    return (
      <ModernDashboardLayout>
        <div className="flex justify-center items-center min-h-[50vh]">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </ModernDashboardLayout>
    );
  }

  if (!courseData) {
    return (
      <ModernDashboardLayout>
        <div className="p-6">
          <Button
            variant="ghost"
            onClick={() => setLocation("/courses")}
            className="mb-4"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Courses
          </Button>
          <div className="text-center py-8">
            <p className="text-muted-foreground">Course not found</p>
          </div>
        </div>
      </ModernDashboardLayout>
    );
  }

  return (
    <ModernDashboardLayout>
      <div className="p-6">
        <div className="flex justify-between items-center mb-6">
          <Button
            variant="ghost"
            onClick={() => setLocation(`/courses/${courseId}`)}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Course
          </Button>
          <AssignCourseForm
            courseId={courseId}
            onAssignmentSuccess={() => {
              // Refresh the enrollments list after successfully assigning
              // The query will automatically be invalidated in the form
            }}
          />
        </div>

        <div className="space-y-6">
          <div>
            <h1 className="text-3xl font-bold">
              {courseData.title || "Course"} - Enrollments
            </h1>
            <p className="text-muted-foreground mt-2">
              Manage all user enrollments for this course
            </p>

            {/* Display course type and category if available */}
            <div className="mt-4 flex flex-wrap gap-4">
              <div className="bg-muted rounded-md px-3 py-1.5 text-sm flex items-center">
                <span className="font-medium mr-2">Format:</span>
                {courseData.format
                  ? courseData.format.charAt(0).toUpperCase() +
                    courseData.format.slice(1)
                  : "N/A"}
              </div>

              <div className="bg-muted rounded-md px-3 py-1.5 text-sm flex items-center">
                <span className="font-medium mr-2">Category:</span>
                {courseData.category}
              </div>

              <div className="bg-muted rounded-md px-3 py-1.5 text-sm flex items-center">
                <span className="font-medium mr-2">Difficulty:</span>
                {courseData.difficulty}
              </div>
            </div>
          </div>

          {/* Display enrollments */}
          {!enrollments || enrollments.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground">
                No enrollments found for this course
              </p>
              <Button
                className="mt-4"
                onClick={() => {
                  document.getElementById("assign-course-dialog")?.click();
                }}
              >
                <Users className="mr-2 h-4 w-4" />
                Enroll an Employee
              </Button>
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {enrollments.map((enrollment) => (
                <Card key={enrollment.id} className="overflow-hidden">
                  <CardHeader className="pb-2">
                    <CardTitle>
                      {enrollment.employee?.firstName
                        ? `${enrollment.employee.firstName} ${enrollment.employee.lastName}`
                        : enrollment.user?.displayName ||
                          enrollment.user?.username ||
                          "Unknown User"}
                    </CardTitle>
                    <div className="text-sm text-muted-foreground">
                      {enrollment.employee?.email ||
                        enrollment.user?.email ||
                        "No email"}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {enrollment.employee?.jobTitle &&
                        `${enrollment.employee.jobTitle}`}
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-col gap-4">
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-medium">Status:</span>
                        {getStatusBadge(enrollment.status)}
                      </div>

                      <div className="flex justify-between items-center">
                        <span className="text-sm font-medium">Progress:</span>
                        <div className="text-sm">{enrollment.progress}%</div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        {enrollment.dueDate && (
                          <div className="flex flex-col gap-2">
                            <div className="text-sm font-medium">Due Date</div>
                            <div className="text-sm">
                              {formatDate(enrollment.dueDate)}
                            </div>
                          </div>
                        )}
                        <div className="flex flex-col gap-2">
                          <div className="text-sm font-medium">Assigned On</div>
                          <div className="text-sm">
                            {formatDate(enrollment.createdAt)}
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                  <CardFooter>
                    <Button
                      variant="outline"
                      className="w-full"
                      onClick={() => {
                        toast({
                          title: "Feature Coming Soon",
                          description:
                            "Detailed enrollment management will be available soon.",
                        });
                      }}
                    >
                      Manage Enrollment
                    </Button>
                  </CardFooter>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </ModernDashboardLayout>
  );
}
