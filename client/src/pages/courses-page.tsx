import { useState } from "react";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Course } from "@shared/schema";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Loader2,
  BookOpen,
  GraduationCap,
  ChevronRight,
  Plus,
  Edit,
  Trash,
  Clock,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

export default function CoursesPage() {
  return (
    <DashboardLayout>
      <CourseCards />
    </DashboardLayout>
  );
}

export const CourseCards = ({ learnerId }: { learnerId?: number }) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = user?.isAdmin;
  const isCoach = user?.userType === "coach";
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Alert dialog state for course deletion
  const [isAlertDialogOpen, setIsAlertDialogOpen] = useState(false);
  const [courseToDelete, setCourseToDelete] = useState<number | null>(null);

  console.log({learnerId})
  // For admin and coaches, fetch all courses, otherwise fetch only enrolled courses
  const endpoint =
    isAdmin || isCoach ? "/api/courses" : "/api/courses/enrolled";

  const { data: coursesResponse, isLoading } = useQuery<{
    success: boolean;
    data: Course[];
  }>({
    queryKey: [endpoint, learnerId ?? ""],
    queryFn: async () => {
      return await apiRequest(
        learnerId ? `/api/courses/enrolled?learnerId=${learnerId}` : endpoint,
      );
    },
  });

  // Delete course mutation
  const deleteCourse = useMutation({
    mutationFn: async (courseId: number) => {
      console.log("Deleting course ID:", courseId);
      try {
        const response = await apiRequest(`/api/courses/${courseId}`, {
          method: "DELETE",
        });
        console.log("Delete response:", response);
        return { response, courseId, success: true };
      } catch (error) {
        console.error("Delete request failed:", error);
        return {
          response: {
            success: false,
            message: error instanceof Error ? error.message : "Unknown error",
          },
          courseId,
          success: false,
        };
      }
    },
    onSuccess: (data) => {
      const { response, courseId: deletedCourseId, success } = data;
      console.log("Delete success response:", response);

      if (!success || !response.success) {
        toast({
          title: "Deletion failed",
          description:
            response.message ||
            "The server reported failure to delete the course.",
          variant: "destructive",
        });
        return;
      }

      toast({
        title: "Course deleted",
        description:
          response.message || "The course has been successfully deleted.",
        variant: "default",
      });

      // STEP 1: Update all caches that may contain this course
      // First update the all courses endpoint cache
      queryClient.setQueryData(["/api/courses"], (oldData: any) => {
        if (!oldData || !oldData.success || !oldData.data) return oldData;
        return {
          ...oldData,
          data: oldData.data.filter(
            (course: any) => course.id !== deletedCourseId,
          ),
        };
      });

      // Then update the enrolled courses endpoint cache
      queryClient.setQueryData(["/api/courses/enrolled"], (oldData: any) => {
        if (!oldData || !oldData.success || !oldData.data) return oldData;
        return {
          ...oldData,
          data: oldData.data.filter(
            (course: any) => course.id !== deletedCourseId,
          ),
        };
      });

      // Also remove this specific course from the cache if it exists
      queryClient.removeQueries({
        queryKey: ["/api/courses", deletedCourseId],
      });

      // STEP 2: Force all related queries to refetch to ensure data consistency
      queryClient.invalidateQueries({ queryKey: ["/api/courses"] });
      queryClient.invalidateQueries({ queryKey: ["/api/courses/enrolled"] });
      queryClient.invalidateQueries({ queryKey: ["/api/learning-paths"] }); // Learning paths may contain this course

      console.log(
        `Course ${deletedCourseId} removed from cache and all related queries invalidated`,
      );

      setIsAlertDialogOpen(false);
      setCourseToDelete(null);
    },
    onError: (error: Error) => {
      console.error("Course deletion error:", error);
      toast({
        title: "Error",
        description: `Failed to delete course: ${error.message}`,
        variant: "destructive",
      });

      // Make sure the dialog closes even on error
      setIsAlertDialogOpen(false);
    },
  });

  // Function to handle delete button click
  const handleDeleteClick = (e: React.MouseEvent, courseId: number) => {
    e.stopPropagation(); // Prevent card click navigation
    setCourseToDelete(courseId);
    setIsAlertDialogOpen(true);
  };

  // Function to confirm deletion
  const confirmDelete = () => {
    if (courseToDelete) {
      deleteCourse.mutate(courseToDelete);
    }
  };

  // Get courses from response
  const courses = coursesResponse?.success ? coursesResponse.data : [];

  return (
    <>
      {" "}
      <div className="space-y-8">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold">
              {isAdmin || isCoach ? "All Courses": learnerId?"Assigned Courses": "My Enrolled Courses"}
            </h1>
            <p className="text-muted-foreground mt-1">
              {isAdmin || isCoach
                ? "View and manage all available courses in the system":learnerId?"View enrolled courses for this learner"
                : "Access your enrolled courses and track your progress"}
            </p>
          </div>
          {isAdmin && (
            <Button onClick={() => navigate("/courses/create")}>
              <Plus className="h-4 w-4 mr-2" />
              Create Course
            </Button>
          )}
        </div>

        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : courses.length === 0 ? (
          <Card className="py-12">
            <CardHeader className="text-center">
              <CardTitle className="text-lg">
                {isAdmin || isCoach
                  ? "No Courses Available" 
                  : "No Enrolled Courses"}
              </CardTitle>
              <CardDescription>
                {isAdmin || isCoach
                  ? "There are no courses in the system yet. Click 'Create Course' to add one.":learnerId
                  ?"Learner has no enrolled courses yet.": "You don't have any courses enrolled yet."}
              </CardDescription>
            </CardHeader>
          </Card>
        ) : (
          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {courses.map((course) => (
              <Card
                key={course.id}
                className="cursor-pointer hover:shadow-lg transition-all relative pb-12 overflow-hidden"
                onClick={() => navigate(`/courses/${course.id}?tab=coachees`)}
              >
                {isAdmin && (
                  <div
                    className="absolute bottom-4 right-4 flex gap-2 z-10"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Button
                      variant="outline"
                      size="icon"
                      className="rounded-full h-9 w-9 bg-white shadow-sm hover:bg-[#e6f7fa] p-0"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/courses/${course.id}/edit`);
                      }}
                      title="Edit course"
                    >
                      <Edit className="h-4 w-4 text-[#00a2b8]" />
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      className="rounded-full h-9 w-9 bg-white shadow-sm hover:bg-[#fff0f0] p-0"
                      onClick={(e) => handleDeleteClick(e, course.id)}
                      title="Delete course"
                    >
                      <Trash className="h-4 w-4 text-[#f07376]" />
                    </Button>
                  </div>
                )}

                <div className={`bg-[#00a2b8] p-6 mb-4`}>
                  <h3
                    className="text-lg font-semibold text-white truncate"
                    title={course.title}
                  >
                    {course.title}
                  </h3>
                  {course.category && (
                    <Badge
                      variant="outline"
                      className="whitespace-nowrap max-w-[140px] truncate mt-3 bg-white text-[#00a2b8] border-white"
                    >
                      {course.category}
                    </Badge>
                  )}
                </div>

                <CardHeader className="pt-0 pb-4">
                  <CardDescription className="line-clamp-3 break-words max-w-full overflow-hidden text-sm leading-relaxed">
                    {course.description}
                  </CardDescription>
                </CardHeader>

                <CardFooter className="border-t pt-4 flex justify-between items-center absolute bottom-0 left-0 right-0 bg-white">
                  <span className="text-sm flex items-center whitespace-nowrap">
                    <Clock className="h-4 w-4 mr-1 opacity-70 shrink-0" />
                    {course.estimatedDuration} minutes
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-sm font-medium text-[#00a2b8] hover:text-[#00a2b8]/80 px-3 whitespace-nowrap"
                  >
                    View <ChevronRight className="ml-1 h-4 w-4" />
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        )}
      </div>
      {/* Delete confirmation dialog */}
      <AlertDialog open={isAlertDialogOpen} onOpenChange={setIsAlertDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the
              course and all of its content.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-red-600 hover:bg-red-700"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};
