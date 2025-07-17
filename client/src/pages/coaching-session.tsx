import { useState, useEffect, useRef } from "react";
import { useParams } from "react-router-dom";
import { useQuery, useMutation } from "@tanstack/react-query";
import { CoachingSession, InsertSessionNote } from "@shared/schema";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Loader2,
  Save,
  Video,
  ArrowLeft,
  Copy,
  FileText,
  Lightbulb,
  Calendar as CalendarIcon,
  Clock,
  Maximize2,
  FileEdit,
  X,
  ExternalLink,
  ClipboardList,
  FileCheck,
  BookOpen,
  ChevronDown,
  CheckSquare,
  Minimize2,
  Edit,
  Trash,
  Trash2,
} from "lucide-react";
import { format } from "date-fns";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import { getInitials } from "@/lib/utils";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Link } from "react-router-dom";
import EmbeddedTeamsMeeting from "@/components/EmbeddedTeamsMeeting";
import JitsiMeeting from "@/components/JitsiMeeting";
import { TranscriptViewer } from "@/components/meeting/TranscriptViewer";
import StructuredSessionNotesForm from "@/components/StructuredSessionNotesForm";
import StructuredSessionNotesList from "@/components/StructuredSessionNotesList";
import CourseBrowser from "@/components/CourseBrowser";
import ActionItemPanel, { DevelopmentGoal } from "@/components/ActionItemPanel";
import ConfirmDialog from "@/components/ui/confirm-dialog";

// Using getInitials from @/lib/utils

// Component for the session notes panel
interface SessionNotesPanelProps {
  sessionId: number;
  userId: number;
  learnerId: number;
  activeTab?: "all" | "action_items";
  setActiveTab?: React.Dispatch<React.SetStateAction<"all" | "action_items">>;
  initialAction?: boolean;
  onClose?: () => void;
}
// Define the SessionNote interface
export interface SessionNoteType {
  id: number;
  sessionId: number;
  authorId: number;
  content: string;
  noteType?:
    | "note"
    | "action_item"
    | "feedback"
    | "goal"
    | "progress"
    | "action_plan"
    | "review";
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
  };
  goalId?: number;
  goal: {
    id: number;
    title: string;
    description: string;
  } | null;
}
export interface SelectedResource {
  id: number;
  title: string;
  url: string;
  courseId: number;
  courseName: string;
}
const SessionNotesPanel = ({
  sessionId,
  userId,
  activeTab: externalActiveTab,
  setActiveTab: externalSetActiveTab,
  initialAction = false,
  onClose,
  learnerId,
}: SessionNotesPanelProps) => {
  const { toast } = useToast();
  const [noteContent, setNoteContent] = useState("");
  const [isPrivate, setIsPrivate] = useState(false);
  const [isAction, setIsAction] = useState(initialAction);
  const [actionDueDate, setActionDueDate] = useState<Date | undefined>(
    undefined,
  );
  const [deleteNote, setDeleteNote] = useState<SessionNoteType | null>(null);
  const [showDeleteNoteDialog, setShowDeleteNoteDialog] = useState(false);
  const [selectedResource, setSelectedResource] =
    useState<SelectedResource | null>(null);
  const [progressStage, setProgressStage] = useState<string>("none");
  const [internalActiveTab, setInternalActiveTab] = useState<
    "all" | "action_items"
  >(externalActiveTab || "all");
  const [selectedGoal, setSelectedGoal] = useState<number | null>(null);
  const [editNote, setEditNote] = useState<SessionNoteType | null>(null);
  // Use either external or internal tab state
  const activeTab = externalActiveTab || internalActiveTab;
  const setActiveTab = externalSetActiveTab || setInternalActiveTab;
  const [showActionPanel, setShowActionPanel] = useState(false);

  const clearState = () => {
    setEditNote(null);
    setNoteContent("");
    setIsPrivate(false);
    setIsAction(false);
    setProgressStage("none");
    setActionDueDate(undefined);
    setSelectedResource(null);
    setSelectedGoal(null);
    setShowActionPanel(false);
  };
  // Query to fetch existing session notes
  const {
    data: notesData,
    isLoading: loadingNotes,
    refetch: refetchNotes,
  } = useQuery<{ success: boolean; data: SessionNoteType[] }>({
    queryKey: [`/api/coaching-sessions/${sessionId}/notes`],
  });

  // useEffect(()=>{

  //   if(notesData?.data&& notesData?.data?.length){

  //   }
  // },[notesData])
  // Mutation to save a new note

  const createNoteMutation = useMutation({
    mutationFn: async (noteData: InsertSessionNote) => {
      return await apiRequest(`/api/coaching-sessions/${sessionId}/notes`, {
        method: "POST",
        body: JSON.stringify(noteData),
      });
    },
    onSuccess: () => {
      let successMessage = "Note saved successfully";
      if (isAction) {
        successMessage = "Action item saved successfully";
      }

      toast({ title: successMessage });
      // Clear all form fields
      // setNoteContent("");
      // setIsAction(false);
      // setIsPrivate(false);
      // setProgressStage("none");
      // setActionDueDate(undefined);
      // setSelectedResource(null);
      refetchNotes(); // Refresh the notes list
      clearState();
    },
    onError: (error: Error) => {
      let errorTitle = "Failed to save note";
      if (isAction) {
        errorTitle = "Failed to save action item";
      }

      toast({
        title: errorTitle,
        description: error.message,
        variant: "destructive",
      });
    },
  });
  // Mutation to update a note/action item
  const updateNoteMutation = useMutation({
    mutationFn: async ({
      noteId,
      data,
    }: {
      noteId: number;
      data: Partial<SessionNoteType>;
    }) => {
      return await apiRequest(
        `/api/coaching-sessions/${sessionId}/notes/${noteId}`,
        {
          method: "PATCH",
          body: JSON.stringify(data),
        },
      );
    },
    onSuccess: () => {
      toast({ title: "Updated successfully" });
      refetchNotes(); // Refresh the notes list
      clearState();
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to update",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const deleteNoteMutation = useMutation({
    mutationFn: async ({ noteId }: { noteId: number }) => {
      return await apiRequest(
        `/api/coaching-sessions/${sessionId}/notes/${noteId}`,
        {
          method: "DELETE",
        },
      );
    },
    onSuccess: () => {
      toast({ title: "Note Deleted successfully" });
      refetchNotes(); // Refresh the notes list
      clearState();
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to delete",
        description: error.message,
        variant: "destructive",
      });
    },
  });
  const saveNote = () => {
    if (!noteContent.trim()) {
      toast({
        title: "Cannot save empty note",
        variant: "destructive",
      });
      return;
    }

    // Determine note type based on checkboxes
    let noteType:
      | "note"
      | "action_item"
      | "feedback"
      | "goal"
      | "progress"
      | "action_plan"
      | "review" = "note";
    if (isAction) {
      noteType = "action_item";
    } else if (progressStage && progressStage !== "none") {
      // Set noteType based on the progress stage
      switch (progressStage) {
        case "1":
          noteType = "feedback";
          break;
        case "2":
          noteType = "goal";
          break;
        case "3":
        case "4":
          noteType = "progress";
          break;
        case "5":
          noteType = "review";
          break;
        default:
          noteType = "note";
      }
    }

    const newNote: any = {
      // Using any temporarily while we update the schema
      sessionId,
      authorId: userId,
      learnerId: userId,
      
      content: noteContent,
      timestamp: new Date(),
      isPrivate,
      noteType,
      // goalId: selectedGoal,
    };

    // Add progress stage if selected (and not "none")
    if (progressStage && progressStage !== "none") {
      newNote.progressStage = progressStage;
    }

    // Add action properties if it's an action item
    if (isAction) {
      newNote.isAction = true;
      newNote.goalId = selectedGoal;
      if (actionDueDate) {
        newNote.actionDueDate = actionDueDate;
      }
      if (selectedResource) {
        newNote.resourceLink = selectedResource?.url;
      }
      newNote.actionCompleted = false;
    }

    createNoteMutation.mutate(newNote);
  };
  const updateNote = () => {
    if (!noteContent.trim()) {
      toast({
        title: "Cannot save empty note",
        variant: "destructive",
      });
      return;
    }

    // Determine note type based on checkboxes
    let noteType:
      | "note"
      | "action_item"
      | "feedback"
      | "goal"
      | "progress"
      | "action_plan"
      | "review" = "note";
    if (isAction) {
      noteType = "action_item";
    } else if (progressStage && progressStage !== "none") {
      // Set noteType based on the progress stage
      switch (progressStage) {
        case "1":
          noteType = "feedback";
          break;
        case "2":
          noteType = "goal";
          break;
        case "3":
        case "4":
          noteType = "progress";
          break;
        case "5":
          noteType = "review";
          break;
        default:
          noteType = "note";
      }
    }

    const updatedNote: any = {
      // Using any temporarily while we update the schema
      sessionId,
      content: noteContent,
      timestamp: new Date(),
      isPrivate,
      noteType,
      // goalId: selectedGoal,
    };

    // Add progress stage if selected (and not "none")
    if (progressStage && progressStage !== "none") {
      updatedNote.progressStage = progressStage;
    }

    // Add action properties if it's an action item
    if (isAction) {
      updatedNote.isAction = true;
      updatedNote.goalId = selectedGoal;
      if (actionDueDate) {
        updatedNote.actionDueDate = actionDueDate;
      }
      if (selectedResource) {
        updatedNote.resourceLink = selectedResource?.url;
      }
      updatedNote.actionCompleted = false;
    }
    if (!editNote?.id) {
      toast({
        title: "Failed to update note",
        description: "No note selected",
        variant: "destructive",
      });
      return;
    }
    updateNoteMutation.mutate({ noteId: editNote?.id, data: updatedNote });
  };
  const handleSaveNote = () => {
    if (editNote) {
      updateNote();
    } else {
      saveNote();
    }
  };

  const handleDeleteNote = () => {
    if (deleteNote?.id) {
      deleteNoteMutation.mutate({ noteId: deleteNote.id });
    }
  };
  const handleToggleActionComplete = (note: SessionNoteType) => {
    if (note.id) {
      updateNoteMutation.mutate({
        noteId: note.id,
        data: { actionCompleted: !note.actionCompleted },
      });
    }
  };

  const handleCopyAllNotes = () => {
    if (!notesData?.data || notesData.data.length === 0) {
      toast({
        title: "No notes to copy",
        variant: "destructive",
      });
      return;
    }

    const notesText = notesData.data
      .filter((note) => !note.isPrivate || note.authorId === userId) // Only include public notes or private notes authored by the user
      .map((note) => {
        const author = note.author?.displayName || "Unknown";
        const time = format(new Date(note.timestamp), "MMM d, yyyy HH:mm");
        const privacy = note.isPrivate ? "[Private] " : "";

        // Handle note type prefixes
        let typePrefix = "";
        if (note.isAction || note.noteType === "action_item") {
          typePrefix = "[ACTION] ";
          if (note.actionCompleted) {
            typePrefix = "[ACTION-COMPLETED] ";
          } else {
            typePrefix = "[ACTION-PENDING] ";
          }
        } else if (note.noteType && note.noteType !== "note") {
          // Add structured note type prefixes
          typePrefix = `[${note.noteType.toUpperCase()}] `;
        }

        // Add stage information if available
        const stageInfo =
          note.progressStage && note.progressStage !== "none"
            ? `[STAGE ${note.progressStage}] `
            : "";

        // Add action due date if available
        const actionDue = note.actionDueDate
          ? `Due: ${format(new Date(note.actionDueDate), "MMM d, yyyy")}`
          : "";

        let header = `${privacy}${stageInfo}${typePrefix}${author} (${time})`;

        // Add action due date to header
        const dates = [actionDue].filter(Boolean);
        if (dates.length > 0) {
          header += ` - ${dates.join(" | ")}`;
        }

        // Add resource link if available
        const resourceInfo = note.resourceLink
          ? `\nResource: ${note.resourceLink}`
          : "";

        return `${header}:\n${note.content}${resourceInfo}\n`;
      })
      .join("\n");

    navigator.clipboard
      .writeText(notesText)
      .then(() => {
        toast({ title: "Notes copied to clipboard" });
      })
      .catch((err) => {
        toast({
          title: "Failed to copy notes",
          description: "Please try again",
          variant: "destructive",
        });
      });
  };
  const onEditNote = (note: SessionNoteType) => {
    if (note.id === editNote?.id) {
      clearState();
      return;
    }
    setEditNote(note);
    setNoteContent(note.content);
    setIsPrivate(note.isPrivate);
    setIsAction(note.isAction || false);
    setProgressStage(note.progressStage || "none");
    setActionDueDate(
      note.actionDueDate ? new Date(note.actionDueDate) : undefined,
    );
    setSelectedResource(
      note.resourceLink
        ? {
            id: 0,
            title: "",
            url: note.resourceLink,
            courseId: 0,
            courseName: "",
          }
        : null,
    );
    setSelectedGoal(note.goalId || null);
    setShowActionPanel(note.isAction || false);
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex justify-between items-center px-4 py-2 border-b bg-background">
        <div className="flex items-center">
          <h3 className="text-sm font-medium">
            {activeTab === "action_items" ? "Action Items" : "Session Notes"}
          </h3>
          <span className="ml-2 px-2 py-0.5 bg-primary/10 text-primary text-xs rounded-full">
            {notesData?.data?.length || 0} notes
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleCopyAllNotes}
            className="flex items-center gap-1"
          >
            <Copy className="h-3.5 w-3.5" />
            <span className="sr-only sm:not-sr-only text-xs">Copy</span>
          </Button>
          {onClose && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="h-7 w-7 p-0 rounded-full"
            >
              <X className="h-4 w-4" />
              <span className="sr-only">Close</span>
            </Button>
          )}
        </div>
      </div>

      {/* Notes Filter Tabs */}
      <div className="border-b border-t bg-muted/5">
        <div className="flex items-center px-4">
          <button
            className={`py-2 px-3 text-xs font-medium border-b-2 ${activeTab === "all" ? "border-primary text-primary" : "border-transparent text-muted-foreground"}`}
            onClick={() => setActiveTab("all")}
          >
            All Notes
          </button>
          <button
            className={`py-2 px-3 text-xs font-medium border-b-2 ${activeTab === "action_items" ? "border-primary text-primary" : "border-transparent text-muted-foreground"}`}
            onClick={() => setActiveTab("action_items")}
          >
            Action Items
          </button>
        </div>
      </div>

      {/* Notes list */}
      <div className="flex-1 overflow-y-auto px-4 py-2 space-y-2.5 bg-muted/10 pb-4">
        {loadingNotes ? (
          <div className="flex justify-center items-center h-20">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : notesData?.data?.length ? (
          notesData.data
            .filter((note) => !note.isPrivate || note.authorId === userId) // Only show public notes or private notes authored by the user
            .filter((note) => {
              // Filter based on active tab
              if (activeTab === "all") return true;
              if (activeTab === "action_items")
                return note.isAction || note.noteType === "action_item";
              return true;
            })
            .map((note) => (
              <div
                key={note.id}
                className={`p-3 rounded-md shadow-sm ${
                  note.isAction || note.noteType === "action_item"
                    ? note.actionCompleted
                      ? "bg-green-50 border border-green-100"
                      : "bg-blue-50 border border-blue-100"
                    : note.isPrivate
                      ? "bg-yellow-50 border border-yellow-100"
                      : "bg-white border border-gray-100"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center flex-wrap">
                    <Avatar className="h-5 w-5 mr-1.5">
                      <AvatarImage
                        src={note.author?.profileImage || undefined}
                        alt={note.author?.displayName || "User"}
                      />
                      <AvatarFallback className="text-xs">
                        {getInitials(note.author?.displayName || "User")}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-xs font-medium">
                      {note.author?.displayName || "Unknown"}
                    </span>

                    {note.isPrivate && (
                      <span className="ml-1.5 text-xs px-1 py-0 bg-yellow-100 text-yellow-800 rounded text-[10px]">
                        Private
                      </span>
                    )}

                    {/* Action item badges */}
                    {(note.isAction || note.noteType === "action_item") && (
                      <>
                        <span className="ml-1.5 text-xs px-1 py-0 bg-blue-100 text-blue-800 rounded text-[10px]">
                          Action
                        </span>
                        <span
                          className={`ml-1.5 text-xs px-1 py-0 ${
                            note.actionCompleted
                              ? "bg-green-100 text-green-800"
                              : "bg-amber-100 text-amber-800"
                          } rounded text-[10px]`}
                        >
                          {note.actionCompleted ? "Completed" : "Pending"}
                        </span>
                      </>
                    )}

                    {/* Progress Stage badges for structured notes */}
                    {!note.isAction &&
                      note.noteType &&
                      note.noteType !== "action_item" &&
                      note.noteType !== "note" && (
                        <span
                          className={`ml-1.5 text-xs px-1 py-0 
                        ${
                          note.noteType === "feedback"
                            ? "bg-purple-100 text-purple-800"
                            : note.noteType === "goal"
                              ? "bg-blue-100 text-blue-800"
                              : note.noteType === "progress"
                                ? "bg-indigo-100 text-indigo-800"
                                : note.noteType === "action_plan"
                                  ? "bg-cyan-100 text-cyan-800"
                                  : note.noteType === "review"
                                    ? "bg-green-100 text-green-800"
                                    : "bg-gray-100 text-gray-800"
                        } rounded text-[10px]`}
                        >
                          {note.noteType === "feedback"
                            ? "Feedback"
                            : note.noteType === "goal"
                              ? "Goal"
                              : note.noteType === "progress"
                                ? "Progress"
                                : note.noteType === "action_plan"
                                  ? "Action Plan"
                                  : note.noteType === "review"
                                    ? "Review"
                                    : String(note.noteType)}
                        </span>
                      )}

                    {/* Stage number badge */}
                    {note.progressStage && note.progressStage !== "none" && (
                      <span className="ml-1.5 text-xs px-1 py-0 bg-gray-100 text-gray-800 rounded text-[10px]">
                        Stage {note.progressStage}
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] text-muted-foreground">
                    {format(new Date(note.timestamp), "MMM d, HH:mm")}
                  </span>
                </div>

                {(note.isAction || note.noteType === "action_item") && (
                  <div className="flex flex-wrap items-center text-[10px] text-muted-foreground mb-1">
                    {note.actionDueDate && (
                      <span className="mr-3">
                        Due: {format(new Date(note.actionDueDate), "PPP")}
                      </span>
                    )}
                    {note.resourceLink && (
                      <div className="flex items-center mt-1">
                        <ExternalLink className="h-3 w-3 mr-1 text-primary" />
                        <a
                          href={note.resourceLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary hover:underline truncate max-w-[200px]"
                        >
                          {note.resourceLink}
                        </a>
                      </div>
                    )}
                  </div>
                )}

                <div className="flex flex-col gap-2 items-start">
                  {/* {(note.isAction || note.noteType === 'action_item') && (
                    <div className="mr-2 mt-0.5">
                      <input 
                        type="checkbox" 
                        checked={note.actionCompleted} 
                        onChange={() => handleToggleActionComplete(note)} 
                        className="h-3.5 w-3.5 rounded border-gray-300 text-primary focus:ring-primary"
                      />
                    </div>
                  )} */}
                  <p
                    className={`text-xs font-semibold whitespace-pre-wrap ${
                      (note.isAction || note.noteType === "action_item") &&
                      note.actionCompleted
                        ? "line-through opacity-70"
                        : ""
                    }`}
                  >
                    {note.content}
                  </p>
                  {note?.goal && (
                    <p
                      className={`text-xs whitespace-pre-wrap text-muted-foreground`}
                    >
                      Goal: {note.goal?.title || ""}
                    </p>
                  )}
                </div>
                <div className="flex justify-end items-center">
                  <Button
                    variant={note.id === editNote?.id ? "default" : "ghost"}
                    size="icon"
                    onClick={() => {
                      onEditNote(note);
                    }}
                  >
                    <Edit className="h-2 w-2" />
                  </Button>
                  <Button
                    variant={"ghost"}
                    size="icon"
                    onClick={() => {
                      setDeleteNote(note);
                      setShowDeleteNoteDialog(true);
                    }}
                  >
                    <Trash2 className="h-2 w-2" />
                  </Button>
                </div>
              </div>
            ))
        ) : (
          <div className="text-center py-8 text-muted-foreground text-sm">
            <p>No notes have been added yet.</p>
            <p className="text-xs mt-1">
              Take notes during your meeting to capture key insights.
            </p>
          </div>
        )}
      </div>

      {/* Note input */}
      <div className="sticky bottom-0 border-t bg-background px-4 py-3 shadow-[0_-2px_10px_rgba(0,0,0,0.05)]">
        <div className="flex mb-2 items-center gap-4">
          <div className="flex items-center space-x-4">
            <label className="flex items-center text-xs">
              <input
                type="checkbox"
                checked={isPrivate}
                onChange={(e) => setIsPrivate(e.target.checked)}
                className="mr-1.5 h-3.5 w-3.5"
              />
              Private
            </label>

            <Button
              size="sm"
              variant={!isAction ? "outline" : "default"}
              onClick={() => {
                setIsAction(!isAction);
                if (!isAction) {
                  setProgressStage("none");
                }
                setShowActionPanel(!isAction);
                editNote && clearState();
              }}
            >
              {!isAction ? "Add Action Item" : "Remove Action Item"}
            </Button>

            {isAction && (
              <ActionItemPanel
                isAction={showActionPanel}
                setIsAction={setShowActionPanel}
                onSelectResource={(resource) => {
                  setSelectedResource(resource);
                }}
                selectedResource={selectedResource}
                actionDueDate={actionDueDate}
                setActionDueDate={setActionDueDate}
                learnerId={learnerId}
                setSelectedGoal={setSelectedGoal}
                selectedGoal={selectedGoal}
                handleSaveNote={handleSaveNote}
                createNoteMutation={createNoteMutation}
                editNote={editNote}
                updateNoteMutation={updateNoteMutation}
                noteContent={noteContent}
                setNoteContent={setNoteContent}
              />
            )}
            {/* <label className="flex items-center text-xs">
              <input 
                type="checkbox" 
                checked={isAction}
                onChange={(e) => {
                  setIsAction(e.target.checked);
                  if (e.target.checked) {
                    setProgressStage("none"); // Clear progress stage when action is selected
                  }
                }}
                className="mr-1.5 h-3.5 w-3.5"
              />
              Action Item
            </label> */}

            {/* {!isAction && (
              <div className="flex items-center">
                <Select 
                  value={progressStage} 
                  onValueChange={setProgressStage}
                >
                  <SelectTrigger className="w-[180px] h-8 text-xs">
                    <SelectValue placeholder="Select stage" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Regular Note</SelectItem>
                    <SelectItem value="1">Stage 1: Feedback & Goals</SelectItem>
                    <SelectItem value="2">Stage 2: Action Plan</SelectItem>
                    <SelectItem value="3">Stage 3: Progress & New Goals</SelectItem>
                    <SelectItem value="4">Stage 4: Progress & New Goals</SelectItem>
                    <SelectItem value="5">Stage 5: Project Review</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )} */}
          </div>

          {/* {isAction && (
            <div className="flex flex-col gap-2 ml-auto w-full max-w-md">
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex flex-col">
                  <label className="text-xs text-muted-foreground mb-1">
                    Due date
                  </label>
                  <input
                    type="date"
                    onChange={(e) => {
                      const date = e.target.value
                        ? new Date(e.target.value)
                        : undefined;
                      setActionDueDate(date);
                    }}
                    className="w-32 px-2 py-1 border rounded text-xs"
                    placeholder="Due date"
                  />
                </div>
                
              </div>

              <div className="flex flex-col w-full">
                <label className="text-xs text-muted-foreground mb-1">
                  Course Resource
                </label>
                <div className="flex items-center gap-2">
                  <CourseBrowser
                    onSelectResource={(resource) => {
                      setSelectedResource(resource);
                    }}
                  />
                </div>
                {selectedResource && (
                  <div className="mt-2 p-2 bg-blue-50 border border-blue-100 rounded flex items-start">
                    <FileCheck className="h-4 w-4 text-blue-600 mt-0.5 mr-2 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium truncate">
                        {selectedResource.title}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        From: {selectedResource.courseName}
                      </p>
                      <div className="flex mt-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-6 text-[10px] text-blue-600 hover:text-blue-800 p-0 mr-2"
                          onClick={() =>
                            window.open(selectedResource.url, "_blank")
                          }
                        >
                          <ExternalLink className="h-3 w-3 mr-1" />
                          View
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-6 text-[10px] text-red-600 hover:text-red-800 p-0"
                          onClick={() => setSelectedResource(null)}
                        >
                          <X className="h-3 w-3 mr-1" />
                          Clear
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )} */}
        </div>

        <Textarea
          placeholder={
            isAction
              ? "Describe the action to be taken..."
              : "Add session notes here..."
          }
          value={noteContent}
          onChange={(e) => setNoteContent(e.target.value)}
          className="mb-3 min-h-[150px] text-sm resize-none focus:ring-1 focus:ring-primary focus:border-primary"
        />

        <div className="flex justify-between items-center">
          <div className="text-xs text-muted-foreground">
            {isAction
              ? "Create an action item to track follow-ups"
              : "Take notes during your coaching session"}
          </div>
          <Button
            onClick={handleSaveNote}
            disabled={createNoteMutation.isPending || !noteContent.trim()}
            size="default"
            className="flex items-center gap-1.5"
          >
            {createNoteMutation.isPending || updateNoteMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : isAction ? (
              <FileText className="h-4 w-4" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            {editNote
              ? "Update Note"
              : isAction
                ? "Save Action Item"
                : "Save Note"}
          </Button>
        </div>
      </div>
      <ConfirmDialog
        open={showDeleteNoteDialog}
        onOpenChange={setShowDeleteNoteDialog}
        title="Delete Note"
        description="Are you sure you want to delete this note? This action cannot be undone."
        onConfirm={handleDeleteNote}
      />
    </div>
  );
};

const NoteBox = ({ isAction }) => {
  return (
    <div className="flex justify-between items-center">
      <div className="text-xs text-muted-foreground">
        {isAction
          ? "Create an action item to track follow-ups"
          : "Take notes during your coaching session"}
      </div>
      <Button
        onClick={handleSaveNote}
        disabled={createNoteMutation.isPending || !noteContent.trim()}
        size="default"
        className="flex items-center gap-1.5"
      >
        {createNoteMutation.isPending || updateNoteMutation.isPending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : isAction ? (
          <FileText className="h-4 w-4" />
        ) : (
          <Save className="h-4 w-4" />
        )}
        {editNote ? "Update Note" : isAction ? "Save Action Item" : "Save Note"}
      </Button>
    </div>
  );
};
export default function CoachingSessionPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const { user } = useAuth();
  const { toast } = useToast();
  const [showSplash, setShowSplash] = useState(true);

  // State for controlling side panels
  const [showNotesPanel, setShowNotesPanel] = useState(false);
  const [showActionsPanel, setShowActionsPanel] = useState(false);
  const [showStructuredNotesPanel, setShowStructuredNotesPanel] =
    useState(false);
  const [showNoteOptionsMenu, setShowNoteOptionsMenu] = useState(false);
  const [activeTab, setActiveTab] = useState<"all" | "action_items">("all");
  const containerRef = useRef<HTMLDivElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [panelStatesBeforeFullscreen, setPanelStatesBeforeFullscreen] =
    useState({
      notes: false,
      actions: false,
      structured: false,
    });
  // Query to fetch the coaching session
  const {
    data: sessionData,
    isLoading,
    error,
  } = useQuery<{ success: boolean; data: CoachingSession }>({
    queryKey: [`/api/coaching-sessions/${sessionId}`],
    enabled: !!sessionId && !!user?.id,
  });

  const session = sessionData?.data;

  // Initialize direct Teams access
  useEffect(() => {
    if (!session?.meetingUrl) return;

    // Log the meeting URL to help with debugging
    console.log("Meeting URL:", session.meetingUrl);

    // Hide splash screen after a short delay regardless of Teams SDK status
    const timer = setTimeout(() => {
      setShowSplash(false);
    }, 1500);

    return () => clearTimeout(timer);
  }, [session?.meetingUrl]);

  // Mark session as embedded view
  useEffect(() => {
    if (!sessionId || !session || session.embeddedView) return;

    // Update the session to mark it as using embedded view
    const updateSession = async () => {
      try {
        await apiRequest(`/api/coaching-sessions/${sessionId}`, {
          method: "PATCH",
          body: JSON.stringify({ embeddedView: true }),
        });

        // No need to invalidate queries as we don't need to re-render anything
        console.log("Session marked as using embedded view");
      } catch (error) {
        console.error("Failed to mark session as embedded view:", error);
      }
    };

    updateSession();
  }, [sessionId, session]);
  // 2. Replace your existing fullscreen useEffect with this enhanced version
  useEffect(() => {
    const handleFullscreenChange = () => {
      const wasFullscreen = isFullscreen;
      const isNowFullscreen = !!document.fullscreenElement;

      setIsFullscreen(isNowFullscreen);

      // if (wasFullscreen && !isNowFullscreen) {
      //   // Exiting fullscreen - restore panel states after a short delay
      //   setTimeout(() => {
      //     setShowNotesPanel(panelStatesBeforeFullscreen.notes);
      //     setShowActionsPanel(panelStatesBeforeFullscreen.actions);
      //     setShowStructuredNotesPanel(panelStatesBeforeFullscreen.structured);
      //   }, 150);
      // } else if (!wasFullscreen && isNowFullscreen) {
      //   // Entering fullscreen - save current panel states
      //   setPanelStatesBeforeFullscreen({
      //     notes: showNotesPanel,
      //     actions: showActionsPanel,
      //     structured: showStructuredNotesPanel,
      //   });

      //   // Optional: Close panels in fullscreen (comment out if you want to keep them open)
      //   // setShowNotesPanel(false);
      //   // setShowActionsPanel(false);
      //   // setShowStructuredNotesPanel(false);
      // }
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    document.addEventListener("webkitfullscreenchange", handleFullscreenChange);
    document.addEventListener("mozfullscreenchange", handleFullscreenChange);
    document.addEventListener("MSFullscreenChange", handleFullscreenChange);

    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      document.removeEventListener(
        "webkitfullscreenchange",
        handleFullscreenChange,
      );
      document.removeEventListener(
        "mozfullscreenchange",
        handleFullscreenChange,
      );
      document.removeEventListener(
        "MSFullscreenChange",
        handleFullscreenChange,
      );
    };
  }, [
    isFullscreen,
    showNotesPanel,
    showActionsPanel,
    showStructuredNotesPanel,
  ]);

  const toggleFullscreen = async () => {
    try {
       
      if (!document.fullscreenElement) {
        // Entering fullscreen
        const element = containerRef.current;
        if (element) {
          if (element.requestFullscreen) {
            await element.requestFullscreen();
          } else if (element.webkitRequestFullscreen) {
            await element.webkitRequestFullscreen();
          } else if (element.mozRequestFullScreen) {
            await element.mozRequestFullScreen();
          } else if (element.msRequestFullscreen) {
            await element.msRequestFullscreen();
          }
        }
      } else {
        // Exiting fullscreen
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if (document.webkitExitFullscreen) {
          await document.webkitExitFullscreen();
        } else if (document.mozCancelFullScreen) {
          await document.mozCancelFullScreen();
        } else if (document.msExitFullscreen) {
          await document.msExitFullscreen();
        }
      }
    } catch (error) {
      console.error("Error toggling fullscreen:", error);
      toast({
        title: "Fullscreen Error",
        description: "Unable to toggle fullscreen mode",
        variant: "destructive",
      });
    }
  };
  const handleTakeNotesClick = () => {
    setShowNotesPanel(true);
 
  };
  // Handle loading and error states
  if (isLoading) {
    return (
      <ModernDashboardLayout initialActiveSection="sessions">
        <div className="flex justify-center items-center min-h-screen">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </ModernDashboardLayout>
    );
  }

  if (error || !sessionData?.success) {
    return (
      <ModernDashboardLayout initialActiveSection="sessions">
        <div className="p-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-red-600">
                Error Loading Session
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p>
                There was an error loading the coaching session. Please try
                again or contact support.
              </p>
              <Button asChild className="mt-4">
                <Link to="/coach-dashboard?tab=sessions">
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Return to Sessions
                </Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </ModernDashboardLayout>
    );
  }

  if (!session?.meetingUrl) {
    return (
      <ModernDashboardLayout initialActiveSection="sessions">
        <div className="p-6">
          <Card>
            <CardHeader>
              <CardTitle>No Meeting Available</CardTitle>
            </CardHeader>
            <CardContent>
              <p>
                This coaching session doesn't have a meeting link yet. You can
                set up a meeting in the coaching sessions dashboard.
              </p>
              <Button asChild className="mt-4">
                <Link to="/coach-dashboard?tab=sessions">
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Return to Sessions
                </Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </ModernDashboardLayout>
    );
  }

  return (
    <ModernDashboardLayout initialActiveSection="sessions">
      <div className="h-[calc(100vh-4rem)] overflow-hidden flex flex-col bg-muted/5">
        {/* Header with session info */}
        <div className="flex items-center justify-between p-4 bg-white border-b shadow-sm">
          <div className="flex items-center">
            <Button
              asChild
              variant="ghost"
              size="sm"
              className="mr-4 rounded-full"
            >
              <Link
                to={
                  user?.userType === "learner"
                    ? "/coaching/sessions"
                    : "/coach-dashboard?tab=sessions"
                }
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back
              </Link>
            </Button>
            <div className="flex flex-col">
              <h1 className="text-xl font-bold flex items-center">
                {session.topic || "Coaching Session"}
                <div className="ml-3 text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full">
                  Session #{sessionId}
                </div>
              </h1>
              <div className="text-sm text-muted-foreground flex items-center mt-1">
                <CalendarIcon className="h-3.5 w-3.5 mr-1.5" />
                {format(new Date(session.scheduledAt), "PPP p")}
                <Clock className="h-3.5 w-3.5 ml-3 mr-1.5" />
                {session.duration} minutes
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {user && (
              <div className="flex items-center bg-muted/10 px-3 py-1 rounded-full">
                <Avatar className="h-6 w-6 mr-2">
                  <AvatarImage
                    src={user?.profileImage || undefined}
                    alt={user?.displayName || "User"}
                  />
                  <AvatarFallback>
                    {getInitials(user?.displayName || "User")}
                  </AvatarFallback>
                </Avatar>
                <span className="text-sm">
                  {user?.displayName || user?.email || "User"}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Main content area */}
        <div ref={containerRef} className="flex-grow overflow-hidden relative">
          {/* Main video area - takes up full width by default */}
          <div className="h-full relative overflow-hidden bg-background">
            {/* Splash screen */}
            {showSplash && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-br from-background to-muted/20 z-10">
                <div className="relative w-16 h-16 mb-4">
                  <Video className="h-16 w-16 text-primary absolute top-0 left-0 animate-pulse opacity-70" />
                  <Loader2 className="h-16 w-16 text-primary animate-spin absolute top-0 left-0" />
                </div>
                <h2 className="text-xl font-semibold mb-2">
                  Preparing Your Meeting
                </h2>
                <p className="text-muted-foreground">
                  {session.meetingType === "jitsi"
                    ? "Setting up In-App Meeting video conference..."
                    : session.meetingType === "teams"
                      ? "Connecting to Microsoft Teams meeting..."
                      : "Connecting to your meeting..."}
                </p>
              </div>
            )}
            <div >
              {/* Meeting Component */}
              {showSplash ? null : session.meetingType === "jitsi" ? ( // Splash screen is shown separately
                <div className="h-screen flex flex-col">
                  <div className="py-2 px-4 bg-background border-b flex items-center justify-between">
                    <h3 className="text-sm font-medium flex items-center">
                      <div className="w-2 h-2 rounded-full bg-green-500 mr-2 animate-pulse"></div>
                      <Video className="h-4 w-4 mr-2 text-primary" />
                      Active Meeting
                    </h3>
                    <div className="flex items-center gap-2">
                      <Button
                        onClick={handleTakeNotesClick}
                        variant="outline"
                        size="sm"
                        className="flex items-center gap-1"
                      >
                        <FileEdit className="h-4 w-4 mr-1" />
                        Take Notes
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => {
                          if (
                            window.confirm(
                              "Are you sure you want to end this meeting? This will disconnect all participants.",
                            )
                          ) {
                            // Redirect back to sessions page
                            window.location.href =
                              "/coach-dashboard?tab=sessions";
                          }
                        }}
                      >
                        End Meeting
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0 rounded-full"
                        onClick={toggleFullscreen}
                      >
                        {isFullscreen ? (
                          <Minimize2 className="h-4 w-4" />
                        ) : (
                          <Maximize2 className="h-4 w-4" />
                        )}
                        <span className="sr-only">
                          {isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
                        </span>
                      </Button>

                      <div className="text-xs bg-green-100 text-green-800 px-2 py-0.5 rounded-full">
                        Live
                      </div>
                    </div>
                  </div>
                  <div className="flex-grow relative">
                    <JitsiMeeting
                      sessionId={parseInt(sessionId || "0")}
                      roomName={`coaching-session-${sessionId}-${session.coachId}-${session.userId}`}
                      displayName={user?.displayName || user?.email || "User"}
                      onClose={() => console.log("In-App Meeting ended")}
                      height={isFullscreen?"calc(100vh - 4rem)":"calc(100vh - 12.5rem)"}
                    />
                  </div>
                </div>
              ) : (
                <div className="h-screen flex flex-col">
                  <div className="py-2 px-4 bg-background border-b flex items-center justify-between">
                    <h3 className="text-sm font-medium flex items-center">
                      <div className="w-2 h-2 rounded-full bg-blue-500 mr-2 animate-pulse"></div>
                      <Video className="h-4 w-4 mr-2 text-primary" />
                      Microsoft Teams Meeting
                    </h3>
                    <div className="flex items-center gap-2">
                      <Button
                        onClick={handleTakeNotesClick}
                        variant="outline"
                        size="sm"
                        className="flex items-center gap-1"
                      >
                        <FileEdit className="h-4 w-4 mr-1" />
                        Take Notes
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => {
                          if (
                            window.confirm(
                              "Are you sure you want to end this meeting? This will disconnect all participants.",
                            )
                          ) {
                            // Redirect back to sessions page
                            window.location.href =
                              "/coach-dashboard?tab=sessions";
                          }
                        }}
                      >
                        End Meeting
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0 rounded-full"
                        onClick={toggleFullscreen}
                      >
                        {isFullscreen ? (
                          <Minimize2 className="h-4 w-4" />
                        ) : (
                          <Maximize2 className="h-4 w-4" />
                        )}
                        <span className="sr-only">
                          {isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
                        </span>
                      </Button>

                      <div className="text-xs bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full">
                        Teams
                      </div>
                    </div>
                  </div>
                  <div className="flex-grow">
                    <EmbeddedTeamsMeeting
                      meetingUrl={session.meetingUrl || ""}
                      sessionId={parseInt(sessionId || "0")}
                      userId={user?.id || 0}
                      sessionDetails={{
                        title: session.topic || "Coaching Session",
                        scheduledAt: session.scheduledAt,
                        duration: session.duration,
                        coach: { name: "Coach" }, // Using a placeholder since coach details might not be available directly
                      }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Floating Action Buttons have been removed and consolidated into the header */}

          {/* Side Panel for Notes - Visible when toggled */}
          <div
             className={`absolute top-0 right-0 h-full bg-background border-l shadow-lg transition-transform duration-300 ease-in-out w-[450px] z-40 ${showNotesPanel ? "translate-x-0" : "translate-x-full"}`}
          >
            <div className="h-full flex flex-col">
              <div className="flex items-center justify-between p-4 border-b">
                <h3 className="text-lg font-medium flex items-center">
                  <FileEdit className="h-5 w-5 mr-2 text-primary" />
                  Session Notes
                </h3>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowNotesPanel(false)}
                  className="h-8 w-8 p-0 rounded-full"
                >
                  <X className="h-5 w-5" />
                </Button>
              </div>

              <div className="flex-1 overflow-hidden">
                <SessionNotesPanel
                  sessionId={parseInt(sessionId || "0")}
                  userId={user?.id || 0}
                  activeTab={activeTab}
                  setActiveTab={setActiveTab}
                  onClose={() => setShowNotesPanel(false)}
                  learnerId={session.userId}
                />
              </div>
            </div>
          </div>

          {/* Side Panel for Actions - Visible when toggled */}
          <div
            className={`absolute top-0 right-0 h-full bg-background border-l shadow-lg transition-transform duration-300 ease-in-out w-[450px] z-40 ${showActionsPanel ? "translate-x-0" : "translate-x-full"}`}
          >
            <div className="h-full flex flex-col">
              <div className="flex items-center justify-between p-4 border-b">
                <h3 className="text-lg font-medium flex items-center">
                  <FileText className="h-5 w-5 mr-2 text-blue-600" />
                  Action Items
                </h3>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowActionsPanel(false)}
                  className="h-8 w-8 p-0 rounded-full"
                >
                  <X className="h-5 w-5" />
                </Button>
              </div>

              <div className="flex-1 overflow-hidden">
                <SessionNotesPanel
                  sessionId={parseInt(sessionId || "0")}
                  userId={user?.id || 0}
                  activeTab="action_items"
                  initialAction={false}
                  onClose={() => setShowActionsPanel(false)}
                  learnerId={session.userId}
                />
              </div>
            </div>
          </div>

          {/* Side Panel for Structured Notes - Visible when toggled */}
          <div
            className={`absolute top-0 right-0 h-full bg-background border-l shadow-lg transition-transform duration-300 ease-in-out w-[550px] z-40 ${showStructuredNotesPanel ? "translate-x-0" : "translate-x-full"}`}
          >
            <div className="h-full flex flex-col">
              <div className="flex items-center justify-between p-4 border-b">
                <h3 className="text-lg font-medium flex items-center">
                  <ClipboardList className="h-5 w-5 mr-2 text-green-600" />
                  Structured Coaching Notes
                </h3>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowStructuredNotesPanel(false)}
                  className="h-8 w-8 p-0 rounded-full"
                >
                  <X className="h-5 w-5" />
                </Button>
              </div>

              <div className="flex-1 overflow-y-auto p-4">
                <div className="space-y-6">
                  <StructuredSessionNotesList
                    sessionId={parseInt(sessionId || "0")}
                  />
                  <hr className="my-6" />
                  <StructuredSessionNotesForm
                    sessionId={parseInt(sessionId || "0")}
                    onSuccess={() => {
                      queryClient.invalidateQueries({
                        queryKey: [
                          `/api/coaching-sessions/${sessionId}/structured-notes`,
                        ],
                      });
                      toast({
                        title: "Success",
                        description: "Structured note added successfully",
                      });
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </ModernDashboardLayout>
  );
}
