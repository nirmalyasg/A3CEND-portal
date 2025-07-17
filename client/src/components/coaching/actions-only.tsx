import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/use-auth';
import { useNavigate } from 'react-router-dom';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Loader2, 
  Target, 
  Plus, 
  Edit,
  Calendar,
  User,
  FileText,
  ExternalLink,
  Search,
  CheckCircle2,
  Circle
} from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { apiRequest } from '@/lib/queryClient';
import { Input } from '@/components/ui/input';

interface ActionItem {
  id: number;
  content: string;
  noteType: 'note' | 'action_item';
  timestamp: string;
  isPrivate: boolean;
  actionDueDate?: string;
  actionCompleted: boolean;
  actionAssignee?: string;
  resourceLink?: string;
  author_displayName?: string;
  learner_displayName?: string;
  sessionTopic?: string;
  sessionScheduledAt?: string;
}

export default function ActionsOnly() {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');

  // Query for actions
  const { data: notesResponse, isLoading } = useQuery<{ success: boolean; data: ActionItem[] }>({
    queryKey: ['/api/direct-notes'],
    enabled: !!user,
  });

  const actions = notesResponse?.data?.filter(note => note.noteType === 'action_item') || [];

  // Filter actions based on search
  const filteredActions = actions.filter(action => 
    action.content.toLowerCase().includes(searchTerm.toLowerCase()) ||
    action.sessionTopic?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    action.learner_displayName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    action.actionAssignee?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Toggle action completion
  const toggleActionMutation = useMutation({
    mutationFn: async (data: { id: number; completed: boolean }) => {
      return apiRequest(`/api/coach/notes/${data.id}`, {
        method: 'PUT',
        body: { actionCompleted: data.completed },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/direct-notes'] });
      toast({ title: 'Action updated successfully' });
    },
    onError: (error: any) => {
      toast({ title: 'Error updating action', description: error.message, variant: 'destructive' });
    },
  });

  const handleToggleAction = (actionId: number, currentStatus: boolean) => {
    toggleActionMutation.mutate({ id: actionId, completed: !currentStatus });
  };

  const getStatusColor = (completed: boolean) => {
    return completed ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Action Items</h1>
          <p className="text-muted-foreground">
            Track and manage coaching action items and follow-ups
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => navigate('/coach-dashboard?tab=notes')} variant="outline">
            <FileText className="h-4 w-4 mr-2" />
            View Notes
          </Button>
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search action items..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Actions List */}
      {isLoading ? (
        <div className="flex justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      ) : filteredActions.length === 0 ? (
        <Card>
          <CardContent className="text-center py-8">
            <Target className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No action items found</h3>
            <p className="text-muted-foreground">
              {searchTerm ? 'No action items match your search criteria.' : 'No action items available yet.'}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredActions.map((action) => (
            <Card key={action.id}>
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <CardTitle className="flex items-center gap-2">
                      <button
                        onClick={() => handleToggleAction(action.id, action.actionCompleted)}
                        className="flex items-center gap-2 hover:opacity-80"
                      >
                        {action.actionCompleted ? (
                          <CheckCircle2 className="h-5 w-5 text-green-600" />
                        ) : (
                          <Circle className="h-5 w-5 text-gray-400" />
                        )}
                      </button>
                      <span className={action.actionCompleted ? 'line-through text-muted-foreground' : ''}>
                        {action.sessionTopic || 'Action Item'}
                      </span>
                    </CardTitle>
                    <CardDescription className="mt-1">
                      <div className="flex items-center gap-4 text-sm">
                        {action.learner_displayName && (
                          <span className="flex items-center gap-1">
                            <User className="h-4 w-4" />
                            {action.learner_displayName}
                          </span>
                        )}
                        <span className="flex items-center gap-1">
                          <Calendar className="h-4 w-4" />
                          {format(parseISO(action.timestamp), 'MMM dd, yyyy at HH:mm')}
                        </span>
                        {action.actionAssignee && (
                          <span className="text-sm text-blue-600">
                            Assigned to: {action.actionAssignee}
                          </span>
                        )}
                        <Badge className={getStatusColor(action.actionCompleted)}>
                          {action.actionCompleted ? 'Completed' : 'Pending'}
                        </Badge>
                      </div>
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className={`whitespace-pre-wrap text-sm ${action.actionCompleted ? 'line-through text-muted-foreground' : ''}`}>
                    {action.content}
                  </div>
                  
                  {action.actionDueDate && (
                    <div className="flex items-center gap-2 text-sm text-orange-600">
                      <Calendar className="h-4 w-4" />
                      Due: {format(parseISO(action.actionDueDate), 'MMM dd, yyyy')}
                    </div>
                  )}
                  
                  {action.resourceLink && (
                    <div className="flex items-center gap-2 text-sm text-blue-600">
                      <ExternalLink className="h-4 w-4" />
                      <a 
                        href={action.resourceLink} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="hover:underline"
                      >
                        View Resource
                      </a>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}