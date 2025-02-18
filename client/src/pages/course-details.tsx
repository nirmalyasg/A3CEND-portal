import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Course, type Skill } from "@shared/schema";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Loader2, ArrowLeft, BookOpen, Clock, Brain, Send, Edit } from "lucide-react";
import { useForm } from "react-hook-form";
import { apiRequest, queryClient } from "@/lib/queryClient";

const COURSE_FORMATS = ["self-paced", "instructor-led", "hybrid"] as const;
const DIFFICULTY_LEVELS = ["beginner", "intermediate", "advanced"] as const;

export default function CourseDetailsPage({ params }: { params: { id: string } }) {
  console.log('CourseDetailsPage rendered with params:', params);
  const [, navigate] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();
  const courseId = parseInt(params.id);
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);

  // Course query
  const { data: course, isLoading: isCourseLoading } = useQuery({
    queryKey: [`/api/courses/${courseId}`],
    enabled: !isNaN(courseId),
  });

  console.log('Course data:', course);

  // Skills query
  const { data: skills } = useQuery<Skill[]>({
    queryKey: ['/api/skill-framework/skills'],
    enabled: !!course?.skillIds,
  });

  const courseSkills = skills?.filter(skill =>
    course?.skillIds?.includes(skill.id)
  ) || [];

  // Loading state
  if (isCourseLoading) {
    return (
      <DashboardLayout>
        <div className="flex justify-center items-center min-h-[50vh]">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </DashboardLayout>
    );
  }

  // Error state
  if (!course) {
    return (
      <DashboardLayout>
        <div className="p-6">
          <Button variant="ghost" onClick={() => navigate("/courses")} className="mb-4">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Courses
          </Button>
          <div className="text-center py-8">
            <p className="text-muted-foreground">Course not found</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="p-6">
        <div className="flex justify-between items-center mb-6">
          <Button variant="ghost" onClick={() => navigate("/courses")}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Courses
          </Button>
        </div>

        <div className="space-y-6">
          {/* Course header */}
          <div>
            <h1 className="text-3xl font-bold">{course.title}</h1>
            <p className="text-muted-foreground mt-2">{course.description}</p>
            {courseSkills.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-4">
                {courseSkills.map((skill) => (
                  <Badge key={skill.id} variant="secondary">
                    {skill.name}
                  </Badge>
                ))}
              </div>
            )}
          </div>

          {/* Course stats */}
          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader className="flex flex-row items-center space-y-0 pb-2">
                <BookOpen className="mr-2 h-4 w-4" />
                <CardTitle className="text-sm font-medium">Format</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {course.format.charAt(0).toUpperCase() + course.format.slice(1)}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center space-y-0 pb-2">
                <Clock className="mr-2 h-4 w-4" />
                <CardTitle className="text-sm font-medium">Duration</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {course.estimatedDuration} minutes
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}