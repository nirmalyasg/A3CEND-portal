import React, { useEffect, useRef, useState } from 'react';
import * as microsoftTeams from "@microsoft/teams-js";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, Video, ExternalLink } from "lucide-react";

interface EmbeddedTeamsMeetingProps {
  meetingUrl: string;
  sessionId: number;
  userId: number;
  onNotesChange?: (notes: string) => void;
}

const EmbeddedTeamsMeeting: React.FC<EmbeddedTeamsMeetingProps> = ({ 
  meetingUrl, 
  sessionId, 
  userId,
  onNotesChange 
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notes, setNotes] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [teamsInitialized, setTeamsInitialized] = useState(false);
  const [fallbackMode, setFallbackMode] = useState(false);

  // Initialize the Teams SDK and render the meeting
  useEffect(() => {
    if (!meetingUrl || !containerRef.current) return;
    
    const initializeTeams = async () => {
      try {
        // Try to initialize the Teams JS SDK
        await microsoftTeams.app.initialize();
        setTeamsInitialized(true);
        console.log("Microsoft Teams SDK initialized successfully");
        
        // The Teams SDK in this environment doesn't support direct embedding
        // Using fallback mode with external meeting link
        console.log("Teams SDK initialized, using fallback mode with external meeting link");
        setFallbackMode(true);
        setIsLoading(false);
      } catch (initError) {
        console.error("Failed to initialize Microsoft Teams SDK:", initError);
        setFallbackMode(true);
        setIsLoading(false);
      }
    };

    initializeTeams();
    
    // Cleanup function
    return () => {
      // Add cleanup if needed
    };
  }, [meetingUrl]);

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

  return (
    <div className="embedded-meeting-container flex flex-col h-full rounded-md overflow-hidden border border-gray-200">
      <div className="meeting-window relative flex-grow bg-gray-50">
        {isLoading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-50 z-10">
            <Video className="h-12 w-12 text-primary mb-4 animate-pulse" />
            <h2 className="text-xl font-semibold mb-2">Preparing Your Meeting</h2>
            <p className="text-muted-foreground">Connecting to Microsoft Teams...</p>
          </div>
        )}
        
        {fallbackMode ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-50">
            <div className="max-w-md text-center p-6">
              <h2 className="text-xl font-semibold mb-4">Teams Meeting Available</h2>
              <p className="mb-6 text-muted-foreground">
                We're having trouble embedding the Teams meeting directly in this page. 
                You can still join the meeting by clicking the button below.
              </p>
              <Button 
                onClick={() => window.open(meetingUrl, '_blank')}
                className="flex items-center gap-2"
              >
                <ExternalLink className="h-4 w-4" />
                Join Teams Meeting in New Tab
              </Button>
            </div>
          </div>
        ) : (
          <div ref={containerRef} className="teams-container h-full"></div>
        )}
      </div>
      
      <div className="meeting-notes-panel p-4 bg-white">
        <div className="flex justify-between items-center mb-3">
          <h3 className="font-semibold">Session Notes</h3>
          <Button 
            onClick={saveNotes}
            disabled={isSaving || !notes.trim()}
            size="sm"
            className="flex items-center gap-1"
          >
            {isSaving ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : null}
            {isSaving ? "Saving..." : "Save Notes"}
          </Button>
        </div>
        <Textarea
          value={notes}
          onChange={handleNotesChange}
          placeholder="Capture important points from your session here..."
          className="w-full resize-y"
          rows={5}
        />
      </div>
    </div>
  );
};

export default EmbeddedTeamsMeeting;