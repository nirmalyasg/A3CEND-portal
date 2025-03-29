import React, { useState, useRef, ReactNode } from 'react';
import { JaaSMeeting, JitsiMeeting as JitsiComponent } from '@jitsi/react-sdk';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { apiRequest } from '@/lib/queryClient';
import { Loader2, AlertCircle, RefreshCw, Info } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface JitsiMeetingProps {
  roomName: string;
  displayName: string;
  onClose: () => void;
  sessionId: number;
  isHost?: boolean;
  height?: string;
  width?: string;
}

// Helper types for the Jitsi React SDK
// Note: The email field is marked as required in the SDK
// but we provide a default value for it when missing
interface JitsiUserInfo {
  displayName: string;
  email: string;
}

// For the spinner, we use any to avoid type issues with ReactNode vs ElementType
// The current types in @jitsi/react-sdk aren't fully aligned with React 18+
type JitsiSpinner = any;

const JitsiMeeting: React.FC<JitsiMeetingProps> = ({
  roomName,
  displayName,
  onClose,
  sessionId,
  isHost = false,
  height = '600px',
  width = '100%'
}) => {
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [transcriptText, setTranscriptText] = useState<string>('');
  const [participantNames, setParticipantNames] = useState<string[]>([]);
  const apiRef = useRef<any>(null);
  const { toast } = useToast();
  const [connectionMode, setConnectionMode] = useState<'jaas' | 'free'>('jaas');

  // Get the JaaS App ID from environment variables
  const jaasAppId = import.meta.env.VITE_JAAS_APP_ID as string || '';
  const jwt = import.meta.env.VITE_JAAS_JWT as string || undefined;

  // Common configuration for both JaaS and free Jitsi versions
  const configOverwrite = {
    prejoinPageEnabled: false,
    disableDeepLinking: true,
    startWithAudioMuted: !isHost,
    startWithVideoMuted: !isHost,
    disableThirdPartyRequests: false,
    analytics: { disabled: true },
    enableNoAudioDetection: false,
    enableNoisyMicDetection: false,
    enableIframeAPI: true
  };

  const interfaceConfigOverwrite = {
    SHOW_JITSI_WATERMARK: false,
    SHOW_WATERMARK_FOR_GUESTS: false,
    DEFAULT_REMOTE_DISPLAY_NAME: 'Participant',
    TOOLBAR_BUTTONS: [
      'microphone', 'camera', 'closedcaptions', 'desktop', 'fullscreen',
      'fodeviceselection', 'hangup', 'profile', 'chat', 'recording',
      'livestreaming', 'etherpad', 'sharedvideo', 'settings', 'raisehand',
      'videoquality', 'filmstrip', 'invite', 'feedback', 'stats', 'shortcuts',
      'tileview', 'select-background', 'download', 'help', 'mute-everyone',
      'security', 'toggle-camera'
    ]
  };

  // User info object compatible with both JitsiMeeting and JaaSMeeting
  // Making sure email is always present to satisfy type requirements
  const userInfo = { 
    displayName, 
    // Provide a default email if the displayName is not an email
    email: displayName.includes('@') ? displayName : `${displayName.toLowerCase().replace(/\s+/g, '.')}@example.com`
  } as const;
  
  // Log information about the environment variables (without revealing their values)
  console.log(`JaaS App ID available: ${Boolean(jaasAppId)}`);
  console.log(`JaaS JWT available: ${Boolean(jwt)}`);

  // Define the spinner component
  const spinner: JitsiSpinner = (
    <div className="flex flex-col items-center justify-center">
      <Loader2 className="h-10 w-10 animate-spin mb-4 text-blue-600" />
      <p className="text-lg font-medium">Loading meeting room...</p>
    </div>
  );

  const handleApiReady = (api: any) => {
    console.log('Jitsi API is ready');
    apiRef.current = api;
    setIsLoading(false);

    // Set up event listeners
    api.addListener('videoConferenceJoined', handleJoined);
    api.addListener('videoConferenceLeft', handleLeft);
    api.addListener('participantJoined', handleParticipantJoined);
    api.addListener('participantLeft', handleParticipantLeft);
    api.addListener('transcriptionEnabled', handleTranscriptionEnabled);
    api.addListener('transcriptionDisabled', handleTranscriptionDisabled);
    api.addListener('transcribing', handleTranscribing);
    api.addListener('transcribed', handleTranscribed);
    
    // Connection event handlers
    api.addListener('connectionEstablished', () => {
      console.log('Jitsi connection established');
    });
    
    api.addListener('connectionFailed', (error: any) => {
      console.error('Jitsi connection failed:', error);
      setHasError(true);
      setErrorMessage('Failed to connect to the meeting. Please check your internet connection and try again.');
    });
    
    api.addListener('videoConferenceJoinFailed', (error: any) => {
      console.error('Failed to join video conference:', error);
      setHasError(true);
      setErrorMessage('Failed to join the meeting room. Please try again.');
    });
  };

  const handleReadyToClose = () => {
    onClose();
  };

  const handleJoined = (event: any) => {
    console.log('Joined meeting', event);
    setParticipantNames(prev => [...prev, displayName]);
  };

  const handleLeft = () => {
    console.log('Left meeting');
    onClose();
  };

  const handleParticipantJoined = (event: any) => {
    console.log('Participant joined', event);
    if (event.displayName) {
      setParticipantNames(prev => [...prev, event.displayName]);
    }
  };

  const handleParticipantLeft = (event: any) => {
    console.log('Participant left', event);
    if (event.displayName) {
      setParticipantNames(prev => prev.filter(name => name !== event.displayName));
    }
  };

  const handleTranscriptionEnabled = () => {
    console.log('Transcription enabled');
    setIsRecording(true);
  };

  const handleTranscriptionDisabled = () => {
    console.log('Transcription disabled');
    setIsRecording(false);
  };

  const handleTranscribing = (event: any) => {
    console.log('Transcribing:', event);
    if (event && event.transcription) {
      setTranscriptText(prev => prev + '\n' + formatTranscriptEntry(event));
    }
  };

  const handleTranscribed = (event: any) => {
    console.log('Transcribed:', event);
    if (event && event.transcription) {
      setTranscriptText(prev => prev + '\n' + formatTranscriptEntry(event));
    }
  };

  const formatTranscriptEntry = (event: any) => {
    const timestamp = new Date().toLocaleTimeString();
    const name = event.participantName || 'Unknown';
    return `[${timestamp}] ${name}: ${event.transcription}`;
  };

  const saveTranscript = async () => {
    if (!transcriptText.trim()) {
      toast({
        title: 'No transcript',
        description: 'There is no transcript data to save.',
        variant: 'destructive'
      });
      return;
    }

    try {
      const response = await apiRequest(`/api/transcripts/${sessionId}/jitsi`, {
        method: 'POST',
        body: JSON.stringify({
          transcriptText,
          displayNames: participantNames
        })
      });

      if (response.success) {
        toast({
          title: 'Success',
          description: 'Meeting transcript saved successfully.',
          variant: 'default'
        });
      } else {
        throw new Error(response.error || 'Failed to save transcript');
      }
    } catch (error) {
      console.error('Error saving transcript:', error);
      toast({
        title: 'Error',
        description: 'Failed to save meeting transcript.',
        variant: 'destructive'
      });
    }
  };

  const toggleTranscription = () => {
    const api = apiRef.current;
    if (!api) return;
    
    if (isRecording) {
      api.executeCommand('toggleTranscribingEnabled');
    } else {
      api.executeCommand('startTranscribing');
    }
  };

  const saveManualTranscript = () => {
    const manualText = prompt('Enter the meeting transcript:');
    if (manualText) {
      setTranscriptText(manualText);
      saveTranscript();
    }
  };

  // Warning about missing JaaS App ID
  const JaasWarning = () => (
    <Alert variant="default" className="mb-4">
      <Info className="h-4 w-4" />
      <AlertTitle>JaaS Configuration Notice</AlertTitle>
      <AlertDescription>
        No JaaS App ID configured. Using the free Jitsi Meet instance. For production use,
        we recommend configuring Jitsi as a Service (JaaS).
      </AlertDescription>
    </Alert>
  );

  const FallbackOptions = () => (
    <div className="mb-4">
      <Tabs defaultValue="jaas" onValueChange={(v) => setConnectionMode(v as 'jaas' | 'free')}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="jaas">Jitsi as a Service (JaaS)</TabsTrigger>
          <TabsTrigger value="free">Free Jitsi Meet</TabsTrigger>
        </TabsList>
        <TabsContent value="jaas" className="mt-2">
          <Alert>
            <AlertTitle>Using JaaS (Recommended)</AlertTitle>
            <AlertDescription>
              For production use, JaaS offers better quality, reliability and features.
              {!jaasAppId && " However, you need to configure VITE_JAAS_APP_ID first."}
            </AlertDescription>
          </Alert>
        </TabsContent>
        <TabsContent value="free" className="mt-2">
          <Alert>
            <AlertTitle>Using Free Jitsi Meet</AlertTitle>
            <AlertDescription>
              The free version has limited features and reliability. Suitable for testing but not recommended for production.
            </AlertDescription>
          </Alert>
        </TabsContent>
      </Tabs>
    </div>
  );

  // Open in new window as a fallback
  const openInNewWindow = () => {
    let url = '';
    if (connectionMode === 'jaas' && jaasAppId) {
      url = `https://8x8.vc/${jaasAppId}/${roomName}`;
    } else {
      url = `https://meet.jit.si/${roomName}`;
    }
    window.open(url, '_blank');
  };

  if (hasError) {
    return (
      <div className="flex flex-col items-center justify-center" style={{ height }}>
        <Alert variant="destructive" className="mb-4">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Connection Error</AlertTitle>
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
        
        <FallbackOptions />
        
        <Button 
          onClick={() => {
            setHasError(false);
            setIsLoading(true);
            // The component will re-render and reinitialize
          }} 
          className="mt-4"
          variant="outline"
        >
          <RefreshCw className="h-4 w-4 mr-2" />
          Retry Connection
        </Button>
        
        <Button 
          onClick={openInNewWindow}
          className="mt-2"
        >
          Open in New Window
        </Button>
        
        <Button 
          onClick={onClose} 
          variant="ghost" 
          className="mt-4"
        >
          Cancel and Return
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col space-y-4">
      {isLoading && (
        <div className="flex flex-col items-center justify-center" style={{ height }}>
          <Loader2 className="h-10 w-10 animate-spin mb-4 text-blue-600" />
          <p className="text-lg font-medium">Loading meeting room...</p>
          <p className="text-sm text-muted-foreground mt-2">Please wait while we connect to Jitsi Meet</p>
        </div>
      )}

      {/* Show warning if using free version */}
      {connectionMode === 'free' && !isLoading && <JaasWarning />}

      {/* Use JaaS component if App ID is available and mode is jaas */}
      {connectionMode === 'jaas' && jaasAppId && (
        <div style={{ display: isLoading ? 'none' : 'block', height }}>
          <JaaSMeeting
            appId={jaasAppId}
            roomName={roomName}
            jwt={jwt}
            configOverwrite={configOverwrite}
            interfaceConfigOverwrite={interfaceConfigOverwrite}
            userInfo={userInfo}
            onApiReady={handleApiReady}
            onReadyToClose={handleReadyToClose}
            getIFrameRef={(iframeRef) => {
              if (iframeRef) {
                iframeRef.style.height = height;
                iframeRef.style.width = width;
              }
            }}
            spinner={spinner}
          />
        </div>
      )}

      {/* Use free version if in free mode or if JaaS App ID is missing */}
      {(connectionMode === 'free' || (connectionMode === 'jaas' && !jaasAppId)) && (
        <div style={{ display: isLoading ? 'none' : 'block', height }}>
          <JitsiComponent
            domain="meet.jit.si"
            roomName={roomName}
            configOverwrite={configOverwrite}
            interfaceConfigOverwrite={interfaceConfigOverwrite}
            userInfo={userInfo}
            onApiReady={handleApiReady}
            onReadyToClose={handleReadyToClose}
            getIFrameRef={(iframeRef) => {
              if (iframeRef) {
                iframeRef.style.height = height;
                iframeRef.style.width = width;
              }
            }}
            spinner={spinner}
          />
        </div>
      )}

      {!isLoading && (
        <div className="flex flex-col space-y-4">
          {/* Fallback options if JaaS App ID is missing */}
          {(!jaasAppId && connectionMode === 'jaas') && (
            <FallbackOptions />
          )}
          
          <div className="flex flex-row space-x-2 justify-end">
            {isHost && (
              <>
                <Button 
                  onClick={toggleTranscription}
                  variant={isRecording ? "destructive" : "default"}
                >
                  {isRecording ? 'Stop Transcription' : 'Start Transcription'}
                </Button>
                
                <Button onClick={saveTranscript} disabled={!transcriptText.trim()}>
                  Save Transcript
                </Button>
                
                <Button onClick={saveManualTranscript} variant="outline">
                  Manual Transcript
                </Button>
              </>
            )}
            
            <Button onClick={() => {
              if (apiRef.current) apiRef.current.executeCommand('hangup');
              onClose();
            }} variant="destructive">
              End Meeting
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default JitsiMeeting;