import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { useLocation, useParams } from "wouter";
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
  type: string;
  externalLink?: string | null;
  learningPathIds?: number[];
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
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();
  const [assignments, setAssignments] = useState<AssessmentAssignment[]>([]);

  // Fetch the assessment details
  const { data: assessmentData, isLoading: loadingAssessment } = useQuery<{ success: boolean, data: Assessment }>({
    queryKey: [`/api/assessments/${assessmentId}`],
    enabled: !!assessmentId && user?.isAdmin === true,
  });

  const assessment = assessmentData?.data;

  // Fetch all assignments for this assessment directly
  useEffect(() => {
    async function fetchAssignments() {
      if (!assessmentId || !user?.isAdmin) return;
      
      try {
        console.log('Fetching assignments for assessment ID:', assessmentId);
        
        // Change to a generic GET request that won't get confused by Express routing 
        const response = await fetch(`/api/assessments-360/assignments-by-assessment/${assessmentId}`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          },
          credentials: 'include',
        });
        
        console.log('Response status:', response.status, response.statusText);
        
        if (!response.ok) {
          throw new Error(`Failed to fetch assignments: ${response.status} ${response.statusText}`);
        }
        
        const result = await response.json();
        
        if (result.success && Array.isArray(result.data)) {
          console.log('Fetched assignments:', result.data);
          setAssignments(result.data);
        } else {
          console.error('Invalid response format:', result);
          toast({
            title: 'Error',
            description: 'Invalid data format received from server',
            variant: 'destructive',
          });
        }
      } catch (error) {
        console.error('Error fetching assignments:', error);
        toast({
          title: 'Error',
          description: error instanceof Error ? error.message : 'Failed to fetch assignments',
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
            onClick={() => setLocation("/assessments")}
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
            onClick={() => setLocation(`/assessments/${assessmentId}`)}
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
            
            {/* Display assessment type and external link if available */}
            <div className="mt-4 flex flex-wrap gap-4">
              <div className="bg-muted rounded-md px-3 py-1.5 text-sm flex items-center">
                <span className="font-medium mr-2">Type:</span>
                {assessment.type.charAt(0).toUpperCase() + assessment.type.slice(1)}
              </div>
              
              {assessment.externalLink && (
                <div className="bg-muted rounded-md px-3 py-1.5 text-sm flex items-center">
                  <span className="font-medium mr-2">External Link:</span>
                  <a 
                    href={assessment.externalLink} 
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-500 hover:underline flex items-center"
                  >
                    Access
                    <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="ml-1"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>
                  </a>
                </div>
              )}
              
              {assessment.learningPathIds && assessment.learningPathIds.length > 0 && (
                <div className="bg-muted rounded-md px-3 py-1.5 text-sm flex items-center">
                  <span className="font-medium mr-2">Learning Paths:</span>
                  {assessment.learningPathIds.length} associated
                </div>
              )}
            </div>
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
                      onClick={() => setLocation(`/assessment-assignments/${assignment.id}`)}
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