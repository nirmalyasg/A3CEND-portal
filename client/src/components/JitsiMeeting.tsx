import React, { useEffect, useRef, useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { apiRequest } from '@/lib/queryClient';
import { Loader2, AlertCircle, RefreshCw, Info as InfoIcon } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

interface JitsiMeetingProps {
  roomName: string;
  displayName: string;
  onClose: () => void;
  sessionId: number;
  isHost?: boolean;
  height?: string;
  width?: string;
}

const JitsiMeeting: React.FC<JitsiMeetingProps> = ({
  roomName,
  displayName,
  onClose,
  sessionId,
  isHost = false,
  height = '600px',
  width = '100%'
}) => {
  const jitsiContainerRef = useRef<HTMLDivElement>(null);
  const [api, setApi] = useState<any>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [transcriptText, setTranscriptText] = useState<string>('');
  const [participantNames, setParticipantNames] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const { toast } = useToast();

  const loadJitsiScript = () => {
    setIsLoading(true);
    setHasError(false);
    
    // Check if script already exists
    const existingScript = document.getElementById('jitsi-api-script');
    if (existingScript) {
      existingScript.remove();
    }
    
    // For production, determine which script to load based on environment
    const useJaaS = import.meta.env.VITE_USE_JAAS === 'true';
    const scriptDomain = useJaaS ? '8x8.vc' : 'meet.jit.si';
    
    // Load Jitsi Meet API script
    const script = document.createElement('script');
    script.id = 'jitsi-api-script';
    script.src = `https://${scriptDomain}/external_api.js`;
    script.async = true;

    script.onload = () => {
      console.log('Jitsi API script loaded successfully');
      initJitsi();
    };
    
    script.onerror = (e) => {
      console.error('Failed to load Jitsi API script:', e);
      setIsLoading(false);
      setHasError(true);
      setErrorMessage('Failed to load Jitsi Meet API. Please check your internet connection.');
    };

    document.body.appendChild(script);
  };

  useEffect(() => {
    loadJitsiScript();
    
    return () => {
      // Clean up
      const script = document.getElementById('jitsi-api-script');
      if (script) {
        script.remove();
      }
      
      if (api) {
        api.dispose();
      }
    };
  }, []);

  const initJitsi = () => {
    if (!jitsiContainerRef.current) {
      console.error('Jitsi container not found');
      setIsLoading(false);
      setHasError(true);
      setErrorMessage('Failed to initialize meeting: container element not found');
      return;
    }
    
    if (typeof window.JitsiMeetExternalAPI !== 'function') {
      console.error('Jitsi Meet API not loaded');
      setIsLoading(false);
      setHasError(true);
      setErrorMessage('Failed to load Jitsi Meet API. Please try refreshing the page.');
      return;
    }

    // For production, we should use Jitsi as a Service (JaaS)
    // This requires an account at https://jaas.8x8.vc/
    // The following is setup to work with either the demo or JaaS depending on environment variables
    const useJaaS = import.meta.env.VITE_USE_JAAS === 'true';
    const domain = useJaaS ? '8x8.vc' : 'meet.jit.si';
    // If using JaaS, roomName must be prefixed with tenant name
    const jaasAppId = import.meta.env.VITE_JAAS_APP_ID as string || '';
    const fullRoomName = useJaaS ? `${jaasAppId}/${roomName}` : roomName;
    
    console.log(`Using Jitsi with domain: ${domain}, room: ${fullRoomName}, JaaS: ${useJaaS}`);
    
    const options = {
      roomName: fullRoomName,
      width,
      height,
      parentNode: jitsiContainerRef.current,
      lang: 'en',
      jwt: import.meta.env.VITE_JAAS_JWT as string || undefined, // JWT token for JaaS authentication if available
      configOverwrite: {
        prejoinPageEnabled: false,
        disableDeepLinking: true,
        startWithAudioMuted: !isHost,
        startWithVideoMuted: !isHost,
        disableThirdPartyRequests: false,
        analytics: { disabled: true },
        // Add these to help with connection issues
        enableNoAudioDetection: false,
        enableNoisyMicDetection: false,
        // Allows iframe API in more browsers
        enableIframeAPI: true
      },
      interfaceConfigOverwrite: {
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
        ],
      },
      userInfo: {
        displayName
      }
    };

    try {
      console.log('Initializing Jitsi Meet with options:', options);
      const jitsiApi = new window.JitsiMeetExternalAPI(domain, options);
      setApi(jitsiApi);
      setIsLoading(false);

      // Set up event listeners
      jitsiApi.addListener('videoConferenceJoined', handleJoined);
      jitsiApi.addListener('videoConferenceLeft', handleLeft);
      jitsiApi.addListener('participantJoined', handleParticipantJoined);
      jitsiApi.addListener('participantLeft', handleParticipantLeft);
      jitsiApi.addListener('transcriptionEnabled', handleTranscriptionEnabled);
      jitsiApi.addListener('transcriptionDisabled', handleTranscriptionDisabled);
      jitsiApi.addListener('transcribing', handleTranscribing);
      jitsiApi.addListener('transcribed', handleTranscribed);
      
      // Add connection-related listeners
      jitsiApi.addListener('connectionEstablished', () => {
        console.log('Jitsi connection established');
      });
      
      jitsiApi.addListener('connectionFailed', (error: any) => {
        console.error('Jitsi connection failed:', error);
        setHasError(true);
        setErrorMessage('Failed to connect to the meeting. Please check your internet connection and try again.');
      });
      
      jitsiApi.addListener('videoConferenceJoinFailed', (error: any) => {
        console.error('Failed to join video conference:', error);
        setHasError(true);
        setErrorMessage('Failed to join the meeting room. Please try again.');
      });
      
    } catch (error) {
      console.error('Failed to initialize Jitsi Meet:', error);
      setIsLoading(false);
      setHasError(true);
      setErrorMessage('Failed to initialize the meeting. Please try again.');
      
      toast({
        title: 'Error',
        description: 'Failed to initialize the meeting. Please try again.',
        variant: 'destructive'
      });
    }
  };

  const handleJoined = (event: any) => {
    console.log('Joined meeting', event);
    // Add the current user to participants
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
    // Update transcript as it comes in
    if (event && event.transcription) {
      setTranscriptText(prev => prev + '\n' + formatTranscriptEntry(event));
    }
  };

  const handleTranscribed = (event: any) => {
    console.log('Transcribed:', event);
    // Final transcript text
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
    if (!api) return;
    
    if (isRecording) {
      api.executeCommand('toggleTranscribingEnabled');
    } else {
      api.executeCommand('startTranscribing');
    }
  };

  // For manual transcript entry when Jitsi transcription is not available
  const saveManualTranscript = () => {
    // Open a dialog or form to enter transcript text manually
    const manualText = prompt('Enter the meeting transcript:');
    if (manualText) {
      setTranscriptText(manualText);
      saveTranscript();
    }
  };

  // Check if using demo version or JaaS
  const useJaaS = import.meta.env.VITE_USE_JAAS === 'true';
  
  return (
    <div className="flex flex-col space-y-4">
      {!useJaaS && (
        <Alert className="mb-2">
          <InfoIcon className="h-4 w-4 mr-2" />
          <AlertTitle>Demo Version</AlertTitle>
          <AlertDescription>
            You are using the demo version of Jitsi Meet, which has a 5-minute connection limit. 
            For production use, <a href="https://jaas.8x8.vc" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">sign up for Jitsi as a Service (JaaS)</a> and configure the environment variables.
          </AlertDescription>
        </Alert>
      )}
    
      {isLoading && (
        <div className="flex flex-col items-center justify-center" style={{ height }}>
          <Loader2 className="h-10 w-10 animate-spin mb-4 text-blue-600" />
          <p className="text-lg font-medium">Loading meeting room...</p>
          <p className="text-sm text-muted-foreground mt-2">Please wait while we connect to Jitsi Meet</p>
        </div>
      )}
      
      {hasError && (
        <div className="flex flex-col items-center justify-center" style={{ height }}>
          <Alert variant="destructive" className="mb-4">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Connection Error</AlertTitle>
            <AlertDescription>{errorMessage}</AlertDescription>
          </Alert>
          
          <Button 
            onClick={loadJitsiScript} 
            className="mt-4"
            variant="outline"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Retry Connection
          </Button>
          
          <Button 
            onClick={() => {
              // Get current domain and room name settings
              const useJaaS = import.meta.env.VITE_USE_JAAS === 'true';
              const domain = useJaaS ? '8x8.vc' : 'meet.jit.si';
              const jaasAppId = import.meta.env.VITE_JAAS_APP_ID as string || '';
              const fullRoomName = useJaaS ? `${jaasAppId}/${roomName}` : roomName;
              
              // Open in new window as a fallback
              const url = `https://${domain}/${fullRoomName}`;
              window.open(url, '_blank');
            }}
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
      )}
      
      <div 
        ref={jitsiContainerRef} 
        style={{ width, height, display: isLoading || hasError ? 'none' : 'block' }} 
      />
      
      {!isLoading && !hasError && (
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
            if (api) api.executeCommand('hangup');
            onClose();
          }} variant="destructive">
            End Meeting
          </Button>
        </div>
      )}
    </div>
  );
};

// Global type is defined in a separate file (don't add it here)
// This prevents TypeScript errors with multiple declarations

export default JitsiMeeting;