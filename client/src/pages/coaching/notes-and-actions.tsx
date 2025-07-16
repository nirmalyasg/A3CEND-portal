import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import DashboardLayout from "@/components/layout/dashboard-layout";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { format } from "date-fns";
import {
  FileEdit,
  Clock,
  Calendar,
  ChevronRight,
  CheckCircle2,
  CircleDashed,
  Video,
  FileCheck,
  CalendarDays,
  FileText,
  Check,
  X,
  ExternalLink,
  LinkIcon,
  FileSymlink,
  Info,
  AlertTriangle,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
} from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { addDays, isBefore, isAfter } from "date-fns";
import { getStatusColor, getPriorityColor } from "../development-plan-page";
import { SortButton } from "@/components/ui/sort-button";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
  SelectLabel,
} from "@/components/ui/select";
import { SelectedResource, SessionNoteType } from "../coaching-session";
import { apiRequest } from "@/lib/queryClient";
import { InsertSessionNote } from "@shared/schema";
import ActionItemPanel from "@/components/ActionItemPanel";

// Helper function to determine if a date is within 7 days
const isDateSoon = (date: Date): boolean => {
  const today = new Date();
  const nextWeek = addDays(today, 7);
  return isAfter(date, today) && isBefore(date, nextWeek);
};

// Helper function to get initials from a name
const getInitials = (name: string): string => {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase();
};

// Type definitions for the notes and sessions
interface SessionNote {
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
  progressStage?: string;
  timestamp: string;
  isPrivate: boolean;
  isAction?: boolean;
  actionDueDate?: string;
  resourceLink?: string;
  actionCompleted?: boolean;
  author?: {
    id: number;
    displayName: string;
    profileImage?: string;
  };
  createdAt?: string;
  session?: {
    id: number;
    topic?: string;
    scheduledAt: string;
  };
}

interface CoachingSession {
  id: number;
  coachId: number;
  userId: number;
  scheduledAt: string;
  duration: number;
  topic?: string;
  status: string;
  coach?: {
    name: string;
    profileImage?: string;
  };
}
export interface SessionWithGoals extends SessionNote {
  goal: {
    id: number;
    title: string;
    description: string | null;
    progress: number | null;
    status: "not_started" | "in_progress" | "completed";
    priority: "low" | "medium" | "high";
  } | null;
}
export default function NotesAndActionsPage() {
  return (
    <DashboardLayout>
      <NotesAndActions />
    </DashboardLayout>
  );
}

export const AddActionNoteButton = ({ learnerId }: { learnerId?: number }) => {
  const { toast } = useToast();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [noteContent, setNoteContent] = useState("");
  const [isPrivate, setIsPrivate] = useState(false);
  const [isAction, setIsAction] = useState(true);
  const [actionDueDate, setActionDueDate] = useState<Date | undefined>(
    undefined,
  );
  const [deleteNote, setDeleteNote] = useState<SessionNoteType | null>(null);
  const [showDeleteNoteDialog, setShowDeleteNoteDialog] = useState(false);
  const [selectedResource, setSelectedResource] =
    useState<SelectedResource | null>(null);
  const [progressStage, setProgressStage] = useState<string>("none");

  const [selectedGoal, setSelectedGoal] = useState<number | null>(null);
  const [editNote, setEditNote] = useState<SessionNoteType | null>(null);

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

  // useEffect(()=>{

  //   if(notesData?.data&& notesData?.data?.length){

  //   }
  // },[notesData])
  // Mutation to save a new note

  const createNoteMutation = useMutation({
    mutationFn: async (noteData: InsertSessionNote) => {
      return await apiRequest(`/api/notes`, {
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
      queryClient.invalidateQueries({ queryKey: ["/api/direct-notes"] });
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

  const saveNote = (templateId?: number, templateData?: any) => {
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
      authorId: user?.id,
      learnerid: learnerid || user?.id,
      content: noteContent,
      timestamp: new Date(),
      isPrivate,
      noteType,
      // goalId: selectedGoal,
    };

    // Add template metadata if provided
    if (templateId) {
      newNote.templateId = templateId;
    }
    if (templateData) {
      newNote.templateData = templateData;
    }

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
  const handleSaveNote = (templateId?: number, templateData?: any) => {
    saveNote(templateId, templateData);
  };

  return (
    <>
      <Button
        className=""
        onClick={() => {
          setShowActionPanel(true);
        }}
      >
        <FileEdit className="h-4 w-4" />
        Add Action Item
      </Button>
      {showActionPanel && (
        <ActionItemPanel
          isAction={showActionPanel}
          setIsAction={setShowActionPanel}
          onSelectResource={(resource) => {
            setSelectedResource(resource);
          }}
          selectedResource={selectedResource}
          actionDueDate={actionDueDate}
          setActionDueDate={setActionDueDate}
          learnerId={learnerId || user?.id || 0}
          setSelectedGoal={setSelectedGoal}
          selectedGoal={selectedGoal}
          handleSaveNote={handleSaveNote}
          createNoteMutation={createNoteMutation}
          editNote={null}
          noteContent={noteContent}
          setNoteContent={setNoteContent}
          showIsPrivate={true}
          isPrivate={isPrivate}
          setIsPrivate={setIsPrivate}
        />
      )}
    </>
  );
};

export const NotesAndActions = ({ learnerId }: { learnerId?: number }) => {
  const { user } = useAuth();
  const [sortOrder, setSortOrder] = useState("default"); // 'asc', 'desc', 'default'
  const [pendingActions, setPendingActions] = useState<SessionWithGoals[]>([]);
  const [actionItems, setActionItems] = useState<SessionWithGoals[]>([]);
  const [activeTab, setActiveTab] = useState("all-notes");
  const [selectedAction, setSelectedAction] = useState<SessionNote | null>(
    null,
  );
  const userId = user?.id;
  const isCoach = user?.userType === "coach";
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  // Get user's coaching sessions
  const { data: sessionsData, isLoading: loadingSessions } = useQuery<{
    success: boolean;
    data: CoachingSession[];
  }>({
    queryKey: [`/api/coaching-sessions`, learnerId ?? ""],
    queryFn: () =>
      apiRequest(
        learnerId
          ? `/api/coaching-sessions?learnerId=${learnerId}`
          : `/api/coaching-sessions`,
      ),
    enabled: !!userId,
  });

  // Get all notes from all sessions the user is part of
  const { data: allNotesData, isLoading: loadingAllNotes } = useQuery<{
    success: boolean;
    data: SessionWithGoals[];
  }>({
    queryKey: [`/api/direct-notes`, learnerId ?? ""], // Use our new direct endpoint that doesn't require auth
    queryFn: () =>
      apiRequest(
        learnerId
          ? `/api/direct-notes?learnerId=${learnerId}`
          : `/api/direct-notes`,
      ),
  });

  console.log("All notes data:", allNotesData);

  // Mutation for toggling action item completed state
  const toggleActionCompleteMutation = useMutation({
    mutationFn: async ({
      id,
      completed,
    }: {
      id: number;
      completed: boolean;
    }) => {
      const response = await fetch(`/api/notes/${id}/complete`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ completed }),
      });

      if (!response.ok) {
        throw new Error("Failed to update action item status");
      }

      return response.json();
    },
    onSuccess: () => {
      // Refetch notes data after successful update
      queryClient.invalidateQueries({ queryKey: ["/api/direct-notes"] });
      toast({
        title: "Action item updated",
        description: "The status has been updated successfully",
      });
    },
    onError: (error) => {
      console.error("Error updating action item:", error);
      toast({
        title: "Update failed",
        description: "There was a problem updating the action item",
        variant: "destructive",
      });
    },
  });

  // Handle toggle completion
  const handleToggleComplete = (id: number, currentStatus: boolean) => {
    toggleActionCompleteMutation.mutate({
      id,
      completed: !currentStatus,
    });
  };

  // Set up sample data if real data is not available yet
  const sessions = sessionsData?.data || [];

  // Mock notes data if the API isn't ready yet
  const allNotes: SessionWithGoals[] = allNotesData?.data || [];

  useEffect(() => {
    console.log("first effect");
    // Filter action items and sort with pending items first, then by due date
    const filteredActionItems = allNotes.filter(
      (note) => note.noteType === "action_item" || note.isAction,
    );
    setActionItems(filteredActionItems);
    // .sort((a, b) => {
    //   // First sort by completion status
    //   if (a.actionCompleted !== b.actionCompleted) {
    //     return a.actionCompleted ? 1 : -1; // Incomplete items first
    //   }

    //   // For incomplete items, prioritize those with due dates
    //   if (!a.actionCompleted && !b.actionCompleted) {
    //     // If both have due dates, sort by closest due date first
    //     if (a.actionDueDate && b.actionDueDate) {
    //       return new Date(a.actionDueDate).getTime() - new Date(b.actionDueDate).getTime();
    //     }

    //     // If only one has a due date, prioritize it
    //     if (a.actionDueDate && !b.actionDueDate) return -1; // a comes first
    //     if (!a.actionDueDate && b.actionDueDate) return 1;  // b comes first
    //   }

    //   // For completed items or items without due dates, sort by timestamp (most recent first)
    //   return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
    // });

    // Filter incomplete action items and sort by due date (most urgent first)
    const filteredActions = filteredActionItems
      .filter((note) => !note.actionCompleted)
      .sort(
        (a, b) =>
          new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
      );
    setPendingActions(filteredActions);
    // .sort((a, b) => {
    //   // If both items have due dates, sort by due date (most urgent first)
    // if (a.actionDueDate && b.actionDueDate) {
    //   return new Date(a.actionDueDate).getTime() - new Date(b.actionDueDate).getTime();
    // }

    //   // If only one has a due date, prioritize it
    //   if (a.actionDueDate && !b.actionDueDate) return -1; // a comes first
    //   if (!a.actionDueDate && b.actionDueDate) return 1;  // b comes first

    //   // If neither has a due date, sort by timestamp (most recent first)
    //   return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
    // });
  }, [allNotes, activeTab]);

  const sortByDueDate = (actions: SessionWithGoals[] = []) => {
    console.log("sortPendingActions called");
    if (!actions?.length) return actions;
    if (sortOrder === "asc") {
      return [...actions].sort((a, b) => {
        if (a?.actionDueDate && b?.actionDueDate) {
          console.log({ a, b });
          return (
            new Date(a.actionDueDate).getTime() -
            new Date(b.actionDueDate).getTime()
          );
        }
        //   // If only one has a due date, prioritize it
        if (a.actionDueDate && !b.actionDueDate) return -1; // a comes first
        if (!a.actionDueDate && b.actionDueDate) return 1; // b comes first
      });
    }
    if (sortOrder === "desc") {
      return [...actions].sort((a, b) => {
        if (a?.actionDueDate && b?.actionDueDate) {
          return (
            new Date(b?.actionDueDate).getTime() -
            new Date(a?.actionDueDate).getTime()
          );
        }
        //   // If only one has a due date, prioritize it
        if (a.actionDueDate && !b.actionDueDate) return -1; // a comes first
        if (!a.actionDueDate && b.actionDueDate) return 1; // b comes first
      });
    }
    if (sortOrder === "default") {
      return [...actions].sort(
        (a, b) =>
          new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
      );
    }
    return actions;
  };
  useEffect(() => {
    if (!pendingActions?.length) return;
    setPendingActions(sortByDueDate(pendingActions));
    // if (sortOrder === "asc") {
    //   const sortedActions = [...pendingActions].sort((a, b) => {
    //     if (a?.actionDueDate && b?.actionDueDate) {
    //       console.log({ a, b });
    //       return (
    //         new Date(a.actionDueDate).getTime() -
    //         new Date(b.actionDueDate).getTime()
    //       );
    //     }
    //     //   // If only one has a due date, prioritize it
    //     if (a.actionDueDate && !b.actionDueDate) return -1; // a comes first
    //     if (!a.actionDueDate && b.actionDueDate) return 1; // b comes first
    //   });
    //   setPendingActions(sortedActions);
    // }
    // if (sortOrder === "desc") {
    //   const sortedActions = [...pendingActions].sort((a, b) => {
    //     if (a?.actionDueDate && b?.actionDueDate) {
    //       return (
    //         new Date(b?.actionDueDate).getTime() -
    //         new Date(a?.actionDueDate).getTime()
    //       );
    //     }
    //     //   // If only one has a due date, prioritize it
    //     if (a.actionDueDate && !b.actionDueDate) return -1; // a comes first
    //     if (!a.actionDueDate && b.actionDueDate) return 1; // b comes first
    //   });
    //   setPendingActions(sortedActions);
    // }
    // if (sortOrder === "default") {
    //   const sortedActions = [...pendingActions].sort(
    //     (a, b) =>
    //       new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
    //   );
    //   setPendingActions(sortedActions);
    // }
  }, [sortOrder]);
  // Filter upcoming sessions
  const upcomingSessions = sessions
    .filter(
      (session) =>
        new Date(session.scheduledAt) > new Date() &&
        session.status !== "cancelled",
    )
    .sort(
      (a, b) =>
        new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime(),
    );

  const handleStatusSelect = (value: string) => {
    if (value === "all") {
      setPendingActions(
        sortByDueDate(actionItems.filter((a) => !a.actionCompleted)),
      );
    }
    if (value === "incomplete") {
      setPendingActions(
        sortByDueDate(actionItems.filter((a) => !a.actionCompleted)),
      );
    }
    if (value === "complete") {
      setPendingActions(
        sortByDueDate(actionItems.filter((a) => a.actionCompleted)),
      );
    }
  };

  return (
    <>
      <div className="container mx-auto py-6">
        <div className="flex flex-col gap-2 mb-8">
          <h1 className="text-2xl font-bold tracking-tight">
            Coaching Notes & Actions
          </h1>
          <p className="text-muted-foreground">
            View and manage your notes and action items from all coaching
            sessions
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Main content area */}
          <div className="md:col-span-2">
            <Tabs
              defaultValue="all-notes"
              value={activeTab}
              onValueChange={setActiveTab}
            >
              <TabsList className="grid grid-cols-3 mb-6">
                <TabsTrigger value="all-notes">Notes</TabsTrigger>
                <TabsTrigger value="action-items">Action Items</TabsTrigger>
                <TabsTrigger value="upcoming">Upcoming Sessions</TabsTrigger>
              </TabsList>

              {/* Notes Tab - Non-Action Items Only */}
              <TabsContent value="all-notes" className="space-y-4">
                <h2 className="text-lg font-semibold mb-4">Recent Notes</h2>

                {loadingAllNotes ? (
                  <Card>
                    <CardContent className="py-6">
                      <div className="flex items-center justify-center">
                        <div className="animate-pulse flex flex-col gap-4 w-full">
                          <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                          <div className="h-20 bg-gray-200 rounded w-full"></div>
                          <div className="h-20 bg-gray-200 rounded w-full"></div>
                          <div className="h-20 bg-gray-200 rounded w-full"></div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ) : allNotes.length === 0 ? (
                  <Card>
                    <CardContent className="py-12 text-center">
                      <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                      <h3 className="text-lg font-medium mb-2">
                        No notes found
                      </h3>
                      <p className="text-muted-foreground mb-6">
                        You haven't taken any notes in your coaching sessions
                        yet.
                      </p>
                      <Link to="/coaching/sessions">
                        <Button variant="outline">
                          View Coaching Sessions
                        </Button>
                      </Link>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="space-y-4">
                    {allNotes
                      .slice()
                      .filter(
                        (note) =>
                          !(note.noteType === "action_item" || note.isAction),
                      ) // Only show non-action items
                      .sort(
                        (a, b) =>
                          new Date(b.timestamp).getTime() -
                          new Date(a.timestamp).getTime(),
                      )
                      .map((note) => (
                        <Card
                          key={note.id}
                          className={
                            note.noteType === "action_item" || note.isAction
                              ? note.actionCompleted
                                ? "border-l-4 border-l-green-500"
                                : "border-l-4 border-l-blue-500"
                              : "border-l-4 border-l-gray-200"
                          }
                        >
                          <CardHeader className="pb-2">
                            <div className="flex justify-between items-start">
                              <div className="flex items-center">
                                <Avatar className="h-8 w-8 mr-2">
                                  <AvatarImage
                                    src={note.author?.profileImage || undefined}
                                  />
                                  <AvatarFallback>
                                    {getInitials(
                                      note.author?.displayName || "User",
                                    )}
                                  </AvatarFallback>
                                </Avatar>
                                <div>
                                  <div className="font-medium">
                                    {note.author?.displayName || "User"}
                                  </div>
                                  <div className="text-xs text-muted-foreground">
                                    {format(
                                      new Date(note.timestamp),
                                      "MMM d, yyyy • h:mm a",
                                    )}
                                  </div>
                                </div>
                              </div>
                              <div className="flex gap-2">
                                {note.isPrivate && (
                                  <Badge
                                    variant="outline"
                                    className="bg-yellow-50 text-yellow-700 border-yellow-200"
                                  >
                                    Private
                                  </Badge>
                                )}
                                {(note.noteType === "action_item" ||
                                  note.isAction) && (
                                  <Badge
                                    variant="outline"
                                    className={
                                      note.actionCompleted
                                        ? "bg-green-50 text-green-700 border-green-200"
                                        : "bg-blue-50 text-blue-700 border-blue-200"
                                    }
                                  >
                                    {note.actionCompleted
                                      ? "Completed"
                                      : "Action Item"}
                                  </Badge>
                                )}
                              </div>
                            </div>
                          </CardHeader>
                          <CardContent>
                            <p className="whitespace-pre-wrap">
                              {note.content}
                            </p>

                            {note.actionDueDate && (
                              <div className="mt-3 text-sm flex items-center text-muted-foreground">
                                <Calendar className="h-4 w-4 mr-1.5" />
                                Due:{" "}
                                {format(
                                  new Date(note.actionDueDate),
                                  "MMM d, yyyy",
                                )}
                              </div>
                            )}
                          </CardContent>
                          <CardFooter className="pt-0 pb-3">
                            <div className="text-xs text-muted-foreground flex items-center">
                              <Link
                                to={`/coaching/sessions/${note.sessionId}`}
                                className="flex items-center hover:underline"
                              >
                                <Video className="h-3.5 w-3.5 mr-1" />
                                {note.session?.topic ||
                                  `Session ${note.sessionId}`}
                              </Link>
                            </div>
                          </CardFooter>
                        </Card>
                      ))}
                  </div>
                )}
              </TabsContent>

              {/* Action Items Tab */}
              <TabsContent value="action-items" className="space-y-4">
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-lg font-semibold">Your Action Items</h2>
                  <div className="flex items-center gap-2">
                    <div>
                      <Badge
                        variant="outline"
                        className="flex items-center gap-1"
                      >
                        <CircleDashed className="h-3.5 w-3.5" />
                        <span>{pendingActions.length} pending</span>
                      </Badge>
                    </div>
                    {!isCoach && <AddActionNoteButton />}
                  </div>
                </div>

                {loadingAllNotes ? (
                  <Card>
                    <CardContent className="py-6">
                      <div className="flex items-center justify-center">
                        <div className="animate-pulse flex flex-col gap-4 w-full">
                          <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                          <div className="h-20 bg-gray-200 rounded w-full"></div>
                          <div className="h-20 bg-gray-200 rounded w-full"></div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ) : actionItems.length === 0 ? (
                  <Card>
                    <CardContent className="py-12 text-center">
                      <FileCheck className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                      <h3 className="text-lg font-medium mb-2">
                        No action items
                      </h3>
                      <p className="text-muted-foreground mb-6">
                        You don't have any action items from your coaching
                        sessions yet.
                      </p>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="space-y-4">
                    {/* Pending Actions */}
                    {pendingActions.length > 0 && (
                      <>
                        <div className="flex justify-between items-center">
                          <h3 className="text-md font-medium text-muted-foreground">
                            Pending
                          </h3>
                          <div className="flex items-center gap-2">
                            {/* <div>
                              <Select onValueChange={handleStatusSelect}>
                                <label className="text-muted-foreground text-sm">
                                  Filter by status
                                </label>
                                <SelectTrigger className="w-[200px] mt-1">
                                  <SelectValue placeholder="Select a status" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value={"all"}>All</SelectItem>
                                  <SelectItem value={"incomplete"}>
                                    Incomplete
                                  </SelectItem>
                                  <SelectItem value={"complete"}>
                                    Complete
                                  </SelectItem>
                                </SelectContent>
                              </Select>
                            </div> */}
                            <div>
                              <p className="text-sm text-muted-foreground mb-1">
                                Sort by:{" "}
                              </p>
                              <SortButton
                                label="Due Date"
                                sortOrder={sortOrder}
                                setSortOrder={setSortOrder}
                              />
                            </div>
                          </div>
                        </div>
                        <div className="space-y-3">
                          {pendingActions.map((action) => (
                            <Card
                              key={action.id}
                              className="border-l-4 border-l-blue-500 cursor-pointer hover:bg-gray-50 transition-colors"
                              onClick={() => {
                                if (!isCoach)
                                  navigate(`/coaching/actions/${action.id}`);
                              }}
                            >
                              <CardHeader className="pb-2">
                                <div className="flex justify-between items-start">
                                  <div className="flex items-center">
                                    <Avatar className="h-8 w-8 mr-2">
                                      <AvatarImage
                                        src={
                                          action.author?.profileImage ||
                                          undefined
                                        }
                                      />
                                      <AvatarFallback>
                                        {getInitials(
                                          action.author?.displayName || "User",
                                        )}
                                      </AvatarFallback>
                                    </Avatar>
                                    <div>
                                      <div className="font-medium">
                                        {action.author?.displayName || "User"}
                                      </div>
                                      <div className="text-xs text-muted-foreground">
                                        {format(
                                          new Date(action.timestamp),
                                          "MMM d, yyyy • h:mm a",
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                  <div className="flex gap-2">
                                    <Badge
                                      variant="outline"
                                      className="bg-blue-50 text-blue-700 border-blue-200"
                                    >
                                      Action Item
                                    </Badge>
                                    {action.actionDueDate && (
                                      <Badge
                                        variant="outline"
                                        className={
                                          isDateSoon(
                                            new Date(action.actionDueDate),
                                          )
                                            ? "bg-red-50 text-red-700 border-red-200"
                                            : "bg-amber-50 text-amber-700 border-amber-200"
                                        }
                                      >
                                        Due:{" "}
                                        {format(
                                          new Date(action.actionDueDate),
                                          "MMM d, yyyy",
                                        )}
                                      </Badge>
                                    )}
                                  </div>
                                </div>
                              </CardHeader>
                              <CardContent>
                                <p className="whitespace-pre-wrap">
                                  {action.content}
                                </p>

                                {/* Date information */}
                                <div className="mt-3 space-y-1">
                                  {action.actionDueDate && (
                                    <div
                                      className={`text-sm flex items-center font-semibold rounded-md px-2 py-1 ${
                                        isDateSoon(
                                          new Date(action.actionDueDate),
                                        )
                                          ? "bg-red-50 text-red-700"
                                          : "bg-amber-50 text-amber-700"
                                      }`}
                                    >
                                      {isDateSoon(
                                        new Date(action.actionDueDate),
                                      ) ? (
                                        <AlertTriangle className="h-4 w-4 mr-1.5" />
                                      ) : (
                                        <Calendar className="h-4 w-4 mr-1.5" />
                                      )}
                                      Due:{" "}
                                      {format(
                                        new Date(action.actionDueDate),
                                        "MMM d, yyyy",
                                      )}
                                      {isDateSoon(
                                        new Date(action.actionDueDate),
                                      ) && " (Due soon)"}
                                    </div>
                                  )}

                                  {/* Date range section removed - we now only use Due Date */}

                                  {/* Resource link */}
                                  {action.resourceLink && (
                                    <div className="text-sm flex items-center text-muted-foreground">
                                      <ExternalLink className="h-4 w-4 mr-1.5" />
                                      <a
                                        href={action.resourceLink}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-primary hover:underline truncate max-w-[300px]"
                                      >
                                        {action.resourceLink}
                                      </a>
                                    </div>
                                  )}
                                  {action?.goal && (
                                    <div className="border mt-6 py-2 px-4 rounded-md">
                                      <div>
                                        <p className="text-lg mb-2 font-semibold">
                                          Goal
                                        </p>

                                        <div className="flex justify-between items-start">
                                          <div>
                                            <div className="flex items-center gap-2">
                                              {action?.goal?.status ===
                                                "completed" && (
                                                <CheckCircle2 className="h-4 w-4 text-green-500" />
                                              )}
                                              <h4 className="font-medium">
                                                {action?.goal?.title}
                                              </h4>
                                            </div>
                                            {action?.goal?.description && (
                                              <p className="text-sm text-muted-foreground mt-1">
                                                {action?.goal?.description}
                                              </p>
                                            )}
                                          </div>
                                          <div className="flex space-x-2 items-center">
                                            {/* <Badge
                                            className={getStatusColor(
                                              action?.goal?.status,
                                            )}
                                          >
                                            {action?.goal?.status === "in_progress"
                                              ? "In Progress"
                                              : action?.goal?.status === "not_started"
                                                ? "Not Started"
                                                : "Completed"}
                                          </Badge> */}
                                            <Badge
                                              className={getPriorityColor(
                                                action?.goal?.priority,
                                              )}
                                            >
                                              {action?.goal?.priority
                                                .charAt(0)
                                                .toUpperCase() +
                                                action?.goal?.priority.slice(1)}
                                            </Badge>
                                          </div>
                                        </div>
                                        <div className="flex gap-4 mt-2 text-xs text-muted-foreground">
                                          {action?.goal?.progress !== null && (
                                            <div className="flex items-center">
                                              Progress: {action?.goal?.progress}
                                              %
                                            </div>
                                          )}
                                        </div>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              </CardContent>
                              <CardFooter className="pt-0 pb-3 flex justify-between">
                                <div className="text-xs text-muted-foreground flex items-center">
                                  {action.sessionId && (
                                    <Link
                                      to={`/coaching/sessions/${action.sessionId}`}
                                      className="flex items-center hover:underline"
                                    >
                                      <Video className="h-3.5 w-3.5 mr-1" />
                                      {action.session?.topic ||
                                        `Session ${action.sessionId}`}
                                    </Link>
                                  )}
                                </div>
                                <div className="flex items-center gap-2">
                                  {!isCoach && (
                                    <>
                                      {!action.actionCompleted ? (
                                        <Button
                                          size="sm"
                                          variant="outline"
                                          className="bg-green-50 hover:bg-green-100 border-green-200 text-green-700"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            handleToggleComplete(
                                              action.id,
                                              action.actionCompleted || false,
                                            );
                                          }}
                                          disabled={
                                            toggleActionCompleteMutation.isPending
                                          }
                                        >
                                          <Check className="h-4 w-4 mr-1" />
                                          Mark Complete
                                        </Button>
                                      ) : (
                                        <Button
                                          size="sm"
                                          variant="outline"
                                          className="bg-blue-50 hover:bg-blue-100 border-blue-200 text-blue-700"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            handleToggleComplete(
                                              action.id,
                                              action.actionCompleted || false,
                                            );
                                          }}
                                          disabled={
                                            toggleActionCompleteMutation.isPending
                                          }
                                        >
                                          <X className="h-4 w-4 mr-1" />
                                          Mark Incomplete
                                        </Button>
                                      )}
                                    </>
                                  )}
                                  {action?.sessionId && (
                                    <Link
                                      to={`/coaching/sessions/${action.sessionId}`}
                                    >
                                      <Button size="sm" variant="outline">
                                        View Session
                                      </Button>
                                    </Link>
                                  )}
                                </div>
                              </CardFooter>
                            </Card>
                          ))}
                        </div>
                      </>
                    )}

                    {/* Completed Actions */}
                    {actionItems.filter((a) => a.actionCompleted).length >
                      0 && (
                      <>
                        <h3 className="text-md font-medium text-muted-foreground mt-8">
                          Completed
                        </h3>
                        <div className="space-y-3">
                          {actionItems
                            .filter((a) => a.actionCompleted)
                            .sort((a, b) => {
                              // Sort by completion timestamp if available (most recent first)
                              return (
                                new Date(b.timestamp).getTime() -
                                new Date(a.timestamp).getTime()
                              );
                            })
                            .map((action) => (
                              <Card
                                key={action.id}
                                className="border-l-4 border-l-green-500 opacity-80 cursor-pointer hover:bg-gray-50 transition-colors"
                                onClick={() => {
                                  if (!isCoach)
                                    navigate(`/coaching/actions/${action.id}`);
                                }}
                              >
                                <CardHeader className="pb-2">
                                  <div className="flex justify-between items-start">
                                    <div className="flex items-center">
                                      <Avatar className="h-8 w-8 mr-2">
                                        <AvatarImage
                                          src={
                                            action.author?.profileImage ||
                                            undefined
                                          }
                                        />
                                        <AvatarFallback>
                                          {getInitials(
                                            action.author?.displayName ||
                                              "User",
                                          )}
                                        </AvatarFallback>
                                      </Avatar>
                                      <div>
                                        <div className="font-medium">
                                          {action.author?.displayName || "User"}
                                        </div>
                                        <div className="text-xs text-muted-foreground">
                                          {format(
                                            new Date(action.timestamp),
                                            "MMM d, yyyy • h:mm a",
                                          )}
                                        </div>
                                      </div>
                                    </div>
                                    <div className="flex gap-2">
                                      <Badge
                                        variant="outline"
                                        className="bg-green-50 text-green-700 border-green-200"
                                      >
                                        Completed
                                      </Badge>
                                    </div>
                                  </div>
                                </CardHeader>
                                <CardContent>
                                  <p className="whitespace-pre-wrap line-through text-muted-foreground">
                                    {action.content}
                                  </p>

                                  {/* Date information */}
                                  <div className="mt-3 space-y-1">
                                    {action.actionDueDate && (
                                      <div className="text-sm flex items-center bg-gray-100 text-muted-foreground line-through rounded-md px-2 py-1">
                                        <Calendar className="h-4 w-4 mr-1.5" />
                                        Due:{" "}
                                        {format(
                                          new Date(action.actionDueDate),
                                          "MMM d, yyyy",
                                        )}
                                      </div>
                                    )}

                                    {/* Date range section removed - we now only use Due Date */}

                                    {/* Resource link */}
                                    {action.resourceLink && (
                                      <div className="text-sm flex items-center text-muted-foreground">
                                        <ExternalLink className="h-4 w-4 mr-1.5" />
                                        <a
                                          href={action.resourceLink}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="text-primary hover:underline truncate max-w-[300px] line-through"
                                        >
                                          {action.resourceLink}
                                        </a>
                                      </div>
                                    )}
                                  </div>
                                </CardContent>
                                <CardFooter className="pt-0 pb-3 flex justify-between">
                                  <div className="text-xs text-muted-foreground flex items-center">
                                    {action?.sessionId && (
                                      <Link
                                        to={`/coaching/sessions/${action.sessionId}`}
                                        className="flex items-center hover:underline"
                                      >
                                        <Video className="h-3.5 w-3.5 mr-1" />
                                        {action.session?.topic ||
                                          `Session ${action.sessionId}`}
                                      </Link>
                                    )}
                                  </div>
                                  {!isCoach && (
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      className="bg-blue-50 hover:bg-blue-100 border-blue-200 text-blue-700"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleToggleComplete(
                                          action.id,
                                          action.actionCompleted || false,
                                        );
                                      }}
                                      disabled={
                                        toggleActionCompleteMutation.isPending
                                      }
                                    >
                                      <X className="h-4 w-4 mr-1" />
                                      Mark Incomplete
                                    </Button>
                                  )}
                                </CardFooter>
                              </Card>
                            ))}
                        </div>
                      </>
                    )}
                  </div>
                )}
              </TabsContent>

              {/* Upcoming Sessions Tab */}
              <TabsContent value="upcoming" className="space-y-4">
                <h2 className="text-lg font-semibold mb-4">
                  Upcoming Coaching Sessions
                </h2>

                {loadingSessions ? (
                  <Card>
                    <CardContent className="py-6">
                      <div className="flex items-center justify-center">
                        <div className="animate-pulse flex flex-col gap-4 w-full">
                          <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                          <div className="h-20 bg-gray-200 rounded w-full"></div>
                          <div className="h-20 bg-gray-200 rounded w-full"></div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ) : upcomingSessions.length === 0 ? (
                  <Card>
                    <CardContent className="py-12 text-center">
                      <CalendarDays className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                      <h3 className="text-lg font-medium mb-2">
                        No upcoming sessions
                      </h3>
                      <p className="text-muted-foreground mb-6">
                        You don't have any upcoming coaching sessions scheduled.
                      </p>
                      {!isCoach && (
                        <Link to="/coaching">
                          <Button variant="outline">Schedule a Session</Button>
                        </Link>
                      )}
                    </CardContent>
                  </Card>
                ) : (
                  <div className="space-y-4">
                    {upcomingSessions.map((session) => (
                      <Card
                        key={session.id}
                        className="border-l-4 border-l-purple-500"
                      >
                        <CardHeader className="pb-2">
                          <div className="flex justify-between items-start">
                            <CardTitle className="text-lg">
                              {session.topic || "Coaching Session"}
                            </CardTitle>
                            <Badge
                              variant="outline"
                              className="bg-purple-50 text-purple-700 border-purple-200"
                            >
                              {session.status || "Scheduled"}
                            </Badge>
                          </div>
                          <CardDescription>
                            {format(
                              new Date(session.scheduledAt),
                              "EEEE, MMMM d, yyyy • h:mm a",
                            )}
                            <span className="ml-2">
                              ({session.duration} minutes)
                            </span>
                          </CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="flex items-center">
                            <Avatar className="h-8 w-8 mr-2">
                              <AvatarImage
                                src={session.coach?.profileImage || undefined}
                              />
                              <AvatarFallback>
                                {getInitials(session.coach?.name || "Coach")}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <div className="text-sm font-medium">
                                Coach: {session.coach?.name || "Your Coach"}
                              </div>
                            </div>
                          </div>
                        </CardContent>
                        <CardFooter className="flex justify-end">
                          <Link to={`/coaching/sessions/${session.id}`}>
                            <Button size="sm">
                              View Details
                              <ChevronRight className="h-4 w-4 ml-1" />
                            </Button>
                          </Link>
                        </CardFooter>
                      </Card>
                    ))}
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Summary Card */}
            <Card>
              <CardHeader>
                <CardTitle>Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Due soon actions */}
                <div className="flex justify-between items-center">
                  <div className="flex items-center">
                    <div className="bg-red-100 p-2 rounded-full mr-3">
                      <AlertTriangle className="h-5 w-5 text-red-600" />
                    </div>
                    <span>Due Soon</span>
                  </div>
                  <Badge
                    variant="secondary"
                    className="bg-red-100 text-red-700"
                  >
                    {
                      pendingActions.filter(
                        (a) =>
                          a.actionDueDate &&
                          isDateSoon(new Date(a.actionDueDate)),
                      ).length
                    }
                  </Badge>
                </div>

                {/* All pending actions */}
                <div className="flex justify-between items-center">
                  <div className="flex items-center">
                    <div className="bg-blue-100 p-2 rounded-full mr-3">
                      <CircleDashed className="h-5 w-5 text-blue-600" />
                    </div>
                    <span>Pending Actions</span>
                  </div>
                  <Badge variant="secondary">{pendingActions.length}</Badge>
                </div>
                <div className="flex justify-between items-center">
                  <div className="flex items-center">
                    <div className="bg-green-100 p-2 rounded-full mr-3">
                      <CheckCircle2 className="h-5 w-5 text-green-600" />
                    </div>
                    <span>Completed Actions</span>
                  </div>
                  <Badge variant="secondary">
                    {actionItems.filter((a) => a.actionCompleted).length}
                  </Badge>
                </div>
                <div className="flex justify-between items-center">
                  <div className="flex items-center">
                    <div className="bg-purple-100 p-2 rounded-full mr-3">
                      <CalendarDays className="h-5 w-5 text-purple-600" />
                    </div>
                    <span>Upcoming Sessions</span>
                  </div>
                  <Badge variant="secondary">{upcomingSessions.length}</Badge>
                </div>
                <Separator />
                <div className="flex justify-between items-center">
                  <div className="flex items-center">
                    <div className="bg-gray-100 p-2 rounded-full mr-3">
                      <FileText className="h-5 w-5 text-gray-600" />
                    </div>
                    <span>Total Notes</span>
                  </div>
                  <Badge variant="secondary">{allNotes.length}</Badge>
                </div>
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <Card>
              <CardHeader>
                <CardTitle>Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <Link to="/coaching">
                  <Button variant="outline" className="w-full justify-start">
                    <Video className="h-4 w-4 mr-2" />
                    Schedule New Session
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Action Details Dialog */}
        <Dialog
          open={!!selectedAction}
          onOpenChange={(open) => !open && setSelectedAction(null)}
        >
          <DialogContent className="max-w-3xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                {selectedAction?.actionCompleted ? (
                  <CheckCircle2 className="h-5 w-5 text-green-600" />
                ) : (
                  <CircleDashed className="h-5 w-5 text-blue-600" />
                )}
                <span>
                  {selectedAction?.actionCompleted
                    ? "Completed Action"
                    : "Action Item"}
                </span>
              </DialogTitle>
            </DialogHeader>

            {selectedAction && (
              <>
                <div className="flex items-center gap-2 mb-4">
                  <Avatar className="h-8 w-8">
                    <AvatarImage
                      src={selectedAction.author?.profileImage || undefined}
                    />
                    <AvatarFallback>
                      {getInitials(
                        selectedAction.author?.displayName || "User",
                      )}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <div className="font-medium">
                      {selectedAction.author?.displayName || "User"}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {format(
                        new Date(selectedAction.timestamp),
                        "MMM d, yyyy • h:mm a",
                      )}
                    </div>
                  </div>
                </div>

                <div className="bg-gray-50 p-4 rounded-lg mb-4">
                  <h3 className="text-sm font-medium mb-1">
                    Action Description:
                  </h3>
                  <p
                    className={`whitespace-pre-wrap ${selectedAction.actionCompleted ? "line-through text-muted-foreground" : ""}`}
                  >
                    {selectedAction.content}
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  {/* Date information */}
                  <div className="bg-gray-50 p-4 rounded-lg space-y-3">
                    <h3 className="text-sm font-medium flex items-center">
                      <Calendar className="h-4 w-4 mr-2" />
                      Dates
                    </h3>
                    <div className="grid grid-cols-1 gap-2">
                      {selectedAction.actionDueDate && (
                        <div className="text-sm flex items-center text-muted-foreground">
                          <Badge
                            variant="outline"
                            className="mr-2 bg-red-50 border-red-200 text-red-700"
                          >
                            Due
                          </Badge>
                          {format(
                            new Date(selectedAction.actionDueDate),
                            "MMM d, yyyy",
                          )}
                        </div>
                      )}
                      {/* Start and End dates removed - we now only use Due Date */}
                    </div>
                  </div>

                  {/* Related session */}
                  <div className="bg-gray-50 p-4 rounded-lg space-y-3">
                    <h3 className="text-sm font-medium flex items-center">
                      <Video className="h-4 w-4 mr-2" />
                      Related Session
                    </h3>
                    {selectedAction.session ? (
                      <div className="grid grid-cols-1 gap-2">
                        <div className="text-sm">
                          {selectedAction.session.topic ||
                          selectedAction.sessionId
                            ? `Session ${selectedAction.sessionId}`
                            : ""}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {selectedAction.session.scheduledAt &&
                            format(
                              new Date(selectedAction.session.scheduledAt),
                              "MMM d, yyyy • h:mm a",
                            )}
                        </div>
                        {selectedAction.sessionId && (
                          <Link
                            to={`/coaching/sessions/${selectedAction.sessionId}`}
                            className="text-primary text-sm hover:underline flex items-center"
                          >
                            <ChevronRight className="h-3 w-3 mr-1" />
                            View session details
                          </Link>
                        )}
                      </div>
                    ) : (
                      <div className="text-sm text-muted-foreground">
                        No session information available
                      </div>
                    )}
                  </div>
                </div>

                {/* Resource link */}
                {selectedAction.resourceLink && (
                  <div className="bg-blue-50 p-4 rounded-lg mb-4">
                    <h3 className="text-sm font-medium mb-3 flex items-center">
                      <FileSymlink className="h-4 w-4 mr-2" />
                      Resource Library
                    </h3>
                    <div className="flex items-center">
                      <div className="bg-white rounded p-3 border flex-1 flex items-center">
                        <ExternalLink className="h-5 w-5 mr-3 text-blue-600" />
                        <div className="flex-1 min-w-0">
                          <div className="font-medium truncate">
                            {selectedAction.resourceLink}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            External resource link
                          </div>
                        </div>
                      </div>
                      <a
                        href={selectedAction.resourceLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ml-3"
                      >
                        <Button variant="outline" size="sm">
                          <ExternalLink className="h-4 w-4 mr-1.5" />
                          Open
                        </Button>
                      </a>
                    </div>
                  </div>
                )}

                <DialogFooter className="flex justify-between items-center">
                  <div>
                    {selectedAction.actionCompleted ? (
                      <Badge
                        variant="outline"
                        className="bg-green-50 text-green-700 border-green-200"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                        Completed
                      </Badge>
                    ) : (
                      <Badge
                        variant="outline"
                        className="bg-blue-50 text-blue-700 border-blue-200"
                      >
                        <CircleDashed className="h-3.5 w-3.5 mr-1" />
                        In Progress
                      </Badge>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      onClick={() => setSelectedAction(null)}
                    >
                      Close
                    </Button>
                    {!isCoach && (
                      <Button
                        variant={
                          selectedAction.actionCompleted ? "outline" : "default"
                        }
                        className={
                          selectedAction.actionCompleted
                            ? "bg-blue-50 hover:bg-blue-100 border-blue-200 text-blue-700"
                            : ""
                        }
                        onClick={() => {
                          handleToggleComplete(
                            selectedAction.id,
                            selectedAction.actionCompleted || false,
                          );
                          setSelectedAction(null);
                        }}
                        disabled={toggleActionCompleteMutation.isPending}
                      >
                        {selectedAction.actionCompleted ? (
                          <>
                            <X className="h-4 w-4 mr-1" />
                            Mark Incomplete
                          </>
                        ) : (
                          <>
                            <Check className="h-4 w-4 mr-1" />
                            Mark Complete
                          </>
                        )}
                      </Button>
                    )}
                  </div>
                </DialogFooter>
              </>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </>
  );
};
