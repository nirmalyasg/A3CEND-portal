import { useRef, useState, useCallback, useEffect, Suspense, lazy } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Mic, MicOff, Volume2, Loader2, User, MessageSquare } from "lucide-react";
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

function AvatarLoading() {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-b from-gray-700 to-gray-800 z-10">
      <Loader2 className="h-12 w-12 animate-spin text-blue-500 mb-4" />
      <p className="text-gray-300">Loading 3D Avatar...</p>
      <p className="text-gray-500 text-sm mt-2">This may take a moment</p>
    </div>
  );
}

function AvatarError({ error, resetErrorBoundary }: { error: Error; resetErrorBoundary: () => void }) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-b from-gray-700 to-gray-800 p-4 z-10">
      <div className="w-20 h-20 rounded-full bg-red-900/30 flex items-center justify-center mb-4">
        <User className="w-10 h-10 text-red-400" />
      </div>
      <p className="text-red-400 text-sm text-center mb-2">Avatar failed to load</p>
      <p className="text-gray-500 text-xs text-center mb-4 max-w-xs">{error.message}</p>
      <Button size="sm" variant="outline" onClick={resetErrorBoundary}>
        Try Again
      </Button>
    </div>
  );
}

export default function AvatarTestPage() {
  const avatarRef = useRef<any>(null);
  const recognitionRef = useRef<any>(null);
  
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isAvatarReady, setIsAvatarReady] = useState(false);
  const [avatarKey, setAvatarKey] = useState(0);
  const [transcript, setTranscript] = useState("");
  const [conversation, setConversation] = useState<Array<{role: string, text: string}>>([]);
  const [error, setError] = useState<string | null>(null);
  const [speechSupported, setSpeechSupported] = useState(true);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    
    if (!SpeechRecognition) {
      setError("Speech recognition is not supported in this browser. Please use Chrome.");
      setSpeechSupported(false);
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
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.0;
      utterance.pitch = 1.0;
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utterance);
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
        const errorText = await response.text();
        console.error("API error response:", errorText);
        throw new Error(`API error: ${response.status}`);
      }

      const data = await response.json();
      const aiResponse = data.response;

      setConversation(prev => [...prev, { role: "assistant", text: aiResponse }]);
      setIsSpeaking(true);
      
      if (avatarRef.current && isAvatarReady) {
        try {
          avatarRef.current.speakText(aiResponse, {
            lipsyncLang: 'en',
            onSpeechEnd: () => setIsSpeaking(false)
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
    
    setTimeout(() => {
      if (avatarRef.current) {
        avatarRef.current.speakText("Hello! I'm your AI practice partner. Click the microphone and speak to me.", {
          lipsyncLang: 'en',
          onSpeechEnd: () => setIsSpeaking(false)
        });
        setIsSpeaking(true);
      }
    }, 1000);
  };

  const handleAvatarError = (err: any) => {
    console.error("Avatar component error:", err);
  };

  const resetAvatar = () => {
    setIsAvatarReady(false);
    setAvatarKey(prev => prev + 1);
  };

  const stopSpeaking = () => {
    if (avatarRef.current) {
      avatarRef.current.stopSpeaking?.();
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-900 to-gray-800 text-white p-4">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-center mb-6" data-testid="page-title">
          AI Avatar Test Page
        </h1>
        <p className="text-gray-400 text-center mb-8">
          Test the 3D Talking Avatar with voice conversation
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
                <MessageSquare className="h-5 w-5" />
                3D Avatar
                {isAvatarReady && <span className="text-xs text-green-400 ml-2">Ready</span>}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div 
                className="relative w-full aspect-square bg-gradient-to-b from-blue-900/30 to-gray-800 rounded-lg overflow-hidden"
                style={{ minHeight: '400px' }}
                data-testid="avatar-container"
              >
                <ErrorBoundary
                  FallbackComponent={AvatarError}
                  onReset={resetAvatar}
                  resetKeys={[avatarKey]}
                >
                  <Suspense fallback={<AvatarLoading />}>
                    <SimpleTalkingAvatar
                      key={avatarKey}
                      ref={avatarRef}
                      avatarUrl="https://models.readyplayer.me/64bfa15f0e72c63d7c3934a6.glb"
                      avatarBody="F"
                      mood="happy"
                      ttsService="edge"
                      ttsVoice="en-US-AriaNeural"
                      ttsLang="en"
                      showFullAvatar={false}
                      cameraView="upper"
                      bodyMovement="idle"
                      movementIntensity={0.3}
                      onReady={handleAvatarReady}
                      onError={handleAvatarError}
                      onSpeechEnd={() => setIsSpeaking(false)}
                      style={{ width: '100%', height: '100%' }}
                    />
                  </Suspense>
                </ErrorBoundary>
                
                {!isAvatarReady && (
                  <AvatarLoading />
                )}
              </div>

              <div className="mt-4 flex flex-col items-center gap-4">
                <div className="flex gap-2 w-full max-w-xs">
                  <Button
                    size="lg"
                    variant={isListening ? "destructive" : "default"}
                    onClick={toggleListening}
                    disabled={isProcessing || isSpeaking || !speechSupported || !isAvatarReady}
                    className="flex-1"
                    data-testid="mic-button"
                  >
                    {isListening ? (
                      <>
                        <MicOff className="h-5 w-5 mr-2" />
                        Stop
                      </>
                    ) : (
                      <>
                        <Mic className="h-5 w-5 mr-2" />
                        Speak
                      </>
                    )}
                  </Button>
                  
                  {isSpeaking && (
                    <Button
                      size="lg"
                      variant="outline"
                      onClick={stopSpeaking}
                      data-testid="stop-speaking-button"
                    >
                      <Volume2 className="h-5 w-5" />
                    </Button>
                  )}
                </div>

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
                      Avatar speaking...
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
                  <div className="text-gray-500 text-center py-8">
                    <Mic className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>Wait for avatar to load, then speak</p>
                    <p className="text-sm mt-2">Try: "Hello, how are you?"</p>
                  </div>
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
                        {msg.role === "user" ? "You" : "AI Avatar"}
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
          <p>Using: @sage-rsc/talking-head-react + Ready Player Me Avatar</p>
          <p className="mt-1">TTS: Microsoft Edge Neural Voice (en-US-AriaNeural)</p>
        </div>
      </div>
    </div>
  );
}
