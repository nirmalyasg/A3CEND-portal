import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, Video, RefreshCcw, AlertCircle, Clock, Calendar, Users, Timer, CheckCircle2 } from "lucide-react";
import { format, differenceInSeconds } from 'date-fns';
import { 
  Tooltip, 
  TooltipContent, 
  TooltipProvider, 
  TooltipTrigger 
} from "@/components/ui/tooltip";
import { 
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";

interface EmbeddedTeamsMeetingProps {
  meetingUrl: string;
  sessionId: number;
  userId: number;
  teamsMeetingUrl?: string; // Direct Teams meeting URL
  sessionDetails?: {
    title?: string;
    scheduledAt?: string | Date;
    duration?: number;
    coach?: { name: string };
  };
  onNotesChange?: (notes: string) => void;
}

const EmbeddedTeamsMeeting: React.FC<EmbeddedTeamsMeetingProps> = ({ 
  meetingUrl, 
  sessionId, 
  userId,
  teamsMeetingUrl,
  sessionDetails,
  onNotesChange 
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notes, setNotes] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [meetingError, setMeetingError] = useState<string | null>(null);
  const [notesExpanded, setNotesExpanded] = useState(false);
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [isMeetingActive, setIsMeetingActive] = useState(false);
  const [meetingStartTime, setMeetingStartTime] = useState<Date | null>(null);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [autoFocusNotes, setAutoFocusNotes] = useState(false);

  // Format date and time
  const formattedDate = sessionDetails?.scheduledAt 
    ? format(new Date(sessionDetails.scheduledAt), 'PPP')
    : 'Date not specified';
    
  const formattedTime = sessionDetails?.scheduledAt 
    ? format(new Date(sessionDetails.scheduledAt), 'p')
    : 'Time not specified';

  // Initialize component and check meeting URL
  useEffect(() => {
    const effectiveUrl = teamsMeetingUrl || meetingUrl;
    
    if (!effectiveUrl) {
      setIsLoading(false);
      setMeetingError("No meeting URL provided");
      return;
    }
    
    // Simple validation to ensure the URL is likely a Teams meeting link
    if (effectiveUrl.includes('teams.microsoft.com')) {
      // Valid Teams URL detected
      console.log("Valid Teams URL detected:", effectiveUrl);
      setMeetingError(null);
    } else if (effectiveUrl.includes('/coaching/sessions/') && effectiveUrl.includes('/meeting')) {
      // This is an in-app URL that will redirect to Teams
      console.log("In-app meeting redirect URL detected:", effectiveUrl);
      setMeetingError(null);
    } else {
      setMeetingError("The provided URL doesn't appear to be a valid Microsoft Teams meeting link");
    }
    
    // Finish loading
    setIsLoading(false);
    
    // Cleanup function
    return () => {
      // Add cleanup if needed
    };
  }, [meetingUrl, teamsMeetingUrl]);

  // Timer effect to track elapsed time
  useEffect(() => {
    if (isMeetingActive && meetingStartTime) {
      // Set up interval to update elapsed time
      timerRef.current = setInterval(() => {
        const now = new Date();
        const elapsed = differenceInSeconds(now, meetingStartTime);
        setElapsedTime(elapsed);
      }, 1000);
      
      // Auto-focus notes area after 10 seconds of meeting
      if (!autoFocusNotes) {
        setTimeout(() => {
          setNotesExpanded(true);
          setAutoFocusNotes(true);
        }, 10000);
      }
    }
    
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [isMeetingActive, meetingStartTime, autoFocusNotes]);
  
  // Format elapsed time for display
  const formatElapsedTime = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };
  
  // Handle initiation of a meeting
  const initiateTeamsMeeting = () => {
    // Clear any existing notes when starting a new meeting
    setNotes("");
    setConfirmDialogOpen(true);
  };
  
  // Reference to external meeting window
  const meetingWindowRef = useRef<Window | null>(null);
  const [isWindowOpen, setIsWindowOpen] = useState(false);
  
  // Check if meeting window is still open
  const checkMeetingWindow = useCallback(() => {
    if (meetingWindowRef.current && !meetingWindowRef.current.closed) {
      setIsWindowOpen(true);
      return true;
    } else {
      setIsWindowOpen(false);
      return false;
    }
  }, []);
  
  // Set up interval to check meeting window status
  useEffect(() => {
    if (isMeetingActive) {
      const windowCheckInterval = setInterval(() => {
        const isOpen = checkMeetingWindow();
        if (!isOpen && isMeetingActive) {
          // Meeting window was closed
          console.log("Meeting window was closed by user");
          // Keep meeting active status if within the last 5 minutes, 
          // in case user temporarily closed and wants to rejoin
          const now = new Date();
          const meetingStartPlusBuffer = new Date(meetingStartTime || now);
          meetingStartPlusBuffer.setMinutes(meetingStartPlusBuffer.getMinutes() + 5);
          
          if (now > meetingStartPlusBuffer) {
            setIsMeetingActive(false);
          }
        }
      }, 2000);
      
      return () => clearInterval(windowCheckInterval);
    }
  }, [isMeetingActive, checkMeetingWindow, meetingStartTime]);
  
  // Start the Teams meeting after confirmation
  const startTeamsMeeting = () => {
    // Use the direct Teams meeting URL if available, otherwise fall back to in-app URL
    const effectiveUrl = teamsMeetingUrl || meetingUrl;
    
    if (effectiveUrl) {
      // Mark meeting as active and record start time
      setMeetingStartTime(new Date());
      setIsMeetingActive(true);
      setConfirmDialogOpen(false);
      
      // Log which URL we're using to help with debugging
      console.log("Using meeting URL:", effectiveUrl);
      console.log("URL type:", teamsMeetingUrl ? "Direct Teams URL" : "In-app redirect URL");
      
      // Open Teams meeting in a new window with optimal settings
      try {
        // Close any existing meeting window
        if (meetingWindowRef.current && !meetingWindowRef.current.closed) {
          meetingWindowRef.current.close();
        }
        
        // Set window features for a good experience - maximized but not full screen
        const windowFeatures = 
          'toolbar=yes,location=yes,status=yes,menubar=yes,scrollbars=yes,resizable=yes,' +
          'width=' + (window.screen.width * 0.8) + ',' +
          'height=' + (window.screen.height * 0.8) + ',' +
          'left=' + (window.screen.width * 0.1) + ',' +
          'top=' + (window.screen.height * 0.1);
        
        // Open the new window
        meetingWindowRef.current = window.open(effectiveUrl, 'MicrosoftTeamsMeeting', windowFeatures);
        
        // Focus the new window
        if (meetingWindowRef.current) {
          meetingWindowRef.current.focus();
          setIsWindowOpen(true);
          
          // Auto-expand notes panel to encourage note-taking
          setTimeout(() => {
            setNotesExpanded(true);
          }, 1500);
        } else {
          console.error("Failed to open Teams meeting window - likely blocked by popup blocker");
          setMeetingError("Failed to open meeting window. Please ensure popup blockers are disabled for this site.");
        }
      } catch (e) {
        console.error("Error opening Teams meeting window:", e);
        setMeetingError("Failed to open meeting: " + (e instanceof Error ? e.message : String(e)));
      }
    }
  };

  // Fetch existing notes when component mounts
  useEffect(() => {
    if (!sessionId) return;
    
    const fetchNotes = async () => {
      try {
        const response = await fetch(`/api/coaching-sessions/${sessionId}/notes`);
        if (!response.ok) throw new Error("Failed to fetch notes");
        
        const data = await response.json();
        if (data.success && data.data && data.data.length > 0) {
          // Find the first non-private note or use the first note if all are private
          const userNotes = data.data.filter((note: any) => 
            !note.isPrivate || note.authorId === userId
          );
          
          if (userNotes.length > 0) {
            setNotes(userNotes[0].content || "");
          }
        }
      } catch (error) {
        console.error("Error fetching notes:", error);
      }
    };
    
    fetchNotes();
  }, [sessionId, userId]);

  // Handle notes change
  const handleNotesChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newNotes = e.target.value;
    setNotes(newNotes);
    if (onNotesChange) {
      onNotesChange(newNotes);
    }
  };

  // Save notes to the server
  const saveNotes = async () => {
    if (!sessionId || !notes.trim()) return;
    
    setIsSaving(true);
    try {
      const response = await fetch(`/api/coaching-sessions/${sessionId}/notes`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ 
          content: notes,
          isPrivate: false 
        }),
      });
      
      if (!response.ok) throw new Error("Failed to save notes");
      
      const data = await response.json();
      if (!data.success) throw new Error(data.error || "Failed to save notes");
      
      console.log("Notes saved successfully");
    } catch (error) {
      console.error("Error saving notes:", error);
    } finally {
      setIsSaving(false);
    }
  };

  // Toggle the expanded state of the notes panel
  const toggleNotesExpanded = () => {
    setNotesExpanded(!notesExpanded);
  };
  
  // Function to refresh the meeting by reopening the window
  const refreshMeeting = () => {
    const effectiveUrl = teamsMeetingUrl || meetingUrl;
    if (effectiveUrl) {
      // If the window was closed, reopen it
      if (!isWindowOpen) {
        // Clear notes when reopening a closed meeting window
        setNotes("");
        startTeamsMeeting();
      } else if (meetingWindowRef.current) {
        // If window exists, focus it
        meetingWindowRef.current.focus();
      }
    }
  };
  
  // Function to join or rejoin the meeting
  const joinOrRejoinMeeting = () => {
    if (!isMeetingActive) {
      // If not active, start new meeting
      initiateTeamsMeeting();
    } else {
      // If active but window closed, reopen it
      if (!isWindowOpen) {
        // For a window that was closed and reopened, clear the notes to start fresh
        setNotes("");
        startTeamsMeeting();
      } else if (meetingWindowRef.current) {
        // If window exists, focus it
        meetingWindowRef.current.focus();
      }
    }
  };

  return (
    <div className="embedded-meeting-container flex flex-col h-full rounded-md overflow-hidden border border-gray-200">
      {isLoading ? (
        <div className="flex-grow flex flex-col items-center justify-center bg-gray-50">
          <Video className="h-12 w-12 text-primary mb-4 animate-pulse" />
          <h2 className="text-xl font-semibold mb-2">Preparing Your Meeting</h2>
          <p className="text-muted-foreground">Connecting to Microsoft Teams...</p>
        </div>
      ) : (
        <>
          <div className={`meeting-window relative ${notesExpanded ? 'hidden' : 'flex-grow'} bg-gray-50`}>
            {isMeetingActive ? (
              <div className="h-full flex flex-col items-center justify-center p-6">
                <div className="w-full max-w-md">
                  <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
                    <div className="mb-4 text-center">
                      <CheckCircle2 className="h-10 w-10 text-green-600 mx-auto mb-3" />
                      <h2 className="text-xl font-semibold mb-2">Meeting Active</h2>
                      <p className="text-muted-foreground mb-4">
                        Your Microsoft Teams meeting is running in a separate window.
                      </p>
                      
                      <Badge variant="outline" className="mx-auto bg-green-100 text-green-800 text-lg py-1 px-3">
                        <Timer className="h-4 w-4 mr-2" />
                        {formatElapsedTime(elapsedTime)}
                      </Badge>
                    </div>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-6">
                      {!isWindowOpen ? (
                        <Button
                          onClick={refreshMeeting}
                          className="w-full sm:col-span-2"
                          variant="default"
                        >
                          <Video className="h-4 w-4 mr-2" />
                          Reopen Meeting Window
                        </Button>
                      ) : (
                        <Button
                          onClick={() => meetingWindowRef.current?.focus()}
                          className="w-full"
                          variant="outline"
                        >
                          <Video className="h-4 w-4 mr-2" />
                          Focus Meeting
                        </Button>
                      )}
                      
                      <Button
                        onClick={toggleNotesExpanded}
                        className="w-full"
                        variant="secondary"
                      >
                        <RefreshCcw className="h-4 w-4 mr-2" />
                        {notesExpanded ? "Hide Notes" : "Take Session Notes"}
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center p-6">
                <div className="w-full max-w-md bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                  {/* Meeting Info Header */}
                  <div className="bg-primary/10 p-4 border-b border-primary/20">
                    <h2 className="text-lg font-semibold text-primary">
                      {sessionDetails?.title || 'Coaching Session'}
                    </h2>
                    
                    {/* Meeting Details */}
                    <div className="mt-3 space-y-2 text-sm">
                      <div className="flex items-center text-muted-foreground">
                        <Calendar className="h-4 w-4 mr-2" />
                        <span>{formattedDate}</span>
                      </div>
                      <div className="flex items-center text-muted-foreground">
                        <Clock className="h-4 w-4 mr-2" />
                        <span>{formattedTime} • {sessionDetails?.duration || '--'} minutes</span>
                      </div>
                      {sessionDetails?.coach && (
                        <div className="flex items-center text-muted-foreground">
                          <Users className="h-4 w-4 mr-2" />
                          <span>Coach: {sessionDetails.coach.name}</span>
                        </div>
                      )}
                    </div>
                  </div>
                  
                  {/* Meeting Actions */}
                  <div className="p-6 flex flex-col items-center">
                    <div className="mb-6 text-center">
                      <h3 className="text-lg font-medium mb-2">Microsoft Teams Meeting</h3>
                      <p className="text-muted-foreground mb-4">
                        This coaching session will be conducted via Microsoft Teams. 
                        Choose how you'd like to join the meeting:
                      </p>
                      
                      {meetingError && (
                        <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-md flex items-center">
                          <AlertCircle className="h-5 w-5 mr-2 flex-shrink-0" />
                          <p className="text-sm">{meetingError}</p>
                        </div>
                      )}
                    </div>
                    
                    <div className="flex flex-col sm:flex-row gap-3 w-full">
                      {isMeetingActive ? (
                        <div className="w-full p-4 bg-green-50 border border-green-100 rounded-md">
                          <div className="flex items-center justify-center gap-2 mb-2">
                            <CheckCircle2 className="h-5 w-5 text-green-600" />
                            <span className="font-medium text-green-700">Meeting Active</span>
                            <Badge variant="outline" className="ml-2 bg-green-100 text-green-800">
                              <Timer className="h-3 w-3 mr-1" />
                              {formatElapsedTime(elapsedTime)}
                            </Badge>
                          </div>
                          
                          <div className="mb-3 text-center">
                            <p className="text-sm text-green-700">
                              {isWindowOpen 
                                ? "Your meeting is running in a separate window."
                                : "Meeting window was closed. You can reopen it below."
                              }
                            </p>
                          </div>
                          
                          <div className="flex flex-wrap gap-2 justify-center">
                            {!isWindowOpen && (
                              <Button 
                                onClick={refreshMeeting}
                                size="sm"
                                variant="default"
                                className="bg-blue-600 hover:bg-blue-700"
                              >
                                Reopen Meeting Window
                              </Button>
                            )}
                            
                            {isWindowOpen && (
                              <Button 
                                onClick={() => meetingWindowRef.current?.focus()}
                                size="sm"
                                variant="outline"
                                className="border-blue-200 text-blue-700"
                              >
                                Focus Meeting Window
                              </Button>
                            )}
                            
                            <Button 
                              onClick={toggleNotesExpanded}
                              size="sm"
                              variant="secondary"
                              className="w-full sm:w-auto"
                            >
                              {notesExpanded ? "Show Meeting Details" : "Take Session Notes"}
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <Button 
                          onClick={initiateTeamsMeeting}
                          className="flex items-center justify-center gap-2 flex-1"
                          size="lg"
                        >
                          <Video className="h-5 w-5" />
                          Join Microsoft Teams Meeting
                        </Button>
                      )}
                    </div>
                    
                    <div className="mt-6 text-center">
                      {!isMeetingActive ? (
                        <p className="text-sm text-muted-foreground">
                          Your meeting will open in a separate window while keeping this application accessible for notes.
                        </p>
                      ) : (
                        <p className="text-sm text-muted-foreground">
                          Use this page to take notes while your meeting is active in the separate window.
                        </p>
                      )}
                    </div>
                    
                    {/* Confirmation Dialog */}
                    <AlertDialog open={confirmDialogOpen} onOpenChange={setConfirmDialogOpen}>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Join Microsoft Teams Meeting</AlertDialogTitle>
                          <AlertDialogDescription>
                            <p className="mb-4">
                              Your Microsoft Teams meeting will open in a new window while keeping this application open for note-taking.
                            </p>
                            <p className="mb-4">
                              This is the most reliable way to join Teams meetings while maintaining access to your session notes.
                            </p>
                            <p>
                              <strong>Important:</strong> Please ensure pop-ups are enabled for this site.
                            </p>
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={startTeamsMeeting}>
                            Open Meeting
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
                
                {/* Mobile-only button to expand notes */}
                <Button
                  variant="ghost"
                  onClick={toggleNotesExpanded}
                  className="mt-6 md:hidden"
                >
                  Show Session Notes
                </Button>
              </div>
            )}
          </div>
          
          <div className={`notes-panel bg-white ${notesExpanded ? 'flex-grow' : ''}`}>
            <div className="flex justify-between items-center p-4 border-t border-b border-gray-200">
              <div className="flex items-center">
                <h3 className="font-semibold">Session Notes</h3>
                {isMeetingActive && (
                  <Badge variant="outline" className="ml-2 bg-green-100 text-green-800">
                    <Timer className="h-3 w-3 mr-1" />
                    {formatElapsedTime(elapsedTime)}
                  </Badge>
                )}
                {notesExpanded && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={toggleNotesExpanded}
                    className="ml-2 md:hidden"
                  >
                    Show Meeting Options
                  </Button>
                )}
              </div>
              
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button 
                      onClick={saveNotes}
                      disabled={isSaving || !notes.trim()}
                      size="sm"
                      className="flex items-center gap-1"
                    >
                      {isSaving ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : null}
                      {isSaving ? "Saving..." : "Save Notes"}
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Save your notes for this coaching session</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
            
            <div className="p-4">
              {isMeetingActive && (
                <div className="mb-4 p-3 bg-green-50 border border-green-100 rounded-md flex items-center text-green-700">
                  <CheckCircle2 className="h-5 w-5 mr-2 flex-shrink-0" />
                  <div className="flex-1">
                    <p className="text-sm font-medium mb-1">Meeting Active: {isWindowOpen ? 'Window Open' : 'Window Closed'}</p>
                    <p className="text-xs">
                      {isWindowOpen 
                        ? "You can take notes here while participating in your meeting in the other window." 
                        : "The meeting window has been closed. You can reopen it using the button below."
                      }
                    </p>
                    {!isWindowOpen && (
                      <Button 
                        onClick={refreshMeeting}
                        size="sm"
                        variant="outline"
                        className="mt-2 text-xs bg-white border-green-200 text-green-700 hover:bg-green-50"
                      >
                        <RefreshCcw className="h-3 w-3 mr-1" />
                        Reopen Meeting Window
                      </Button>
                    )}
                  </div>
                </div>
              )}
              
              <Textarea
                value={notes}
                onChange={handleNotesChange}
                placeholder="Capture important points from your coaching session here..."
                className="w-full resize-y min-h-[200px]"
                rows={notesExpanded ? 15 : 6}
              />
              
              <div className="mt-4 flex justify-between items-center">
                <p className="text-xs text-muted-foreground">
                  These notes will be saved with your coaching session and can be accessed later.
                </p>
                
                {isMeetingActive && isWindowOpen && (
                  <Button 
                    variant="ghost"
                    size="sm"
                    onClick={() => meetingWindowRef.current?.focus()}
                    className="ml-2 text-xs"
                  >
                    <Video className="h-3 w-3 mr-1" />
                    Focus Meeting
                  </Button>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default EmbeddedTeamsMeeting;