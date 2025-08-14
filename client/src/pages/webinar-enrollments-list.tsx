import { useState, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, ArrowLeft, Calendar, Users, Video, Clock } from "lucide-react";
import AssignWebinarForm from "@/components/webinars/AssignWebinarForm";
import { format } from "date-fns";

// Define types
interface Webinar {
  id: number;
  title: string;
  description: string;
  format: "live" | "recorded" | "hybrid";
  scheduledAt: string;
  duration: number;
  presenterId: number;
  maxParticipants?: number;
  skillIds: number[];
  prerequisites?: {
    requiredSkills: number[];
    recommendedSkills: number[];
    requiredLevel?: number;
  };
  materials?: {
    name: string;
    url?: string;
  }[];
  registrationDeadline?: string;
  meetingType?: string;
  meetingUrl?: string;
  meetingId?: string;
  meetingPassword?: string;
  calendarEventId?: string;
  attendees?: string[];
  cohorts?: number[];
}

interface WebinarEnrollment {
  id: number;
  webinarId: number;
  employeeId: string;
  status: string;
  attendanceStatus?: string;
  feedbackProvided: boolean;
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

function formatDateTime(dateString: string) {
  return format(new Date(dateString), "MMM d, yyyy 'at' h:mm a");
}

function getStatusBadge(status: string) {
  switch (status) {
    case "registered":
      return <Badge variant="outline">Registered</Badge>;
    case "attended":
      return <Badge className="bg-green-500 text-white">Attended</Badge>;
    case "no_show":
      return <Badge variant="destructive">No Show</Badge>;
    case "waitlisted":
      return <Badge variant="secondary">Waitlisted</Badge>;
    case "cancelled":
      return <Badge variant="destructive">Cancelled</Badge>;
    default:
      return <Badge variant="outline">{status}</Badge>;
  }
}

function getAttendanceStatusBadge(status: string | undefined) {
  if (!status) return null;
  
  switch (status) {
    case "attended":
      return <Badge className="bg-green-500 text-white">Attended</Badge>;
    case "no_show":
      return <Badge variant="destructive">No Show</Badge>;
    case "partial":
      return <Badge variant="secondary">Partial Attendance</Badge>;
    default:
      return <Badge variant="outline">{status}</Badge>;
  }
}

export default function WebinarEnrollmentsList() {
  const params = useParams<{ id: string }>();
  const webinarId = params.id ? parseInt(params.id) : 0;
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();
  const [enrollments, setEnrollments] = useState<WebinarEnrollment[]>([]);

  // Fetch the webinar details
  const { data: webinarData, isLoading: loadingWebinar } = useQuery<Webinar>({
    queryKey: [`/api/webinars/${webinarId}`],
    enabled: !!webinarId && user?.isAdmin === true,
  });

  // Fetch enrollments for this webinar
  const { data: enrollmentsData, isLoading: loadingEnrollments } = useQuery<WebinarEnrollment[]>({
    queryKey: [`/api/enrollments/webinars/${webinarId}`],
    enabled: !!webinarId && user?.isAdmin === true,
  });

  useEffect(() => {
    if (enrollmentsData) {
      setEnrollments(enrollmentsData);
    }
  }, [enrollmentsData]);

  const isLoading = loadingWebinar || loadingEnrollments;

  if (isLoading) {
    return (
      <ModernDashboardLayout>
        <div className="flex justify-center items-center min-h-[50vh]">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </ModernDashboardLayout>
    );
  }

  if (!webinarData) {
    return (
      <ModernDashboardLayout>
        <div className="p-6">
          <Button
            variant="ghost"
            onClick={() => setLocation("/webinars")}
            className="mb-4"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Webinars
          </Button>
          <div className="text-center py-8">
            <p className="text-muted-foreground">Webinar not found</p>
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
            onClick={() => setLocation(`/webinars/${webinarId}`)}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Webinar
          </Button>
          <AssignWebinarForm 
            webinarId={webinarId} 
            onAssignmentSuccess={() => {
              // Refresh the enrollments list after successfully assigning
              // The query will automatically be invalidated in the form
            }}
          />
        </div>

        <div className="space-y-6">
          <div>
            <h1 className="text-3xl font-bold">
              {webinarData.title || "Webinar"} - Registrations
            </h1>
            <p className="text-muted-foreground mt-2">
              Manage all registrations for this webinar
            </p>
            
            {/* Display webinar details */}
            <div className="mt-4 flex flex-wrap gap-4">
              <div className="bg-muted rounded-md px-3 py-1.5 text-sm flex items-center">
                <Clock className="mr-2 h-4 w-4" />
                <span>
                  Scheduled for {formatDateTime(webinarData.scheduledAt)}
                </span>
              </div>
              
              <div className="bg-muted rounded-md px-3 py-1.5 text-sm flex items-center">
                <Video className="mr-2 h-4 w-4" />
                <span>
                  {webinarData.format.charAt(0).toUpperCase() + webinarData.format.slice(1)} format
                </span>
              </div>
              
              <div className="bg-muted rounded-md px-3 py-1.5 text-sm flex items-center">
                <Clock className="mr-2 h-4 w-4" />
                <span>
                  {webinarData.duration} minutes
                </span>
              </div>

              {webinarData.maxParticipants && (
                <div className="bg-muted rounded-md px-3 py-1.5 text-sm flex items-center">
                  <Users className="mr-2 h-4 w-4" />
                  <span>
                    Max {webinarData.maxParticipants} participants
                  </span>
                </div>
              )}
              
              {webinarData.registrationDeadline && (
                <div className="bg-muted rounded-md px-3 py-1.5 text-sm flex items-center">
                  <Calendar className="mr-2 h-4 w-4" />
                  <span>
                    Registration deadline: {formatDate(webinarData.registrationDeadline)}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Display enrollments */}
          {!enrollments || enrollments.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground">No registrations found for this webinar</p>
              <Button 
                className="mt-4"
                onClick={() => {
                  document.getElementById("assign-webinar-dialog")?.click();
                }}
              >
                <Users className="mr-2 h-4 w-4" />
                Register an Employee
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
                        : enrollment.user?.displayName || enrollment.user?.username || "Unknown User"}
                    </CardTitle>
                    <div className="text-sm text-muted-foreground">
                      {enrollment.employee?.email || enrollment.user?.email || "No email"}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {enrollment.employee?.jobTitle && `${enrollment.employee.jobTitle}`}
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-col gap-4">
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-medium">Registration Status:</span>
                        {getStatusBadge(enrollment.status)}
                      </div>
                      
                      {enrollment.attendanceStatus && (
                        <div className="flex justify-between items-center">
                          <span className="text-sm font-medium">Attendance:</span>
                          {getAttendanceStatusBadge(enrollment.attendanceStatus)}
                        </div>
                      )}
                      
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-medium">Feedback:</span>
                        <div className="text-sm">
                          {enrollment.feedbackProvided ? "Provided" : "Not provided"}
                        </div>
                      </div>
                      
                      <div className="flex flex-col gap-2">
                        <div className="text-sm font-medium">Registered On</div>
                        <div className="text-sm">{formatDate(enrollment.createdAt)}</div>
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
                          description: "Detailed registration management will be available soon.",
                        });
                      }}
                    >
                      Manage Registration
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