import { useRef, useState, useCallback, useEffect } from "react";
import { SimpleTalkingAvatar } from "@sage-rsc/talking-head-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Mic, MicOff, Volume2, Loader2 } from "lucide-react";

declare global {
  interface Window {
    webkitSpeechRecognition: any;
    SpeechRecognition: any;
  }
}

export default function AvatarTestPage() {
  const avatarRef = useRef<any>(null);
  const recognitionRef = useRef<any>(null);
  
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isAvatarReady, setIsAvatarReady] = useState(false);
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
      
      if (avatarRef.current && isAvatarReady) {
        setIsSpeaking(true);
        avatarRef.current.speakText(aiResponse, {
          onSpeechEnd: () => {
            setIsSpeaking(false);
          }
        });
      }
    } catch (err: any) {
      console.error("Error getting AI response:", err);
      setError(err.message || "Failed to get AI response");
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
        avatarRef.current.speakText("Hello! I'm your AI assistant. Click the microphone button and speak to me.", {
          onSpeechEnd: () => {
            setIsSpeaking(false);
          }
        });
        setIsSpeaking(true);
      }
    }, 500);
  };

  const handleAvatarError = (err: any) => {
    console.error("Avatar error:", err);
    setError("Avatar failed to load. Please refresh the page.");
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-900 to-gray-800 text-white p-4">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-center mb-6" data-testid="page-title">
          AI Avatar Test Page
        </h1>
        <p className="text-gray-400 text-center mb-8">
          Test the Sage Talking Head React avatar with speech recognition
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
                Avatar
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div 
                className="relative w-full aspect-square bg-gradient-to-b from-gray-700 to-gray-800 rounded-lg overflow-hidden"
                data-testid="avatar-container"
              >
                {!isAvatarReady && (
                  <div className="absolute inset-0 flex items-center justify-center z-10">
                    <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
                    <span className="ml-2 text-gray-400">Loading avatar...</span>
                  </div>
                )}
                <SimpleTalkingAvatar
                  ref={avatarRef}
                  avatarUrl="https://models.readyplayer.me/64bfa15f0e72c63d7c3934a6.glb"
                  avatarBody="F"
                  mood="happy"
                  ttsService="edge"
                  ttsVoice="en-US-AriaNeural"
                  ttsLang="en"
                  showFullAvatar={false}
                  cameraView="upper"
                  bodyMovement="gesturing"
                  movementIntensity={0.5}
                  onReady={handleAvatarReady}
                  onError={handleAvatarError}
                  onSpeechEnd={() => setIsSpeaking(false)}
                />
              </div>

              <div className="mt-4 flex flex-col items-center gap-4">
                <Button
                  size="lg"
                  variant={isListening ? "destructive" : "default"}
                  onClick={toggleListening}
                  disabled={isProcessing || isSpeaking || !isAvatarReady}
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
                      {isProcessing ? "Processing..." : isSpeaking ? "Avatar Speaking..." : "Start Speaking"}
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
                  <p className="text-gray-500 text-center py-8">
                    Start speaking to begin the conversation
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
          <p>Using: @sage-rsc/talking-head-react with Edge TTS</p>
          <p className="mt-1">Avatar: Ready Player Me GLB Model</p>
        </div>
      </div>
    </div>
  );
}
