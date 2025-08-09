import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Search,
  Loader2,
  FileText,
  Link as LinkIcon,
  Video,
  Image,
  File,
  Check,
  Save,
  ClipboardList,
  X,
} from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { Badge } from "@/components/ui/badge";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Edit,
  Plus,
  Trash2,
} from "lucide-react";
import { format } from "date-fns";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { Spinner } from "@/components/ui/spinner";
import CourseBrowser from "./CourseBrowser";
import { cn } from "@/lib/utils";
import { SelectedResource, SessionNoteType } from "@/pages/coaching-session";
import { UseMutationResult } from "@tanstack/react-query";
import { Textarea } from "./ui/textarea";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
  SelectLabel,
} from "@/components/ui/select";
import { SessionWithGoals } from "@/pages/coaching/notes-and-actions";
import { NoteTemplateSelector } from "@/components/NoteTemplateSelector";
import { useAuth } from "@/hooks/use-auth";

interface CourseContent {
  id: number;
  courseId: number;
  title: string;
  description?: string;
  contentType: string;
  category: string;
  url?: string;
  fileKey?: string;
  summary?: string;
  status?: string;
}

interface NoteFormData {
  content: string;
  noteType: string;
  isPrivate: boolean;
  sessionId?: number;
  goalId?: number;
  templateId?: number;
  templateData?: any;
  coacheeId?: number;
  resourceLink?: string;
}

interface NotePanelProps {
  isOpen: boolean;
  onClose: () => void;
  selectedNote?: any;
  onRefresh?: () => void;
}

const NotePanel: React.FC<NotePanelProps> = ({
  isOpen,
  onClose,
  selectedNote,
  onRefresh,
}) => {
  const { toast } = useToast();
  const { user } = useAuth();
  const isLearner = user?.userType === "learner";
  const queryClient = useQueryClient();
  
  const [noteContent, setNoteContent] = useState("");
  const [noteType, setNoteType] = useState("note");
  const [isPrivate, setIsPrivate] = useState(false);
  const [selectedResource, setSelectedResource] = useState<SelectedResource | null>(null);
  const [sessionId, setSessionId] = useState<number | null>(null);
  const [goalId, setGoalId] = useState<number | null>(null);
  const [coacheeId, setCoacheeId] = useState<number | null>(null);
  const [isTemplatesSelectorOpen, setIsTemplatesSelectorOpen] = useState(false);

  // Load existing note data when editing
  useEffect(() => {
    if (selectedNote) {
      setNoteContent(selectedNote.content || "");
      setNoteType(selectedNote.noteType || "note");
      setIsPrivate(selectedNote.isPrivate || false);
      setSessionId(selectedNote.sessionId || null);
      setGoalId(selectedNote.goalId || null);
      setCoacheeId(selectedNote.coacheeId || null);
      // Handle resource link for existing notes
      if (selectedNote.resourceLink) {
        setSelectedResource({
          id: 0, // We don't have the original resource ID
          title: "Linked Resource",
          url: selectedNote.resourceLink,
          courseName: "Unknown Course",
          contentType: "unknown"
        });
      } else {
        setSelectedResource(null);
      }
    } else {
      // Reset form for new note
      setNoteContent("");
      setNoteType("note");
      setIsPrivate(false);
      setSelectedResource(null);
      setSessionId(null);
      setGoalId(null);
      setCoacheeId(null);
    }
  }, [selectedNote, isOpen]);

  const { data: sessionsData } = useQuery({
    queryKey: ['/api/coach/sessions'],
    queryFn: async () => {
      const response = await fetch('/api/coach/sessions');
      if (!response.ok) throw new Error('Failed to fetch sessions');
      return response.json();
    },
  });

  const sessions = sessionsData?.data || [];

  const { data: coacheesData } = useQuery({
    queryKey: ['/api/coach-learner-assignments/my-learners'],
    queryFn: async () => {
      const response = await fetch('/api/coach-learner-assignments/my-learners');
      if (!response.ok) throw new Error('Failed to fetch coachees');
      return response.json();
    },
  });

  const coachees = coacheesData?.data || [];
  


  const createNoteMutation = useMutation({
    mutationFn: async (noteData: NoteFormData) => {
      const response = await fetch('/api/coach/notes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(noteData),
      });
      if (!response.ok) throw new Error('Failed to create note');
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Note created successfully",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/coach/notes'] });
      queryClient.invalidateQueries({ queryKey: ['/api/direct-notes'] });
      onRefresh?.();
      onClose();
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to create note",
        variant: "destructive",
      });
    },
  });

  const updateNoteMutation = useMutation({
    mutationFn: async (noteData: NoteFormData & { id: number }) => {
      const response = await fetch(`/api/coach/notes/${noteData.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(noteData),
      });
      if (!response.ok) throw new Error('Failed to update note');
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Note updated successfully",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/coach/notes'] });
      queryClient.invalidateQueries({ queryKey: ['/api/direct-notes'] });
      onRefresh?.();
      onClose();
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to update note",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = () => {
    if (!noteContent.trim()) {
      toast({
        title: "Error",
        description: "Please enter note content",
        variant: "destructive",
      });
      return;
    }

    const noteData: NoteFormData = {
      content: noteContent,
      noteType,
      isPrivate,
      sessionId: sessionId || undefined,
      goalId: goalId || undefined,
      coacheeId: coacheeId||user?.id || undefined,
      resourceLink: selectedResource?.url || undefined,
    };

    if (selectedNote?.id) {
      updateNoteMutation.mutate({ ...noteData, id: selectedNote.id });
    } else {
      createNoteMutation.mutate(noteData);
    }
  };

  const handleTemplateSelect = (template: any, templateData: any) => {
    let noteContent = '';
    
    if (template.templateType === 'structured' && template.content.sections) {
      // Format structured template data
      noteContent = template.content.sections
        .map((section: any) => {
          const value = templateData[section.id] || '';
          return `${section.title}:\n${value}\n`;
        })
        .join('\n');
    } else if (template.templateType === 'checklist' && template.content.checklistItems) {
      // Format checklist template data
      noteContent = template.content.checklistItems
        .map((item: any) => {
          const checked = templateData[item.id] !== undefined ? templateData[item.id] : item.checked;
          return `${checked ? '☑' : '☐'} ${item.text}`;
        })
        .join('\n');
    } else if (template.templateType === 'freeform') {
      // Format freeform template data
      noteContent = templateData.freeformContent || '';
    }
    
    setNoteContent(noteContent);
    setIsTemplatesSelectorOpen(false);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle>
            {selectedNote ? "Edit Note" : "Create New Note"}
          </DialogTitle>
        </DialogHeader>
        
        <div className="flex-1 flex flex-col">
          <ScrollArea className="h-[50vh]">
            <div className="space-y-4 p-4">
              {/* Private checkbox */}
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="private"
                  checked={isPrivate}
                  onChange={(e) => setIsPrivate(e.target.checked)}
                  className="h-4 w-4"
                />
                <label htmlFor="private" className="text-sm">
                  Private
                </label>
              </div>

              {/* Note Type Selection */}
              <div className="space-y-2">
                <Label htmlFor="noteType">Note Type</Label>
                <Select value={noteType} onValueChange={setNoteType}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select note type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="note">General Note</SelectItem>
                    <SelectItem value="feedback">Feedback</SelectItem>
                    <SelectItem value="goal">Goal</SelectItem>
                    <SelectItem value="progress">Progress</SelectItem>
                    <SelectItem value="review">Review</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Coachee Selection */}
            {!isLearner&&  <div className="space-y-2">
                <Label htmlFor="coachee">Assign to Coachee (Optional)</Label>
                <Select value={coacheeId?.toString() || "no-coachee"} onValueChange={(value) => setCoacheeId(value === "no-coachee" ? null : parseInt(value))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select coachee" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="no-coachee">No coachee</SelectItem>
                    {coachees.map((coachee: any) => (
                      <SelectItem key={coachee.id} value={coachee.learnerId.toString()}>
                        {coachee.learner?.displayName || coachee.learner?.email || `Learner ${coachee.learnerId}`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>}

              {/* Session Selection */}
              <div className="space-y-2">
                <Label htmlFor="session">Session (Optional)</Label>
                <Select value={sessionId?.toString() || "no-session"} onValueChange={(value) => setSessionId(value === "no-session" ? null : parseInt(value))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select session" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="no-session">No session</SelectItem>
                    {sessions.map((session: any) => (
                      <SelectItem key={session.id} value={session.id.toString()}>
                        {session.topic || `Session ${session.id}`} - {format(new Date(session.scheduledAt), 'PPP')}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Resource Selection */}
              <div className="space-y-2">
                <Label>Course Resource (Optional)</Label>
                <CourseBrowser
                  onSelectResource={(resource) => setSelectedResource(resource)}
                  selectedResource={selectedResource}
                />
                {selectedResource && (
                  <div className="mt-2 p-3 bg-muted rounded-lg">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-sm">{selectedResource.title}</p>
                        <p className="text-xs text-muted-foreground">
                          From: {selectedResource.courseName}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelectedResource(null)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </div>

              {/* Template Button */}
              <div className="flex justify-end">
                <Button 
                  variant="outline" 
                  onClick={() => setIsTemplatesSelectorOpen(true)}
                  className="flex items-center gap-2"
                >
                  <ClipboardList className="h-4 w-4" />
                  Use Template
                </Button>
              </div>

              {/* Note Content */}
              <div className="space-y-2">
                <Label htmlFor="content">Note Content</Label>
                <Textarea
                  id="content"
                  value={noteContent}
                  onChange={(e) => setNoteContent(e.target.value)}
                  placeholder="Enter your note content here..."
                  className="min-h-[200px]"
                />
              </div>
            </div>
          </ScrollArea>

          {/* Submit Button */}
          <div className="flex justify-end gap-2 mt-4 pt-4 border-t">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button 
              onClick={handleSubmit}
              disabled={createNoteMutation.isPending || updateNoteMutation.isPending}
            >
              {createNoteMutation.isPending || updateNoteMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  {selectedNote ? "Update Note" : "Create Note"}
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Template Selector Dialog */}
        <NoteTemplateSelector
          isOpen={isTemplatesSelectorOpen}
          setIsOpen={setIsTemplatesSelectorOpen}
          onSelectTemplate={handleTemplateSelect}
          onCancel={() => setIsTemplatesSelectorOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
};

export default NotePanel;