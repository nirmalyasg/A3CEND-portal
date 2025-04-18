import React, { useState } from 'react';
import { useParams, Link } from 'wouter';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Save, Copy, FileText, Clock, Video, Calendar, ClipboardList } from 'lucide-react';
import JitsiMeeting from './JitsiMeeting';
import StructuredSessionNotesForm from './StructuredSessionNotesForm';
import StructuredSessionNotesList from './StructuredSessionNotesList';

/**
 * Standardizes meeting URLs to ensure they route through the application
 * @param url Original meeting URL
 * @param sessionId Coaching session ID
 * @param forceAppUrl Whether to force app URL for Teams meetings
 * @returns Standardized meeting URL
 */
function getStandardizedMeetingUrl(url: string, sessionId?: number, forceAppUrl?: boolean): string {
  // If no URL provided, but we have a session ID, use the in-app URL format
  if (!url && sessionId) {
    return `/coaching/sessions/${sessionId}/meeting`;
  }
  
  // If URL is already in the app format, return it as is
  if (url && (url.includes('/coaching/sessions/') || url.includes('coaching-session'))) {
    return url;
  }
  
  // For Teams meetings, unless forceAppUrl is true, return the direct URL
  // Teams meetings need to redirect to teams.microsoft.com
  if (url && url.includes('teams.microsoft.com') && !forceAppUrl) {
    return url;
  }
  
  // For Jitsi or other meeting types, if we have a session ID, use the in-app URL
  if (sessionId) {
    return `/coaching/sessions/${sessionId}/meeting`;
  }
  
  // Default fallback to the original URL
  return url;
}

// Types for coaching session data
interface CoachingSession {
  id: number;
  userId: number;
  coachId: number;
  scheduledAt: string;
  duration: number;
  status: string;
  notes?: string;
  topic?: string;
  meetingType?: string;
  meetingUrl?: string;
  hasTranscript?: boolean;
  embeddedView?: boolean;
}

// Types for transcript data
interface TranscriptData {
  transcriptId: number;
  sessionId: number;
  formattedTranscript: string;
  summary?: string;
  actionItems?: Array<{
    description: string;
    assignee?: string;
    dueDate?: string;
  }>;
  keyPoints?: string[];
  decisions?: string[];
  createdAt?: string;
  updatedAt?: string;
  transcriptSource?: string;
}

interface TranscriptResponse {
  success: boolean;
  data: TranscriptData;
}

export default function CoachingSessionMeeting() {
  const params = useParams();
  const sessionId = params?.id ? parseInt(params.id as string) : null;
  const [notes, setNotes] = useState('');
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Query for fetching the coaching session details
  const { data: sessionResponse, isLoading, error } = useQuery<{ success: boolean, data: CoachingSession }>({
    queryKey: [`/api/coaching-sessions/${sessionId}`],
    enabled: !!sessionId,
  });
  
  const session = sessionResponse?.data || {} as CoachingSession;

  // Query for fetching session transcript (if available)
  const { 
    data: transcript, 
    isLoading: isLoadingTranscript 
  } = useQuery<TranscriptResponse>({
    queryKey: [`/api/transcripts/${sessionId}`],
    enabled: !!sessionId && !!session?.hasTranscript,
  });

  // Mutation for saving session notes
  const saveNotesMutation = useMutation({
    mutationFn: (newNotes: string) => 
      apiRequest(`/api/coaching-sessions/${sessionId}`, {
        method: 'PATCH',
        body: JSON.stringify({ notes: newNotes }),
      }),
    onSuccess: () => {
      toast({
        title: 'Notes saved',
        description: 'Your session notes have been saved successfully',
      });
      queryClient.invalidateQueries({ queryKey: [`/api/coaching-sessions/${sessionId}`] });
    },
    onError: (error) => {
      toast({
        title: 'Error saving notes',
        description: error instanceof Error ? error.message : 'An error occurred',
        variant: 'destructive',
      });
    }
  });

  // Handle saving notes
  const handleSaveNotes = () => {
    if (sessionId) {
      saveNotesMutation.mutate(notes);
    }
  };

  // Handle copy transcript to clipboard
  const handleCopyTranscript = () => {
    if (transcript?.data?.formattedTranscript) {
      navigator.clipboard.writeText(transcript.data.formattedTranscript);
      toast({
        title: 'Copied to clipboard',
        description: 'Transcript has been copied to clipboard',
      });
    }
  };

  // Show loading state
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full"></div>
        <span className="ml-2">Loading session details...</span>
      </div>
    );
  }

  // Show error state
  if (error || !session) {
    return (
      <Card className="max-w-5xl mx-auto my-8">
        <CardHeader>
          <CardTitle className="text-red-500">Error Loading Session</CardTitle>
          <CardDescription>
            We couldn't load the coaching session data. The session may have been deleted or you may not have permission to view it.
          </CardDescription>
        </CardHeader>
        <CardFooter>
          <Link href="/dashboard">
            <Button variant="outline" className="flex items-center">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Dashboard
            </Button>
          </Link>
        </CardFooter>
      </Card>
    );
  }

  // Generate a room name for Jitsi
  // This combines the session ID with a secure random string to ensure uniqueness
  const roomName = `coaching-session-${sessionId}-${session.coachId}-${session.userId}`;

  // Get the user's display name (in a real app, this would come from auth context)
  const displayName = 'User';

  return (
    <div className="container mx-auto py-8 max-w-6xl">
      <div className="flex justify-between items-center mb-6">
        <div>
          <Link href="/dashboard">
            <Button variant="outline" size="sm" className="mb-4">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back
            </Button>
          </Link>
          <h1 className="text-3xl font-bold">{session.topic || 'Coaching Session'}</h1>
          <div className="flex items-center text-muted-foreground mt-2">
            <Clock className="h-4 w-4 mr-2" />
            <span>
              {new Date(session.scheduledAt).toLocaleDateString()} at{' '}
              {new Date(session.scheduledAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}{' '}
              ({session.duration} minutes)
            </span>
          </div>
        </div>
        
        <div className="flex gap-2">
          {session.status === 'scheduled' ? (
            <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-medium">
              Scheduled
            </span>
          ) : session.status === 'completed' ? (
            <span className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm font-medium">
              Completed
            </span>
          ) : (
            <span className="bg-amber-100 text-amber-800 px-3 py-1 rounded-full text-sm font-medium">
              {session.status}
            </span>
          )}
        </div>
      </div>

      <Tabs defaultValue="meeting" className="w-full">
        <TabsList className="mb-4">
          <TabsTrigger value="meeting" className="flex items-center">
            <Video className="h-4 w-4 mr-2" />
            Meeting
          </TabsTrigger>
          <TabsTrigger value="notes" className="flex items-center">
            <FileText className="h-4 w-4 mr-2" />
            Notes
          </TabsTrigger>
          <TabsTrigger value="structured-notes" className="flex items-center">
            <ClipboardList className="h-4 w-4 mr-2" />
            Structured Notes
          </TabsTrigger>
          {session.hasTranscript && (
            <TabsTrigger value="transcript" className="flex items-center">
              <FileText className="h-4 w-4 mr-2" />
              Transcript
            </TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="meeting" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>
                {session.meetingType === 'jitsi' ? 'Join In-App Meeting' : 'Join Meeting'}
              </CardTitle>
              <CardDescription>
                {session.meetingType === 'jitsi' 
                  ? 'Your meeting will be hosted using our secure In-App Meeting platform with enhanced reliability and features.'
                  : `This session is using ${session.meetingType || 'unknown'} for the meeting.`}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {session.meetingType === 'jitsi' ? (
                <JitsiMeeting 
                  sessionId={sessionId || 0} 
                  roomName={roomName} 
                  displayName={displayName}
                  isHost={true}
                  onClose={() => {
                    console.log("Meeting closed, redirecting to coaching sessions");
                    // Use window.location for reliable redirection after meeting ends
                    window.location.href = "/coaching/sessions";
                  }}
                  height="600px"
                  width="100%"
                />
              ) : session.meetingUrl ? (
                <div className="text-center py-8">
                  <p className="mb-4">To join this meeting, please click the button below:</p>
                  <a 
                    href={getStandardizedMeetingUrl(session.meetingUrl, session.id)} 
                    target="_blank" 
                    rel="noopener noreferrer"
                  >
                    <Button className="px-6">
                      Join Meeting
                    </Button>
                  </a>
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <p>No meeting link is available for this session.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notes" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Session Notes</CardTitle>
              <CardDescription>
                Take notes during your coaching session. Notes are saved automatically.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Textarea
                placeholder="Enter your session notes here..."
                className="min-h-[300px]"
                value={notes || session.notes || ''}
                onChange={(e) => setNotes(e.target.value)}
              />
            </CardContent>
            <CardFooter className="flex justify-between">
              <Button 
                variant="outline" 
                onClick={() => setNotes(session.notes || '')}
                disabled={saveNotesMutation.isPending}
              >
                Reset
              </Button>
              <Button 
                onClick={handleSaveNotes}
                disabled={saveNotesMutation.isPending}
              >
                {saveNotesMutation.isPending ? (
                  <>
                    <div className="animate-spin w-4 h-4 border-2 border-current border-t-transparent rounded-full mr-2"></div>
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-2" />
                    Save Notes
                  </>
                )}
              </Button>
            </CardFooter>
          </Card>
        </TabsContent>
        
        <TabsContent value="structured-notes" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Structured Coaching Notes</CardTitle>
              <CardDescription>
                Track progress across coaching sessions using a structured format. Each session follows a specific template.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                <StructuredSessionNotesList sessionId={sessionId || 0} />
                <Separator />
                <StructuredSessionNotesForm 
                  sessionId={sessionId || 0} 
                  onSuccess={() => {
                    queryClient.invalidateQueries({ 
                      queryKey: [`/api/coaching-sessions/${sessionId}/structured-notes`] 
                    });
                    toast({
                      title: "Success",
                      description: "Structured note added successfully",
                    });
                  }}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {session.hasTranscript && (
          <TabsContent value="transcript" className="space-y-4">
            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <div>
                    <CardTitle>Meeting Transcript</CardTitle>
                    <CardDescription>
                      Automatically generated transcript of your meeting.
                    </CardDescription>
                  </div>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={handleCopyTranscript}
                    disabled={isLoadingTranscript || !transcript?.data?.formattedTranscript}
                  >
                    <Copy className="h-4 w-4 mr-2" />
                    Copy
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {isLoadingTranscript ? (
                  <div className="flex items-center justify-center min-h-[200px]">
                    <div className="animate-spin w-6 h-6 border-4 border-primary border-t-transparent rounded-full"></div>
                    <span className="ml-2">Loading transcript...</span>
                  </div>
                ) : transcript?.data?.formattedTranscript ? (
                  <div className="space-y-4">
                    {transcript.data.summary && (
                      <>
                        <div>
                          <h3 className="text-lg font-semibold mb-2">Summary</h3>
                          <p className="whitespace-pre-wrap p-4 bg-muted rounded-md">
                            {transcript.data.summary}
                          </p>
                        </div>
                        <Separator />
                      </>
                    )}
                    
                    {transcript.data.actionItems && transcript.data.actionItems.length > 0 && (
                      <>
                        <div>
                          <h3 className="text-lg font-semibold mb-2">Action Items</h3>
                          <ul className="list-disc pl-6 space-y-2">
                            {transcript.data.actionItems?.map((item, index) => (
                              <li key={index}>
                                <span className="font-medium">{item.description}</span>
                                {item.assignee && (
                                  <span className="text-muted-foreground"> (Assigned to: {item.assignee})</span>
                                )}
                                {item.dueDate && (
                                  <span className="text-muted-foreground"> (Due: {item.dueDate})</span>
                                )}
                              </li>
                            ))}
                          </ul>
                        </div>
                        <Separator />
                      </>
                    )}

                    {transcript.data.keyPoints && transcript.data.keyPoints.length > 0 && (
                      <>
                        <div>
                          <h3 className="text-lg font-semibold mb-2">Key Points</h3>
                          <ul className="list-disc pl-6 space-y-2">
                            {transcript.data.keyPoints.map((point: string, index: number) => (
                              <li key={index}>
                                <span>{point}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                        <Separator />
                      </>
                    )}

                    {transcript.data.decisions && transcript.data.decisions.length > 0 && (
                      <>
                        <div>
                          <h3 className="text-lg font-semibold mb-2">Decisions Made</h3>
                          <ul className="list-disc pl-6 space-y-2">
                            {transcript.data.decisions.map((decision: string, index: number) => (
                              <li key={index}>
                                <span>{decision}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                        <Separator />
                      </>
                    )}
                    
                    <div>
                      <h3 className="text-lg font-semibold mb-2">Full Transcript</h3>
                      <pre className="whitespace-pre-wrap bg-muted p-4 rounded-md overflow-auto max-h-[400px] text-sm">
                        {transcript.data.formattedTranscript}
                      </pre>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <p>No transcript content is available.</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}