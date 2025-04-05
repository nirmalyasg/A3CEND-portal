import React, { useState, useRef, useEffect, useCallback } from 'react';
import { JitsiMeeting as LibJitsiMeeting } from '@jitsi/react-sdk';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { apiRequest } from '@/lib/queryClient';
import { Loader2, AlertCircle, RefreshCw, ExternalLink, XCircle } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import axios from 'axios';

interface JitsiMeetingProps {
  roomName: string;
  displayName: string;
  sessionId: number;
  onClose?: () => void;
  onEnd?: () => void;
  isHost?: boolean;
  height?: string;
  width?: string;
}

// Required type for JaaS SDK
interface JitsiUserInfo {
  displayName: string;
  email: string;
}

const JitsiMeeting: React.FC<JitsiMeetingProps> = ({
  roomName,
  displayName,
  onClose,
  onEnd,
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

  // Standard Jitsi Meet doesn't require app ID or JWT for public servers
  
  // Simple initialization effect - we don't need JWT for standard Jitsi
  useEffect(() => {
    console.log("Initializing standard Jitsi Meet component");
    setIsLoading(true);
    
    // Short timeout to allow component to initialize
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 1500);
    
    return () => clearTimeout(timer);
  }, [roomName]);

  // JaaS configuration
  const configOverwrite = {
    // Directly disable the prejoin page
    prejoinPageEnabled: false,
    // Skip authentication by auto-joining
    startWithAudioMuted: !isHost,
    startWithVideoMuted: !isHost,
    disableThirdPartyRequests: false,
    analytics: { disabled: true },
    enableNoAudioDetection: false,
    enableNoisyMicDetection: false,
    enableIframeAPI: true,
    
    // Add specific Jitsi server configuration
    hosts: {
      domain: 'meet.jit.si',
      muc: 'conference.meet.jit.si'
    },
    serviceUrl: 'https://meet.jit.si/http-bind',
    
    // Disable authentication and moderation
    p2p: { enabled: true },
    hiddenDomain: 'guest.meet.jit.si',
    enableLobby: false,
    moderator: {
      // Disable the moderator layer
      enabled: false
    },
    // Critical settings to disable authentication prompts and lobby
    testing: {
      // Disable waiting for moderator
      enableP2pTest: true,
      p2pTestMode: true,
      testMode: true,
      noAutoPlayVideo: false
    },
    lobby: {
      autoKnock: true,
      enableForceMute: false
    },
    security: {
      enableInsecureRoomNameWarning: false,
      enableLobbyChat: false,
      roomPasswordNumberOfDigits: 0,
      externalConnectUrl: null
    },
    // Make all users appear as moderators
    enableUserRolesBasedOnToken: false,
    disableModeratorIndicator: true,
    enableAutoGainControl: false,
    // Disable all authentication features
    enableClosePage: false,
    requireDisplayName: false,
    disableInviteFunctions: true,
    enableWelcomePage: false,
    disableJoinLeaveSounds: true,
    disableFocusIndicator: true,
    // Auto approve to enter the room
    autoKnockLobby: true
  };

  const interfaceConfigOverwrite = {
    SHOW_JITSI_WATERMARK: false,
    SHOW_WATERMARK_FOR_GUESTS: false,
    DEFAULT_REMOTE_DISPLAY_NAME: 'Participant',
    DISABLE_JOIN_LEAVE_NOTIFICATIONS: true,
    AUTOMATIC_LOCAL_RECORDING: false,
    SETTINGS_SECTIONS: ['devices', 'language'],
    
    // Complete disabling of authentication and moderation UI elements
    DISABLE_FOCUS_INDICATOR: true,
    DISABLE_VIDEO_BACKGROUND: false,
    DISABLE_DOMINANT_SPEAKER_INDICATOR: true,
    DISABLE_TRANSCRIPTION_SUBTITLES: false,
    DISABLE_RINGING: true,
    DISABLE_PRESENCE_STATUS: true,
    DISABLE_AUTOGAIN_CONTROL: true,
    DISABLE_AUTH_FLOWS: true,
    
    // Critical elements for bypassing lobby
    HIDE_INVITE_MORE_HEADER: true,
    MOBILE_APP_PROMO: false,
    MAXIMUM_ZOOMING_COEFFICIENT: 1.0,
    DISPLAY_WELCOME_PAGE_CONTENT: false,
    DISPLAY_WELCOME_PAGE_TOOLBAR_ADDITIONAL_CONTENT: false,
    
    // Remove security and invite buttons to avoid authentication issues
    TOOLBAR_BUTTONS: [
      'microphone', 'camera', 'closedcaptions', 'desktop', 'fullscreen',
      'fodeviceselection', 'hangup', 'profile', 'chat', 'recording',
      'settings', 'raisehand', 'videoquality', 'filmstrip', 
      'feedback', 'stats', 'tileview', 'download', 'help'
      // Removed problem buttons: 'security', 'invite', 'livestreaming', 'select-background'
    ]
  };

  // User info object - required for the Jitsi API
  const userInfo: JitsiUserInfo = { 
    displayName, 
    // Provide a default email if the displayName is not an email
    email: displayName.includes('@') ? displayName : `${displayName.toLowerCase().replace(/\s+/g, '.')}@example.com`
  };
  
  // Log information about standard Jitsi component init
  console.log(`Jitsi Meet component room: ${roomName}`);
  console.log(`Jitsi Meet user display name: ${displayName}`);

  // Define the spinner component
  // Need to use any to satisfy JaaS API requirements
  const Spinner: any = () => (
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
      
      // Log detailed debugging information
      console.log('Debug Info:');
      console.log('- Room name:', roomName);
      console.log('- Session ID:', sessionId);
      console.log('- Is Host:', isHost);
      
      setHasError(true);
      
      // Handle various error formats that might be returned
      let errorStr = '';
      if (error && typeof error.toString === 'function') {
        errorStr = error.toString();
      } else if (typeof error === 'string') {
        errorStr = error;
      } else if (error && error.message) {
        errorStr = error.message;
      } else if (error && error.error) {
        errorStr = error.error.toString();
      }
      
      console.log('- Error string:', errorStr);
      
      // Handle specific types of errors
      if (errorStr.includes('connection failed') || errorStr.includes('network')) {
        setErrorMessage('Connection to the meeting service failed. Please check your internet connection and try again.');
      } else if (errorStr.includes('timeout')) {
        setErrorMessage('The connection timed out. Please check your internet connection and try again.');
      } else {
        setErrorMessage('Failed to join the meeting room. Please try reconnecting or opening in a new window.');
      }
    });
    
    // Additional error handler for auth errors
    api.addListener('participantKicked', (error: any) => {
      console.error('Participant kicked:', error);
      setHasError(true);
      setErrorMessage('You were removed from the meeting due to authentication issues.');
    });
  };

  // Automatically save transcript when meeting ends
  const autoSaveTranscriptAndClose = async () => {
    // Only attempt to save if there's actual transcript content
    if (transcriptText.trim()) {
      try {
        console.log('Auto-saving transcript before closing meeting...');
        const response = await apiRequest(`/api/transcripts/${sessionId}/jitsi`, {
          method: 'POST',
          body: JSON.stringify({
            transcriptText,
            displayNames: participantNames
          })
        });

        if (response.success) {
          toast({
            title: 'Transcript Saved',
            description: 'Meeting transcript was automatically saved.',
            variant: 'default'
          });
        } else {
          console.error('Error auto-saving transcript:', response.error);
          toast({
            title: 'Warning',
            description: 'Unable to automatically save transcript. Please try saving manually.',
            variant: 'destructive'
          });
        }
      } catch (error) {
        console.error('Exception saving transcript:', error);
        toast({
          title: 'Error',
          description: 'Failed to save meeting transcript automatically.',
          variant: 'destructive'
        });
      }
    }
    
    // After saving transcript (or trying to), proceed with closing
    try {
      // Try onClose first, then onEnd as fallback
      if (typeof onClose === 'function') {
        onClose();
      } else if (typeof onEnd === 'function') {
        onEnd();
      } else {
        throw new Error('No close or end handler available');
      }
    } catch (error) {
      console.error('Error in close/end handler:', error);
      // If we can't close properly through the callbacks, use direct navigation
      try {
        // First try using window.location for maximum reliability
        window.location.href = "/coaching/sessions";
      } catch (navError) {
        console.error('Failed direct navigation:', navError);
        // If all else fails, show a message to the user
        setHasError(true);
        setErrorMessage('Meeting ended but unable to close. Please return to dashboard manually.');
      }
    }
  };

  const handleReadyToClose = () => {
    // When Jitsi signals it's ready to close, save transcript and close
    autoSaveTranscriptAndClose();
  };

  const handleJoined = (event: any) => {
    console.log('Joined meeting', event);
    setParticipantNames(prev => [...prev, displayName]);
  };

  const handleLeft = () => {
    console.log('Left meeting');
    // When user leaves meeting, save transcript and close
    autoSaveTranscriptAndClose();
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

  // Open in new window using standard Jitsi Meet
  const openInNewWindow = () => {
    const url = `https://meet.jit.si/${roomName}`;
    window.open(url, '_blank');
  };

  if (hasError) {
    return (
      <div className="flex flex-col items-center justify-center bg-background rounded-md p-6 shadow-sm border border-border" style={{ height }}>
        <Alert variant="destructive" className="mb-4 max-w-lg">
          <AlertCircle className="h-5 w-5" />
          <AlertTitle>Connection Issue</AlertTitle>
          <AlertDescription className="mt-2">{errorMessage}</AlertDescription>
        </Alert>
        
        <div className="text-sm text-muted-foreground mb-6 p-4 bg-muted rounded-md w-full max-w-lg">
          <p className="font-medium mb-2">Having trouble connecting to the meeting service</p>
          <p>This could be due to network issues or browser compatibility problems. You can try refreshing and reconnecting.</p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6 w-full max-w-lg">
          <Button 
            onClick={() => {
              setHasError(false);
              setIsLoading(true);
              
              toast({
                title: "Reconnecting",
                description: "Attempting to join the meeting again...",
              });
              
              // Force a refresh of the component
              setTimeout(() => {
                setIsLoading(false);
              }, 1500);
            }} 
            variant="default"
            className="flex items-center justify-center"
            size="lg"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Reconnect
          </Button>
          
          <Button 
            onClick={() => {
              // For standard Jitsi, open in meet.jit.si directly
              const url = `https://meet.jit.si/${roomName}`;
              window.open(url, '_blank');
            }}
            variant="outline"
            className="flex items-center justify-center"
            size="lg"
          >
            <ExternalLink className="h-4 w-4 mr-2" />
            Open in New Window
          </Button>
        </div>
        
        <div className="flex flex-col w-full max-w-lg">
          <p className="text-xs text-muted-foreground mb-2">Debug information:</p>
          <div className="text-xs text-muted-foreground mb-4 p-3 bg-muted rounded-md w-full font-mono">
            <p>Room: {roomName}</p>
            <p>Session ID: {sessionId}</p>
            <p>User: {displayName} (Host: {isHost ? 'Yes' : 'No'})</p>
          </div>
        </div>
        
        <Button 
          onClick={() => {
            try {
              // Try onClose first, then onEnd as fallback
              if (typeof onClose === 'function') {
                onClose();
              } else if (typeof onEnd === 'function') {
                onEnd();
              } else {
                // Navigate directly to coaching sessions page
                window.location.href = "/coaching/sessions";
              }
            } catch (error) {
              console.error('Error in error state navigation:', error);
              // Last resort fallback: try history
              try {
                window.history.back();
              } catch (backError) {
                console.error('History back failed:', backError);
                alert('Please navigate to the Coaching Sessions page manually.');
              }
            }
          }} 
          variant="ghost" 
          className="mt-4"
        >
          Cancel and Return to Sessions
        </Button>
      </div>
    );
  }

  // Handle reconnection to Jitsi
  const handleReconnect = useCallback(() => {
    toast({
      title: "Reconnecting",
      description: "Attempting to reconnect to the meeting...",
    });

    // Refresh the component
    setIsLoading(true);
    setHasError(false);

    // Short timeout then try again
    setTimeout(() => {
      setIsLoading(false);
    }, 1500);
  }, [toast]);

  // Basic error handling for connection issues
  useEffect(() => {
    // Look for any error message about connection issues
    const isConnectionError = hasError && (
      errorMessage.includes('connection failed') || 
      errorMessage.includes('network') ||
      errorMessage.includes('timeout')
    );

    if (isConnectionError) {
      console.log('Connection error detected, will automatically retry');
      
      // Display a toast about the retry attempt
      toast({
        title: "Connection issue detected",
        description: "Will automatically attempt to reconnect shortly...",
      });
      
      // Retry connection after a delay
      const timer = setTimeout(() => {
        setHasError(false);
        setIsLoading(true);
        
        // Give a short time for things to reset then try connecting again
        setTimeout(() => {
          setIsLoading(false);
        }, 2000);
      }, 5000);
      
      return () => clearTimeout(timer);
    }
  }, [hasError, errorMessage, toast]);

  return (
    <div className="flex flex-col h-full">
      {isLoading && (
        <div className="flex flex-col items-center justify-center h-full">
          <Loader2 className="h-10 w-10 animate-spin mb-4 text-primary" />
          <p className="text-lg font-medium">Loading meeting room...</p>
          <p className="text-sm text-muted-foreground mt-2">Please wait while we connect to Jitsi Meet</p>
        </div>
      )}

      <div className={`h-full ${isLoading ? 'hidden' : 'block'}`}>
        {/* Use direct iframe as fallback for immediate authentication issues */}
        <iframe 
          src={`https://meet.jit.si/${roomName}#config.prejoinPageEnabled=false&userInfo.displayName=${encodeURIComponent(displayName)}&interfaceConfig.DISABLE_JOIN_LEAVE_NOTIFICATIONS=true&config.startWithAudioMuted=${!isHost}&config.startWithVideoMuted=${!isHost}&config.enableClosePage=false&config.disableDeepLinking=true&config.disableInviteFunctions=true&config.requireDisplayName=false&config.enableWelcomePage=false&config.enableLobby=false&config.p2p.enabled=true&config.prejoinConfig.enabled=false&config.disableModeratorIndicator=true&config.enableUserRolesBasedOnToken=false&config.testing.testMode=true&config.testing.noAutoPlayVideo=false&config.testing.p2pTestMode=true&config.disableSelfView=false&interfaceConfig.filmStripOnly=false&interfaceConfig.SHOW_JITSI_WATERMARK=false&interfaceConfig.HIDE_INVITE_MORE_HEADER=true&interfaceConfig.DISABLE_AUTH_FLOWS=true&config.hiddenDomain=guest.meet.jit.si&interfaceConfig.DISABLE_PRESENCE_STATUS=true`}
          allow="camera; microphone; display-capture; autoplay; clipboard-write; fullscreen"
          allowFullScreen={true}
          style={{ 
            width, 
            height, 
            border: "none", 
            borderRadius: "5px" 
          }}
          title="Coaching Session Meeting"
          id="jitsiMeetIframe"
        />
      </div>

      {!isLoading && (
        <div className="flex flex-col space-y-4">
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
              // End the meeting through Jitsi API
              if (apiRef.current) apiRef.current.executeCommand('hangup');
              
              // Auto-save transcript and close properly
              autoSaveTranscriptAndClose();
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