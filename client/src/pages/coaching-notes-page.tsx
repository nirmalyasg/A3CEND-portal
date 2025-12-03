import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Loader2,
  Search,
  Plus,
  FileText,
  Eye,
  Pencil,
  Trash2,
  Calendar,
  StickyNote,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import ActionItemPanel from "@/components/ActionItemPanel";

interface SessionNote {
  id: number;
  sessionId?: number;
  authorId: number;
  content: string;
  noteType?: string;
  timestamp: string;
  isPrivate: boolean;
  isAction?: boolean;
  actionDueDate?: string;
  actionCompleted?: boolean;
  author?: {
    id: number;
    displayName: string;
    profileImage?: string;
  };
  session?: {
    id: number;
    topic?: string;
    scheduledAt: string;
    coach?: {
      name: string;
    };
  };
  goal?: {
    id: number;
    title: string;
  } | null;
}

export default function CoachingNotesPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [deleteNoteId, setDeleteNoteId] = useState<number | null>(null);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [newNoteContent, setNewNoteContent] = useState("");
  const [isPrivate, setIsPrivate] = useState(false);
  const [showActionPanel, setShowActionPanel] = useState(false);

  const { data: notesData, isLoading } = useQuery<{
    success: boolean;
    data: SessionNote[];
  }>({
    queryKey: ["/api/direct-notes"],
    enabled: !!user?.id,
  });

  const notes = notesData?.data || [];

  const filteredNotes = useMemo(() => {
    let result = notes;

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(
        (note) =>
          note.content?.toLowerCase().includes(query) ||
          note.session?.topic?.toLowerCase().includes(query) ||
          note.author?.displayName?.toLowerCase().includes(query)
      );
    }

    if (activeTab === "coaching") {
      result = result.filter((note) => note.sessionId && note.session);
    } else if (activeTab === "other") {
      result = result.filter((note) => !note.sessionId);
    }

    return result.sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
  }, [notes, searchQuery, activeTab]);

  const coachingNotesCount = notes.filter((n) => n.sessionId && n.session).length;
  const otherNotesCount = notes.filter((n) => !n.sessionId).length;

  const createNoteMutation = useMutation({
    mutationFn: async (noteData: any) => {
      return await apiRequest("/api/notes", {
        method: "POST",
        body: JSON.stringify(noteData),
      });
    },
    onSuccess: () => {
      toast({ title: "Note created successfully" });
      queryClient.invalidateQueries({ queryKey: ["/api/direct-notes"] });
      setShowCreateDialog(false);
      setNewNoteContent("");
      setIsPrivate(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to create note",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const deleteNoteMutation = useMutation({
    mutationFn: async (noteId: number) => {
      return await apiRequest(`/api/notes/${noteId}`, {
        method: "DELETE",
      });
    },
    onSuccess: () => {
      toast({ title: "Note deleted" });
      queryClient.invalidateQueries({ queryKey: ["/api/direct-notes"] });
      setDeleteNoteId(null);
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to delete note",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleCreateNote = () => {
    if (!newNoteContent.trim()) {
      toast({
        title: "Cannot save empty note",
        variant: "destructive",
      });
      return;
    }

    createNoteMutation.mutate({
      authorId: user?.id,
      content: newNoteContent,
      timestamp: new Date(),
      isPrivate,
      noteType: "note",
    });
  };

  const isCoachingNote = (note: SessionNote) => {
    return note.sessionId && note.session;
  };

  if (isLoading) {
    return (
      <ModernDashboardLayout>
        <div className="flex justify-center items-center min-h-[400px]">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </ModernDashboardLayout>
    );
  }

  return (
    <ModernDashboardLayout>
      <div className="p-6 max-w-6xl">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900" data-testid="text-page-title">
              Notes
            </h1>
            <p className="text-gray-500 mt-1">View and manage your notes and action items</p>
          </div>
          <Button
            onClick={() => setShowCreateDialog(true)}
            className="bg-[#fa6793] hover:bg-[#e55a87] text-white"
            data-testid="button-create-note"
          >
            <Plus className="h-4 w-4 mr-2" />
            Create New Note
          </Button>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-6">
          <TabsList className="bg-transparent border-b border-gray-200 w-full justify-start rounded-none p-0 h-auto">
            <TabsTrigger
              value="all"
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-[#fa6793] data-[state=active]:text-[#fa6793] data-[state=active]:bg-transparent px-4 py-3 font-medium"
              data-testid="tab-all-notes"
            >
              All Notes ({notes.length})
            </TabsTrigger>
            <TabsTrigger
              value="coaching"
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-[#fa6793] data-[state=active]:text-[#fa6793] data-[state=active]:bg-transparent px-4 py-3 font-medium"
              data-testid="tab-coaching-notes"
            >
              Coaching Notes ({coachingNotesCount})
            </TabsTrigger>
            <TabsTrigger
              value="other"
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-[#fa6793] data-[state=active]:text-[#fa6793] data-[state=active]:bg-transparent px-4 py-3 font-medium"
              data-testid="tab-other-notes"
            >
              Other Notes ({otherNotesCount})
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="relative mb-6">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            type="text"
            placeholder="Search notes and actions..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
            data-testid="input-search"
          />
        </div>

        {filteredNotes.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-16">
              <StickyNote className="h-12 w-12 text-gray-300 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No Notes Found</h3>
              <p className="text-gray-500 text-center max-w-md mb-4">
                {searchQuery
                  ? "No notes match your search criteria."
                  : "You haven't created any notes yet. Start by creating a new note."}
              </p>
              {!searchQuery && (
                <Button
                  onClick={() => setShowCreateDialog(true)}
                  variant="outline"
                  className="border-[#fa6793] text-[#fa6793] hover:bg-[#fa6793]/10"
                >
                  Create Your First Note
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {filteredNotes.map((note) => (
              <Card
                key={note.id}
                className="overflow-hidden hover:shadow-md transition-shadow"
                data-testid={`card-note-${note.id}`}
              >
                <CardContent className="p-4">
                  <div className="flex items-start gap-4">
                    <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-amber-100 flex items-center justify-center">
                      <StickyNote className="h-5 w-5 text-amber-600" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-semibold text-gray-900 line-clamp-1">
                              {note.session?.topic || 
                                (note.content.length > 50 
                                  ? note.content.substring(0, 50) + "..." 
                                  : note.content.split('\n')[0] || "Untitled Note")}
                            </h3>
                            {isCoachingNote(note) && (
                              <Badge
                                variant="outline"
                                className="bg-[#fa6793]/10 text-[#fa6793] border-[#fa6793]/30"
                              >
                                Coaching
                              </Badge>
                            )}
                            {note.isAction && (
                              <Badge
                                variant="outline"
                                className={
                                  note.actionCompleted
                                    ? "bg-green-50 text-green-700 border-green-200"
                                    : "bg-blue-50 text-blue-700 border-blue-200"
                                }
                              >
                                {note.actionCompleted ? "Completed" : "Action Item"}
                              </Badge>
                            )}
                          </div>
                          <p className="text-gray-600 text-sm mt-1 line-clamp-2">
                            {note.content}
                          </p>
                          {note.session?.coach?.name && (
                            <Link
                              to={`/coaching/sessions/${note.sessionId}`}
                              className="text-[#fa6793] text-sm hover:underline mt-1 inline-block"
                            >
                              Coach: {note.session.coach.name}
                            </Link>
                          )}
                        </div>

                        <div className="flex items-center gap-1 flex-shrink-0">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-gray-400 hover:text-gray-600"
                            onClick={() => {
                              if (note.sessionId) {
                                navigate(`/coaching/sessions/${note.sessionId}`);
                              }
                            }}
                            data-testid={`button-view-${note.id}`}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-gray-400 hover:text-gray-600"
                            data-testid={`button-edit-${note.id}`}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-gray-400 hover:text-red-600"
                            onClick={() => setDeleteNoteId(note.id)}
                            data-testid={`button-delete-${note.id}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 mt-2 text-xs text-gray-500">
                        <Calendar className="h-3 w-3" />
                        {format(new Date(note.timestamp), "MMMM d, yyyy")} • {format(new Date(note.timestamp), "h:mm a")}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Create New Note</DialogTitle>
              <DialogDescription>
                Add a new note to keep track of your thoughts and ideas.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div>
                <Label htmlFor="note-content">Note Content</Label>
                <Textarea
                  id="note-content"
                  placeholder="Write your note here..."
                  value={newNoteContent}
                  onChange={(e) => setNewNoteContent(e.target.value)}
                  rows={5}
                  className="mt-1"
                  data-testid="textarea-note-content"
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Switch
                    id="private"
                    checked={isPrivate}
                    onCheckedChange={setIsPrivate}
                    data-testid="switch-private"
                  />
                  <Label htmlFor="private" className="text-sm">
                    Private note (only visible to you)
                  </Label>
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setShowCreateDialog(false);
                  setNewNoteContent("");
                  setIsPrivate(false);
                }}
                data-testid="button-cancel-create"
              >
                Cancel
              </Button>
              <Button
                onClick={handleCreateNote}
                className="bg-[#fa6793] hover:bg-[#e55a87]"
                disabled={createNoteMutation.isPending}
                data-testid="button-submit-note"
              >
                {createNoteMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creating...
                  </>
                ) : (
                  "Create Note"
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <AlertDialog open={!!deleteNoteId} onOpenChange={() => setDeleteNoteId(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Note</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete this note? This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel data-testid="button-cancel-delete">Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => deleteNoteId && deleteNoteMutation.mutate(deleteNoteId)}
                className="bg-red-600 hover:bg-red-700"
                data-testid="button-confirm-delete"
              >
                {deleteNoteMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Deleting...
                  </>
                ) : (
                  "Delete"
                )}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </ModernDashboardLayout>
  );
}
