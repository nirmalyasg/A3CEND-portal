import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { format } from "date-fns";
import { useNavigate, Link } from "react-router-dom";
import {
  Calendar,
  Clock,
  FileText,
  MessageSquare,
  Star,
  Target,
  Search,
  User,
  Video,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Check,
  X,
  Filter,
  SortAsc,
  SortDesc,
  ClipboardList,
  BookOpen,
  Archive,
  Activity,
  Plus,
  Edit
} from "lucide-react";
import { queryClient } from "@/lib/queryClient";
import NotePanel from "@/components/NotePanel";
import { NoteTemplateSelector } from "@/components/NoteTemplateSelector";

interface SessionNote {
  id: number;
  goalId?: number;
  sessionId?: number;
  authorId: number;
  content: string;
  noteType: string;
  progressStage?: number;
  timestamp: string;
  isPrivate: boolean;
  isAction: boolean;
  actionDueDate?: string;
  resourceLink?: string;
  actionAssignee?: string;
  actionCompleted?: boolean;
  sessionStructure?: any;
  createdAt: string;
  updatedAt: string;
  templateId?: number;
  templateData?: any;
  author?: {
    id: number;
    displayName: string;
    profileImage?: string;
  };
  session?: {
    id: number;
    topic?: string;
    scheduledAt: string;
  };
  goal?: {
    id: number;
    title: string;
    description?: string;
    status?: string;
    priority?: string;
    progress?: number;
  };
  learner?: {
    id: number;
    displayName: string;
    email?: string;
    profileImage?: string;
  };
}

const noteTypeIcons = {
  'note': <FileText className="h-4 w-4" />,
  'feedback': <MessageSquare className="h-4 w-4" />,
  'goal': <Target className="h-4 w-4" />,
  'progress': <Star className="h-4 w-4" />,
  'review': <ClipboardList className="h-4 w-4" />,
  'action_item': <Activity className="h-4 w-4" />
};

const noteTypeLabels = {
  'note': 'Note',
  'feedback': 'Feedback',
  'goal': 'Goal',
  'progress': 'Progress',
  'review': 'Review',
  'action_item': 'Action Item'
};

import ImprovedNotesInterface from "./improved-notes-interface";

interface CoachModernNotesAndActionsProps {
  showOnlyNotes?: boolean;
  showOnlyActions?: boolean;
}

export default function CoachModernNotesAndActions({ showOnlyNotes, showOnlyActions }: CoachModernNotesAndActionsProps) {
  return <ImprovedNotesInterface userType="coach" showOnlyNotes={showOnlyNotes} showOnlyActions={showOnlyActions} />;
}

function CoachModernNotesAndActionsOld() {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState<'date' | 'learner' | 'type'>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [filterType, setFilterType] = useState<'all' | 'note' | 'action'>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | 'completed' | 'pending'>('all');
  const [activeTab, setActiveTab] = useState('notes');
  const [showNotePanel, setShowNotePanel] = useState(false);
  const [showTemplateSelector, setShowTemplateSelector] = useState(false);
  const [selectedNote, setSelectedNote] = useState<SessionNote | null>(null);

  const { data: notesData, isLoading, refetch } = useQuery({
    queryKey: ['/api/direct-notes'],
  });

  const allNotes = notesData?.data || [];
  const isCoach = user?.userType === 'coach';

  // Toggle action completion
  const toggleActionCompleteMutation = useMutation({
    mutationFn: async ({ id, completed }: { id: number; completed: boolean }) => {
      const response = await fetch(`/api/coach/notes/${id}/toggle-complete`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ completed: !completed }),
      });
      
      if (!response.ok) {
        throw new Error('Failed to update action status');
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/direct-notes'] });
      queryClient.invalidateQueries({ queryKey: ['/api/coach/notes'] });
      toast({
        title: "Success",
        description: "Action status updated successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to update action status",
        variant: "destructive",
      });
    },
  });

  // Separate notes and actions
  const notes = useMemo(() => {
    return allNotes.filter((item: SessionNote) => 
      item.noteType !== 'action_item' && !item.isAction
    );
  }, [allNotes]);

  const actions = useMemo(() => {
    return allNotes.filter((item: SessionNote) => 
      item.noteType === 'action_item' || item.isAction
    );
  }, [allNotes]);

  // Filter and sort function
  const filterAndSortItems = (items: SessionNote[]) => {
    let filtered = [...items];

    // Apply search filter
    if (searchTerm) {
      filtered = filtered.filter(item =>
        item.content.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.author?.displayName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.learner?.displayName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.session?.topic?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Apply status filter for actions
    if (filterStatus !== 'all' && (filterType === 'action' || filterType === 'all')) {
      filtered = filtered.filter(item => {
        if (item.isAction || item.noteType === 'action_item') {
          return filterStatus === 'completed' ? item.actionCompleted : !item.actionCompleted;
        }
        return filterStatus === 'all';
      });
    }

    // Apply sorting
    filtered.sort((a, b) => {
      let compareValue = 0;
      
      switch (sortBy) {
        case 'date':
          compareValue = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
          break;
        case 'learner':
          compareValue = (a.learner?.displayName || '').localeCompare(b.learner?.displayName || '');
          break;
        case 'type':
          compareValue = (a.noteType || '').localeCompare(b.noteType || '');
          break;
      }
      
      return sortOrder === 'asc' ? compareValue : -compareValue;
    });

    return filtered;
  };

  const filteredNotes = filterAndSortItems(notes);
  const filteredActions = filterAndSortItems(actions);

  const handleToggleComplete = (id: number, completed: boolean) => {
    toggleActionCompleteMutation.mutate({ id, completed });
  };

  const handleCreateNote = () => {
    setSelectedNote(null);
    setShowNotePanel(true);
  };

  const handleEditNote = (note: SessionNote) => {
    setSelectedNote(note);
    setShowNotePanel(true);
  };

  const handleTemplateSelect = (template: any, templateData: any) => {
    setSelectedNote({
      ...selectedNote,
      content: template.content,
      templateId: template.id,
      templateData: templateData
    } as SessionNote);
    setShowTemplateSelector(false);
    setShowNotePanel(true);
  };

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase();
  };

  const isDateSoon = (date: Date) => {
    const today = new Date();
    const threeDaysFromNow = new Date(today.getTime() + 3 * 24 * 60 * 60 * 1000);
    return date <= threeDaysFromNow;
  };

  const NoteCard = ({ note }: { note: SessionNote }) => (
    <Card className="mb-4 hover:shadow-md transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start">
          <div className="flex items-center">
            <Avatar className="h-8 w-8 mr-3">
              <AvatarImage src={note.author?.profileImage || undefined} />
              <AvatarFallback>
                {getInitials(note.author?.displayName || "User")}
              </AvatarFallback>
            </Avatar>
            <div>
              <div className="font-medium">{note.author?.displayName || "User"}</div>
              <div className="text-xs text-muted-foreground">
                {format(new Date(note.createdAt), "MMM d, yyyy • h:mm a")}
              </div>
              {note.learner && (
                <div className="text-xs text-blue-600 mt-1">
                  For: {note.learner.displayName}
                </div>
              )}
            </div>
          </div>
          <div className="flex gap-2">
            <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
              {noteTypeIcons[note.noteType as keyof typeof noteTypeIcons]}
              <span className="ml-1">{noteTypeLabels[note.noteType as keyof typeof noteTypeLabels]}</span>
            </Badge>
            {note.isPrivate && (
              <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200">
                Private
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <p className="whitespace-pre-wrap text-sm">{note.content}</p>
        
        {note.resourceLink && (
          <div className="mt-3 p-2 bg-gray-50 rounded-md">
            <div className="text-sm flex items-center text-muted-foreground">
              <ExternalLink className="h-4 w-4 mr-1.5" />
              <a
                href={note.resourceLink}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline truncate"
              >
                {note.resourceLink}
              </a>
            </div>
          </div>
        )}

        {note.goal && (
          <div className="mt-3 p-3 border rounded-md bg-gray-50">
            <div className="text-sm font-medium text-gray-700 mb-1">Related Goal</div>
            <div className="text-sm">{note.goal.title}</div>
            {note.goal.description && (
              <div className="text-xs text-muted-foreground mt-1">{note.goal.description}</div>
            )}
          </div>
        )}
      </CardContent>
      <CardFooter className="pt-0 pb-3">
        <div className="flex justify-between items-center w-full">
          <div className="text-xs text-muted-foreground">
            {note.sessionId && note.session?.topic && (
              <Link to={`/coaching/sessions/${note.sessionId}`} className="flex items-center hover:underline">
                <Video className="h-3.5 w-3.5 mr-1" />
                {note.session.topic}
              </Link>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleEditNote(note)}
            >
              <Edit className="h-4 w-4 mr-1" />
              Edit
            </Button>
            {note.sessionId && (
              <Link to={`/coaching/sessions/${note.sessionId}`}>
                <Button size="sm" variant="outline">
                  View Session
                </Button>
              </Link>
            )}
          </div>
        </div>
      </CardFooter>
    </Card>
  );

  const ActionCard = ({ action }: { action: SessionNote }) => (
    <Card className={`mb-4 hover:shadow-md transition-shadow ${
      action.actionCompleted ? 'opacity-75' : ''
    }`}>
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start">
          <div className="flex items-center">
            <Avatar className="h-8 w-8 mr-3">
              <AvatarImage src={action.author?.profileImage || undefined} />
              <AvatarFallback>
                {getInitials(action.author?.displayName || "User")}
              </AvatarFallback>
            </Avatar>
            <div>
              <div className="font-medium">{action.author?.displayName || "User"}</div>
              <div className="text-xs text-muted-foreground">
                {format(new Date(action.createdAt), "MMM d, yyyy • h:mm a")}
              </div>
              {action.learner && (
                <div className="text-xs text-blue-600 mt-1">
                  For: {action.learner.displayName}
                </div>
              )}
            </div>
          </div>
          <div className="flex gap-2">
            <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
              <Activity className="h-3 w-3 mr-1" />
              Action
            </Badge>
            {action.actionCompleted && (
              <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                <CheckCircle2 className="h-3 w-3 mr-1" />
                Completed
              </Badge>
            )}
            {action.actionDueDate && (
              <Badge
                variant="outline"
                className={
                  isDateSoon(new Date(action.actionDueDate))
                    ? "bg-red-50 text-red-700 border-red-200"
                    : "bg-amber-50 text-amber-700 border-amber-200"
                }
              >
                Due: {format(new Date(action.actionDueDate), "MMM d")}
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <p className={`whitespace-pre-wrap text-sm ${
          action.actionCompleted ? 'line-through text-muted-foreground' : ''
        }`}>
          {action.content}
        </p>
        
        {action.resourceLink && (
          <div className="mt-3 p-2 bg-gray-50 rounded-md">
            <div className="text-sm flex items-center text-muted-foreground">
              <ExternalLink className="h-4 w-4 mr-1.5" />
              <a
                href={action.resourceLink}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline truncate"
              >
                {action.resourceLink}
              </a>
            </div>
          </div>
        )}

        {action.actionDueDate && (
          <div className="mt-3 p-2 bg-gray-50 rounded-md">
            <div className="text-sm flex items-center text-muted-foreground">
              <Calendar className="h-4 w-4 mr-1.5" />
              Due: {format(new Date(action.actionDueDate), "MMM d, yyyy")}
            </div>
          </div>
        )}
      </CardContent>
      <CardFooter className="pt-0 pb-3">
        <div className="flex justify-between items-center w-full">
          <div className="text-xs text-muted-foreground">
            {action.sessionId && action.session?.topic && (
              <Link to={`/coaching/sessions/${action.sessionId}`} className="flex items-center hover:underline">
                <Video className="h-3.5 w-3.5 mr-1" />
                {action.session.topic}
              </Link>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleEditNote(action)}
            >
              <Edit className="h-4 w-4 mr-1" />
              Edit
            </Button>
            {action.sessionId && (
              <Link to={`/coaching/sessions/${action.sessionId}`}>
                <Button size="sm" variant="outline">
                  View Session
                </Button>
              </Link>
            )}
          </div>
        </div>
      </CardFooter>
    </Card>
  );

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-8 bg-gray-200 rounded animate-pulse" />
        <div className="h-32 bg-gray-200 rounded animate-pulse" />
        <div className="h-32 bg-gray-200 rounded animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold">Notes & Actions</h1>
          <p className="text-muted-foreground">
            Manage your coaching notes and action items
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={handleCreateNote} size="sm">
            <Plus className="h-4 w-4 mr-2" />
            Create Note
          </Button>
          <Button onClick={() => setShowTemplateSelector(true)} variant="outline" size="sm">
            <FileText className="h-4 w-4 mr-2" />
            Use Template
          </Button>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search notes and actions..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex gap-2">
          <Select value={sortBy} onValueChange={(value: 'date' | 'learner' | 'type') => setSortBy(value)}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="date">Date</SelectItem>
              <SelectItem value="learner">Learner</SelectItem>
              <SelectItem value="type">Type</SelectItem>
            </SelectContent>
          </Select>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
          >
            {sortOrder === 'asc' ? <SortAsc className="h-4 w-4" /> : <SortDesc className="h-4 w-4" />}
          </Button>
          <Select value={filterStatus} onValueChange={(value: 'all' | 'completed' | 'pending') => setFilterStatus(value)}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="notes" className="flex items-center gap-2">
            <FileText className="h-4 w-4" />
            Notes ({filteredNotes.length})
          </TabsTrigger>
          <TabsTrigger value="actions" className="flex items-center gap-2">
            <Activity className="h-4 w-4" />
            Actions ({filteredActions.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="notes" className="mt-6">
          <ScrollArea className="h-[600px]">
            {filteredNotes.length === 0 ? (
              <div className="text-center py-12">
                <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium mb-2">No notes found</h3>
                <p className="text-muted-foreground">
                  {searchTerm ? 'Try adjusting your search terms.' : 'Create your first note to get started.'}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredNotes.map((note) => (
                  <NoteCard key={note.id} note={note} />
                ))}
              </div>
            )}
          </ScrollArea>
        </TabsContent>

        <TabsContent value="actions" className="mt-6">
          <ScrollArea className="h-[600px]">
            {filteredActions.length === 0 ? (
              <div className="text-center py-12">
                <Activity className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium mb-2">No actions found</h3>
                <p className="text-muted-foreground">
                  {searchTerm ? 'Try adjusting your search terms.' : 'Create your first action item to get started.'}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredActions.map((action) => (
                  <ActionCard key={action.id} action={action} />
                ))}
              </div>
            )}
          </ScrollArea>
        </TabsContent>
      </Tabs>

      {/* Note Panel */}
      <NotePanel
        open={showNotePanel}
        onOpenChange={setShowNotePanel}
        note={selectedNote}
        onSave={() => {
          setShowNotePanel(false);
          refetch();
        }}
      />

      {/* Template Selector */}
      <NoteTemplateSelector
        open={showTemplateSelector}
        onOpenChange={setShowTemplateSelector}
        onSelect={handleTemplateSelect}
      />
    </div>
  );
}