import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Calendar,
  Clock,
  FileText,
  Link as LinkIcon,
  LockIcon,
  MessageSquare,
  Target,
  User,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';

interface SessionNotesListProps {
  sessionId: number;
}

interface SessionNote {
  id: number;
  sessionId: number;
  userId: number;
  content: string;
  createdAt: string;
  updatedAt: string;
  isPrivate: boolean;
  noteType: string;
  actionDueDate: string | null;
  resourceLink: string | null;
  actionAssignee: string | null;
  userName: string;
}

// Helper function to get icon for note type
const getNoteTypeIcon = (noteType: string) => {
  switch (noteType) {
    case 'note':
      return <MessageSquare className="h-4 w-4" />;
    case 'action_item':
      return <CheckCircle2 className="h-4 w-4" />;
    case 'feedback':
      return <MessageSquare className="h-4 w-4" />;
    case 'goal':
      return <Target className="h-4 w-4" />;
    case 'progress':
      return <AlertCircle className="h-4 w-4" />;
    default:
      return <FileText className="h-4 w-4" />;
  }
};

// Helper function to get readable note type label
const getNoteTypeLabel = (noteType: string) => {
  switch (noteType) {
    case 'note':
      return 'Note';
    case 'action_item':
      return 'Action Item';
    case 'feedback':
      return 'Feedback';
    case 'goal':
      return 'Goal';
    case 'progress':
      return 'Progress Update';
    default:
      return 'Note';
  }
};

export default function SessionNotesList({ sessionId }: SessionNotesListProps) {
  // Fetch session notes
  const { data, isLoading, error } = useQuery({
    queryKey: [`/api/coaching-sessions/${sessionId}/notes`],
    queryFn: async () => {
      const response = await fetch(`/api/coaching-sessions/${sessionId}/notes`);
      if (!response.ok) {
        throw new Error('Failed to fetch session notes');
      }
      return response.json();
    },
  });

  if (isLoading) {
    return (
      <div className="flex justify-center items-center py-8">
        <div className="flex flex-col items-center gap-2">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          <p className="text-sm text-muted-foreground">Loading notes...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-destructive/10 p-4 rounded-md">
        <p className="text-sm text-destructive">Error loading notes. Please try again later.</p>
      </div>
    );
  }

  const notes: SessionNote[] = data?.data || [];

  if (notes.length === 0) {
    return (
      <div className="text-center py-8 px-4 border border-dashed rounded-md">
        <FileText className="h-10 w-10 text-muted-foreground mx-auto mb-2" />
        <h3 className="text-lg font-medium">No Notes Yet</h3>
        <p className="text-sm text-muted-foreground mt-1 mb-4">
          Notes and action items from this session will appear here.
        </p>
      </div>
    );
  }

  return (
    <ScrollArea className="h-[550px] pr-4">
      <div className="space-y-4">
        {notes.map((note) => (
          <NoteCard key={note.id} note={note} />
        ))}
      </div>
    </ScrollArea>
  );
}

function NoteCard({ note }: { note: SessionNote }) {
  const formattedDate = note.createdAt
    ? format(new Date(note.createdAt), 'MMM d, yyyy h:mm a')
    : '';
  
  const formattedDueDate = note.actionDueDate
    ? format(new Date(note.actionDueDate), 'MMM d, yyyy')
    : null;

  const isActionItem = note.noteType === 'action_item';
  const hasResource = note.resourceLink !== null;

  return (
    <Card className={note.isPrivate ? 'border-amber-200 bg-amber-50/30' : ''}>
      <CardHeader className="pb-2">
        <div className="flex justify-between items-start">
          <div className="flex items-center gap-2">
            <Avatar className="h-8 w-8">
              <AvatarImage src={`https://ui-avatars.com/api/?name=${encodeURIComponent(note.userName)}&background=random`} />
              <AvatarFallback>{note.userName.charAt(0)}</AvatarFallback>
            </Avatar>
            <div>
              <div className="font-medium text-sm">{note.userName}</div>
              <div className="text-xs text-muted-foreground flex items-center">
                <Calendar className="h-3 w-3 mr-1" />
                {formattedDate}
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <Badge variant={isActionItem ? 'destructive' : 'secondary'} className="text-xs">
              <span className="flex items-center gap-1">
                {getNoteTypeIcon(note.noteType)}
                {getNoteTypeLabel(note.noteType)}
              </span>
            </Badge>
            
            {note.isPrivate && (
              <Badge variant="outline" className="text-xs">
                <LockIcon className="h-3 w-3 mr-1" />
                Private
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>
      
      <CardContent>
        <div className="whitespace-pre-wrap break-words">{note.content}</div>
        
        {isActionItem && formattedDueDate && (
          <div className="mt-3 flex items-center text-sm">
            <div className="flex items-center text-amber-700 bg-amber-50 px-2 py-1 rounded text-xs">
              <Clock className="h-3 w-3 mr-1" />
              <span>Due by {formattedDueDate}</span>
            </div>
            
            {note.actionAssignee && (
              <div className="ml-2 flex items-center text-blue-700 bg-blue-50 px-2 py-1 rounded text-xs">
                <User className="h-3 w-3 mr-1" />
                <span>Assigned to {note.actionAssignee}</span>
              </div>
            )}
          </div>
        )}
        
        {hasResource && (
          <div className="mt-3">
            <Separator className="my-3" />
            <div className="flex items-start gap-2">
              <LinkIcon className="h-4 w-4 text-primary flex-shrink-0 mt-0.5" />
              <div>
                <div className="text-sm font-medium">Attached Resource</div>
                <a 
                  href={note.resourceLink || '#'} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-xs text-primary hover:underline block mt-0.5"
                >
                  {note.resourceLink}
                </a>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}