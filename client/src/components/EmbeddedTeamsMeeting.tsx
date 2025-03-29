import React, { useEffect, useRef, useState } from 'react';
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, Video, ExternalLink, AlertCircle, Clock, Calendar, Users } from "lucide-react";
import { format } from 'date-fns';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

interface EmbeddedTeamsMeetingProps {
  meetingUrl: string;
  sessionId: number;
  userId: number;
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
  sessionDetails,
  onNotesChange 
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notes, setNotes] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [meetingError, setMeetingError] = useState<string | null>(null);
  const [notesExpanded, setNotesExpanded] = useState(false);

  // Format date and time
  const formattedDate = sessionDetails?.scheduledAt 
    ? format(new Date(sessionDetails.scheduledAt), 'PPP')
    : 'Date not specified';
    
  const formattedTime = sessionDetails?.scheduledAt 
    ? format(new Date(sessionDetails.scheduledAt), 'p')
    : 'Time not specified';

  // Initialize component and check meeting URL
  useEffect(() => {
    if (!meetingUrl) {
      setIsLoading(false);
      setMeetingError("No meeting URL provided");
      return;
    }
    
    // Simple validation to ensure the URL is likely a Teams meeting link
    if (!meetingUrl.includes('teams.microsoft.com')) {
      setMeetingError("The provided URL doesn't appear to be a valid Microsoft Teams meeting link");
    }
    
    // Finish loading
    setIsLoading(false);
    
    // Cleanup function
    return () => {
      // Add cleanup if needed
    };
  }, [meetingUrl, setMeetingError, setIsLoading]);

  // Open meeting in a new tab
  const openMeetingInNewTab = () => {
    if (meetingUrl) {
      window.open(meetingUrl, '_blank');
      console.log("Teams meeting opened in new tab");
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
                    <Button 
                      onClick={openMeetingInNewTab}
                      className="flex items-center justify-center gap-2 flex-1"
                      size="lg"
                    >
                      <Video className="h-5 w-5" />
                      Join Microsoft Teams Meeting
                    </Button>
                  </div>
                  
                  <div className="mt-6 text-center">
                    <p className="text-sm text-muted-foreground">
                      After joining, you can return to this page to take notes during your session.
                    </p>
                  </div>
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
          </div>
          
          <div className={`notes-panel bg-white ${notesExpanded ? 'flex-grow' : ''}`}>
            <div className="flex justify-between items-center p-4 border-t border-b border-gray-200">
              <div className="flex items-center">
                <h3 className="font-semibold">Session Notes</h3>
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
              <Textarea
                value={notes}
                onChange={handleNotesChange}
                placeholder="Capture important points from your coaching session here..."
                className="w-full resize-y min-h-[200px]"
                rows={notesExpanded ? 15 : 6}
              />
              
              <p className="mt-2 text-xs text-muted-foreground">
                These notes will be saved with your coaching session and can be accessed later.
              </p>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default EmbeddedTeamsMeeting;