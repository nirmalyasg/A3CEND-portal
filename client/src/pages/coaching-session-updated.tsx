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
  Calendar as CalendarIcon, Clock, Maximize2, FileEdit, X,
  ExternalLink, ClipboardList, FileCheck, BookOpen, ChevronDown,
  CheckSquare
} from "lucide-react";
import { format } from "date-fns";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { Link } from "react-router-dom";
import EmbeddedTeamsMeeting from "@/components/EmbeddedTeamsMeeting";
import JitsiMeeting from "@/components/JitsiMeeting";
import { TranscriptViewer } from "@/components/meeting/TranscriptViewer";
import StructuredSessionNotesForm from "@/components/StructuredSessionNotesForm";
import StructuredSessionNotesList from "@/components/StructuredSessionNotesList";
import CourseBrowser from "@/components/CourseBrowser";

// Full content of the exported component would go here but we only need to show the replaced sections 

export default function CoachingSessionPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const { user } = useAuth();
  const { toast } = useToast();
  const [showSplash, setShowSplash] = useState(true);
  
  // State for controlling side panels
  const [showNotesPanel, setShowNotesPanel] = useState(false);
  const [showActionsPanel, setShowActionsPanel] = useState(false);
  const [showStructuredNotesPanel, setShowStructuredNotesPanel] = useState(false);
  const [showNoteOptionsMenu, setShowNoteOptionsMenu] = useState(false);
  const [activeTab, setActiveTab] = useState<'all' | 'action_items'>('all');

  // The rest of the component code would go here

  return (
    <DashboardLayout>
      <div className="h-[calc(100vh-4rem)] overflow-hidden flex flex-col bg-muted/5">
        {/* Header and other content would go here */}
        
        {/* Main content area */}
        <div className="flex-grow overflow-hidden relative">
          {/* Main video area - takes up full width by default */}
          <div className="h-full relative overflow-hidden bg-background">
            {/* Splash screen code would go here */}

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
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button 
                          variant="outline"
                          size="sm"
                          className="flex items-center gap-1"
                        >
                          <FileEdit className="h-4 w-4 mr-1" />
                          Take Notes
                          <ChevronDown className="h-3 w-3 ml-1" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-56">
                        <DropdownMenuItem onClick={() => {
                          setShowNotesPanel(true);
                        }}>
                          <FileText className="h-4 w-4 mr-2" />
                          Session Notes
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => {
                          setShowActionsPanel(true);
                        }}>
                          <ClipboardList className="h-4 w-4 mr-2" />
                          Action Items
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => {
                          setShowStructuredNotesPanel(true);
                        }}>
                          <CheckSquare className="h-4 w-4 mr-2" />
                          Structured Notes
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                    <Button 
                      variant="destructive" 
                      size="sm" 
                      onClick={() => {
                        if (window.confirm("Are you sure you want to end this meeting? This will disconnect all participants.")) {
                          // Redirect back to sessions page
                          window.location.href = "/coaching/sessions";
                        }
                      }}
                    >
                      End Meeting
                    </Button>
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
                    height="calc(100vh - 12rem)"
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
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button 
                          variant="outline"
                          size="sm"
                          className="flex items-center gap-1"
                        >
                          <FileEdit className="h-4 w-4 mr-1" />
                          Take Notes
                          <ChevronDown className="h-3 w-3 ml-1" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-56">
                        <DropdownMenuItem onClick={() => {
                          setShowNotesPanel(true);
                        }}>
                          <FileText className="h-4 w-4 mr-2" />
                          Session Notes
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => {
                          setShowActionsPanel(true);
                        }}>
                          <ClipboardList className="h-4 w-4 mr-2" />
                          Action Items
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => {
                          setShowStructuredNotesPanel(true);
                        }}>
                          <CheckSquare className="h-4 w-4 mr-2" />
                          Structured Notes
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                    <Button 
                      variant="destructive" 
                      size="sm" 
                      onClick={() => {
                        if (window.confirm("Are you sure you want to end this meeting? This will disconnect all participants.")) {
                          // Redirect back to sessions page
                          window.location.href = "/coaching/sessions";
                        }
                      }}
                    >
                      End Meeting
                    </Button>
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

          {/* Side panels would go here */}
        </div>
      </div>
    </DashboardLayout>
  );
}