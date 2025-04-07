import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/hooks/use-auth';
import {
  Card,
  CardContent,
} from '@/components/ui/card';
import {
  FileText,
  Clock,
  Link as LinkIcon,
  CheckCircle,
  AlertCircle,
  User,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { format } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';

interface SessionNote {
  id: number;
  sessionId: number;
  authorId: number;
  content: string;
  noteType: string;
  isPrivate: boolean;
  isAction: boolean;
  actionDueDate: string | null;
  actionCompleted: boolean;
  resourceLink: string | null;
  createdAt: string;
  updatedAt: string;
  author?: {
    id: number;
    displayName: string | null;
    profileImage: string | null;
    userType: string | null;
  };
}

interface SessionNotesListProps {
  sessionId: number;
}

export default function SessionNotesList({ sessionId }: SessionNotesListProps) {
  const { user } = useAuth();
  
  // Fetch session notes
  const { 
    data: notesData, 
    isLoading, 
    isError,
  } = useQuery<{ success: boolean; data: SessionNote[] }>({
    queryKey: [`/api/coaching-sessions/${sessionId}/notes`],
  });
  
  if (isLoading) {
    return (
      <div className="flex justify-center items-center py-8">
        <p className="text-muted-foreground">Loading notes...</p>
      </div>
    );
  }
  
  if (isError || !notesData) {
    return (
      <div className="text-center py-8">
        <p className="text-muted-foreground">Failed to load notes. Please try refreshing the page.</p>
      </div>
    );
  }
  
  const notes = notesData.data || [];
  
  // Filter private notes for the current user
  const visibleNotes = notes.filter(note => 
    !note.isPrivate || (note.authorId === user?.id)
  );
  
  if (visibleNotes.length === 0) {
    return (
      <div className="text-center py-8">
        <p className="text-muted-foreground">No notes have been added to this session yet.</p>
      </div>
    );
  }
  
  const getNoteTypeDisplay = (type: string) => {
    switch (type) {
      case 'note': return 'Note';
      case 'action_item': return 'Action Item';
      case 'feedback': return 'Feedback';
      case 'goal': return 'Goal';
      case 'progress': return 'Progress Update';
      case 'action_plan': return 'Action Plan';
      case 'review': return 'Review';
      default: return 'Note';
    }
  };
  
  const getNoteTypeColor = (type: string) => {
    switch (type) {
      case 'note': return 'bg-gray-100 text-gray-800 border-gray-200';
      case 'action_item': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'feedback': return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'goal': return 'bg-green-100 text-green-800 border-green-200';
      case 'progress': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'action_plan': return 'bg-indigo-100 text-indigo-800 border-indigo-200';
      case 'review': return 'bg-orange-100 text-orange-800 border-orange-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };
  
  return (
    <div className="space-y-4">
      {visibleNotes.map((note) => (
        <Card key={note.id} className="overflow-hidden">
          <CardContent className="p-0">
            <div className="p-4">
              {/* Note header with author and timestamp */}
              <div className="flex justify-between items-start mb-3">
                <div className="flex items-center gap-2">
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={note.author?.profileImage || undefined} />
                    <AvatarFallback>
                      <User className="h-4 w-4" />
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-medium text-sm">
                      {note.author?.displayName || `User ${note.authorId}`}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {format(new Date(note.createdAt), "PPp")}
                    </p>
                  </div>
                </div>
                <div className="flex gap-2 items-center">
                  <Badge 
                    variant="outline" 
                    className={`text-xs ${getNoteTypeColor(note.noteType)}`}
                  >
                    {getNoteTypeDisplay(note.noteType)}
                  </Badge>
                  
                  {note.isPrivate && (
                    <Badge variant="outline" className="text-xs bg-red-50 text-red-600 border-red-200">
                      Private
                    </Badge>
                  )}
                </div>
              </div>
              
              {/* Note content */}
              <div className="whitespace-pre-wrap my-3">
                {note.content}
              </div>
              
              {/* Action item details, if applicable */}
              {note.isAction && (
                <div className="mt-4">
                  <Separator className="my-2" />
                  <div className="flex flex-col gap-2 mt-2">
                    {note.actionDueDate && (
                      <div className="flex items-center gap-2 text-sm">
                        <Clock className="h-4 w-4 text-muted-foreground" />
                        <span>
                          Due: {format(new Date(note.actionDueDate), "PP")}
                        </span>
                        {note.actionCompleted ? (
                          <Badge variant="outline" className="ml-2 bg-green-50 text-green-600 border-green-200">
                            Completed
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="ml-2 bg-amber-50 text-amber-600 border-amber-200">
                            Pending
                          </Badge>
                        )}
                      </div>
                    )}
                    
                    {note.resourceLink && (
                      <div className="flex items-center gap-2 text-sm">
                        <LinkIcon className="h-4 w-4 text-muted-foreground" />
                        <a 
                          href={note.resourceLink} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-blue-600 hover:text-blue-800 hover:underline"
                        >
                          Resource Link
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}