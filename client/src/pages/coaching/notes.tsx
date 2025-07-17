import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import { 
  Calendar, 
  Clock, 
  Search, 
  FileText, 
  Plus,
  User,
  Filter,
  ClipboardList,
  MessageSquare,
  Star,
  Target
} from "lucide-react";
import ActionItemPanel from "@/components/ActionItemPanel";
import { NoteTemplateSelector } from "@/components/NoteTemplateSelector";
import { format } from "date-fns";

interface SessionNote {
  id: number;
  content: string;
  noteType: string;
  isPrivate: boolean;
  createdAt: string;
  author?: {
    id: number;
    displayName: string;
  };
  session?: {
    id: number;
    topic?: string;
    scheduledAt: string;
  };
  goal?: {
    id: number;
    title: string;
  };
  templateId?: number;
  templateData?: any;
}

const noteTypeIcons = {
  'note': <FileText className="h-4 w-4" />,
  'feedback': <MessageSquare className="h-4 w-4" />,
  'goal': <Target className="h-4 w-4" />,
  'progress': <Star className="h-4 w-4" />,
  'review': <ClipboardList className="h-4 w-4" />
};

const noteTypeLabels = {
  'note': 'Note',
  'feedback': 'Feedback',
  'goal': 'Goal',
  'progress': 'Progress',
  'review': 'Review'
};

export default function NotesPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [showNotePanel, setShowNotePanel] = useState(false);
  const [showTemplateSelector, setShowTemplateSelector] = useState(false);
  const [selectedNote, setSelectedNote] = useState<SessionNote | null>(null);

  const { data: notesData, isLoading, refetch } = useQuery({
    queryKey: ['/api/direct-notes'],
    queryFn: async () => {
      const response = await fetch('/api/direct-notes');
      if (!response.ok) throw new Error('Failed to fetch notes');
      return response.json();
    },
  });

  const allNotes = notesData?.data || [];
  const sessionNotes = allNotes.filter((note: any) => 
    note.noteType !== 'action_item' && !note.isAction
  );

  const notesByType = {
    all: sessionNotes,
    feedback: sessionNotes.filter((note: SessionNote) => note.noteType === 'feedback'),
    goal: sessionNotes.filter((note: SessionNote) => note.noteType === 'goal'),
    progress: sessionNotes.filter((note: SessionNote) => note.noteType === 'progress'),
    review: sessionNotes.filter((note: SessionNote) => note.noteType === 'review'),
    note: sessionNotes.filter((note: SessionNote) => note.noteType === 'note')
  };

  const filteredNotes = () => {
    let filtered = notesByType[activeTab as keyof typeof notesByType] || sessionNotes;

    if (searchTerm) {
      filtered = filtered.filter((note: SessionNote) =>
        note.content.toLowerCase().includes(searchTerm.toLowerCase()) ||
        note.author?.displayName.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    return filtered;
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
    // Create a new note with template content
    setSelectedNote({
      id: 0,
      content: generateTemplateContent(template, templateData),
      noteType: 'note',
      isPrivate: false,
      createdAt: new Date().toISOString(),
      templateId: template.id,
      templateData: templateData
    });
    setShowTemplateSelector(false);
    setShowNotePanel(true);
  };

  const generateTemplateContent = (template: any, templateData: any) => {
    if (template.templateType === 'structured' && templateData.sections) {
      return templateData.sections
        .map((section: any) => `${section.title}:\n${section.value || ''}\n`)
        .join('\n');
    }
    
    if (template.templateType === 'checklist' && templateData.checklistItems) {
      return templateData.checklistItems
        .map((item: any) => `${item.checked ? '✓' : '☐'} ${item.text}`)
        .join('\n');
    }
    
    if (template.templateType === 'freeform') {
      return templateData.freeformContent || '';
    }
    
    return '';
  };

  const getNoteTypeIcon = (noteType: string) => {
    return noteTypeIcons[noteType as keyof typeof noteTypeIcons] || <FileText className="h-4 w-4" />;
  };

  const getNoteTypeLabel = (noteType: string) => {
    return noteTypeLabels[noteType as keyof typeof noteTypeLabels] || 'Note';
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Session Notes</h1>
          <p className="text-muted-foreground">
            View and manage coaching session notes and templates
          </p>
        </div>
        <div className="flex gap-2">
          <Button 
            variant="outline" 
            onClick={() => setShowTemplateSelector(true)}
            className="flex items-center gap-2"
          >
            <ClipboardList className="h-4 w-4" />
            Browse Templates
          </Button>
          <Button onClick={handleCreateNote} className="flex items-center gap-2">
            <Plus className="h-4 w-4" />
            Create Note
          </Button>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Total Notes</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{sessionNotes.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Feedback</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{notesByType.feedback.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Goals</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{notesByType.goal.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Progress</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-600">{notesByType.progress.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Reviews</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{notesByType.review.length}</div>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <div className="flex gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Search notes..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {/* Notes List */}
      <Card>
        <CardHeader>
          <CardTitle>Session Notes</CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-6">
              <TabsTrigger value="all">All ({sessionNotes.length})</TabsTrigger>
              <TabsTrigger value="feedback">Feedback ({notesByType.feedback.length})</TabsTrigger>
              <TabsTrigger value="goal">Goals ({notesByType.goal.length})</TabsTrigger>
              <TabsTrigger value="progress">Progress ({notesByType.progress.length})</TabsTrigger>
              <TabsTrigger value="review">Reviews ({notesByType.review.length})</TabsTrigger>
              <TabsTrigger value="note">Notes ({notesByType.note.length})</TabsTrigger>
            </TabsList>
            
            <TabsContent value={activeTab} className="mt-4">
              <ScrollArea className="h-[600px]">
                <div className="space-y-4">
                  {isLoading ? (
                    <div className="text-center py-8">Loading notes...</div>
                  ) : filteredNotes().length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      No notes found.
                    </div>
                  ) : (
                    filteredNotes().map((note: SessionNote) => (
                      <Card 
                        key={note.id} 
                        className="cursor-pointer transition-all hover:shadow-md"
                        onClick={() => handleEditNote(note)}
                      >
                        <CardHeader className="pb-3">
                          <div className="flex items-start justify-between">
                            <div className="flex items-center gap-2">
                              {getNoteTypeIcon(note.noteType)}
                              <Badge variant="outline">{getNoteTypeLabel(note.noteType)}</Badge>
                              {note.isPrivate && (
                                <Badge variant="secondary" className="text-xs">Private</Badge>
                              )}
                              {note.templateId && (
                                <Badge variant="outline" className="text-xs">Template</Badge>
                              )}
                            </div>
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                              <User className="h-4 w-4" />
                              {note.author?.displayName || 'Unknown'}
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent className="pt-0">
                          <div className="space-y-3">
                            <p className="text-sm leading-relaxed line-clamp-3">{note.content}</p>
                            
                            <div className="flex items-center justify-between text-xs text-muted-foreground">
                              <div className="flex items-center gap-4">
                                <div className="flex items-center gap-1">
                                  <Clock className="h-3 w-3" />
                                  {format(new Date(note.createdAt), 'MMM d, yyyy h:mm a')}
                                </div>
                              </div>
                              {note.session?.topic && (
                                <div className="flex items-center gap-1">
                                  <FileText className="h-3 w-3" />
                                  {note.session.topic}
                                </div>
                              )}
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))
                  )}
                </div>
              </ScrollArea>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Note Panel */}
      {showNotePanel && (
        <ActionItemPanel
          isAction={false}
          setIsAction={setShowNotePanel}
          onSelectResource={() => {}}
          selectedResource={null}
          actionDueDate={undefined}
          setActionDueDate={() => {}}
          learnerId={user?.id || 0}
          setSelectedGoal={() => {}}
          selectedGoal={selectedNote?.goal?.id}
          handleSaveNote={() => {
            setShowNotePanel(false);
            refetch();
          }}
          createNoteMutation={{} as any}
          editNote={selectedNote}
          noteContent={selectedNote?.content || ''}
          setNoteContent={() => {}}
          showIsPrivate={true}
          isPrivate={selectedNote?.isPrivate || false}
          setIsPrivate={() => {}}
          progressStage="none"
          setProgressStage={() => {}}
        />
      )}

      {/* Template Selector */}
      <NoteTemplateSelector
        isOpen={showTemplateSelector}
        setIsOpen={setShowTemplateSelector}
        onSelectTemplate={handleTemplateSelect}
        onCancel={() => setShowTemplateSelector(false)}
      />
    </div>
  );
}