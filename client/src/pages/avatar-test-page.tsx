import { useRef, useState, useCallback, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Mic, MicOff, Volume2, Loader2, User, MessageSquare } from "lucide-react";

declare global {
  interface Window {
    webkitSpeechRecognition: any;
    SpeechRecognition: any;
  }
}

export default function AvatarTestPage() {
  const recognitionRef = useRef<any>(null);
  
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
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

  const speakText = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.0;
      utterance.pitch = 1.0;
      utterance.volume = 1.0;
      
      const voices = window.speechSynthesis.getVoices();
      const preferredVoice = voices.find(v => 
        v.name.includes('Samantha') || 
        v.name.includes('Google') || 
        v.name.includes('Microsoft') ||
        v.lang.startsWith('en')
      );
      if (preferredVoice) {
        utterance.voice = preferredVoice;
      }
      
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      
      setIsSpeaking(true);
      window.speechSynthesis.speak(utterance);
    } else {
      console.error("Speech synthesis not supported");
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
      speakText(aiResponse);
      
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

  const stopSpeaking = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-900 to-gray-800 text-white p-4">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-center mb-6" data-testid="page-title">
          AI Voice Conversation Test
        </h1>
        <p className="text-gray-400 text-center mb-8">
          Test voice-based AI conversation - speak and get spoken responses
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
                Voice Interface
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div 
                className="relative w-full aspect-square bg-gradient-to-b from-gray-700 to-gray-800 rounded-lg overflow-hidden flex flex-col items-center justify-center"
                data-testid="avatar-container"
              >
                <div className={`w-32 h-32 rounded-full flex items-center justify-center mb-4 transition-all duration-300 ${
                  isSpeaking ? 'bg-blue-600 animate-pulse scale-110' : 
                  isListening ? 'bg-green-600 animate-pulse' : 
                  isProcessing ? 'bg-yellow-600 animate-bounce' :
                  'bg-gray-600'
                }`}>
                  {isSpeaking ? (
                    <Volume2 className="w-16 h-16 text-white" />
                  ) : isListening ? (
                    <Mic className="w-16 h-16 text-white" />
                  ) : isProcessing ? (
                    <Loader2 className="w-16 h-16 text-white animate-spin" />
                  ) : (
                    <User className="w-16 h-16 text-gray-400" />
                  )}
                </div>
                <p className="text-gray-300 text-lg font-medium">
                  {isSpeaking ? "AI is speaking..." : 
                   isListening ? "Listening..." : 
                   isProcessing ? "Thinking..." : 
                   "Ready to chat"}
                </p>
              </div>

              <div className="mt-4 flex flex-col items-center gap-4">
                <div className="flex gap-2">
                  <Button
                    size="lg"
                    variant={isListening ? "destructive" : "default"}
                    onClick={toggleListening}
                    disabled={isProcessing || isSpeaking || !speechSupported}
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
                      <Volume2 className="h-5 w-5 mr-2" />
                      Stop
                    </Button>
                  )}
                </div>

                {transcript && (
                  <div className="w-full bg-gray-700 rounded-lg p-3" data-testid="live-transcript">
                    <p className="text-sm text-gray-400 mb-1">You're saying:</p>
                    <p className="text-white">{transcript}</p>
                  </div>
                )}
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
                    <p>Click "Speak" and say something</p>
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
          <p>Using: Browser Speech Recognition + OpenAI + Browser Text-to-Speech</p>
          <p className="mt-1">This tests the core voice conversation flow without the 3D avatar</p>
        </div>
      </div>
    </div>
  );
}
