import { useRef, useState, useCallback, useEffect, Suspense, lazy } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Mic, MicOff, Volume2, Loader2, User } from "lucide-react";
import { ErrorBoundary } from "react-error-boundary";

const SimpleTalkingAvatar = lazy(() => 
  import("@sage-rsc/talking-head-react").then(mod => ({ default: mod.SimpleTalkingAvatar }))
);

declare global {
  interface Window {
    webkitSpeechRecognition: any;
    SpeechRecognition: any;
  }
}

function AvatarFallback() {
  return (
    <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-b from-gray-700 to-gray-800">
      <div className="w-24 h-24 rounded-full bg-gray-600 flex items-center justify-center mb-4">
        <User className="w-12 h-12 text-gray-400" />
      </div>
      <p className="text-gray-400 text-sm">Loading avatar...</p>
      <Loader2 className="h-6 w-6 animate-spin text-blue-500 mt-2" />
    </div>
  );
}

function AvatarErrorFallback({ error, resetErrorBoundary }: { error: Error; resetErrorBoundary: () => void }) {
  return (
    <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-b from-gray-700 to-gray-800 p-4">
      <div className="w-24 h-24 rounded-full bg-red-900/30 flex items-center justify-center mb-4">
        <User className="w-12 h-12 text-red-400" />
      </div>
      <p className="text-red-400 text-sm text-center mb-2">Avatar failed to load</p>
      <p className="text-gray-500 text-xs text-center mb-4">{error.message}</p>
      <Button size="sm" variant="outline" onClick={resetErrorBoundary}>
        Try Again
      </Button>
    </div>
  );
}

function AvatarWrapper({ 
  avatarRef, 
  onReady, 
  onError, 
  onSpeechEnd 
}: { 
  avatarRef: React.RefObject<any>;
  onReady: () => void;
  onError: (err: any) => void;
  onSpeechEnd: () => void;
}) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setMounted(true), 100);
    return () => clearTimeout(timer);
  }, []);

  if (!mounted) {
    return <AvatarFallback />;
  }

  return (
    <SimpleTalkingAvatar
      ref={avatarRef}
      avatarBody="F"
      mood="happy"
      ttsService="edge"
      ttsVoice="en-US-AriaNeural"
      ttsLang="en"
      showFullAvatar={false}
      cameraView="upper"
      bodyMovement="idle"
      movementIntensity={0.3}
      onReady={onReady}
      onError={onError}
      onSpeechEnd={onSpeechEnd}
    />
  );
}

export default function AvatarTestPage() {
  const avatarRef = useRef<any>(null);
  const recognitionRef = useRef<any>(null);
  
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isAvatarReady, setIsAvatarReady] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [conversation, setConversation] = useState<Array<{role: string, text: string}>>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    
    if (!SpeechRecognition) {
      setError("Speech recognition is not supported in this browser. Please use Chrome.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    recognition.onresult = (event: any) => {
      const current = event.resultIndex;
      const result = event.results[current];
      const transcriptText = result[0].transcript;
      setTranscript(transcriptText);
      
      if (result.isFinal) {
        handleUserInput(transcriptText);
      }
    };

    recognition.onerror = (event: any) => {
      console.error("Speech recognition error:", event.error);
      setIsListening(false);
      if (event.error !== "no-speech") {
        setError(`Speech recognition error: ${event.error}`);
      }
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
    };
  }, []);

  const speakWithBrowserTTS = (text: string) => {
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.0;
      utterance.pitch = 1.0;
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utterance);
    } else {
      setIsSpeaking(false);
    }
  };

  const handleUserInput = async (userText: string) => {
    if (!userText.trim()) return;
    
    setConversation(prev => [...prev, { role: "user", text: userText }]);
    setTranscript("");
    setIsProcessing(true);
    setError(null);

    try {
      const response = await fetch("/api/avatar/chat-response", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          message: userText,
          conversationHistory: conversation.slice(-6)
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to get response");
      }

      const data = await response.json();
      const aiResponse = data.response;

      setConversation(prev => [...prev, { role: "assistant", text: aiResponse }]);
      setIsSpeaking(true);
      
      if (avatarRef.current && isAvatarReady && !avatarError) {
        try {
          avatarRef.current.speakText(aiResponse, {
            onSpeechEnd: () => {
              setIsSpeaking(false);
            }
          });
        } catch (speakErr) {
          console.error("Avatar speak error:", speakErr);
          speakWithBrowserTTS(aiResponse);
        }
      } else {
        speakWithBrowserTTS(aiResponse);
      }
    } catch (err: any) {
      console.error("Error getting AI response:", err);
      setError(err.message || "Failed to get AI response");
      setIsSpeaking(false);
    } finally {
      setIsProcessing(false);
    }
  };

  const toggleListening = useCallback(() => {
    if (!recognitionRef.current) return;

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      setTranscript("");
      setError(null);
      recognitionRef.current.start();
      setIsListening(true);
    }
  }, [isListening]);

  const handleAvatarReady = () => {
    console.log("Avatar is ready!");
    setIsAvatarReady(true);
    setAvatarError(false);
  };

  const handleAvatarError = (err: any) => {
    console.error("Avatar error:", err);
    setAvatarError(true);
  };

  const handleAvatarBoundaryError = (error: Error) => {
    console.error("Avatar boundary error:", error);
    setAvatarError(true);
  };

  const resetAvatarError = () => {
    setAvatarError(false);
    setIsAvatarReady(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-900 to-gray-800 text-white p-4">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-center mb-6" data-testid="page-title">
          AI Avatar Test Page
        </h1>
        <p className="text-gray-400 text-center mb-8">
          Test voice conversation with AI - speak and get responses
        </p>

        {error && (
          <div className="bg-red-500/20 border border-red-500 text-red-200 px-4 py-3 rounded-lg mb-6" data-testid="error-message">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="bg-gray-800 border-gray-700">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Volume2 className="h-5 w-5" />
                Avatar {avatarError && <span className="text-xs text-yellow-400">(fallback mode)</span>}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div 
                className="relative w-full aspect-square bg-gradient-to-b from-gray-700 to-gray-800 rounded-lg overflow-hidden"
                data-testid="avatar-container"
              >
                <ErrorBoundary
                  FallbackComponent={AvatarErrorFallback}
                  onError={handleAvatarBoundaryError}
                  onReset={resetAvatarError}
                >
                  <Suspense fallback={<AvatarFallback />}>
                    <AvatarWrapper
                      avatarRef={avatarRef}
                      onReady={handleAvatarReady}
                      onError={handleAvatarError}
                      onSpeechEnd={() => setIsSpeaking(false)}
                    />
                  </Suspense>
                </ErrorBoundary>
              </div>

              <div className="mt-4 flex flex-col items-center gap-4">
                <Button
                  size="lg"
                  variant={isListening ? "destructive" : "default"}
                  onClick={toggleListening}
                  disabled={isProcessing || isSpeaking}
                  className="w-full max-w-xs"
                  data-testid="mic-button"
                >
                  {isListening ? (
                    <>
                      <MicOff className="h-5 w-5 mr-2" />
                      Stop Listening
                    </>
                  ) : (
                    <>
                      <Mic className="h-5 w-5 mr-2" />
                      {isProcessing ? "Processing..." : isSpeaking ? "Speaking..." : "Start Speaking"}
                    </>
                  )}
                </Button>

                {transcript && (
                  <div className="w-full bg-gray-700 rounded-lg p-3" data-testid="live-transcript">
                    <p className="text-sm text-gray-400 mb-1">You're saying:</p>
                    <p className="text-white">{transcript}</p>
                  </div>
                )}

                <div className="flex gap-2 text-sm">
                  {isListening && (
                    <span className="flex items-center text-green-400">
                      <span className="w-2 h-2 bg-green-400 rounded-full mr-2 animate-pulse" />
                      Listening...
                    </span>
                  )}
                  {isProcessing && (
                    <span className="flex items-center text-yellow-400">
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Getting response...
                    </span>
                  )}
                  {isSpeaking && (
                    <span className="flex items-center text-blue-400">
                      <Volume2 className="h-4 w-4 mr-2" />
                      Speaking...
                    </span>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gray-800 border-gray-700">
            <CardHeader>
              <CardTitle className="text-white">Conversation</CardTitle>
            </CardHeader>
            <CardContent>
              <div 
                className="h-[400px] overflow-y-auto space-y-3 pr-2"
                data-testid="conversation-history"
              >
                {conversation.length === 0 ? (
                  <p className="text-gray-500 text-center py-8">
                    Click the microphone and start speaking to begin
                  </p>
                ) : (
                  conversation.map((msg, idx) => (
                    <div
                      key={idx}
                      className={`p-3 rounded-lg ${
                        msg.role === "user"
                          ? "bg-blue-600/20 border border-blue-500/30 ml-8"
                          : "bg-gray-700 mr-8"
                      }`}
                      data-testid={`message-${msg.role}-${idx}`}
                    >
                      <p className="text-xs text-gray-400 mb-1">
                        {msg.role === "user" ? "You" : "AI Assistant"}
                      </p>
                      <p className="text-white text-sm">{msg.text}</p>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="mt-8 text-center text-gray-500 text-sm">
          <p>Voice recognition + AI responses{isAvatarReady && !avatarError ? " + 3D Avatar" : ""}</p>
          <p className="mt-1">Status: {isAvatarReady && !avatarError ? "Avatar Ready" : "Using browser TTS fallback"}</p>
        </div>
      </div>
    </div>
  );
}
