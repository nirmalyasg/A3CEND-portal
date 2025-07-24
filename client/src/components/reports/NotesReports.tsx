import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  MessageSquare, 
  CheckSquare, 
  AlertCircle, 
  Calendar, 
  Target,
  TrendingUp,
  FileText,
  User
} from 'lucide-react';
import { format } from 'date-fns';

interface NotesReportsProps {
  dateRange: {
    start: string;
    end: string;
  };
}

export default function NotesReports({ dateRange }: NotesReportsProps) {
  // Fetch notes and related data
  const { data: notesResponse, isLoading: notesLoading } = useQuery({
    queryKey: ['/api/coaching-companies/session-notes', dateRange],
  });

  const { data: sessionsResponse } = useQuery({
    queryKey: ['/api/coach/sessions'],
  });

  const { data: engagementsResponse } = useQuery({
    queryKey: ['/api/engagement/engagements'],
  });

  const notes = notesResponse?.data || [];
  const sessions = sessionsResponse?.data || [];
  const engagements = engagementsResponse?.data || [];

  // Calculate notes analytics
  const analytics = useMemo(() => {
    if (!notes.length) return null;

    const total = notes.length;
    const actionItems = notes.filter(n => n.noteType === 'action_item').length;
    const keyPoints = notes.filter(n => n.noteType === 'key_point').length;
    const feedback = notes.filter(n => n.noteType === 'feedback').length;
    const goals = notes.filter(n => n.noteType === 'goal').length;
    const progress = notes.filter(n => n.noteType === 'progress').length;

    // Action item completion tracking
    const completedActions = notes.filter(n => 
      n.noteType === 'action_item' && n.actionCompleted
    ).length;
    const actionCompletionRate = actionItems > 0 ? (completedActions / actionItems) * 100 : 0;

    // Notes by priority
    const highPriority = notes.filter(n => n.priority === 'high').length;
    const mediumPriority = notes.filter(n => n.priority === 'medium').length;
    const lowPriority = notes.filter(n => n.priority === 'low').length;

    // Notes distribution by type
    const noteTypes = {
      action_item: actionItems,
      key_point: keyPoints,
      feedback,
      goal: goals,
      progress,
      note: notes.filter(n => n.noteType === 'note').length,
      other: notes.filter(n => !['action_item', 'key_point', 'feedback', 'goal', 'progress', 'note'].includes(n.noteType)).length
    };

    // Productivity metrics
    const notesPerSession = sessions.length > 0 ? total / sessions.length : 0;
    const actionsPerSession = sessions.length > 0 ? actionItems / sessions.length : 0;

    return {
      total,
      actionItems,
      completedActions,
      actionCompletionRate,
      noteTypes,
      priorityDistribution: {
        high: highPriority,
        medium: mediumPriority,
        low: lowPriority
      },
      notesPerSession,
      actionsPerSession
    };
  }, [notes, sessions]);

  // Enhanced notes data with session and engagement info
  const enhancedNotes = useMemo(() => {
    return notes.map(note => {
      const session = sessions.find(s => s.id === note.sessionId);
      const engagement = engagements.find(e => e.id === note.engagementId);
      
      return {
        ...note,
        session,
        engagement
      };
    });
  }, [notes, sessions, engagements]);

  // Group notes by engagement
  const notesByEngagement = useMemo(() => {
    const grouped = engagements.map(engagement => {
      const engagementNotes = enhancedNotes.filter(n => n.engagementId === engagement.id);
      const actionItems = engagementNotes.filter(n => n.noteType === 'action_item');
      const completedActions = actionItems.filter(n => n.actionCompleted);
      
      return {
        engagement,
        notes: engagementNotes,
        actionItems: actionItems.length,
        completedActions: completedActions.length,
        actionCompletionRate: actionItems.length > 0 ? (completedActions.length / actionItems.length) * 100 : 0
      };
    }).filter(group => group.notes.length > 0);
    
    return grouped;
  }, [enhancedNotes, engagements]);

  if (notesLoading) {
    return (
      <div className="flex items-center justify-center h-48">
        <div className="text-muted-foreground">Loading notes reports...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      {analytics && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Notes</p>
                  <p className="text-2xl font-bold">{analytics.total}</p>
                </div>
                <MessageSquare className="h-8 w-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Action Items</p>
                  <p className="text-2xl font-bold text-orange-600">{analytics.actionItems}</p>
                </div>
                <CheckSquare className="h-8 w-8 text-orange-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Completed Actions</p>
                  <p className="text-2xl font-bold text-green-600">{analytics.completedActions}</p>
                </div>
                <Target className="h-8 w-8 text-green-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Completion Rate</p>
                  <p className="text-2xl font-bold">{analytics.actionCompletionRate.toFixed(1)}%</p>
                </div>
                <TrendingUp className="h-8 w-8 text-purple-500" />
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="actions">Action Items</TabsTrigger>
          <TabsTrigger value="notes">Note Details</TabsTrigger>
          <TabsTrigger value="productivity">Productivity</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          {analytics && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Note Type Distribution</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {Object.entries(analytics.noteTypes)
                    .filter(([type, count]) => count > 0)
                    .map(([type, count]) => (
                      <div key={type} className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-sm capitalize">{type.replace('_', ' ')}</span>
                          <Badge variant="outline">{count}</Badge>
                        </div>
                        <Progress value={(count / analytics.total) * 100} className="h-2" />
                      </div>
                    ))}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Priority Distribution</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm">High Priority</span>
                      <Badge variant="destructive">{analytics.priorityDistribution.high}</Badge>
                    </div>
                    <Progress value={(analytics.priorityDistribution.high / analytics.total) * 100} className="h-2" />
                  </div>
                  
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Medium Priority</span>
                      <Badge variant="secondary">{analytics.priorityDistribution.medium}</Badge>
                    </div>
                    <Progress value={(analytics.priorityDistribution.medium / analytics.total) * 100} className="h-2" />
                  </div>
                  
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Low Priority</span>
                      <Badge variant="outline">{analytics.priorityDistribution.low}</Badge>
                    </div>
                    <Progress value={(analytics.priorityDistribution.low / analytics.total) * 100} className="h-2" />
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </TabsContent>

        <TabsContent value="actions" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Action Items by Engagement</CardTitle>
              <CardDescription>Track action items and completion rates across engagements</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {notesByEngagement.map((group) => (
                  <Card key={group.engagement.id} className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="space-y-2">
                        <h3 className="font-semibold">{group.engagement.title}</h3>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <span>{group.notes.length} total notes</span>
                          <span>{group.actionItems} action items</span>
                          <span>{group.completedActions} completed</span>
                        </div>
                      </div>
                      
                      <div className="text-right space-y-2">
                        <div className="text-lg font-bold">
                          {group.actionCompletionRate.toFixed(0)}%
                        </div>
                        <Progress value={group.actionCompletionRate} className="w-20 h-2" />
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notes" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Recent Notes</CardTitle>
              <CardDescription>Latest notes and action items from coaching sessions</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {enhancedNotes
                  .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                  .slice(0, 20)
                  .map((note) => (
                    <Card key={note.id} className="p-4">
                      <div className="flex items-start justify-between">
                        <div className="space-y-2 flex-1">
                          <div className="flex items-center gap-3">
                            <Badge variant={
                              note.noteType === 'action_item' ? 'default' :
                              note.noteType === 'key_point' ? 'secondary' :
                              note.noteType === 'feedback' ? 'outline' : 'outline'
                            }>
                              {note.noteType?.replace('_', ' ') || 'note'}
                            </Badge>
                            {note.priority && (
                              <Badge variant={
                                note.priority === 'high' ? 'destructive' :
                                note.priority === 'medium' ? 'secondary' : 'outline'
                              }>
                                {note.priority}
                              </Badge>
                            )}
                            {note.noteType === 'action_item' && note.actionCompleted && (
                              <Badge variant="default" className="bg-green-600">
                                Completed
                              </Badge>
                            )}
                          </div>
                          
                          <p className="text-sm">{note.content}</p>
                          
                          <div className="flex items-center gap-4 text-xs text-muted-foreground">
                            <div className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              {format(new Date(note.createdAt), 'MMM dd, yyyy HH:mm')}
                            </div>
                            {note.session && (
                              <div className="flex items-center gap-1">
                                <FileText className="h-3 w-3" />
                                {note.session.topic || 'General Session'}
                              </div>
                            )}
                            {note.engagement && (
                              <div className="flex items-center gap-1">
                                <User className="h-3 w-3" />
                                {note.engagement.title}
                              </div>
                            )}
                          </div>

                          {note.noteType === 'action_item' && note.actionDueDate && (
                            <div className="flex items-center gap-1 text-xs text-orange-600">
                              <AlertCircle className="h-3 w-3" />
                              Due: {format(new Date(note.actionDueDate), 'MMM dd, yyyy')}
                            </div>
                          )}
                        </div>
                      </div>
                    </Card>
                  ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="productivity" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Productivity Metrics</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {analytics && (
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Notes per Session</p>
                      <p className="text-xl font-bold">{analytics.notesPerSession.toFixed(1)}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Actions per Session</p>
                      <p className="text-xl font-bold">{analytics.actionsPerSession.toFixed(1)}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Action Completion</p>
                      <p className="text-xl font-bold text-green-600">{analytics.actionCompletionRate.toFixed(0)}%</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Total Productivity</p>
                      <p className="text-xl font-bold">{(analytics.notesPerSession * analytics.actionCompletionRate / 100).toFixed(1)}</p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Most Active Engagements</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {notesByEngagement
                    .sort((a, b) => b.notes.length - a.notes.length)
                    .slice(0, 5)
                    .map((group) => (
                      <div key={group.engagement.id} className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">{group.engagement.title}</p>
                          <p className="text-sm text-muted-foreground">
                            {group.actionItems} actions, {group.completedActions} done
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold">{group.notes.length}</p>
                          <p className="text-xs text-muted-foreground">
                            {group.actionCompletionRate.toFixed(0)}% completion
                          </p>
                        </div>
                      </div>
                    ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}