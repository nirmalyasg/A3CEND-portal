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
  Loader2, Save, Video, ArrowLeft, Copy, FileText, Lightbulb,
  Calendar as CalendarIcon, Clock, Maximize2, FileEdit, X
} from "lucide-react";
import { format } from "date-fns";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Link } from "react-router-dom";
import EmbeddedTeamsMeeting from "@/components/EmbeddedTeamsMeeting";
import JitsiMeeting from "@/components/JitsiMeeting";
import { TranscriptViewer } from "@/components/meeting/TranscriptViewer";

// Utility function to get the initials from a name
const getInitials = (name: string): string => {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase();
};

// Component for the session notes panel
interface SessionNotesPanelProps {
  sessionId: number;
  userId: number;
  activeTab?: "all" | "key_points" | "action_items";
  setActiveTab?: React.Dispatch<React.SetStateAction<"all" | "key_points" | "action_items">>;
  initialAction?: boolean;
  initialKeyPoint?: boolean;
  onClose?: () => void;
}

const SessionNotesPanel = ({ 
  sessionId, 
  userId, 
  activeTab: externalActiveTab, 
  setActiveTab: externalSetActiveTab,
  initialAction = false,
  initialKeyPoint = false,
  onClose 
}: SessionNotesPanelProps) => {
  const { toast } = useToast();
  const [noteContent, setNoteContent] = useState("");
  const [isPrivate, setIsPrivate] = useState(false);
  const [isAction, setIsAction] = useState(initialAction);
  const [isKeyPoint, setIsKeyPoint] = useState(initialKeyPoint);
  const [actionDueDate, setActionDueDate] = useState<Date | undefined>(undefined);
  const [actionAssignee, setActionAssignee] = useState("");
  const [internalActiveTab, setInternalActiveTab] = useState<"all" | "key_points" | "action_items">(
    externalActiveTab || "all"
  );
  
  // Use either external or internal tab state
  const activeTab = externalActiveTab || internalActiveTab;
  const setActiveTab = externalSetActiveTab || setInternalActiveTab;

  // Define the SessionNote interface
  interface SessionNoteType {
    id: number;
    sessionId: number;
    authorId: number;
    content: string;
    noteType?: 'note' | 'key_point' | 'action_item';
    timestamp: string;
    isPrivate: boolean;
    isAction?: boolean;
    actionDueDate?: string;
    actionAssignee?: string;
    actionCompleted?: boolean;
    author?: {
      id: number;
      displayName: string;
      profileImage?: string;
    }
  }

  // Query to fetch existing session notes
  const { 
    data: notesData, 
    isLoading: loadingNotes,
    refetch: refetchNotes
  } = useQuery<{success: boolean, data: SessionNoteType[]}>({
    queryKey: [`/api/coaching-sessions/${sessionId}/notes`],
  });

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
      } else if (isKeyPoint) {
        successMessage = "Key point saved successfully";
      }
      
      toast({ title: successMessage });
      setNoteContent(""); // Clear the input field
      setIsAction(false);
      setIsKeyPoint(false);
      setActionDueDate(undefined);
      setActionAssignee("");
      refetchNotes(); // Refresh the notes list
    },
    onError: (error: Error) => {
      let errorTitle = "Failed to save note";
      if (isAction) {
        errorTitle = "Failed to save action item";
      } else if (isKeyPoint) {
        errorTitle = "Failed to save key point";
      }
      
      toast({
        title: errorTitle,
        description: error.message,
        variant: "destructive",
      });
    }
  });

  // Mutation to update a note/action item
  const updateNoteMutation = useMutation({
    mutationFn: async ({ noteId, data }: { noteId: number, data: Partial<SessionNoteType> }) => {
      return await apiRequest(`/api/coaching-sessions/${sessionId}/notes/${noteId}`, {
        method: "PATCH",
        body: JSON.stringify(data),
      });
    },
    onSuccess: () => {
      toast({ title: "Updated successfully" });
      refetchNotes(); // Refresh the notes list
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to update",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const handleSaveNote = () => {
    if (!noteContent.trim()) {
      toast({
        title: "Cannot save empty note",
        variant: "destructive",
      });
      return;
    }

    // Determine note type based on checkboxes
    let noteType: 'note' | 'key_point' | 'action_item' = 'note';
    if (isAction) {
      noteType = 'action_item';
    } else if (isKeyPoint) {
      noteType = 'key_point';
    }

    const newNote: any = {  // Using any temporarily while we update the schema
      sessionId,
      authorId: userId,
      content: noteContent,
      timestamp: new Date(),
      isPrivate,
      noteType
    };

    // Add action properties if it's an action item
    if (isAction) {
      newNote.isAction = true;
      if (actionDueDate) {
        newNote.actionDueDate = actionDueDate;
      }
      if (actionAssignee) {
        newNote.actionAssignee = actionAssignee;
      }
      newNote.actionCompleted = false;
    }

    createNoteMutation.mutate(newNote);
  };

  const handleToggleActionComplete = (note: SessionNoteType) => {
    if (note.id) {
      updateNoteMutation.mutate({
        noteId: note.id,
        data: { actionCompleted: !note.actionCompleted }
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
      .filter(note => !note.isPrivate || note.authorId === userId) // Only include public notes or private notes authored by the user
      .map(note => {
        const author = note.author?.displayName || 'Unknown';
        const time = format(new Date(note.timestamp), 'MMM d, yyyy HH:mm');
        const privacy = note.isPrivate ? '[Private] ' : '';
        
        // Handle note type prefixes
        let typePrefix = '';
        if (note.isAction || note.noteType === 'action_item') {
          typePrefix = '[ACTION] ';
          if (note.actionCompleted) {
            typePrefix = '[ACTION-COMPLETED] ';
          } else {
            typePrefix = '[ACTION-PENDING] ';
          }
        } else if (note.noteType === 'key_point') {
          typePrefix = '[KEY POINT] ';
        }
        
        const actionDue = note.actionDueDate ? `Due: ${format(new Date(note.actionDueDate), 'MMM d, yyyy')}` : '';
        const actionAssignee = note.actionAssignee ? `Assigned to: ${note.actionAssignee}` : '';
        
        let header = `${privacy}${typePrefix}${author} (${time})`;
        if (actionDue || actionAssignee) {
          header += ` - ${actionDue} ${actionAssignee}`;
        }
        
        return `${header}:\n${note.content}\n`;
      })
      .join('\n');

    navigator.clipboard.writeText(notesText)
      .then(() => {
        toast({ title: "Notes copied to clipboard" });
      })
      .catch(err => {
        toast({
          title: "Failed to copy notes",
          description: "Please try again",
          variant: "destructive",
        });
      });
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex justify-between items-center px-4 py-2 border-b bg-background">
        <div className="flex items-center">
          <h3 className="text-sm font-medium">
            {activeTab === 'key_points' 
              ? 'Key Points' 
              : activeTab === 'action_items' 
                ? 'Action Items' 
                : 'Session Notes'
            }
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
            className={`py-2 px-3 text-xs font-medium border-b-2 ${activeTab === 'all' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground'}`}
            onClick={() => setActiveTab('all')}
          >
            All Notes
          </button>
          <button 
            className={`py-2 px-3 text-xs font-medium border-b-2 ${activeTab === 'key_points' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground'}`}
            onClick={() => setActiveTab('key_points')}
          >
            Key Points
          </button>
          <button 
            className={`py-2 px-3 text-xs font-medium border-b-2 ${activeTab === 'action_items' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground'}`}
            onClick={() => setActiveTab('action_items')}
          >
            Action Items
          </button>
        </div>
      </div>

      {/* Notes list */}
      <div className="flex-1 overflow-y-auto px-4 py-2 space-y-2.5 bg-muted/10 pb-4 mb-[170px]">
        {loadingNotes ? (
          <div className="flex justify-center items-center h-20">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : notesData?.data?.length ? (
          notesData.data
            .filter(note => (!note.isPrivate || note.authorId === userId)) // Only show public notes or private notes authored by the user
            .filter(note => {
              // Filter based on active tab
              if (activeTab === 'all') return true;
              if (activeTab === 'key_points') return note.noteType === 'key_point';
              if (activeTab === 'action_items') return note.isAction || note.noteType === 'action_item';
              return true;
            })
            .map(note => (
              <div 
                key={note.id} 
                className={`p-3 rounded-md shadow-sm ${
                  note.isAction || note.noteType === 'action_item'
                    ? note.actionCompleted 
                      ? 'bg-green-50 border border-green-100' 
                      : 'bg-blue-50 border border-blue-100'
                    : note.noteType === 'key_point'
                      ? 'bg-purple-50 border border-purple-100'
                      : note.isPrivate 
                        ? 'bg-yellow-50 border border-yellow-100' 
                        : 'bg-white border border-gray-100'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center flex-wrap">
                    <Avatar className="h-5 w-5 mr-1.5">
                      <AvatarImage src={note.author?.profileImage || undefined} alt={note.author?.displayName || 'User'} />
                      <AvatarFallback className="text-xs">{getInitials(note.author?.displayName || 'User')}</AvatarFallback>
                    </Avatar>
                    <span className="text-xs font-medium">{note.author?.displayName || 'Unknown'}</span>
                    
                    {note.isPrivate && (
                      <span className="ml-1.5 text-xs px-1 py-0 bg-yellow-100 text-yellow-800 rounded text-[10px]">Private</span>
                    )}
                    
                    {(note.isAction || note.noteType === 'action_item') && (
                      <>
                        <span className="ml-1.5 text-xs px-1 py-0 bg-blue-100 text-blue-800 rounded text-[10px]">Action</span>
                        <span className={`ml-1.5 text-xs px-1 py-0 ${
                          note.actionCompleted 
                            ? 'bg-green-100 text-green-800' 
                            : 'bg-amber-100 text-amber-800'
                        } rounded text-[10px]`}>
                          {note.actionCompleted ? 'Completed' : 'Pending'}
                        </span>
                      </>
                    )}

                    {note.noteType === 'key_point' && (
                      <span className="ml-1.5 text-xs px-1 py-0 bg-purple-100 text-purple-800 rounded text-[10px]">Key Point</span>
                    )}
                  </div>
                  <span className="text-[10px] text-muted-foreground">
                    {format(new Date(note.timestamp), 'MMM d, HH:mm')}
                  </span>
                </div>
                
                {(note.isAction || note.noteType === 'action_item') && (
                  <div className="flex flex-wrap text-[10px] text-muted-foreground mb-1">
                    {note.actionDueDate && (
                      <span className="mr-2">Due: {format(new Date(note.actionDueDate), 'PPP')}</span>
                    )}
                    {note.actionAssignee && (
                      <span>Assigned to: {note.actionAssignee}</span>
                    )}
                  </div>
                )}
                
                <div className="flex items-start">
                  {(note.isAction || note.noteType === 'action_item') && (
                    <div className="mr-2 mt-0.5">
                      <input 
                        type="checkbox" 
                        checked={note.actionCompleted} 
                        onChange={() => handleToggleActionComplete(note)} 
                        className="h-3.5 w-3.5 rounded border-gray-300 text-primary focus:ring-primary"
                      />
                    </div>
                  )}
                  <p className={`text-xs whitespace-pre-wrap ${
                    note.noteType === 'key_point' 
                      ? 'font-medium text-purple-900' 
                      : (note.isAction || note.noteType === 'action_item') && note.actionCompleted 
                        ? 'line-through opacity-70' 
                        : ''
                  }`}>
                    {note.content}
                  </p>
                </div>
              </div>
            ))
        ) : (
          <div className="text-center py-8 text-muted-foreground text-sm">
            <p>No notes have been added yet.</p>
            <p className="text-xs mt-1">Take notes during your meeting to capture key insights.</p>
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
            
            <label className="flex items-center text-xs">
              <input 
                type="checkbox" 
                checked={isKeyPoint}
                onChange={(e) => {
                  setIsKeyPoint(e.target.checked);
                  if (e.target.checked) {
                    setIsAction(false); // Can't be both a key point and an action
                  }
                }}
                className="mr-1.5 h-3.5 w-3.5"
              />
              Key Point
            </label>
            
            <label className="flex items-center text-xs">
              <input 
                type="checkbox" 
                checked={isAction}
                onChange={(e) => {
                  setIsAction(e.target.checked);
                  if (e.target.checked) {
                    setIsKeyPoint(false); // Can't be both a key point and an action
                  }
                }}
                className="mr-1.5 h-3.5 w-3.5"
              />
              Action Item
            </label>
          </div>
          
          {isAction && (
            <div className="flex items-center gap-2 ml-auto">
              <div>
                <input 
                  type="date"
                  onChange={(e) => {
                    const date = e.target.value ? new Date(e.target.value) : undefined;
                    setActionDueDate(date);
                  }}
                  className="w-24 px-2 py-1 border rounded text-xs"
                  placeholder="Due date"
                />
              </div>
              <div>
                <input 
                  type="text"
                  value={actionAssignee}
                  onChange={(e) => setActionAssignee(e.target.value)}
                  placeholder="Assignee"
                  className="w-32 px-2 py-1 border rounded text-xs"
                />
              </div>
            </div>
          )}
        </div>
        
        <Textarea 
          placeholder={
            isAction 
              ? "Describe the action to be taken..." 
              : isKeyPoint 
                ? "Highlight a key insight from the discussion..." 
                : "Add session notes here..."
          } 
          value={noteContent}
          onChange={(e) => setNoteContent(e.target.value)}
          className={`mb-3 min-h-[100px] text-sm resize-none focus:ring-1 ${
            isKeyPoint 
              ? 'border-purple-200 focus:ring-purple-500 focus:border-purple-500' 
              : 'focus:ring-primary focus:border-primary'
          }`}
        />
        
        <div className="flex justify-between items-center">
          <div className="text-xs text-muted-foreground">
            {isAction 
              ? 'Create an action item to track follow-ups' 
              : isKeyPoint
                ? 'Highlight important insights to remember'
                : 'Take notes during your coaching session'
            }
          </div>
          <Button 
            onClick={handleSaveNote} 
            disabled={createNoteMutation.isPending || !noteContent.trim()} 
            size="default"
            className={`flex items-center gap-1.5 ${
              isKeyPoint ? 'bg-purple-600 hover:bg-purple-700' : ''
            }`}
          >
            {createNoteMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : isAction ? (
              <FileText className="h-4 w-4" />
            ) : isKeyPoint ? (
              <Lightbulb className="h-4 w-4" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            {isAction 
              ? 'Save Action Item' 
              : isKeyPoint 
                ? 'Save Key Point' 
                : 'Save Note'
            }
          </Button>
        </div>
      </div>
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
  const [showKeyPointsPanel, setShowKeyPointsPanel] = useState(false);
  const [activeTab, setActiveTab] = useState<'all' | 'key_points' | 'action_items'>('all');

  // Query to fetch the coaching session
  const {
    data: sessionData,
    isLoading,
    error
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

  // Handle loading and error states
  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex justify-center items-center min-h-screen">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </DashboardLayout>
    );
  }

  if (error || !sessionData?.success) {
    return (
      <DashboardLayout>
        <div className="p-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-red-600">Error Loading Session</CardTitle>
            </CardHeader>
            <CardContent>
              <p>
                There was an error loading the coaching session. Please try again or contact support.
              </p>
              <Button asChild className="mt-4">
                <Link to="/coaching/sessions">
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Return to Sessions
                </Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    );
  }

  if (!session?.meetingUrl) {
    return (
      <DashboardLayout>
        <div className="p-6">
          <Card>
            <CardHeader>
              <CardTitle>No Meeting Available</CardTitle>
            </CardHeader>
            <CardContent>
              <p>
                This coaching session doesn't have a meeting link yet. You can set up a meeting in the coaching sessions dashboard.
              </p>
              <Button asChild className="mt-4">
                <Link to="/coaching/sessions">
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Return to Sessions
                </Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="h-[calc(100vh-4rem)] overflow-hidden flex flex-col bg-muted/5">
        {/* Header with session info */}
        <div className="flex items-center justify-between p-4 bg-white border-b shadow-sm">
          <div className="flex items-center">
            <Button asChild variant="ghost" size="sm" className="mr-4 rounded-full">
              <Link to="/coaching/sessions">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back
              </Link>
            </Button>
            <div className="flex flex-col">
              <h1 className="text-xl font-bold flex items-center">
                {session.topic || 'Coaching Session'}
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
                  <AvatarImage src={user?.profileImage || undefined} alt={user?.displayName || 'User'} />
                  <AvatarFallback>{getInitials(user?.displayName || 'User')}</AvatarFallback>
                </Avatar>
                <span className="text-sm">{user?.displayName || user?.email || 'User'}</span>
              </div>
            )}
          </div>
        </div>

        {/* Main content area */}
        <div className="flex-grow overflow-hidden relative">
          {/* Main video area - takes up full width by default */}
          <div className="h-full relative overflow-hidden bg-background">
            {/* Splash screen */}
            {showSplash && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-br from-background to-muted/20 z-10">
                <div className="relative w-16 h-16 mb-4">
                  <Video className="h-16 w-16 text-primary absolute top-0 left-0 animate-pulse opacity-70" />
                  <Loader2 className="h-16 w-16 text-primary animate-spin absolute top-0 left-0" />
                </div>
                <h2 className="text-xl font-semibold mb-2">Preparing Your Meeting</h2>
                <p className="text-muted-foreground">
                  {session.meetingType === 'jitsi' 
                    ? 'Setting up Jitsi Meet video conference...' 
                    : session.meetingType === 'teams'
                    ? 'Connecting to Microsoft Teams meeting...'
                    : 'Connecting to your meeting...'}
                </p>
              </div>
            )}

            {/* Meeting Component */}
            {showSplash ? (
              null  // Splash screen is shown separately
            ) : session.meetingType === 'jitsi' ? (
              <div className="h-full flex flex-col">
                <div className="py-2 px-4 bg-background border-b flex items-center justify-between">
                  <h3 className="text-sm font-medium flex items-center">
                    <div className="w-2 h-2 rounded-full bg-green-500 mr-2 animate-pulse"></div>
                    <Video className="h-4 w-4 mr-2 text-primary" />
                    Active Meeting
                  </h3>
                  <div className="flex items-center gap-2">
                    <Button variant="ghost" size="sm" className="h-8 w-8 p-0 rounded-full">
                      <Maximize2 className="h-4 w-4" />
                      <span className="sr-only">Fullscreen</span>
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
                    displayName={user?.displayName || user?.email || 'User'}
                    onClose={() => console.log("Jitsi meeting ended")}
                    height="calc(100vh - 10rem)"
                  />
                </div>
              </div>
            ) : (
              <div className="h-full flex flex-col">
                <div className="py-2 px-4 bg-background border-b flex items-center justify-between">
                  <h3 className="text-sm font-medium flex items-center">
                    <div className="w-2 h-2 rounded-full bg-blue-500 mr-2 animate-pulse"></div>
                    <Video className="h-4 w-4 mr-2 text-primary" />
                    Microsoft Teams Meeting
                  </h3>
                  <div className="flex items-center gap-2">
                    <Button variant="ghost" size="sm" className="h-8 w-8 p-0 rounded-full">
                      <Maximize2 className="h-4 w-4" />
                      <span className="sr-only">Fullscreen</span>
                    </Button>
                    <div className="text-xs bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full">
                      Teams
                    </div>
                  </div>
                </div>
                <div className="flex-grow">
                  <EmbeddedTeamsMeeting 
                    meetingUrl={session.meetingUrl || ''}
                    sessionId={parseInt(sessionId || "0")}
                    userId={user?.id || 0}
                    sessionDetails={{
                      title: session.topic || 'Coaching Session',
                      scheduledAt: session.scheduledAt,
                      duration: session.duration,
                      coach: { name: 'Coach' } // Using a placeholder since coach details might not be available directly
                    }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Floating Action Buttons for Notes and Actions */}
          <div className="absolute bottom-6 right-6 flex flex-col gap-3 z-30">
            <Button 
              onClick={() => setShowNotesPanel(true)}
              className="w-12 h-12 rounded-full shadow-lg bg-primary hover:bg-primary/90"
              size="icon"
            >
              <FileEdit className="h-5 w-5" />
              <span className="sr-only">Notes</span>
            </Button>
            <Button 
              onClick={() => {
                setShowActionsPanel(true);
                setActiveTab('action_items');
              }}
              className="w-12 h-12 rounded-full shadow-lg bg-blue-600 hover:bg-blue-700"
              size="icon"
            >
              <FileText className="h-5 w-5" />
              <span className="sr-only">Actions</span>
            </Button>
            <Button 
              onClick={() => {
                setShowKeyPointsPanel(true);
                setActiveTab('key_points');
              }}
              className="w-12 h-12 rounded-full shadow-lg bg-purple-600 hover:bg-purple-700"
              size="icon"
            >
              <Lightbulb className="h-5 w-5" />
              <span className="sr-only">Key Points</span>
            </Button>
          </div>

          {/* Side Panel for Notes - Visible when toggled */}
          <div className={`absolute top-0 right-0 h-full bg-background border-l shadow-lg transition-transform duration-300 ease-in-out w-[450px] z-40 ${showNotesPanel ? 'translate-x-0' : 'translate-x-full'}`}>
            <div className="h-full flex flex-col">
              <div className="flex items-center justify-between p-4 border-b">
                <h3 className="text-lg font-medium flex items-center">
                  <FileEdit className="h-5 w-5 mr-2 text-primary" />
                  Session Notes
                </h3>
                <Button variant="ghost" size="sm" onClick={() => setShowNotesPanel(false)} className="h-8 w-8 p-0 rounded-full">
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
                />
              </div>
            </div>
          </div>

          {/* Side Panel for Actions - Visible when toggled */}
          <div className={`absolute top-0 right-0 h-full bg-background border-l shadow-lg transition-transform duration-300 ease-in-out w-[450px] z-40 ${showActionsPanel ? 'translate-x-0' : 'translate-x-full'}`}>
            <div className="h-full flex flex-col">
              <div className="flex items-center justify-between p-4 border-b">
                <h3 className="text-lg font-medium flex items-center">
                  <FileText className="h-5 w-5 mr-2 text-blue-600" />
                  Action Items
                </h3>
                <Button variant="ghost" size="sm" onClick={() => setShowActionsPanel(false)} className="h-8 w-8 p-0 rounded-full">
                  <X className="h-5 w-5" />
                </Button>
              </div>
              
              <div className="flex-1 overflow-hidden">
                <SessionNotesPanel 
                  sessionId={parseInt(sessionId || "0")} 
                  userId={user?.id || 0} 
                  activeTab="action_items" 
                  initialAction={true}
                  onClose={() => setShowActionsPanel(false)}
                />
              </div>
            </div>
          </div>

          {/* Side Panel for Key Points - Visible when toggled */}
          <div className={`absolute top-0 right-0 h-full bg-background border-l shadow-lg transition-transform duration-300 ease-in-out w-[450px] z-40 ${showKeyPointsPanel ? 'translate-x-0' : 'translate-x-full'}`}>
            <div className="h-full flex flex-col">
              <div className="flex items-center justify-between p-4 border-b">
                <h3 className="text-lg font-medium flex items-center">
                  <Lightbulb className="h-5 w-5 mr-2 text-purple-600" />
                  Key Points
                </h3>
                <Button variant="ghost" size="sm" onClick={() => setShowKeyPointsPanel(false)} className="h-8 w-8 p-0 rounded-full">
                  <X className="h-5 w-5" />
                </Button>
              </div>
              
              <div className="flex-1 overflow-hidden">
                <SessionNotesPanel 
                  sessionId={parseInt(sessionId || "0")} 
                  userId={user?.id || 0} 
                  activeTab="key_points" 
                  initialKeyPoint={true}
                  onClose={() => setShowKeyPointsPanel(false)}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}