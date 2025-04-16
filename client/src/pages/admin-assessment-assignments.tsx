import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, ClipboardList, Search } from "lucide-react";
import { Input } from "@/components/ui/input";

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

export default function AdminAssessmentAssignments() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const [assignments, setAssignments] = useState<AssessmentAssignment[]>([]);
  const [filteredAssignments, setFilteredAssignments] = useState<AssessmentAssignment[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  // Fetch all assignments created by the admin
  useEffect(() => {
    async function fetchAssignments() {
      if (!user?.isAdmin) return;
      
      try {
        setIsLoading(true);
        console.log('Fetching assignments created by this admin');
        
        // Fetch assignments created by the admin
        const response = await fetch('/api/assessments-360/admin-assignments', {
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
          setFilteredAssignments(result.data);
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
      } finally {
        setIsLoading(false);
      }
    }
    
    fetchAssignments();
  }, [user, toast]);

  // Filter assignments based on search term
  useEffect(() => {
    if (!searchTerm.trim()) {
      setFilteredAssignments(assignments);
      return;
    }

    const searchLower = searchTerm.toLowerCase();
    const filtered = assignments.filter(assignment => {
      // Search by learner name/username
      const learnerName = assignment.assignedToUser?.displayName?.toLowerCase() || '';
      const learnerUsername = assignment.assignedToUser?.username?.toLowerCase() || '';
      const learnerEmail = assignment.assignedToUser?.email?.toLowerCase() || '';
      
      // Search by assessment title
      const assessmentTitle = assignment.assessment?.title?.toLowerCase() || '';
      
      return learnerName.includes(searchLower) || 
             learnerUsername.includes(searchLower) || 
             learnerEmail.includes(searchLower) ||
             assessmentTitle.includes(searchLower);
    });
    
    setFilteredAssignments(filtered);
  }, [searchTerm, assignments]);

  if (!user?.isAdmin) {
    return (
      <DashboardLayout>
        <div className="p-6 text-center">
          <p className="text-lg text-muted-foreground">You don't have permission to view this page.</p>
        </div>
      </DashboardLayout>
    );
  }

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex justify-center items-center min-h-[50vh]">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="p-6">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold mb-2">My Assessment Assignments</h1>
            <p className="text-muted-foreground">
              View all assessment assignments you have created
            </p>
          </div>
          <Button onClick={() => navigate("/assessments")}>
            View All Assessments
          </Button>
        </div>

        {/* Search box */}
        <div className="relative mb-6">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by learner name, email, or assessment title..."
            className="pl-10"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        {filteredAssignments.length === 0 ? (
          <div className="text-center py-12 border rounded-lg">
            <ClipboardList className="mx-auto h-12 w-12 text-muted-foreground" />
            <h3 className="mt-4 text-lg font-medium">No assignments found</h3>
            {searchTerm ? (
              <p className="mt-2 text-muted-foreground">
                No assignments match your search criteria
              </p>
            ) : (
              <p className="mt-2 text-muted-foreground">
                You haven't assigned any assessments yet
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            {/* Group assignments by assessment */}
            {Object.entries(
              filteredAssignments.reduce((groups, assignment) => {
                const assessmentTitle = assignment.assessment?.title || "Unknown Assessment";
                if (!groups[assessmentTitle]) {
                  groups[assessmentTitle] = [];
                }
                groups[assessmentTitle].push(assignment);
                return groups;
              }, {} as Record<string, AssessmentAssignment[]>)
            ).map(([assessmentTitle, groupAssignments]) => (
              <div key={assessmentTitle} className="space-y-4">
                <h2 className="text-xl font-semibold">{assessmentTitle}</h2>
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {groupAssignments.map((assignment) => (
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
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}