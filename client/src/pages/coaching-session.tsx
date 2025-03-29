import { useState, useEffect, useRef } from "react";
import { useParams } from "react-router-dom";
import { useQuery, useMutation } from "@tanstack/react-query";
import { CoachingSession, InsertSessionNote } from "@shared/schema";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Save, Video, ArrowLeft, Copy, FileText, Calendar, Clock } from "lucide-react";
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
const SessionNotesPanel = ({ sessionId, userId }: { sessionId: number, userId: number }) => {
  const { toast } = useToast();
  const [noteContent, setNoteContent] = useState("");
  const [isPrivate, setIsPrivate] = useState(false);

  // Define the SessionNote interface
  interface SessionNoteType {
    id: number;
    sessionId: number;
    authorId: number;
    content: string;
    timestamp: string;
    isPrivate: boolean;
    author?: {
      id: number;
      displayName: string;
      photoUrl?: string;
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
      toast({ title: "Note saved successfully" });
      setNoteContent(""); // Clear the input field
      refetchNotes(); // Refresh the notes list
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to save note",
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

    const newNote: InsertSessionNote = {
      sessionId,
      authorId: userId,
      content: noteContent,
      timestamp: new Date(),
      isPrivate
    };

    createNoteMutation.mutate(newNote);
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
        const privacy = note.isPrivate ? '[Private]' : '';
        return `${privacy} ${author} (${time}):\n${note.content}\n`;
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
      {/* Notes list */}
      <div className="flex-1 overflow-y-auto mb-4 space-y-3 pr-1">
        {loadingNotes ? (
          <div className="flex justify-center items-center h-20">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : notesData?.data?.length ? (
          <div className="space-y-4">
            {notesData.data
              .filter(note => !note.isPrivate || note.authorId === userId) // Only show public notes or private notes authored by the user
              .map(note => (
                <div 
                  key={note.id} 
                  className={`p-3 rounded-md ${note.isPrivate ? 'bg-yellow-50 border border-yellow-100' : 'bg-white border border-blue-100 shadow-sm'}`}
                >
                  <div className="flex items-center justify-between mb-1 pb-1 border-b border-gray-100">
                    <div className="flex items-center">
                      <Avatar className="h-6 w-6 mr-2">
                        <AvatarImage src={note.author?.photoUrl || undefined} alt={note.author?.displayName || 'User'} />
                        <AvatarFallback>{getInitials(note.author?.displayName || 'User')}</AvatarFallback>
                      </Avatar>
                      <span className="text-sm font-medium">{note.author?.displayName || 'Unknown'}</span>
                      {note.isPrivate && (
                        <span className="ml-2 text-xs px-1.5 py-0.5 bg-yellow-100 text-yellow-800 rounded">Private</span>
                      )}
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {format(new Date(note.timestamp), 'MMM d, HH:mm')}
                    </span>
                  </div>
                  <p className="text-sm whitespace-pre-wrap pt-1">{note.content}</p>
                </div>
              ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-8 text-muted-foreground bg-gray-50 rounded-lg border border-dashed border-gray-200 mt-2">
            <FileText className="h-8 w-8 text-gray-300 mb-2" />
            <p>No notes have been added yet.</p>
            <p className="text-sm">Start taking notes for this session below.</p>
          </div>
        )}
      </div>

      {/* Note input */}
      <div className="mt-auto bg-white rounded-md border border-blue-100 p-3 shadow-sm">
        <Textarea 
          placeholder="Add your session notes here..." 
          value={noteContent}
          onChange={(e) => setNoteContent(e.target.value)}
          className="mb-2 min-h-20 border-blue-100 focus:border-blue-200 focus:ring-blue-200"
        />
        <div className="flex items-center justify-between">
          <label className="flex items-center text-sm">
            <input 
              type="checkbox" 
              checked={isPrivate}
              onChange={(e) => setIsPrivate(e.target.checked)}
              className="mr-2 rounded text-blue-500 border-gray-300 focus:ring-blue-500"
            />
            Private (only visible to you)
          </label>
          <Button 
            onClick={handleSaveNote} 
            disabled={createNoteMutation.isPending || !noteContent.trim()} 
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700"
          >
            {createNoteMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            Save Note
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
      <div className="px-2 h-[calc(100vh-3rem)] overflow-hidden bg-slate-50">
        <div className="flex items-center justify-between bg-gradient-to-r from-blue-50 to-indigo-50 py-1 px-2 mb-1 rounded-lg shadow-sm border border-blue-100">
          <div className="flex items-center">
            <Button asChild variant="ghost" size="sm" className="mr-1 hover:bg-blue-100 h-6 px-1">
              <Link to="/coaching/sessions">
                <ArrowLeft className="mr-0.5 h-3 w-3" />
                Back
              </Link>
            </Button>
            <div className="ml-1">
              <h1 className="text-sm font-bold text-primary leading-tight">{session.topic || 'Coaching Session'}</h1>
              <div className="text-xs text-muted-foreground flex items-center text-[10px]">
                <Calendar className="h-2.5 w-2.5 mr-0.5" />
                {format(new Date(session.scheduledAt), "PPP")}
                <Clock className="h-2.5 w-2.5 ml-1 mr-0.5" />
                {format(new Date(session.scheduledAt), "p")}
                <span className="mx-0.5">•</span>
                {session.duration} min
              </div>
            </div>
          </div>
          <Button 
            variant="default" 
            size="sm" 
            className="bg-red-500 hover:bg-red-600 text-white font-medium text-xs h-6 px-2"
            onClick={() => {
              if (confirm("Are you sure you want to end this meeting?")) {
                window.location.href = "/coaching/sessions";
              }
            }}
          >
            End Meeting
          </Button>
        </div>

        <ResizablePanelGroup direction="horizontal" className="h-[calc(100vh-4.5rem)] overflow-hidden rounded-lg shadow-md border border-gray-200">
          {/* Meeting panel */}
          <ResizablePanel defaultSize={75} minSize={60}>
            <div className="h-full relative overflow-hidden rounded-l-lg bg-white">
              {/* Splash screen */}
              {showSplash && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-r from-blue-50 to-indigo-50 z-10">
                  <Video className="h-12 w-12 text-primary mb-4 animate-pulse" />
                  <h2 className="text-xl font-semibold mb-2">Preparing Your Meeting</h2>
                  <p className="text-muted-foreground">
                    {session.meetingType === 'jitsi' 
                      ? 'Setting up Jitsi Meeting...' 
                      : session.meetingType === 'teams'
                      ? 'Connecting to Microsoft Teams...'
                      : 'Connecting to your meeting...'}
                  </p>
                </div>
              )}

              {/* Meeting Component */}
              {showSplash ? (
                null  // Splash screen is shown separately
              ) : session.meetingType === 'jitsi' ? (
                <JitsiMeeting 
                  sessionId={parseInt(sessionId || "0")}
                  roomName={`coaching-session-${sessionId}-${session.coachId}-${session.userId}`}
                  displayName={user?.displayName || user?.email || 'User'}
                  onClose={() => {
                    console.log("Meeting closed, redirecting to coaching sessions");
                    window.location.href = "/coaching/sessions";
                  }}
                  isHost={user?.id === session.userId}
                  height="100%"
                  width="100%"
                />
              ) : (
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
              )}
            </div>
          </ResizablePanel>

          <ResizableHandle withHandle className="bg-gray-200 hover:bg-gray-300" />

          {/* Notes panel */}
          <ResizablePanel defaultSize={30} minSize={25}>
            <div className="h-full p-2 overflow-hidden bg-gray-50 rounded-r-lg">
              <div className="flex justify-between items-center mb-2 pb-1 border-b border-blue-100">
                <div className="flex items-center">
                  <FileText className="h-3 w-3 mr-1 text-primary" />
                  <h3 className="text-sm font-semibold text-primary">Session Notes</h3>
                </div>
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="text-xs px-1.5 py-0 h-5 hover:bg-blue-50 border-blue-100"
                  onClick={() => {
                    const notesPanel = document.querySelector('.whitespace-pre-wrap');
                    if (notesPanel) {
                      const noteTexts = Array.from(document.querySelectorAll('.whitespace-pre-wrap'))
                        .map(note => note.textContent)
                        .filter(Boolean)
                        .join('\n\n');
                      
                      if (noteTexts) {
                        navigator.clipboard.writeText(noteTexts)
                          .then(() => {
                            toast({ 
                              title: "Notes copied to clipboard",
                              description: "All notes have been copied"
                            });
                          })
                          .catch(() => {
                            toast({ 
                              title: "Failed to copy notes", 
                              variant: "destructive" 
                            });
                          });
                      } else {
                        toast({ 
                          title: "No notes to copy", 
                          variant: "destructive" 
                        });
                      }
                    }
                  }}
                >
                  <Copy className="h-2.5 w-2.5 mr-0.5" />
                  Copy
                </Button>
              </div>
              <SessionNotesPanel sessionId={parseInt(sessionId || "0")} userId={user?.id || 0} />
            </div>
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>
    </DashboardLayout>
  );
}