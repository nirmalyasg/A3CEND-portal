
import { useState } from "react";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { useQuery } from "@tanstack/react-query";
import { Course } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Loader2, BookOpen, GraduationCap, ChevronRight, Plus } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import { Link } from "wouter";

export default function CoursesPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = user?.isAdmin;
  const isCoach = user?.userType === 'coach';

  // For admin and coaches, fetch all courses, otherwise fetch only enrolled courses
  const endpoint = (isAdmin || isCoach) ? "/api/courses" : "/api/courses/enrolled";
  
  const { data: coursesResponse, isLoading } = useQuery<{ success: boolean; data: Course[] }>({
    queryKey: [endpoint],
  });

  // Get courses from response
  const courses = coursesResponse?.success ? coursesResponse.data : [];

  return (
    <DashboardLayout>
      <div className="p-6">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold">
              {isAdmin || isCoach ? "All Courses" : "My Enrolled Courses"}
            </h1>
            <p className="text-muted-foreground">
              {isAdmin || isCoach 
                ? "View and manage all available courses in the system" 
                : "Access your enrolled courses and track your progress"
              }
            </p>
          </div>
          {isAdmin && (
            <Button asChild>
              <Link href="/courses?create=true">
                <Plus className="h-4 w-4 mr-2" />
                Create Course
              </Link>
            </Button>
          )}
        </div>

        {isLoading ? (
          <div className="flex justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : courses.length === 0 ? (
          <Card>
            <CardHeader>
              <CardTitle>
                {isAdmin || isCoach ? "No Courses Available" : "No Enrolled Courses"}
              </CardTitle>
              <CardDescription>
                {isAdmin || isCoach 
                  ? "There are no courses in the system yet. Click 'Create Course' to add one."
                  : "You don't have any courses enrolled yet."
                }
              </CardDescription>
            </CardHeader>
          </Card>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {courses.map((course) => (
              <Card 
                key={course.id}
                className="cursor-pointer hover:shadow-lg transition-all"
                onClick={() => navigate(`/courses/${course.id}`)}
              >
                <CardHeader>
                  <div className="flex justify-between items-start gap-4">
                    <div>
                      <CardTitle className="text-lg">{course.title}</CardTitle>
                      <CardDescription className="line-clamp-2 mt-1">
                        {course.description}
                      </CardDescription>
                    </div>
                    {course.category && (
                      <Badge variant="outline" className="whitespace-nowrap">
                        {course.category}
                      </Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm">
                      <BookOpen className="h-4 w-4 text-muted-foreground" />
                      <span>Format: {course.format?.replace('-', ' ')}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <GraduationCap className="h-4 w-4 text-muted-foreground" />
                      <span>Difficulty: {course.difficulty}</span>
                    </div>
                  </div>
                </CardContent>
                <CardFooter className="border-t pt-4 flex justify-between">
                  <span className="text-sm">
                    {course.estimatedDuration} minutes
                  </span>
                  <Button variant="ghost" size="sm">
                    View Course <ChevronRight className="ml-2 h-4 w-4" />
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
