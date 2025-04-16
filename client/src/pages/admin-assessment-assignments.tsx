import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { EyeIcon, FileTextIcon } from 'lucide-react';
import { Link } from 'wouter';
import DashboardLayout from '@/components/layout/dashboard-layout';

// Define types for our assessment data
type AssessmentAssignment = {
  id: number;
  createdAt: string;
  updatedAt: string;
  status: 'pending' | 'in_progress' | 'completed' | 'expired';
  completedAt: string | null;
  expiresAt: string | null;
  assessmentId: number;
  assignedToUserId: number;
  assignedByUserId: number;
  assessment?: {
    id: number;
    title: string;
    type: string;
  };
  assignedToUser?: {
    id: number;
    displayName: string | null;
    email: string;
  };
  assignedByUser?: {
    id: number;
    displayName: string | null;
    email: string;
  };
};

const AdminAssessmentAssignments: React.FC = () => {
  const { toast } = useToast();
  
  // Fetch assessment assignments made by the admin
  const { data, isLoading, error } = useQuery<{ success: boolean; data: AssessmentAssignment[] }>({
    queryKey: ['/api/assessments-360/admin-assignments'],
    retry: 1,
  });

  const assignments = data?.success ? data.data : [];

  // Handle status display with color coding
  const getStatusBadge = (status: string) => {
    switch(status) {
      case 'pending':
        return <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200">Pending</Badge>;
      case 'in_progress':
        return <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">In Progress</Badge>;
      case 'completed':
        return <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">Completed</Badge>;
      case 'expired':
        return <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">Expired</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  // Format date for display
  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'N/A';
    return format(new Date(dateString), 'MMM d, yyyy');
  };

  if (error) {
    toast({
      title: 'Error',
      description: 'Failed to load assessment assignments. Please try again.',
      variant: 'destructive',
    });
  }

  return (
    <DashboardLayout>
      <div className="container mx-auto p-6">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">My Assigned Assessments</h1>
          <p className="text-gray-600">View all assessment assignments you have created for learners</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Assessment Assignments</CardTitle>
            <CardDescription>
              A list of all assessments you have assigned to learners
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex justify-center py-8">
                <LoadingSpinner size="lg" />
              </div>
            ) : assignments && assignments.length > 0 ? (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Assessment</TableHead>
                      <TableHead>Assigned To</TableHead>
                      <TableHead>Date Assigned</TableHead>
                      <TableHead>Due Date</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {assignments.map((assignment) => (
                      <TableRow key={assignment.id}>
                        <TableCell className="font-medium">
                          {assignment.assessment?.title || `Assessment #${assignment.assessmentId}`}
                        </TableCell>
                        <TableCell>
                          {assignment.assignedToUser?.displayName || assignment.assignedToUser?.email || `User #${assignment.assignedToUserId}`}
                        </TableCell>
                        <TableCell>{formatDate(assignment.createdAt)}</TableCell>
                        <TableCell>{formatDate(assignment.expiresAt)}</TableCell>
                        <TableCell>{getStatusBadge(assignment.status)}</TableCell>
                        <TableCell>
                          <div className="flex space-x-2">
                            <Link href={`/assessments/assignments/${assignment.id}`}>
                              <Button size="sm" variant="outline" className="flex items-center">
                                <EyeIcon className="w-4 h-4 mr-1" /> View
                              </Button>
                            </Link>
                            {assignment.status === 'completed' && (
                              <Link href={`/assessments/assignments/${assignment.id}/report`}>
                                <Button size="sm" variant="outline" className="flex items-center">
                                  <FileTextIcon className="w-4 h-4 mr-1" /> Report
                                </Button>
                              </Link>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                <p>No assessment assignments found. Assign an assessment to see it here.</p>
                <Link href="/assessments">
                  <Button className="mt-4">Go to Assessments</Button>
                </Link>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default AdminAssessmentAssignments;