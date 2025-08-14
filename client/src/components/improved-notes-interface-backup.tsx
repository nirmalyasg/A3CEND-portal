import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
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
  Activity,
  Plus,
  Edit,
  Eye,
  Users,
  ChevronRight,
  Archive
} from "lucide-react";
import { queryClient } from "@/lib/queryClient";
import NotePanel from "@/components/NotePanel";
import ActionPanel from "@/components/ActionPanel";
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

interface ImprovedNotesInterfaceProps {
  userType: 'coach' | 'learner';
  showOnlyNotes?: boolean;
  showOnlyActions?: boolean;
}

export default function ImprovedNotesInterface({ userType, showOnlyNotes, showOnlyActions }: ImprovedNotesInterfaceProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState<'date' | 'author' | 'learner' | 'type'>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [selectedLearner, setSelectedLearner] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | 'completed' | 'pending'>('all');
  const [activeTab, setActiveTab] = useState('notes');
  const [showNotePanel, setShowNotePanel] = useState(false);
  const [showActionPanel, setShowActionPanel] = useState(false);
  const [showTemplateSelector, setShowTemplateSelector] = useState(false);
  const [selectedNote, setSelectedNote] = useState<SessionNote | null>(null);
  const [selectedAction, setSelectedAction] = useState<SessionNote | null>(null);
  const [selectedNoteForView, setSelectedNoteForView] = useState<SessionNote | null>(null);
  const [showNoteDialog, setShowNoteDialog] = useState(false);

  const { data: notesData, isLoading, refetch } = useQuery({
    queryKey: ['/api/direct-notes'],
  });

  const allNotes = notesData?.data || [];
  const isCoach = userType === 'coach';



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

  // Get unique learners for filtering (coach only)
  const uniqueLearners = useMemo(() => {
    if (!isCoach) return [];
    
    const learners = new Map();
    allNotes.forEach((note: SessionNote) => {
      if (note.learner) {
        learners.set(note.learner.id, {
          id: note.learner.id,
          displayName: note.learner.displayName,
          email: note.learner.email,
          profileImage: note.learner.profileImage
        });
      }
    });
    
    return Array.from(learners.values());
  }, [allNotes, isCoach]);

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

    // Apply learner filter (coach only)
    if (isCoach && selectedLearner !== 'all') {
      filtered = filtered.filter(item => 
        item.learner?.id === parseInt(selectedLearner)
      );
    }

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
    if (filterStatus !== 'all' && (activeTab === 'actions')) {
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
        case 'author':
          compareValue = (a.author?.displayName || '').localeCompare(b.author?.displayName || '');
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

  // Group items by learner (coach only)
  const groupItemsByLearner = (items: SessionNote[]) => {
    if (!isCoach) return { 'All Notes': items };
    
    const grouped = items.reduce((acc, item) => {
      let learnerName = 'No Learner Assigned';
      
      // If there's a learner assigned to the note, use that
      if (item.learner?.displayName) {
        learnerName = item.learner.displayName;
      }
      // If the note was created by a learner (not a coach), use the author as the learner
      else if (item.author?.displayName && item.authorId !== user?.id) {
        learnerName = item.author.displayName;
      }
      // If it's a note created by the coach without a specific learner, keep it as "No Learner Assigned"
      
      if (!acc[learnerName]) {
        acc[learnerName] = [];
      }
      acc[learnerName].push(item);
      return acc;
    }, {} as Record<string, SessionNote[]>);
    
    return grouped;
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

  const handleCreateAction = () => {
    setSelectedAction(null);
    setShowActionPanel(true);
  };

  const handleEditNote = (note: SessionNote) => {
    setSelectedNote(note);
    setShowNotePanel(true);
  };

  const handleEditAction = (action: SessionNote) => {
    setSelectedAction(action);
    setShowActionPanel(true);
  };

  const handleViewNote = (note: SessionNote) => {
    setSelectedNoteForView(note);
    setShowNoteDialog(true);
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

  const getContentPreview = (content: string, maxLength: number = 100) => {
    return content.length > maxLength ? content.substring(0, maxLength) + '...' : content;
  };

  const getNoteTitle = (note: SessionNote) => {
    // Try to extract title from content first line
    const firstLine = note.content.split('\n')[0];
    if (firstLine.length > 0 && firstLine.length < 50) {
      return firstLine;
    }
    
    // Fallback to note type
    return `${note.noteType.charAt(0).toUpperCase() + note.noteType.slice(1)} Note`;
  };

  const NoteListItem = ({ note, isAction = false }: { note: SessionNote; isAction?: boolean }) => (
    <div className="border rounded-lg p-4 hover:bg-gray-50 transition-colors cursor-pointer" 
         onClick={() => handleViewNote(note)}>
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-2">
            <Avatar className="h-8 w-8">
              <AvatarImage src={note.author?.profileImage || undefined} />
              <AvatarFallback className="text-xs">
                {getInitials(note.author?.displayName || "User")}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <h3 className="font-medium text-sm">{getNoteTitle(note)}</h3>
                {isAction && note.actionCompleted && (
                  <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                    <CheckCircle2 className="h-3 w-3 mr-1" />
                    Completed
                  </Badge>
                )}
                {isAction && note.actionDueDate && (
                  <Badge
                    variant="outline"
                    className={
                      isDateSoon(new Date(note.actionDueDate))
                        ? "bg-red-50 text-red-700 border-red-200"
                        : "bg-amber-50 text-amber-700 border-amber-200"
                    }
                  >
                    <Calendar className="h-3 w-3 mr-1" />
                    Due: {format(new Date(note.actionDueDate), "MMM d")}
                  </Badge>
                )}
              </div>
              <div className="flex items-center gap-4 text-xs text-muted-foreground">
                <span>By: {note.author?.displayName || "User"}</span>
                {isCoach && note.learner && (
                  <span>For: {note.learner.displayName}</span>
                )}
                <span>{format(new Date(note.createdAt), "MMM d, yyyy • h:mm a")}</span>
                {note.session?.topic && (
                  <span className="flex items-center">
                    <Video className="h-3 w-3 mr-1" />
                    {note.session.topic}
                  </span>
                )}
              </div>
            </div>
          </div>
          <p className="text-sm text-gray-600 mb-2">
            {getContentPreview(note.content)}
          </p>
          {note.resourceLink && (
            <div className="flex items-center gap-1 text-xs text-blue-600">
              <ExternalLink className="h-3 w-3" />
              <span>Resource attached</span>
            </div>
          )}
        </div>
        <div className="flex items-center gap-2 ml-4">
          {isAction && (
            <Button
              size="sm"
              variant="outline"
              className={
                note.actionCompleted
                  ? "bg-blue-50 hover:bg-blue-100 border-blue-200 text-blue-700"
                  : "bg-green-50 hover:bg-green-100 border-green-200 text-green-700"
              }
              onClick={(e) => {
                e.stopPropagation();
                handleToggleComplete(note.id, note.actionCompleted || false);
              }}
              disabled={toggleActionCompleteMutation.isPending}
            >
              {note.actionCompleted ? (
                <>
                  <X className="h-3 w-3 mr-1" />
                  Undo
                </>
              ) : (
                <>
                  <Check className="h-3 w-3 mr-1" />
                  Complete
                </>
              )}
            </Button>
          )}
          {(isCoach || note.authorId === user?.id) && (
            <Button
              size="sm"
              variant="outline"
              onClick={(e) => {
                e.stopPropagation();
                if (isAction) {
                  handleEditAction(note);
                } else {
                  handleEditNote(note);
                }
              }}
            >
              <Edit className="h-3 w-3 mr-1" />
              Edit
            </Button>
          )}
          <Button
            size="sm"
            variant="ghost"
            onClick={(e) => {
              e.stopPropagation();
              handleViewNote(note);
            }}
          >
            <Eye className="h-3 w-3 mr-1" />
            View
          </Button>
        </div>
      </div>
    </div>
  );

  // Helper function to get template name
  const getTemplateName = (templateId: number): string => {
    const templates = {
      1: "Feedback Session Template",
      2: "Goal Setting Template", 
      3: "Progress Review Template",
      4: "Action Planning Template",
      5: "Project Review Template"
    };
    return templates[templateId as keyof typeof templates] || "Custom Template";
  };

  const NoteDialog = ({ note, open, onOpenChange }: { note: SessionNote | null; open: boolean; onOpenChange: (open: boolean) => void }) => {
    console.log('NoteDialog render:', { note, open, content: note?.content });
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              {note ? getNoteTitle(note) : 'Note'}
            </DialogTitle>
          </DialogHeader>
          {note && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
              <Avatar className="h-10 w-10">
                <AvatarImage src={note.author?.profileImage || undefined} />
                <AvatarFallback>
                  {getInitials(note.author?.displayName || "User")}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <div className="font-medium">{note.author?.displayName || "User"}</div>
                <div className="text-sm text-muted-foreground">
                  {format(new Date(note.createdAt), "MMM d, yyyy • h:mm a")}
                </div>
                {isCoach && note.learner && (
                  <div className="text-sm text-blue-600">
                    For: {note.learner.displayName}
                  </div>
                )}
              </div>
              <div className="flex gap-2">
                <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                  {note.noteType === 'action_item' || note.isAction ? 'Action' : 'Note'}
                </Badge>
                {note.isPrivate && (
                  <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200">
                    Private
                  </Badge>
                )}
              </div>
            </div>
            
            {/* Template Information */}
            {note.templateId && (
              <div className="p-4 bg-gradient-to-r from-purple-50 to-indigo-50 rounded-lg border border-purple-200">
                <div className="flex items-center gap-2 mb-3">
                  <FileText className="h-5 w-5 text-purple-600" />
                  <span className="font-medium text-purple-800">Template Used</span>
                </div>
                <div className="text-sm text-purple-700">
                  {getTemplateName(note.templateId)}
                </div>
              </div>
            )}

            {/* Content Section */}
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-gray-600" />
                <span className="font-medium text-gray-800">Content</span>
              </div>
              <div className="bg-white border border-gray-200 rounded-lg p-4">
                <div className="prose max-w-none">
                  <div className="whitespace-pre-wrap text-sm font-sans text-gray-800 leading-relaxed">
                    {note.content || 'No content available'}
                  </div>
                </div>
              </div>
            </div>
            
            {note.resourceLink && (
              <div className="p-3 bg-blue-50 rounded-lg">
                <div className="text-sm font-medium mb-1">Resource Link</div>
                <a
                  href={note.resourceLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:underline text-sm flex items-center gap-1"
                >
                  <ExternalLink className="h-3 w-3" />
                  {note.resourceLink}
                </a>
              </div>
            )}
            
            {note.goal && (
              <div className="p-3 bg-green-50 rounded-lg">
                <div className="text-sm font-medium mb-1">Related Goal</div>
                <div className="text-sm">{note.goal.title}</div>
                {note.goal.description && (
                  <div className="text-xs text-muted-foreground mt-1">{note.goal.description}</div>
                )}
              </div>
            )}
            
            {note.session?.topic && (
              <div className="p-3 bg-purple-50 rounded-lg">
                <div className="text-sm font-medium mb-1">Session Context</div>
                <div className="text-sm flex items-center gap-1">
                  <Video className="h-3 w-3" />
                  {note.session.topic}
                </div>
              </div>
            )}
            
            {(note.noteType === 'action_item' || note.isAction) && note.actionDueDate && (
              <div className="p-3 bg-orange-50 rounded-lg">
                <div className="text-sm font-medium mb-1">Due Date</div>
                <div className="text-sm flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  {format(new Date(note.actionDueDate), "MMM d, yyyy")}
                </div>
              </div>
            )}
            
            <div className="flex gap-2 pt-4">
              {(isCoach || note.authorId === user?.id) && (
                <Button
                  onClick={() => {
                    setSelectedNote(note);
                    setShowNoteDialog(false);
                    setShowNotePanel(true);
                  }}
                >
                  <Edit className="h-4 w-4 mr-2" />
                  Edit
                </Button>
              )}
              {note.sessionId && (
                <Button variant="outline" asChild>
                  <Link to={`/coaching/sessions/${note.sessionId}`}>
                    <Video className="h-4 w-4 mr-2" />
                    View Session
                  </Link>
                </Button>
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
    );
  };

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
            {isCoach ? 'Manage your coaching notes and action items' : 'View and manage your notes and action items'}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col lg:flex-row gap-4">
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
          {isCoach && uniqueLearners.length > 0 && (
            <Select value={selectedLearner} onValueChange={setSelectedLearner}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="All Learners" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">📊 All Learners</SelectItem>
                {uniqueLearners.map((learner: any) => (
                  <SelectItem key={learner.id} value={learner.id.toString()}>
                    👤 {learner.displayName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          <Select value={sortBy} onValueChange={(value: 'date' | 'author' | 'learner' | 'type') => setSortBy(value)}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="date">Date</SelectItem>
              <SelectItem value="author">Author</SelectItem>
              {isCoach && <SelectItem value="learner">Learner</SelectItem>}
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
        </div>
      </div>

      {/* Tabs or Direct Content */}
      {(showOnlyNotes || showOnlyActions) ? (
        // Show only specific content without tabs
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center gap-2">
            {showOnlyNotes && (
              <>
                <FileText className="h-4 w-4" />
                <span className="font-medium">Notes ({filteredNotes.length})</span>
              </>
            )}
            {showOnlyActions && (
              <>
                <Activity className="h-4 w-4" />
                <span className="font-medium">Actions ({filteredActions.length})</span>
              </>
            )}
          </div>
          
          {/* Content-specific actions */}
          <div className="flex gap-2">
            {showOnlyNotes && (
              <>
                <Button onClick={handleCreateNote} size="sm">
                  <Plus className="h-4 w-4 mr-2" />
                  Create Note
                </Button>
                {isCoach && (
                  <Button onClick={() => setShowTemplateSelector(true)} variant="outline" size="sm">
                    <FileText className="h-4 w-4 mr-2" />
                    Use Template
                  </Button>
                )}
              </>
            )}
            {showOnlyActions && (
              <Button onClick={handleCreateAction} size="sm">
                <Plus className="h-4 w-4 mr-2" />
                Create Action
              </Button>
            )}
          </div>
        </div>
      ) : (
        // Show tabs when neither showOnlyNotes nor showOnlyActions is true
        <Tabs value={activeTab} onValueChange={(value) => {
          setActiveTab(value);
          setFilterStatus('all'); // Reset filter when switching tabs
        }} className="w-full">
          <div className="flex justify-between items-center mb-4">
            <TabsList className="grid w-full max-w-md grid-cols-2">
              <TabsTrigger value="notes" className="flex items-center gap-2">
                <FileText className="h-4 w-4" />
                Notes ({filteredNotes.length})
              </TabsTrigger>
              <TabsTrigger value="actions" className="flex items-center gap-2">
                <Activity className="h-4 w-4" />
                Actions ({filteredActions.length})
              </TabsTrigger>
            </TabsList>
            
            {/* Tab-specific actions */}
            <div className="flex gap-2">
              {activeTab === 'notes' ? (
                <>
                  <Button onClick={handleCreateNote} size="sm">
                    <Plus className="h-4 w-4 mr-2" />
                    Create Note
                  </Button>
                  {isCoach && (
                    <Button onClick={() => setShowTemplateSelector(true)} variant="outline" size="sm">
                      <FileText className="h-4 w-4 mr-2" />
                      Use Template
                    </Button>
                  )}
                </>
              ) : (
                <Button onClick={handleCreateAction} size="sm">
                  <Plus className="h-4 w-4 mr-2" />
                  Create Action
                </Button>
              )}
            </div>
          </div>
        </Tabs>
      )}

      {/* Content Area */}
      <div className="mt-6">
        {(showOnlyNotes || (!showOnlyNotes && !showOnlyActions && activeTab === 'notes')) && (
          <div className="space-y-4">
            {/* Notes Content */}
            {filteredNotes.length === 0 ? (
              <div className="text-center py-12">
                <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium mb-2">No notes found</h3>
                <p className="text-muted-foreground">
                  {searchTerm ? 'Try adjusting your search terms.' : 'Your notes will appear here once created.'}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {isCoach && selectedLearner === 'all' ? (
                  // Group by learner for coaches when no specific learner is selected
                  Object.entries(groupItemsByLearner(filteredNotes)).map(([learnerName, learnerNotes]) => (
                    <Card key={learnerName} className="p-4">
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                          <Users className="h-5 w-5 text-blue-600" />
                          <h3 className="font-semibold text-lg">{learnerName}</h3>
                        </div>
                        <Badge variant="secondary">
                          {learnerNotes.length} notes
                        </Badge>
                      </div>
                      <div className="space-y-3 max-h-96 overflow-y-auto">
                        {learnerNotes.map((note) => (
                          <NoteListItem key={note.id} note={note} />
                        ))}
                      </div>
                    </Card>
                  ))
                ) : (
                  // Simple list for learners or when specific learner is selected
                  <ScrollArea className="h-[600px]">
                    <div className="space-y-3">
                      {filteredNotes.map((note) => (
                        <NoteListItem key={note.id} note={note} />
                      ))}
                    </div>
                  </ScrollArea>
                )}
              </div>
            )}
          </div>
        )}

        {(showOnlyActions || (!showOnlyNotes && !showOnlyActions && activeTab === 'actions')) && (
          <div className="space-y-4">
            {/* Action filter for actions */}
            <div className="flex justify-end">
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
            
            {/* Actions Content */}
            {filteredActions.length === 0 ? (
              <div className="text-center py-12">
                <Activity className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium mb-2">No actions found</h3>
                <p className="text-muted-foreground">
                  {searchTerm ? 'Try adjusting your search terms.' : 'Your action items will appear here once created.'}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {isCoach && selectedLearner === 'all' ? (
                  // Group by learner for coaches when no specific learner is selected
                  Object.entries(groupItemsByLearner(filteredActions)).map(([learnerName, learnerActions]) => (
                    <Card key={learnerName} className="p-4">
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                          <Users className="h-5 w-5 text-blue-600" />
                          <h3 className="font-semibold text-lg">{learnerName}</h3>
                        </div>
                        <Badge variant="secondary">
                          {learnerActions.length} actions
                        </Badge>
                      </div>
                      <div className="space-y-3 max-h-96 overflow-y-auto">
                        {learnerActions.map((action) => (
                          <NoteListItem key={action.id} note={action} isAction />
                        ))}
                      </div>
                    </Card>
                  ))
                ) : (
                  // Simple list for learners or when specific learner is selected
                  <ScrollArea className="h-[600px]">
                    <div className="space-y-3">
                      {filteredActions.map((action) => (
                        <NoteListItem key={action.id} note={action} isAction />
                      ))}
                    </div>
                  </ScrollArea>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Dialogs */}
      {!showOnlyNotes && !showOnlyActions && (
        <div style={{ display: 'none' }}>
          <TabsContent value="notes" className="mt-6">
          {filteredNotes.length === 0 ? (
            <div className="text-center py-12">
              <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium mb-2">No notes found</h3>
              <p className="text-muted-foreground">
                {searchTerm ? 'Try adjusting your search terms.' : 'Your notes will appear here once created.'}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {isCoach && selectedLearner === 'all' ? (
                // Group by learner for coaches when no specific learner is selected
                Object.entries(groupItemsByLearner(filteredNotes)).map(([learnerName, learnerNotes]) => (
                  <Card key={learnerName} className="p-4">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-2">
                        <Users className="h-5 w-5 text-blue-600" />
                        <h3 className="font-semibold text-lg">{learnerName}</h3>
                      </div>
                      <Badge variant="secondary">
                        {learnerNotes.length} notes
                      </Badge>
                    </div>
                    <div className="space-y-3 max-h-96 overflow-y-auto">
                      {learnerNotes.map((note) => (
                        <NoteListItem key={note.id} note={note} />
                      ))}
                    </div>
                  </Card>
                ))
              ) : (
                // Simple list for learners or when specific learner is selected
                <ScrollArea className="h-[600px]">
                  <div className="space-y-3">
                    {filteredNotes.map((note) => (
                      <NoteListItem key={note.id} note={note} />
                    ))}
                  </div>
                </ScrollArea>
              )}
            </div>
          )}
        </TabsContent>

        <TabsContent value="actions" className="mt-6">
          <div className="space-y-4">
            {/* Action filter for actions tab */}
            <div className="flex justify-end">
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
            
            {filteredActions.length === 0 ? (
              <div className="text-center py-12">
                <Activity className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium mb-2">No actions found</h3>
                <p className="text-muted-foreground">
                  {searchTerm ? 'Try adjusting your search terms.' : 'Your action items will appear here once created.'}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {isCoach && selectedLearner === 'all' ? (
                  // Group by learner for coaches when no specific learner is selected
                  Object.entries(groupItemsByLearner(filteredActions)).map(([learnerName, learnerActions]) => (
                    <Card key={learnerName} className="p-4">
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                          <Users className="h-5 w-5 text-green-600" />
                          <h3 className="font-semibold text-lg">{learnerName}</h3>
                        </div>
                        <Badge variant="secondary">
                          {learnerActions.length} actions
                        </Badge>
                      </div>
                      <div className="space-y-3 max-h-96 overflow-y-auto">
                        {learnerActions.map((action) => (
                          <NoteListItem key={action.id} note={action} isAction />
                        ))}
                      </div>
                    </Card>
                  ))
                ) : (
                  // Simple list for learners or when specific learner is selected
                  <ScrollArea className="h-[600px]">
                    <div className="space-y-3">
                      {filteredActions.map((action) => (
                        <NoteListItem key={action.id} note={action} isAction />
                      ))}
                    </div>
                  </ScrollArea>
                )}
              </div>
            )}
          </div>
        )}
      </div>
      
      {/* Dialogs */}
      <NoteDialog 
        note={selectedNoteForView} 
        open={showNoteDialog} 
        onOpenChange={setShowNoteDialog} 
      />

      {/* Note Panel - available to all users */}
      <NotePanel
        isOpen={showNotePanel}
        onClose={() => {
          setShowNotePanel(false);
          setSelectedNote(null);
        }}
        selectedNote={selectedNote}
        onRefresh={() => {
          refetch();
          queryClient.invalidateQueries({ queryKey: ['/api/direct-notes'] });
        }}
      />

      {/* Action Panel - available to all users */}
      <ActionPanel
        isOpen={showActionPanel}
        onClose={() => {
          setShowActionPanel(false);
          setSelectedAction(null);
        }}
        selectedAction={selectedAction}
        onRefresh={() => {
          refetch();
          queryClient.invalidateQueries({ queryKey: ['/api/direct-notes'] });
        }}
      />

      {/* Template Selector - coach only */}
      {isCoach && (
        <NoteTemplateSelector
          isOpen={showTemplateSelector}
          setIsOpen={setShowTemplateSelector}
          onSelectTemplate={(template, filledData) => {
            // Handle template selection
            setShowTemplateSelector(false);
            setShowNotePanel(true);
          }}
          onCancel={() => {
            setShowTemplateSelector(false);
          }}
        />
      )}
    </div>
  );
}