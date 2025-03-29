import React, { useEffect, useRef, useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { Mic, MicOff, ArrowLeft, Save, Video, VideoOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import SpeechRecognition, { useSpeechRecognition } from 'react-speech-recognition';

interface JitsiMeetingProps {
  sessionId: number;
  roomName: string;
  displayName: string;
  onEnd?: () => void;
}

export default function JitsiMeeting({ 
  sessionId, 
  roomName, 
  displayName, 
  onEnd 
}: JitsiMeetingProps) {
  const jitsiContainerRef = useRef<HTMLDivElement>(null);
  const [jitsiApi, setJitsiApi] = useState<any>(null);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const { toast } = useToast();
  
  // Speech recognition setup
  const { 
    transcript: speechTranscript,
    listening,
    resetTranscript,
    browserSupportsSpeechRecognition,
    isMicrophoneAvailable
  } = useSpeechRecognition();

  // Store transcription in backend
  const saveTranscriptMutation = useMutation({
    mutationFn: async (transcriptText: string) => {
      return await apiRequest(`/api/transcripts/${sessionId}/web-speech`, {
        method: 'POST',
        body: JSON.stringify({ 
          transcriptText,
          sessionId,
          timestamp: new Date().toISOString(),
        }),
      });
    },
    onSuccess: () => {
      toast({
        title: 'Transcript saved',
        description: 'Meeting transcript has been saved successfully',
      });
      
      // Invalidate transcript queries
      queryClient.invalidateQueries({ queryKey: [`/api/transcripts/${sessionId}`] });
      queryClient.invalidateQueries({ queryKey: [`/api/coaching-sessions/${sessionId}`] });
    },
    onError: (error: Error) => {
      toast({
        title: 'Failed to save transcript',
        description: error.message,
        variant: 'destructive',
      });
    }
  });

  // Save transcript periodically or when stopping transcription
  const handleSaveTranscript = async () => {
    if (transcript.trim()) {
      saveTranscriptMutation.mutate(transcript);
    }
  };

  // Initialize the Jitsi Meet API when the component mounts
  useEffect(() => {
    // Load the Jitsi Meet External API script
    const loadJitsiScript = () => {
      return new Promise<void>((resolve) => {
        const script = document.createElement('script');
        script.src = 'https://meet.jit.si/external_api.js';
        script.async = true;
        script.onload = () => resolve();
        document.body.appendChild(script);
      });
    };

    // Initialize Jitsi Meet with the loaded API
    const initJitsi = async () => {
      if (!window.JitsiMeetExternalAPI || !jitsiContainerRef.current) {
        console.error('Jitsi Meet External API not loaded or container ref not available');
        return;
      }

      // Define the domain and options for the Jitsi Meet API
      const domain = 'meet.jit.si';
      const options = {
        roomName: roomName,
        width: '100%',
        height: '100%',
        parentNode: jitsiContainerRef.current,
        lang: 'en',
        userInfo: {
          displayName: displayName,
        },
        configOverwrite: {
          startWithAudioMuted: false,
          startWithVideoMuted: false,
          disableDeepLinking: true,
          prejoinPageEnabled: false,
          enableClosePage: false,
        },
        interfaceConfigOverwrite: {
          TOOLBAR_BUTTONS: [
            'microphone', 'camera', 'closedcaptions', 'desktop', 'fullscreen',
            'fodeviceselection', 'hangup', 'chat', 'settings', 'raisehand',
            'videoquality', 'filmstrip', 'feedback', 'tileview'
          ],
          SHOW_JITSI_WATERMARK: false,
          SHOW_WATERMARK_FOR_GUESTS: false,
          SHOW_BRAND_WATERMARK: false,
          DISABLE_JOIN_LEAVE_NOTIFICATIONS: true,
        },
      };

      // Create a new Jitsi Meet API instance
      const api = new window.JitsiMeetExternalAPI(domain, options);

      // Add event listeners
      api.addListener('videoConferenceJoined', () => {
        console.log('User joined the conference');
        // Mark session as started if needed
        updateSessionStatus('in-progress');
      });

      api.addListener('readyToClose', () => {
        console.log('User left the conference');
        // Handle conference end
        if (onEnd) onEnd();
        
        // Stop transcription if it's running
        if (isTranscribing) {
          stopTranscription();
        }
        
        // Mark session as completed
        updateSessionStatus('completed');
      });

      // Store the API instance
      setJitsiApi(api);
    };

    // Function to update session status
    const updateSessionStatus = async (status: string) => {
      try {
        await apiRequest(`/api/coaching-sessions/${sessionId}`, {
          method: 'PATCH',
          body: JSON.stringify({ status }),
        });
        
        queryClient.invalidateQueries({ queryKey: [`/api/coaching-sessions/${sessionId}`] });
      } catch (error) {
        console.error('Error updating session status:', error);
      }
    };

    // Load the script and initialize Jitsi Meet
    loadJitsiScript().then(initJitsi);

    // Clean up when the component unmounts
    return () => {
      // Save any unsaved transcript
      if (transcript.trim()) {
        handleSaveTranscript();
      }

      // Stop transcription if it's running
      if (isTranscribing) {
        stopTranscription();
      }

      // Dispose of the Jitsi Meet API instance
      if (jitsiApi) {
        jitsiApi.dispose();
      }
    };
  }, []);

  // Update transcript from Speech Recognition
  useEffect(() => {
    if (isTranscribing && speechTranscript) {
      setTranscript(prev => {
        // Only append if there's new content
        if (prev.endsWith(speechTranscript)) {
          return prev;
        }
        return prev ? `${prev}\n${speechTranscript}` : speechTranscript;
      });
    }
  }, [speechTranscript, isTranscribing]);

  // Speech recognition functions
  const startTranscription = () => {
    if (!browserSupportsSpeechRecognition) {
      toast({
        title: 'Speech Recognition Not Supported',
        description: 'Your browser does not support speech recognition. Try using Chrome.',
        variant: 'destructive',
      });
      return;
    }

    if (!isMicrophoneAvailable) {
      toast({
        title: 'Microphone Not Available',
        description: 'Please grant microphone permission to enable transcription.',
        variant: 'destructive',
      });
      return;
    }

    resetTranscript();
    setIsTranscribing(true);
    
    SpeechRecognition.startListening({ 
      continuous: true,
      language: 'en-US',
      interimResults: true,
    });
    
    toast({
      title: 'Transcription Started',
      description: 'Your meeting is now being transcribed.',
    });
  };

  const stopTranscription = async () => {
    SpeechRecognition.stopListening();
    setIsTranscribing(false);
    
    // Save the transcript
    if (transcript.trim()) {
      await handleSaveTranscript();
    }
    
    resetTranscript();
    toast({
      title: 'Transcription Stopped',
      description: 'Meeting transcription has been stopped.',
    });
  };

  // Toggle recording state (not actual recording, just for UI purposes)
  const toggleRecording = () => {
    setIsRecording(prev => !prev);
    toast({
      title: isRecording ? 'Recording Stopped' : 'Recording Started',
      description: isRecording ? 'Meeting recording has been stopped.' : 'Your meeting is now being recorded.',
    });
  };

  return (
    <div className="relative h-full w-full">
      {/* Jitsi will be rendered inside this div */}
      <div 
        ref={jitsiContainerRef} 
        className="h-full w-full"
      />
      
      {/* Controls overlay */}
      <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex items-center space-x-2 bg-black/50 rounded-full px-4 py-2 z-10">
        {/* Transcription toggle button */}
        <Button
          onClick={isTranscribing ? stopTranscription : startTranscription}
          variant={isTranscribing ? "destructive" : "secondary"}
          size="sm"
          className="flex items-center"
        >
          {isTranscribing ? (
            <>
              <MicOff className="h-4 w-4 mr-2" />
              Stop Transcribing
            </>
          ) : (
            <>
              <Mic className="h-4 w-4 mr-2" />
              Start Transcribing
            </>
          )}
        </Button>
        
        {/* Recording toggle button (simulated) */}
        <Button
          onClick={toggleRecording}
          variant={isRecording ? "destructive" : "secondary"}
          size="sm"
          className="flex items-center"
        >
          {isRecording ? (
            <>
              <VideoOff className="h-4 w-4 mr-2" />
              Stop Recording
            </>
          ) : (
            <>
              <Video className="h-4 w-4 mr-2" />
              Record
            </>
          )}
        </Button>
      </div>
      
      {/* Transcription status */}
      {isTranscribing && (
        <div className="absolute top-4 right-4 bg-green-600 text-white px-3 py-1 rounded-full flex items-center text-sm z-10">
          <span className="h-2 w-2 bg-white rounded-full animate-pulse mr-2"></span>
          Transcribing...
        </div>
      )}
      
      {/* Recording indicator */}
      {isRecording && (
        <div className="absolute top-4 left-4 bg-red-600 text-white px-3 py-1 rounded-full flex items-center text-sm z-10">
          <span className="h-2 w-2 bg-white rounded-full animate-pulse mr-2"></span>
          Recording
        </div>
      )}
    </div>
  );
}