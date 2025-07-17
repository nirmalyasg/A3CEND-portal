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
  FileText, 
  Plus, 
  Edit,
  Calendar,
  User,
  Target,
  ExternalLink,
  Search
} from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { apiRequest } from '@/lib/queryClient';
import { Input } from '@/components/ui/input';

interface SessionNote {
  id: number;
  content: string;
  noteType: 'note' | 'action_item';
  timestamp: string;
  isPrivate: boolean;
  resourceLink?: string;
  author_displayName?: string;
  learner_displayName?: string;
  sessionTopic?: string;
  sessionScheduledAt?: string;
}

export default function NotesOnly() {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');

  // Query for notes
  const { data: notesResponse, isLoading } = useQuery<{ success: boolean; data: SessionNote[] }>({
    queryKey: ['/api/direct-notes'],
    enabled: !!user,
  });

  const notes = notesResponse?.data?.filter(note => note.noteType === 'note') || [];

  // Filter notes based on search
  const filteredNotes = notes.filter(note => 
    note.content.toLowerCase().includes(searchTerm.toLowerCase()) ||
    note.sessionTopic?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    note.learner_displayName?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Session Notes</h1>
          <p className="text-muted-foreground">
            View and manage all your coaching session notes
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => navigate('/coach-dashboard?tab=actions')} variant="outline">
            <Target className="h-4 w-4 mr-2" />
            View Actions
          </Button>
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search notes..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Notes List */}
      {isLoading ? (
        <div className="flex justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      ) : filteredNotes.length === 0 ? (
        <Card>
          <CardContent className="text-center py-8">
            <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No notes found</h3>
            <p className="text-muted-foreground">
              {searchTerm ? 'No notes match your search criteria.' : 'No session notes available yet.'}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredNotes.map((note) => (
            <Card key={note.id}>
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <CardTitle className="flex items-center gap-2">
                      <FileText className="h-5 w-5" />
                      {note.sessionTopic || 'Session Note'}
                    </CardTitle>
                    <CardDescription className="mt-1">
                      <div className="flex items-center gap-4 text-sm">
                        {note.learner_displayName && (
                          <span className="flex items-center gap-1">
                            <User className="h-4 w-4" />
                            {note.learner_displayName}
                          </span>
                        )}
                        <span className="flex items-center gap-1">
                          <Calendar className="h-4 w-4" />
                          {format(parseISO(note.timestamp), 'MMM dd, yyyy at HH:mm')}
                        </span>
                        {note.isPrivate && (
                          <Badge variant="secondary">Private</Badge>
                        )}
                      </div>
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="whitespace-pre-wrap text-sm">
                    {note.content}
                  </div>
                  
                  {note.resourceLink && (
                    <div className="flex items-center gap-2 text-sm text-blue-600">
                      <ExternalLink className="h-4 w-4" />
                      <a 
                        href={note.resourceLink} 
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