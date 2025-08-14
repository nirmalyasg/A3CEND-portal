import React, { useState, useRef, useEffect, useCallback } from "react";
import { JaaSMeeting } from "@jitsi/react-sdk";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { apiRequest } from "@/lib/queryClient";
import {
  Loader2,
  AlertCircle,
  RefreshCw,
  ExternalLink,
  XCircle,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import axios from "axios";
import { useAuth } from "@/hooks/use-auth";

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

// Interface for JaaS SDK that matches React SDK requirements
// While JaaS docs show email as optional, the React SDK type requires it
interface JitsiUserInfo {
  displayName: string;
  email: string; // Required by React SDK type
}

const JitsiMeeting: React.FC<JitsiMeetingProps> = ({
  roomName,
  displayName,
  onClose,
  onEnd,
  sessionId,
  isHost = false,
  height = "600px",
  width = "100%",
}) => {
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [transcriptText, setTranscriptText] = useState<string>("");
  const [participantNames, setParticipantNames] = useState<string[]>([]);
  const [jwt, setJwt] = useState<string | undefined>(undefined);
  const apiRef = useRef<any>(null);
  const [uniqueSessionId] = useState(
    () => `${Math.random().toString(36).substring(2, 10)}-${Date.now()}`,
  );

  const { toast } = useToast();
  const tokenRetryCountRef = useRef(0);

  // Get the JaaS App ID from environment variables
  const jaasAppId = (import.meta.env.VITE_JAAS_APP_ID as string) || "";

  // DOM-based error detection
  useEffect(() => {
    let observer: MutationObserver | null = null;

    // Function to check the DOM for auth error messages
    const checkForAuthErrors = () => {
      // Common error text elements that might appear in the Jitsi iframe
      const errorElements = document.querySelectorAll(
        ".error-dialog, .dialog-error, .error-text, .error-message",
      );
      let foundError = false;

      errorElements.forEach((element) => {
        const text = element.textContent?.toLowerCase() || "";

        // Specifically look for the "kid does not match sub" error
        if (text.includes("kid") && text.includes("sub")) {
          console.log("DOM-based KID/SUB mismatch error detected:", text);
          foundError = true;

          // Force token refresh and reload the component
          const sessionKey = `jitsi_token_${roomName}_${displayName}`;
          sessionStorage.removeItem(sessionKey);

          toast({
            title: "Token format issue detected",
            description: "Automatically refreshing your meeting token...",
          });

          setTimeout(() => {
            setHasError(false);
            setIsLoading(true);
            setJwt(undefined); // Clear JWT to force refresh
          }, 1000);
        }
        // General case for other authentication errors
        else if (
          text.includes("not allowed") ||
          text.includes("authentication") ||
          text.includes("not authorized") ||
          text.includes("permission denied")
        ) {
          console.log("DOM-based auth error detected:", text);
          foundError = true;

          // Force token refresh and reload the component
          const sessionKey = `jitsi_token_${roomName}_${displayName}`;
          sessionStorage.removeItem(sessionKey);

          toast({
            title: "Authentication issue detected",
            description: "Refreshing your meeting credentials automatically...",
          });

          setTimeout(() => {
            setHasError(false);
            setIsLoading(true);
            setJwt(undefined); // Clear JWT to force refresh
          }, 1000);
        }
      });

      return foundError;
    };

    // Set up mutation observer to watch for error dialogs being added to the DOM
    if (typeof window !== "undefined" && !isLoading && !hasError) {
      observer = new MutationObserver((mutations) => {
        for (const mutation of mutations) {
          if (mutation.type === "childList" && mutation.addedNodes.length > 0) {
            if (checkForAuthErrors()) {
              // If we found and handled an error, disconnect observer temporarily
              observer?.disconnect();
              break;
            }
          }
        }
      });

      // Start observing document body for DOM changes
      observer.observe(document.body, { childList: true, subtree: true });

      // Also run a check immediately
      checkForAuthErrors();
    }

    // Clean up observer on unmount or when component state changes
    return () => {
      if (observer) {
        observer.disconnect();
      }
    };
  }, [isLoading, hasError, roomName, displayName, toast]);

  // Fetch JWT token from server with multiple retries and increased resilience
  useEffect(() => {
    const maxRetries = 5; // Increase from 3 to 5 retries
    let retryTimeout: NodeJS.Timeout;

    const fetchJwtToken = async () => {
      try {
        setIsLoading(true);
        setHasError(false); // Reset error state on new attempt

        // Always clear cached token when explicitly loading
        const sessionKey = `jitsi_token_${roomName}_${displayName}`;
        sessionStorage.removeItem(sessionKey);

        // Force regenerate a new token on each attempt - more reliable with Jitsi
        console.log(
          `Fetching fresh JWT token (attempt ${tokenRetryCountRef.current + 1}/${maxRetries})`,
        );
        const response = await apiRequest("/api/jitsi/generate-token", {
          method: "POST",
          body: JSON.stringify({
            roomName,
            displayName,
            isHost,
            email: undefined, // Optional - can be added if needed
            // Add a randomized element to avoid any caching issues
            timestamp: new Date().getTime(),
          }),
        });

        if (response.success && response.token) {
          console.log("Successfully fetched JWT token");

          // Store token in state
          setJwt(response.token);
          setIsLoading(false);

          // Cache the token with a shorter expiry time (15 minutes)
          const expiresAt = new Date();
          expiresAt.setMinutes(expiresAt.getMinutes() + 15);
          try {
            // sessionStorage.setItem(
            //   sessionKey,
            //   JSON.stringify({
            //     token: response.token,
            //     expiresAt: expiresAt.toISOString(),
            //   }),
            // );
            console.log("JWT token cached in session storage");
          } catch (e) {
            console.error("Error caching token:", e);
            // Not a critical error, can continue without caching
          }

          // Reset retry counter on success
          tokenRetryCountRef.current = 0;
        } else {
          console.error("Error in JWT response:", response);
          throw new Error(response.error || "Failed to generate JWT token");
        }
      } catch (error) {
        console.error("Error fetching JWT token:", error);

        // Increment retry counter
        tokenRetryCountRef.current++;

        if (tokenRetryCountRef.current < maxRetries) {
          // Clear any existing timeout
          if (retryTimeout) clearTimeout(retryTimeout);

          // Try again with exponential backoff
          const backoffTime =
            1500 * Math.pow(1.5, tokenRetryCountRef.current - 1); // 1.5s, 2.25s, 3.4s...
          console.log(
            `Will retry in ${backoffTime}ms (attempt ${tokenRetryCountRef.current}/${maxRetries})`,
          );

          toast({
            title: "Connection issue detected",
            description: `Retrying in ${(backoffTime / 1000).toFixed(1)} seconds... (${tokenRetryCountRef.current}/${maxRetries})`,
          });

          retryTimeout = setTimeout(fetchJwtToken, backoffTime);
          return;
        }

        // If all retries failed, show error
        setHasError(true);
        setIsLoading(false);

        // Check for common error types and provide helpful messages
        if (error instanceof Error) {
          if (
            error.message.includes("administrator command") ||
            error.message.includes("terminating connection")
          ) {
            setErrorMessage(
              "Connection issue detected. Please try refreshing the page or opening in a new window.",
            );
          } else if (
            error.message.includes("network") ||
            error.message.includes("failed to fetch")
          ) {
            setErrorMessage(
              "Network connection issue. Please check your internet connection and try again.",
            );
          } else {
            setErrorMessage(
              `Authentication issue detected: ${error.message}. Please click "Refresh Authentication" below.`,
            );
          }
        } else {
          setErrorMessage(
            "Meeting authentication failed. Please try refreshing your authentication or opening in a new window.",
          );
        }
      }
    };

    // Start the fetch process if we don't have a token or if a refresh was requested
    if (!jwt || isLoading) {
      fetchJwtToken();
    }

    // Cleanup timeout on unmount
    return () => {
      if (retryTimeout) clearTimeout(retryTimeout);
    };
  }, [roomName, displayName, isHost, toast, jwt, isLoading]);

  // JaaS configuration
  const configOverwrite = {
    prejoinPageEnabled: false,
    disableDeepLinking: true,
    startWithAudioMuted: !isHost,
    startWithVideoMuted: !isHost,
    disableThirdPartyRequests: false,
    analytics: { disabled: true },
    enableNoAudioDetection: false,
    enableNoisyMicDetection: false,
    enableIframeAPI: true,
  };

  const interfaceConfigOverwrite = {
    SHOW_JITSI_WATERMARK: false,
    SHOW_WATERMARK_FOR_GUESTS: false,
    DEFAULT_REMOTE_DISPLAY_NAME: "Participant",
    TOOLBAR_BUTTONS: [
      "microphone",
      "camera",
      "closedcaptions",
      "desktop",
      "fullscreen",
      "fodeviceselection",
      "hangup",
      "profile",
      "chat",
      "recording",
      "livestreaming",
      "settings",
      "raisehand",
      "videoquality",
      "filmstrip",
      "invite",
      "feedback",
      "stats",
      "tileview",
      "select-background",
      "download",
      "help",
      "security",
      // Removed potentially problematic buttons: 'etherpad', 'sharedvideo', 'shortcuts', 'mute-everyone', 'toggle-camera'
    ],
  };

  // User info object - required for JaaS
  // While the React SDK type requires email, the JaaS documentation shows it's optional
  // We'll provide a placeholder email to satisfy the type requirement
  const userInfo: JitsiUserInfo = {
    displayName,
    email: "user@example.com", // Adding placeholder email to satisfy React SDK types
  };

  // Log information about the environment variables
  console.log(`JaaS App ID available: ${Boolean(jaasAppId)}`);
  console.log(`JaaS JWT available: ${Boolean(jwt)}`);

  // Define the spinner component
  // Need to use any to satisfy JaaS API requirements
  const Spinner: any = () => (
    <div className="flex flex-col items-center justify-center">
      <Loader2 className="h-10 w-10 animate-spin mb-4 text-blue-600" />
      <p className="text-lg font-medium">Loading meeting room...</p>
    </div>
  );

  const handleApiReady = (api: any) => {
    console.log("Jitsi API is ready");
    apiRef.current = api;
    setIsLoading(false);

    // Set up event listeners
    api.addListener("videoConferenceJoined", handleJoined);
    api.addListener("videoConferenceLeft", handleLeft);
    api.addListener("participantJoined", handleParticipantJoined);
    api.addListener("participantLeft", handleParticipantLeft);
    api.addListener("transcriptionEnabled", handleTranscriptionEnabled);
    api.addListener("transcriptionDisabled", handleTranscriptionDisabled);
    api.addListener("transcribing", handleTranscribing);
    api.addListener("transcribed", handleTranscribed);

    // Connection event handlers
    api.addListener("connectionEstablished", () => {
      console.log("Jitsi connection established");
    });

    api.addListener("connectionFailed", (error: any) => {
      console.error("Jitsi connection failed:", error);
      setHasError(true);
      setErrorMessage(
        "Failed to connect to the meeting. Please check your internet connection and try again.",
      );
    });

    api.addListener("videoConferenceJoinFailed", (error: any) => {
      console.error("Failed to join video conference:", error);

      // Log detailed debugging information
      console.log("Debug Info:");
      console.log("- Room name:", roomName);
      console.log("- JaaS App ID length:", jaasAppId ? jaasAppId.length : 0);
      console.log(
        "- JaaS App ID prefix:",
        jaasAppId ? jaasAppId.substring(0, 15) + "..." : "None",
      );
      console.log("- JWT token length:", jwt ? jwt.length : 0);
      console.log(
        "- JWT token prefix:",
        jwt ? jwt.substring(0, 15) + "..." : "None",
      );
      console.log("- Session ID:", sessionId);
      console.log("- Is Host:", isHost);

      setHasError(true);

      // Handle various error formats that might be returned
      let errorStr = "";
      if (error && typeof error.toString === "function") {
        errorStr = error.toString();
      } else if (typeof error === "string") {
        errorStr = error;
      } else if (error && error.message) {
        errorStr = error.message;
      } else if (error && error.error) {
        errorStr = error.error.toString();
      }

      console.log("- Error string:", errorStr);

      // Check for specific authentication-related errors
      if (errorStr.includes("kid") && errorStr.includes("sub")) {
        // Specific handling for the "key ID (kid) does not match sub" error
        console.log(
          "Detected critical JWT header/payload mismatch error - kid does not match sub",
        );
        setErrorMessage(
          "Authentication error: The meeting authentication token has a format issue. We will automatically refresh your credentials.",
        );

        // Explicitly trigger the auto-recovery
        const sessionKey = `jitsi_token_${roomName}_${displayName}`;
        sessionStorage.removeItem(sessionKey);
        toast({
          title: "Token format issue detected",
          description:
            "Automatically refreshing your credentials to fix the token format...",
        });

        // Schedule a retry with a new token
        setTimeout(() => {
          setHasError(false);
          setIsLoading(true);
          setJwt(undefined); // Clear the JWT to force a fresh token fetch
        }, 1500);
      } else if (
        errorStr.includes("not-allowed") ||
        errorStr.includes("not allowed") ||
        errorStr.toLowerCase().includes("authentication") ||
        errorStr.includes("permission")
      ) {
        setErrorMessage(
          "Authentication error: You are not allowed to join this meeting. Your credentials will be automatically refreshed.",
        );

        // Explicitly trigger the auto-recovery
        const sessionKey = `jitsi_token_${roomName}_${displayName}`;
        sessionStorage.removeItem(sessionKey);
        toast({
          title: "Authentication issue detected",
          description: "Automatically refreshing your credentials...",
        });

        // Schedule a retry with a new token
        setTimeout(() => {
          setHasError(false);
          setIsLoading(true);
          setJwt(undefined); // Clear the JWT to force a fresh token fetch
        }, 1500);
      } else if (
        errorStr.includes("connection failed") ||
        errorStr.includes("network")
      ) {
        setErrorMessage(
          "Connection to the meeting service failed. Please check your internet connection and try again.",
        );
      } else if (errorStr.includes("timeout")) {
        setErrorMessage(
          "The connection timed out. Please check your internet connection and try again.",
        );
      } else {
        setErrorMessage(
          'Failed to join the meeting room. Please try using the "Refresh Authentication" button below.',
        );
      }
    });

    // Additional error handler for auth errors
    api.addListener("participantKicked", (error: any) => {
      console.error("Participant kicked:", error);
      setHasError(true);
      setErrorMessage(
        "You were removed from the meeting due to authentication issues.",
      );
    });
  };

  // Automatically save transcript when meeting ends
  const autoSaveTranscriptAndClose = async () => {
    // Only attempt to save if there's actual transcript content
    if (transcriptText.trim()) {
      try {
        console.log("Auto-saving transcript before closing meeting...");
        const response = await apiRequest(
          `/api/transcripts/${sessionId}/jitsi`,
          {
            method: "POST",
            body: JSON.stringify({
              transcriptText,
              displayNames: participantNames,
            }),
          },
        );

        if (response.success) {
          toast({
            title: "Transcript Saved",
            description: "Meeting transcript was automatically saved.",
            variant: "default",
          });
        } else {
          console.error("Error auto-saving transcript:", response.error);
          toast({
            title: "Warning",
            description:
              "Unable to automatically save transcript. Please try saving manually.",
            variant: "destructive",
          });
        }
      } catch (error) {
        console.error("Exception saving transcript:", error);
        toast({
          title: "Error",
          description: "Failed to save meeting transcript automatically.",
          variant: "destructive",
        });
      }
    }

    // After saving transcript (or trying to), proceed with closing
    try {
      // Try onClose first, then onEnd as fallback
      if (typeof onClose === "function") {
        onClose();
      } else if (typeof onEnd === "function") {
        onEnd();
      } else {
        throw new Error("No close or end handler available");
      }
    } catch (error) {
      console.error("Error in close/end handler:", error);
      // If we can't close properly through the callbacks, use direct navigation
      try {
        // First try using window.location for maximum reliability
        window.location.href = "/coaching/sessions";
      } catch (navError) {
        console.error("Failed direct navigation:", navError);
        // If all else fails, show a message to the user
        setHasError(true);
        setErrorMessage(
          "Meeting ended but unable to close. Please return to dashboard manually.",
        );
      }
    }
  };

  const sendFeedbackEmail = async () => {
    try {
      const response = await apiRequest(`/api/feedback/send`, {
        method: "POST",
        body: JSON.stringify({
          sessionId,
          feedbackUrl: `${window.location.origin}/feedback?sid=${sessionId}`,
        }),
      });

      if (response.success) {
        console.log("Feedback email sent successfully", response?.message);
      } else {
        throw new Error(
          response?.error ||
            response?.message ||
            "Failed to send feedback email",
        );
      }
    } catch (error) {
      console.error("Error sending feedback email:", error);
    }
  };
  const handleReadyToClose = () => {
    // When Jitsi signals it's ready to close, save transcript and close
    autoSaveTranscriptAndClose();
  };

  const handleJoined = (event: any) => {
    console.log("Joined meeting", event);
    setParticipantNames((prev) => [...prev, displayName]);
  };

  const handleLeft = () => {
    console.log("Left meeting");
    // When user leaves meeting, save transcript and close
    autoSaveTranscriptAndClose();
    sendFeedbackEmail();
  };

  const handleParticipantJoined = (event: any) => {
    console.log("Participant joined", event);
    if (event.displayName) {
      setParticipantNames((prev) => [...prev, event.displayName]);
    }
  };

  const handleParticipantLeft = (event: any) => {
    console.log("Participant left", event);
    if (event.displayName) {
      setParticipantNames((prev) =>
        prev.filter((name) => name !== event.displayName),
      );
    }
  };

  const handleTranscriptionEnabled = () => {
    console.log("Transcription enabled");
    setIsRecording(true);
  };

  const handleTranscriptionDisabled = () => {
    console.log("Transcription disabled");
    setIsRecording(false);
  };

  const handleTranscribing = (event: any) => {
    console.log("Transcribing:", event);
    if (event && event.transcription) {
      setTranscriptText((prev) => prev + "\n" + formatTranscriptEntry(event));
    }
  };

  const handleTranscribed = (event: any) => {
    console.log("Transcribed:", event);
    if (event && event.transcription) {
      setTranscriptText((prev) => prev + "\n" + formatTranscriptEntry(event));
    }
  };

  const formatTranscriptEntry = (event: any) => {
    const timestamp = new Date().toLocaleTimeString();
    const name = event.participantName || "Unknown";
    return `[${timestamp}] ${name}: ${event.transcription}`;
  };

  const saveTranscript = async () => {
    if (!transcriptText.trim()) {
      toast({
        title: "No transcript",
        description: "There is no transcript data to save.",
        variant: "destructive",
      });
      return;
    }

    try {
      const response = await apiRequest(`/api/transcripts/${sessionId}/jitsi`, {
        method: "POST",
        body: JSON.stringify({
          transcriptText,
          displayNames: participantNames,
        }),
      });

      if (response.success) {
        toast({
          title: "Success",
          description: "Meeting transcript saved successfully.",
          variant: "default",
        });
      } else {
        throw new Error(response.error || "Failed to save transcript");
      }
    } catch (error) {
      console.error("Error saving transcript:", error);
      toast({
        title: "Error",
        description: "Failed to save meeting transcript.",
        variant: "destructive",
      });
    }
  };

  const toggleTranscription = () => {
    const api = apiRef.current;
    if (!api) return;

    if (isRecording) {
      api.executeCommand("toggleTranscribingEnabled");
    } else {
      api.executeCommand("startTranscribing");
    }
  };

  const saveManualTranscript = () => {
    const manualText = prompt("Enter the meeting transcript:");
    if (manualText) {
      setTranscriptText(manualText);
      saveTranscript();
    }
  };

  // Open in new window
  const openInNewWindow = () => {
    const url = `https://8x8.vc/${jaasAppId}/${roomName}`;
    window.open(url, "_blank");
  };

  if (hasError) {
    return (
      <div
        className="flex flex-col items-center justify-center bg-background rounded-md p-6 shadow-sm border border-border"
        style={{ height }}
      >
        <Alert variant="destructive" className="mb-4 max-w-lg">
          <AlertCircle className="h-5 w-5" />
          <AlertTitle>Authentication Issue</AlertTitle>
          <AlertDescription className="mt-2">{errorMessage}</AlertDescription>
        </Alert>

        <div className="text-sm text-muted-foreground mb-6 p-4 bg-muted rounded-md w-full max-w-lg">
          <p className="font-medium mb-2">
            The "not allowed to join this call" error is a known issue with
            Jitsi authentication that can happen even with valid credentials.
          </p>
          <p>
            We'll automatically attempt to refresh your authentication and
            reconnect.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6 w-full max-w-lg">
          <Button
            onClick={() => {
              const sessionKey = `jitsi_token_${roomName}_${displayName}`;
              sessionStorage.removeItem(sessionKey);
              setJwt(undefined);
              setHasError(false);
              setIsLoading(true);
              toast({
                title: "Refreshing authentication",
                description: "Generating new credentials for your meeting...",
              });
            }}
            variant="default"
            className="flex items-center justify-center"
            size="lg"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh Authentication
          </Button>

          <Button
            onClick={openInNewWindow}
            variant="outline"
            className="flex items-center justify-center"
            size="lg"
          >
            <ExternalLink className="h-4 w-4 mr-2" />
            Open in New Window
          </Button>
        </div>

        <div className="flex flex-col w-full max-w-lg">
          <p className="text-xs text-muted-foreground mb-2">
            Advanced debug information:
          </p>
          <div className="text-xs text-muted-foreground mb-4 p-3 bg-muted rounded-md w-full font-mono">
            <p>Room: {roomName}</p>
            <p>Session ID: {sessionId}</p>
            <p>App ID: {jaasAppId ? "✓ Available" : "✗ Missing"}</p>
            <p>
              JWT: {jwt ? "✓ Present" : "✗ Missing"} (Length:{" "}
              {jwt ? jwt.length : 0})
            </p>
            <p>
              User: {displayName} (Host: {isHost ? "Yes" : "No"})
            </p>
          </div>
        </div>

        <Button
          onClick={() => {
            try {
              // Try onClose first, then onEnd as fallback
              if (typeof onClose === "function") {
                onClose();
              } else if (typeof onEnd === "function") {
                onEnd();
              } else {
                // Navigate directly to coaching sessions page
                window.location.href = "/coaching/sessions";
              }
            } catch (error) {
              console.error("Error in error state navigation:", error);
              // Last resort fallback: try history
              try {
                window.history.back();
              } catch (backError) {
                console.error("History back failed:", backError);
                alert(
                  "Please navigate to the Coaching Sessions page manually.",
                );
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

  // If JaaS App ID is not available, show error
  if (!jaasAppId) {
    return (
      <div
        className="flex flex-col items-center justify-center bg-background rounded-md p-6 shadow-sm border border-border"
        style={{ height }}
      >
        <Alert variant="destructive" className="mb-4 max-w-lg">
          <AlertCircle className="h-5 w-5" />
          <AlertTitle>Configuration Error</AlertTitle>
          <AlertDescription className="mt-2">
            The In-App Meeting integration is not properly configured. The
            application is missing the VITE_JAAS_APP_ID environment variable.
          </AlertDescription>
        </Alert>

        <div className="text-sm text-muted-foreground mb-6 p-4 bg-muted rounded-md w-full max-w-lg">
          <p className="font-medium mb-2">Administrator Action Required</p>
          <p>
            Please contact your system administrator to set up the Jitsi video
            conferencing integration. In the meantime, you can return to the
            coaching sessions dashboard.
          </p>
        </div>

        <Button
          onClick={() => {
            try {
              // Try onClose first, then onEnd as fallback
              if (typeof onClose === "function") {
                onClose();
              } else if (typeof onEnd === "function") {
                onEnd();
              } else {
                // Navigate directly to coaching sessions page
                window.location.href = "/coaching/sessions";
              }
            } catch (error) {
              console.error("Error in config error state navigation:", error);
              // Try backup navigation methods
              try {
                window.history.back();
              } catch (backError) {
                console.error("History back failed:", backError);
                alert(
                  "Please navigate to the Coaching Sessions page manually.",
                );
              }
            }
          }}
          variant="default"
          className="mt-4"
          size="lg"
        >
          Return to Sessions Dashboard
        </Button>
      </div>
    );
  }

  // Modified approach to handle direct connection to Jitsi
  const handleExternalAuth = useCallback(() => {
    // Force a new token to be generated
    const sessionKey = `jitsi_token_${roomName}_${displayName}`;
    sessionStorage.removeItem(sessionKey);

    toast({
      title: "Refreshing authentication",
      description: "Attempting to authenticate with Jitsi again...",
    });

    // Initiate the token fetch again
    setIsLoading(true);
    setHasError(false);

    // The useEffect will automatically fetch a new token with the next render
  }, [roomName, displayName, toast]);

  // If we've had an authentication error but we have a token, we might need to force a new token
  useEffect(() => {
    // Look for any error message about authentication or "not allowed"
    const isAuthError =
      hasError &&
      (errorMessage.includes("not allowed to join") ||
        errorMessage.includes("Authentication failed") ||
        errorMessage.includes("not-allowed") ||
        errorMessage.includes("authentication"));

    if (isAuthError && jwt) {
      console.log(
        "Authentication error detected while having a token, attempting automatic recovery",
      );

      // Display a toast about the retry attempt
      toast({
        title: "Authentication issue detected",
        description: "Automatically attempting to refresh your credentials...",
      });

      // Clear any cached tokens immediately
      const sessionKey = `jitsi_token_${roomName}_${displayName}`;
      try {
        console.log("Clearing cached token due to auth error");
        sessionStorage.removeItem(sessionKey);
      } catch (e) {
        console.error("Error clearing cached token:", e);
      }

      // Force token refresh with slight delay to avoid race conditions
      const timer = setTimeout(() => {
        handleExternalAuth();
      }, 1000);

      return () => clearTimeout(timer);
    }
  }, [
    hasError,
    errorMessage,
    jwt,
    toast,
    handleExternalAuth,
    roomName,
    displayName,
  ]);

  return (
    <div className="flex flex-col h-full">
      {isLoading && (
        <div className="flex flex-col items-center justify-center h-full">
          <Loader2 className="h-10 w-10 animate-spin mb-4 text-primary" />
          <p className="text-lg font-medium">Loading meeting room...</p>
          <p className="text-sm text-muted-foreground mt-2">
            Please wait while we connect to the In-App Meeting
          </p>
        </div>
      )}

      {!isLoading && !hasError && jwt && (
        <div className={`h-full ${isLoading ? "hidden" : "block"}`}>
          <JaaSMeeting
            appId={jaasAppId}
            roomName={roomName}
            jwt={jwt}
            configOverwrite={configOverwrite}
            interfaceConfigOverwrite={interfaceConfigOverwrite}
            userInfo={userInfo}
            onApiReady={handleApiReady}
            onReadyToClose={handleReadyToClose}
            getIFrameRef={(node) => {
              // The type definition in the SDK seems incorrect
              // It expects an HTMLDivElement but we need to set iframe styles
              if (node) {
                // Find the iframe inside the container if it exists
                const iframe = node.querySelector("iframe");
                if (iframe) {
                  iframe.style.height = height;
                  iframe.style.width = width;
                  iframe.style.borderRadius = "0";
                  iframe.style.border = "none";
                }
              }
            }}
            spinner={Spinner}
          />
        </div>
      )}
      {!isLoading && (
        <div className="flex flex-col space-y-4">
          <div className="flex flex-row space-x-2 justify-end">
            {isHost && (
              <>
                <Button
                  onClick={toggleTranscription}
                  variant={isRecording ? "destructive" : "default"}
                >
                  {isRecording ? "Stop Transcription" : "Start Transcription"}
                </Button>

                <Button
                  onClick={saveTranscript}
                  disabled={!transcriptText.trim()}
                >
                  Save Transcript
                </Button>

                <Button onClick={saveManualTranscript} variant="outline">
                  Manual Transcript
                </Button>
              </>
            )}

            {/* <Button
              onClick={() => {
                // End the meeting through Jitsi API
                if (apiRef.current) apiRef.current.executeCommand("hangup");

                // Auto-save transcript and close properly
                autoSaveTranscriptAndClose();
              }}
              variant="destructive"
            >
              End Meeting
            </Button> */}
          </div>
        </div>
      )}
    </div>
  );
};

export default JitsiMeeting;
