import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatDistance } from 'date-fns';

interface Respondent {
  id: number;
  respondentName: string;
  respondentEmail: string;
  relationship: string;
  status: 'invited' | 'reminded' | 'in_progress' | 'completed' | 'expired';
  invitedAt: string;
  lastReminderSentAt: string | null;
  reminderCount: number;
  completedAt: string | null;
}

interface RespondentListProps {
  assessmentAssignmentId: number;
}

export function RespondentList({ assessmentAssignmentId }: RespondentListProps) {
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const queryClient = useQueryClient();

  // Fetch respondents
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['/api/assessments-360/assignments', assessmentAssignmentId, 'respondents'],
    queryFn: async () => {
      try {
        console.log(`Fetching respondents for assignment ID: ${assessmentAssignmentId}`);
        const response = await apiRequest(`/api/assessments-360/assignments/${assessmentAssignmentId}`, {
          method: 'GET'
        });
        
        if (response.success && response.data) {
          console.log('Respondents data:', response.data.respondents);
          return response.data.respondents || [];
        }
        throw new Error(response.error || 'Failed to fetch respondents');
      } catch (error) {
        console.error('Error fetching respondents:', error);
        throw error;
      }
    },
    // Force refetch every time component mounts to ensure we always have the latest data
    refetchOnMount: 'always',
    staleTime: 0
  });

  // Send reminder mutation
  const sendReminderMutation = useMutation({
    mutationFn: async (respondentId: number) => {
      const response = await apiRequest(`/api/assessments-360/respondents/${respondentId}/remind`, {
        method: 'POST'
      });
      if (!response.success) {
        throw new Error(response.error || 'Failed to send reminder');
      }
      return response.data;
    },
    onSuccess: () => {
      // Invalidate the respondents query to refresh the data
      queryClient.invalidateQueries({ queryKey: ['/api/assessments-360/assignments', assessmentAssignmentId] });
      setErrorMessage(null);
    },
    onError: (error: Error) => {
      setErrorMessage(error.message);
    }
  });

  const handleRemindClick = (respondentId: number) => {
    sendReminderMutation.mutate(respondentId);
  };

  // Format timestamp for display
  const formatTimestamp = (timestamp: string | null) => {
    if (!timestamp) return 'N/A';
    try {
      return formatDistance(new Date(timestamp), new Date(), { addSuffix: true });
    } catch (e) {
      return 'Invalid date';
    }
  };

  // Helper function to determine the status badge color
  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'invited':
        return <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">Invited</Badge>;
      case 'reminded':
        return <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">Reminded</Badge>;
      case 'in_progress':
        return <Badge variant="outline" className="bg-orange-50 text-orange-700 border-orange-200">In Progress</Badge>;
      case 'completed':
        return <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">Completed</Badge>;
      case 'expired':
        return <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">Expired</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  if (isLoading) {
    return (
      <div className="p-6 text-center">
        <LoadingSpinner size="lg" />
        <p className="mt-2 text-gray-600">Loading respondents...</p>
      </div>
    );
  }

  if (isError) {
    return (
      <Alert variant="destructive" className="my-4">
        <AlertDescription>Failed to load respondents. Please try again later.</AlertDescription>
      </Alert>
    );
  }

  const respondents = data as Respondent[];
  
  if (!respondents || respondents.length === 0) {
    return (
      <div className="p-6 text-center border rounded-lg bg-gray-50">
        <p className="text-gray-500">No respondents have been added yet.</p>
      </div>
    );
  }

  const completedCount = respondents.filter(r => r.status === 'completed').length;
  const responseRate = respondents.length > 0 
    ? Math.round((completedCount / respondents.length) * 100)
    : 0;

  return (
    <div className="bg-white rounded-lg shadow">
      <div className="p-6">
        <h3 className="text-xl font-semibold mb-2">Respondents</h3>
        <p className="text-gray-500 mb-4">People who have been invited to provide feedback</p>
        
        {errorMessage && (
          <Alert variant="destructive" className="mb-4">
            <AlertDescription>{errorMessage}</AlertDescription>
          </Alert>
        )}

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Relationship</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Last Updated</TableHead>
              <TableHead>Reminders</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {respondents.map((respondent) => (
              <TableRow key={respondent.id}>
                <TableCell>{respondent.respondentName}</TableCell>
                <TableCell>{respondent.respondentEmail}</TableCell>
                <TableCell className="capitalize">{respondent.relationship.replace('_', ' ')}</TableCell>
                <TableCell>{getStatusBadge(respondent.status)}</TableCell>
                <TableCell>
                  {respondent.status === 'completed' 
                    ? formatTimestamp(respondent.completedAt)
                    : respondent.status === 'reminded'
                      ? formatTimestamp(respondent.lastReminderSentAt)
                      : formatTimestamp(respondent.invitedAt)
                  }
                </TableCell>
                <TableCell>
                  {respondent.reminderCount > 0 ? (
                    <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">
                      {respondent.reminderCount} {respondent.reminderCount === 1 ? 'reminder' : 'reminders'}
                    </Badge>
                  ) : (
                    <span className="text-gray-400">No reminders</span>
                  )}
                </TableCell>
                <TableCell>
                  {['invited', 'reminded'].includes(respondent.status) && (
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => handleRemindClick(respondent.id)}
                      disabled={sendReminderMutation.isPending}
                    >
                      {sendReminderMutation.isPending && sendReminderMutation.variables === respondent.id ? (
                        <>
                          <LoadingSpinner size="sm" className="mr-1" />
                          Sending...
                        </>
                      ) : (
                        'Remind'
                      )}
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        <div className="mt-4 text-sm text-gray-500">
          {completedCount} of {respondents.length} responded ({responseRate}%)
        </div>
      </div>
    </div>
  );
}