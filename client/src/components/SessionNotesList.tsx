import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardFooter, 
  CardHeader, 
  CardTitle 
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { format } from 'date-fns';
import { 
  Loader2, 
  User, 
  CalendarClock, 
  CheckCircle2, 
  AlertCircle, 
  Link as LinkIcon, 
  Lock, 
  FileText, 
  CheckSquare,
  MessageSquare,
  Target,
  TrendingUp,
  ClipboardList,
  Eye
} from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import { useAuth } from '@/hooks/use-auth';

// Type definitions for session notes
interface SessionNote {
  id: number;
  sessionId: number;
  authorId: number;
  content: string;
  isPrivate: boolean;
  createdAt: string;
  updatedAt: string;
  noteType: 'note' | 'action_item' | 'feedback' | 'goal' | 'progress' | 'action_plan' | 'review';
  isAction: boolean;
  actionDueDate: string | null;
  resourceLink: string | null;
  actionDone: boolean;
  actionAssignee: string | null;
  author?: {
    id: number;
    displayName: string;
    profileImage: string | null;
  };
}

interface SessionNotesListProps {
  sessionId: number;
}

export default function SessionNotesList({ sessionId }: SessionNotesListProps) {
  const { user } = useAuth();
  
  // Fetch session notes
  const { data, isLoading, isError } = useQuery<{ success: boolean, data: SessionNote[] }>({
    queryKey: [`/api/coaching-sessions/${sessionId}/notes`],
  });
  
  // Get note type icon
  const getNoteTypeIcon = (noteType: string) => {
    switch (noteType) {
      case 'action_item':
        return <CheckSquare className="h-4 w-4" />;
      case 'feedback':
        return <MessageSquare className="h-4 w-4" />;
      case 'goal':
        return <Target className="h-4 w-4" />;
      case 'progress':
        return <TrendingUp className="h-4 w-4" />;
      case 'action_plan':
        return <ClipboardList className="h-4 w-4" />;
      case 'review':
        return <Eye className="h-4 w-4" />;
      default:
        return <FileText className="h-4 w-4" />;
    }
  };
  
  // Get note type label
  const getNoteTypeLabel = (noteType: string) => {
    switch (noteType) {
      case 'action_item':
        return 'Action Item';
      case 'feedback':
        return 'Feedback';
      case 'goal':
        return 'Goal';
      case 'progress':
        return 'Progress Update';
      case 'action_plan':
        return 'Action Plan';
      case 'review':
        return 'Review';
      default:
        return 'Note';
    }
  };
  
  // Helper to determine if the current user can see a private note
  const canViewPrivateNote = (note: SessionNote) => {
    return !note.isPrivate || note.authorId === user?.id;
  };
  
  if (isLoading) {
    return (
      <div className="flex justify-center items-center py-8">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }
  
  if (isError || !data) {
    return (
      <div className="text-center py-8">
        <AlertCircle className="h-8 w-8 text-red-500 mx-auto mb-4" />
        <p className="text-muted-foreground">Failed to load session notes.</p>
      </div>
    );
  }
  
  const notes = data.data.filter(note => canViewPrivateNote(note));
  
  if (notes.length === 0) {
    return (
      <div className="text-center py-8 border rounded-lg bg-muted/20">
        <FileText className="h-8 w-8 text-muted-foreground mx-auto mb-4 opacity-50" />
        <p className="text-muted-foreground">No notes have been added to this session yet.</p>
      </div>
    );
  }
  
  return (
    <div className="space-y-4">
      {notes.map((note) => (
        <Card key={note.id} className={note.isPrivate ? 'border-amber-100 bg-amber-50/50' : ''}>
          <CardHeader className="pb-2">
            <div className="flex justify-between items-start">
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="gap-1 font-normal">
                  {getNoteTypeIcon(note.noteType)}
                  <span>{getNoteTypeLabel(note.noteType)}</span>
                </Badge>
                
                {note.isPrivate && (
                  <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200 gap-1">
                    <Lock className="h-3 w-3" />
                    <span>Private</span>
                  </Badge>
                )}
                
                {note.noteType === 'action_item' && note.actionDone && (
                  <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 gap-1">
                    <CheckCircle2 className="h-3 w-3" />
                    <span>Completed</span>
                  </Badge>
                )}
              </div>
              
              <div className="text-xs text-muted-foreground">
                {format(new Date(note.createdAt), 'MMM d, yyyy • h:mm a')}
              </div>
            </div>
          </CardHeader>
          
          <CardContent>
            <div className="mb-4 whitespace-pre-wrap">{note.content}</div>
            
            {note.noteType === 'action_item' && note.actionDueDate && (
              <div className="flex items-center text-sm text-muted-foreground gap-1 mt-2">
                <CalendarClock className="h-4 w-4" />
                <span>Due: {format(new Date(note.actionDueDate), 'MMMM d, yyyy')}</span>
              </div>
            )}
            
            {note.resourceLink && (
              <div className="mt-2">
                <a 
                  href={note.resourceLink} 
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm flex items-center gap-1 text-blue-600 hover:text-blue-800 hover:underline"
                >
                  <LinkIcon className="h-3 w-3" />
                  <span>Resource link</span>
                </a>
              </div>
            )}
          </CardContent>
          
          <CardFooter className="pt-0 pb-2">
            <div className="flex items-center gap-2">
              <Avatar className="h-6 w-6">
                <AvatarImage src={note.author?.profileImage || undefined} />
                <AvatarFallback>
                  <User className="h-3 w-3" />
                </AvatarFallback>
              </Avatar>
              <span className="text-sm text-muted-foreground">
                {note.author?.displayName || 'Unknown user'}
              </span>
            </div>
          </CardFooter>
        </Card>
      ))}
    </div>
  );
}