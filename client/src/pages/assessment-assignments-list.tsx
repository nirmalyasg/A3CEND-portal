import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { useNavigate, useParams } from "react-router-dom";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, ArrowLeft, UserPlus } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import AssignAssessmentForm from "@/components/assessments/AssignAssessmentForm";

interface AssessmentAssignment {
  id: number;
  assessmentId: number;
  assignedToUserId: number;
  assignedByUserId: number; 
  status: "pending" | "in_progress" | "completed" | "expired";
  completedAt: string | null;
  expiresAt: string | null;
  createdAt: string | null;
  assignedToUser?: {
    id: number;
    username: string;
    email: string;
    displayName: string;
  };
  assignedByUser?: {
    id: number;
    username: string;
    email: string;
  };
  assessment?: {
    id: number;
    title: string;
    description: string;
  };
}

interface Assessment {
  id: number;
  title: string;
  description: string;
  is360Assessment: boolean;
  maxRespondents: number;
  responseDeadline: string | null;
}

function formatDate(dateString: string | null) {
  if (!dateString) return "N/A";
  return new Date(dateString).toLocaleDateString();
}

function getStatusBadge(status: string) {
  switch (status) {
    case "pending":
      return <Badge variant="outline">Pending</Badge>;
    case "in_progress":
      return <Badge variant="secondary">In Progress</Badge>;
    case "completed":
      return <Badge className="bg-green-500 text-white">Completed</Badge>;
    case "expired":
      return <Badge variant="destructive">Expired</Badge>;
    default:
      return <Badge variant="outline">{status}</Badge>;
  }
}

export default function AssessmentAssignmentsList() {
  const params = useParams<{ id: string }>();
  const assessmentId = params.id ? parseInt(params.id) : 0;
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const [assignments, setAssignments] = useState<AssessmentAssignment[]>([]);

  // Fetch the assessment details
  const { data: assessmentData, isLoading: loadingAssessment } = useQuery<{ success: boolean, data: Assessment }>({
    queryKey: [`/api/assessments/${assessmentId}`],
    enabled: !!assessmentId && user?.isAdmin === true,
  });

  const assessment = assessmentData?.data;

  // Fetch all assignments manually since we don't have a direct endpoint for this
  useEffect(() => {
    async function fetchAssignments() {
      if (!assessmentId || !user?.isAdmin) return;
      
      try {
        // Get all users
        const usersResponse = await apiRequest('/api/users', { method: 'GET' });
        const users = await usersResponse.json();
        
        if (!users || !Array.isArray(users)) {
          console.error('Failed to fetch users');
          return;
        }
        
        // For each user, check if they have an assignment for this assessment
        const assignmentPromises = users.map(async (user) => {
          try {
            const response = await fetch(
              `/api/assessments-360/${assessmentId}/assignment`,
              {
                method: 'GET',
                headers: {
                  'Content-Type': 'application/json',
                },
                credentials: 'include',
              }
            );
            
            if (response.ok) {
              const data = await response.json();
              if (data.success && data.data) {
                return data.data;
              }
            }
            return null;
          } catch (err) {
            console.error(`Error fetching assignment for user ${user.id}:`, err);
            return null;
          }
        });
        
        const results = await Promise.all(assignmentPromises);
        const validAssignments = results.filter(a => a !== null) as AssessmentAssignment[];
        setAssignments(validAssignments);
      } catch (error) {
        console.error('Error fetching assignments:', error);
        toast({
          title: 'Error',
          description: 'Failed to fetch assignments',
          variant: 'destructive',
        });
      }
    }
    
    fetchAssignments();
  }, [assessmentId, user, toast]);

  if (loadingAssessment) {
    return (
      <DashboardLayout>
        <div className="flex justify-center items-center min-h-[50vh]">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </DashboardLayout>
    );
  }

  if (!assessment) {
    return (
      <DashboardLayout>
        <div className="p-6">
          <Button
            variant="ghost"
            onClick={() => navigate("/assessments")}
            className="mb-4"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Assessments
          </Button>
          <div className="text-center py-8">
            <p className="text-muted-foreground">Assessment not found</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="p-6">
        <div className="flex justify-between items-center mb-6">
          <Button
            variant="ghost"
            onClick={() => navigate(`/assessments/${assessmentId}`)}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Assessment
          </Button>
          {assessment.is360Assessment && (
            <AssignAssessmentForm 
              assessmentId={assessmentId} 
              onAssignmentSuccess={() => {
                // Refresh the assignments list after successfully assigning
                window.location.reload();
              }}
            />
          )}
        </div>

        <div className="space-y-6">
          <div>
            <h1 className="text-3xl font-bold">
              {assessment.title || "Assessment"} - Assignments
            </h1>
            <p className="text-muted-foreground mt-2">
              Manage all user assignments for this assessment
            </p>
          </div>

          {assignments.length === 0 ? (
            <div className="text-center py-12 border rounded-lg">
              <UserPlus className="mx-auto h-12 w-12 text-muted-foreground" />
              <h3 className="mt-4 text-lg font-medium">No assignments found</h3>
              <p className="mt-2 text-muted-foreground">
                Use the "Assign Assessment" button to assign this assessment to users
              </p>
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {assignments.map((assignment) => (
                <Card key={assignment.id} className="flex flex-col">
                  <CardHeader>
                    <CardTitle className="text-lg">
                      {assignment.assignedToUser?.displayName || 
                       assignment.assignedToUser?.username || 
                       "Unknown User"}
                    </CardTitle>
                    <CardDescription>
                      {assignment.assignedToUser?.email || "No email"}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="flex-1">
                    <div className="space-y-4">
                      <div className="flex flex-col gap-2">
                        <div className="text-sm font-medium">Status</div>
                        <div>{getStatusBadge(assignment.status)}</div>
                      </div>
                      {assignment.expiresAt && (
                        <div className="flex flex-col gap-2">
                          <div className="text-sm font-medium">Due Date</div>
                          <div className="text-sm">{formatDate(assignment.expiresAt)}</div>
                        </div>
                      )}
                      <div className="flex flex-col gap-2">
                        <div className="text-sm font-medium">Assigned On</div>
                        <div className="text-sm">{formatDate(assignment.createdAt)}</div>
                      </div>
                    </div>
                  </CardContent>
                  <CardFooter>
                    <Button 
                      variant="outline" 
                      className="w-full"
                      onClick={() => navigate(`/assessment-assignments/${assignment.id}`)}
                    >
                      Manage Assessment
                    </Button>
                  </CardFooter>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}