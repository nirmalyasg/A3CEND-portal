import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Loader2, Calendar, Clock, MessageCircle, Check, CalendarClock, FileText, Flag } from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface SessionNoteType {
  id: number;
  sessionId: number;
  authorId: number;
  content: string;
  noteType?: 'note' | 'action_item' | 'feedback' | 'goal' | 'progress' | 'action_plan' | 'review';
  timestamp: string;
  isPrivate: boolean;
  isAction?: boolean;
  actionDueDate?: string;
  resourceLink?: string;
  actionCompleted?: boolean;
  progressStage?: string;
  author?: {
    id: number;
    displayName: string;
    profileImage?: string;
  }
}

interface SessionNotesListProps {
  sessionId: number;
  filterNoteType?: string;
}

export default function SessionNotesList({ sessionId, filterNoteType }: SessionNotesListProps) {
  const [activeTab, setActiveTab] = useState("all");
  
  const { data: sessionNotes, isLoading, isError } = useQuery<{success: boolean, data: SessionNoteType[]}>({
    queryKey: [`/api/coaching-sessions/${sessionId}/notes`],
  });
  
  // Filter notes based on the active tab
  const filteredNotes = sessionNotes?.data?.filter(note => {
    if (activeTab === "all") return true;
    if (activeTab === "action_items") return note.noteType === 'action_item' || note.isAction;
    if (activeTab === "notes") return note.noteType === 'note' || (!note.noteType && !note.isAction);
    if (activeTab === "feedback") return note.noteType === 'feedback';
    return note.noteType === activeTab;
  }) || [];
  
  // Sort notes by timestamp (newest first)
  const sortedNotes = [...filteredNotes].sort((a, b) => 
    new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );
  
  // Function to get icon based on note type
  function getNoteTypeIcon(note: SessionNoteType) {
    if (note.noteType === 'action_item' || note.isAction) return <CalendarClock className="h-4 w-4" />;
    if (note.noteType === 'feedback') return <MessageCircle className="h-4 w-4" />;
    if (note.noteType === 'goal') return <Flag className="h-4 w-4" />;
    return <FileText className="h-4 w-4" />;
  }
  
  // Function to get badge color based on note type
  function getNoteTypeBadge(note: SessionNoteType) {
    if (note.noteType === 'action_item' || note.isAction) {
      return note.actionCompleted 
        ? <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">Completed</Badge>
        : <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200">Action Item</Badge>;
    }
    if (note.noteType === 'feedback') {
      return <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">Feedback</Badge>;
    }
    if (note.noteType === 'goal') {
      return <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">Goal</Badge>;
    }
    return <Badge variant="outline" className="bg-gray-50 text-gray-700 border-gray-200">Note</Badge>;
  }
  
  if (isLoading) {
    return (
      <div className="flex justify-center my-8">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }
  
  if (isError) {
    return (
      <Card className="mt-4 border-red-200 bg-red-50">
        <CardContent className="pt-6">
          <p className="text-red-700">There was an error loading the session notes. Please try again later.</p>
        </CardContent>
      </Card>
    );
  }
  
  if (sortedNotes.length === 0) {
    return (
      <Card className="mt-4 border-gray-200 bg-gray-50">
        <CardContent className="pt-6">
          <p className="text-gray-500 text-center">No notes have been added to this session yet.</p>
        </CardContent>
      </Card>
    );
  }
  
  return (
    <div className="space-y-4">
      <Tabs defaultValue="all" value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid grid-cols-4 mb-4">
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="notes">Notes</TabsTrigger>
          <TabsTrigger value="action_items">Action Items</TabsTrigger>
          <TabsTrigger value="feedback">Feedback</TabsTrigger>
        </TabsList>
      </Tabs>
      
      {sortedNotes.map((note) => (
        <Card key={note.id} className="w-full">
          <CardHeader className="pb-2">
            <div className="flex justify-between items-start">
              <div className="flex items-center gap-2">
                <Avatar className="h-8 w-8">
                  <AvatarImage src={note.author?.profileImage} />
                  <AvatarFallback>
                    {note.author?.displayName?.charAt(0) || 'U'}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <div className="font-medium">{note.author?.displayName || 'User'}</div>
                  <div className="text-xs text-muted-foreground">
                    {format(new Date(note.timestamp), 'MMM d, yyyy h:mm a')}
                  </div>
                </div>
              </div>
              {getNoteTypeBadge(note)}
            </div>
          </CardHeader>
          <CardContent className="pb-2">
            <div className="whitespace-pre-wrap">{note.content}</div>
            
            {(note.noteType === 'action_item' || note.isAction) && note.actionDueDate && (
              <div className="mt-2 flex items-center text-sm text-muted-foreground">
                <Calendar className="h-4 w-4 mr-1" />
                <span>Due: {format(new Date(note.actionDueDate), 'MMM d, yyyy')}</span>
              </div>
            )}
            
            {note.resourceLink && (
              <div className="mt-2">
                <a 
                  href={note.resourceLink} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-sm text-blue-600 hover:text-blue-800 hover:underline flex items-center"
                >
                  <FileText className="h-4 w-4 mr-1" />
                  Resource Link
                </a>
              </div>
            )}
          </CardContent>
          {(note.noteType === 'action_item' || note.isAction) && (
            <CardFooter className="pt-0 pb-3">
              <Button 
                variant={note.actionCompleted ? "outline" : "default"} 
                size="sm" 
                className={note.actionCompleted ? "text-green-700" : ""}
                disabled // This would normally toggle completion status in a real implementation
              >
                {note.actionCompleted ? (
                  <>
                    <Check className="h-4 w-4 mr-1" />
                    Completed
                  </>
                ) : (
                  <>
                    <Check className="h-4 w-4 mr-1" />
                    Mark as Complete
                  </>
                )}
              </Button>
            </CardFooter>
          )}
        </Card>
      ))}
    </div>
  );
}