import React, { useState, useEffect } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Clock, FileText, CheckCircle, AlertCircle, RefreshCw, ClipboardList } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { format } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import ReactMarkdown from 'react-markdown';

// Types
interface ActionItem {
  task: string;
  assignee: string | null;
  deadline: string | null;
}

interface TranscriptData {
  id: number;
  formattedTranscript: string;
  summary: string;
  actionItems: ActionItem[];
  keyPoints?: string[];
  recordedAt: string;
  processedAt: string;
}

interface TranscriptViewerProps {
  sessionId: number;
}

export function TranscriptViewer({ sessionId }: TranscriptViewerProps) {
  const [activeTab, setActiveTab] = useState('summary');
  const queryClient = useQueryClient();

  // Check if transcript is available
  const transcriptCheck = useQuery({
    queryKey: ['/api/transcripts/check', sessionId],
    queryFn: async () => {
      const response = await apiRequest(`/api/transcripts/check/${sessionId}`);
      return response;
    },
    refetchInterval: (data: any) => (data?.hasTranscript ? false : 30000),
    refetchIntervalInBackground: true,
  });

  // Fetch transcript data
  const transcriptQuery = useQuery({
    queryKey: ['/api/transcripts', sessionId],
    queryFn: async () => {
      const response = await apiRequest(`/api/transcripts/${sessionId}`);
      return response.data as TranscriptData;
    },
    enabled: !!transcriptCheck.data?.hasTranscript,
  });

  // Mutation to fetch and process transcript
  const fetchTranscriptMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest(`/api/transcripts/fetch/${sessionId}`, {
        method: 'POST',
      });
    },
    onSuccess: () => {
      // Invalidate queries to refresh data
      queryClient.invalidateQueries({ queryKey: ['/api/transcripts/check', sessionId] });
      queryClient.invalidateQueries({ queryKey: ['/api/transcripts', sessionId] });
    },
  });

  // If the check says transcript is available, but we don't have it yet, fetch it
  useEffect(() => {
    if (
      transcriptCheck.data?.hasTranscript &&
      !transcriptQuery.data &&
      !transcriptQuery.isLoading &&
      !fetchTranscriptMutation.isPending
    ) {
      fetchTranscriptMutation.mutate();
    }
  }, [transcriptCheck.data, transcriptQuery.data, transcriptQuery.isLoading, fetchTranscriptMutation.isPending]);

  // Check if transcript feature is enabled or if we couldn't connect to MS Graph API
  const isTranscriptFeatureDisabled = transcriptCheck.isError || 
    (transcriptCheck.data && transcriptCheck.data.message === 'Transcript feature is disabled for this session');
    
  // Check for authentication errors specifically
  const hasAuthError = transcriptCheck.error && 
    (transcriptCheck.error.message?.includes('Authentication') || 
     transcriptCheck.error.message?.includes('Azure AD') ||
     transcriptCheck.error.message?.includes('credential'));
     
  // Check for permission-related errors
  const hasPermissionError = transcriptCheck.error && 
    (transcriptCheck.error.message?.includes('permission') || 
     transcriptCheck.error.message?.includes('Forbidden') ||
     transcriptCheck.error.message?.includes('OnlineMeetingTranscript'));

  // Loading states
  if (transcriptCheck.isLoading) {
    return (
      <Card className="w-full">
        <CardHeader>
          <CardTitle>
            <Skeleton className="h-8 w-3/4" />
          </CardTitle>
          <CardDescription>
            <Skeleton className="h-4 w-1/2" />
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Skeleton className="h-40 w-full" />
        </CardContent>
      </Card>
    );
  }

  // Feature disabled or error states
  if (isTranscriptFeatureDisabled) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Transcript Unavailable</AlertTitle>
        <AlertDescription>
          {hasAuthError 
            ? 'Unable to connect to Microsoft Teams due to authentication issues. Please ensure valid Azure AD credentials are provided.'
            : hasPermissionError
              ? 'Your Microsoft Teams application is missing required permissions. The app needs "OnlineMeetingTranscript.Read.All" or "OnlineMeetingTranscript.Read.Chat" permissions to access meeting transcripts.'
              : transcriptCheck.error instanceof Error
                ? transcriptCheck.error.message
                : 'Automatic transcript capture is not enabled for this meeting or there was an error connecting to Microsoft Teams.'}
        </AlertDescription>
      </Alert>
    );
  }

  // No transcripts available yet
  if (!transcriptCheck.data?.hasTranscript) {
    return (
      <Card className="w-full">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-muted-foreground" />
            Waiting for Meeting Transcript
          </CardTitle>
          <CardDescription>
            Transcript will be available after the meeting has concluded and Microsoft Teams has processed it.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <FileText className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground">
              Checking every 30 seconds for transcript availability...
            </p>
            <Button 
              variant="outline" 
              className="mt-4"
              onClick={() => transcriptCheck.refetch()}
              disabled={transcriptCheck.isFetching}
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${transcriptCheck.isFetching ? 'animate-spin' : ''}`} />
              Check Now
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Transcript is available but still loading
  if (transcriptQuery.isLoading || fetchTranscriptMutation.isPending) {
    return (
      <Card className="w-full">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Loading Meeting Transcript
          </CardTitle>
          <CardDescription>
            {fetchTranscriptMutation.isPending ? 'Processing transcript with AI...' : 'Loading transcript data...'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center py-8">
            <RefreshCw className="h-16 w-16 animate-spin mb-4" />
            <p className="text-muted-foreground">
              {fetchTranscriptMutation.isPending 
                ? 'Analyzing meeting transcript content and generating summary. This might take a moment...'
                : 'Loading transcript data...'}
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Error fetching transcript
  if (transcriptQuery.isError) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Error Loading Transcript</AlertTitle>
        <AlertDescription>
          {transcriptQuery.error instanceof Error
            ? transcriptQuery.error.message
            : 'There was an error loading the meeting transcript. Please try again later.'}
        </AlertDescription>
      </Alert>
    );
  }

  // Render transcript data
  const transcript = transcriptQuery.data;
  
  if (!transcript) {
    return (
      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>No Transcript Available</AlertTitle>
        <AlertDescription>
          The transcript was previously available but could not be loaded. Try refreshing the page.
        </AlertDescription>
      </Alert>
    );
  }

  // Format timestamps
  const recordedAt = new Date(transcript.recordedAt);
  const formattedDate = format(recordedAt, 'PPP');
  const formattedTime = format(recordedAt, 'p');

  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex justify-between items-start">
          <div>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Meeting Transcript
            </CardTitle>
            <CardDescription>
              Recorded on {formattedDate} at {formattedTime}
            </CardDescription>
          </div>
          <Badge variant="outline" className="flex items-center gap-1">
            <CheckCircle className="h-3 w-3 text-green-500" />
            AI Processed
          </Badge>
        </div>
      </CardHeader>
      
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="summary">Summary</TabsTrigger>
          <TabsTrigger value="action-items">Action Items</TabsTrigger>
          <TabsTrigger value="full-transcript">Full Transcript</TabsTrigger>
        </TabsList>
        
        <TabsContent value="summary" className="min-h-[300px]">
          <CardContent className="prose prose-sm max-w-none">
            <ReactMarkdown>{transcript.summary}</ReactMarkdown>
          </CardContent>
        </TabsContent>
        
        <TabsContent value="action-items" className="min-h-[300px]">
          <CardContent>
            {transcript.actionItems && transcript.actionItems.length > 0 ? (
              <div className="space-y-4">
                {transcript.actionItems.map((item, index) => (
                  <div 
                    key={index} 
                    className="border rounded-md p-3 bg-muted/30"
                  >
                    <div className="flex gap-2 items-start">
                      <ClipboardList className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
                      <div className="flex-1">
                        <p className="font-medium">{item.task}</p>
                        {item.assignee && (
                          <p className="text-sm text-muted-foreground mt-1">
                            <span className="font-medium">Assignee:</span> {item.assignee}
                          </p>
                        )}
                        {item.deadline && (
                          <p className="text-sm text-muted-foreground">
                            <span className="font-medium">Deadline:</span> {item.deadline}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-6 text-muted-foreground">
                <ClipboardList className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p>No specific action items were identified in this meeting.</p>
              </div>
            )}
          </CardContent>
        </TabsContent>
        
        <TabsContent value="full-transcript" className="min-h-[300px]">
          <CardContent>
            <div className="bg-muted/30 p-4 rounded-md max-h-[400px] overflow-y-auto whitespace-pre-line font-mono text-sm">
              {transcript.formattedTranscript}
            </div>
          </CardContent>
        </TabsContent>
      </Tabs>
      
      <CardFooter className="flex justify-between pt-2">
        <Button 
          variant="outline" 
          size="sm" 
          onClick={() => {
            transcriptQuery.refetch();
            transcriptCheck.refetch();
          }}
          disabled={transcriptQuery.isFetching}
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${transcriptQuery.isFetching ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
        
        <p className="text-xs text-muted-foreground">
          AI analysis completed {transcript.processedAt ? format(new Date(transcript.processedAt), 'PP') : 'recently'}
        </p>
      </CardFooter>
    </Card>
  );
}