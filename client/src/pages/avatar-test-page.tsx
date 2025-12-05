import { useRef, useState, useCallback, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Mic, MicOff, Volume2, Loader2, MessageSquare, StopCircle } from "lucide-react";

declare global {
  interface Window {
    webkitSpeechRecognition: any;
    SpeechRecognition: any;
  }
}

function AnimatedAvatar({ isSpeaking, isListening, isProcessing }: { 
  isSpeaking: boolean; 
  isListening: boolean;
  isProcessing: boolean;
}) {
  return (
    <div className="relative w-full h-full flex items-center justify-center">
      <div className="absolute inset-0 bg-gradient-to-b from-blue-900/20 to-purple-900/30" />
      
      <div className="relative">
        <div className={`
          w-40 h-40 rounded-full 
          bg-gradient-to-br from-blue-500 to-purple-600
          flex items-center justify-center
          shadow-2xl
          transition-all duration-300
          ${isSpeaking ? 'scale-110 animate-pulse' : ''}
          ${isListening ? 'ring-4 ring-green-400 ring-opacity-75' : ''}
          ${isProcessing ? 'animate-bounce' : ''}
        `}>
          <div className="w-36 h-36 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center">
            <div className="relative">
              <div className="w-8 h-8 bg-white rounded-full absolute -top-6 -left-8" />
              <div className="w-8 h-8 bg-white rounded-full absolute -top-6 left-4" />
              <div className="w-6 h-6 bg-gray-800 rounded-full absolute -top-5 -left-6" />
              <div className="w-6 h-6 bg-gray-800 rounded-full absolute -top-5 left-6" />
              
              <div className={`
                w-12 h-6 bg-pink-400 rounded-full absolute top-4 left-1/2 -translate-x-1/2
                transition-all duration-150
                ${isSpeaking ? 'h-8 animate-pulse' : 'h-4'}
              `} />
            </div>
          </div>
        </div>
        
        {isSpeaking && (
          <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 flex gap-1">
            {[...Array(5)].map((_, i) => (
              <div 
                key={i}
                className="w-2 bg-blue-400 rounded-full animate-pulse"
                style={{
                  height: `${Math.random() * 20 + 10}px`,
                  animationDelay: `${i * 0.1}s`
                }}
              />
            ))}
          </div>
        )}
        
        {isListening && (
          <div className="absolute -bottom-10 left-1/2 -translate-x-1/2">
            <div className="flex items-center gap-2 text-green-400">
              <span className="w-3 h-3 bg-green-400 rounded-full animate-ping" />
              <span className="text-sm font-medium">Listening...</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function AvatarTestPage() {
  const recognitionRef = useRef<any>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  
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
      if (event.error !== "no-speech" && event.error !== "aborted") {
        setError(`Microphone error: ${event.error}. Please ensure microphone permissions are granted.`);
      }
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;

    if ('speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const speakText = useCallback((text: string) => {
    if (!('speechSynthesis' in window)) {
      console.error("Speech synthesis not supported");
      return;
    }
    
    window.speechSynthesis.cancel();
    
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    utterance.volume = 1.0;
    
    const voices = window.speechSynthesis.getVoices();
    const preferredVoice = voices.find(v => 
      v.name.includes('Samantha') || 
      v.name.includes('Google US English') || 
      v.name.includes('Microsoft Aria') ||
      (v.lang === 'en-US' && v.name.includes('Female'))
    ) || voices.find(v => v.lang.startsWith('en'));
    
    if (preferredVoice) {
      utterance.voice = preferredVoice;
    }
    
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    
    utteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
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
        throw new Error(`Failed to get response (${response.status})`);
      }

      const data = await response.json();
      const aiResponse = data.response;

      setConversation(prev => [...prev, { role: "assistant", text: aiResponse }]);
      speakText(aiResponse);
      
    } catch (err: any) {
      console.error("Error getting AI response:", err);
      setError(err.message || "Failed to get AI response. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  const toggleListening = useCallback(() => {
    if (!recognitionRef.current) {
      setError("Speech recognition not available");
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        setIsSpeaking(false);
      }
      
      setTranscript("");
      setError(null);
      try {
        recognitionRef.current.start();
        setIsListening(true);
      } catch (e) {
        console.error("Failed to start recognition:", e);
        setError("Failed to access microphone. Please check permissions.");
      }
    }
  }, [isListening]);

  const stopSpeaking = useCallback(() => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-900 to-gray-800 text-white p-4">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-center mb-4" data-testid="page-title">
          AI Voice Practice Test
        </h1>
        <p className="text-gray-400 text-center mb-6">
          Test voice-based AI conversation flow for the Practice Lab
        </p>

        {error && (
          <div className="bg-red-500/20 border border-red-500 text-red-200 px-4 py-3 rounded-lg mb-6" data-testid="error-message">
            {error}
            <button 
              onClick={() => setError(null)}
              className="ml-4 text-red-300 hover:text-white"
            >
              Dismiss
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="bg-gray-800 border-gray-700">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <MessageSquare className="h-5 w-5" />
                AI Practice Partner
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div 
                className="relative w-full aspect-square bg-gradient-to-b from-gray-700 to-gray-900 rounded-lg overflow-hidden"
                data-testid="avatar-container"
              >
                <AnimatedAvatar 
                  isSpeaking={isSpeaking}
                  isListening={isListening}
                  isProcessing={isProcessing}
                />
              </div>

              <div className="mt-4 flex flex-col items-center gap-4">
                <div className="flex gap-2 w-full justify-center">
                  <Button
                    size="lg"
                    variant={isListening ? "destructive" : "default"}
                    onClick={toggleListening}
                    disabled={isProcessing || !speechSupported}
                    className={`min-w-[140px] ${isListening ? 'animate-pulse' : ''}`}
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
                        {isProcessing ? "Thinking..." : isSpeaking ? "Speaking..." : "Speak"}
                      </>
                    )}
                  </Button>
                  
                  {isSpeaking && (
                    <Button
                      size="lg"
                      variant="outline"
                      onClick={stopSpeaking}
                      className="border-gray-600"
                      data-testid="stop-speaking-button"
                    >
                      <StopCircle className="h-5 w-5 mr-2" />
                      Stop
                    </Button>
                  )}
                </div>

                {transcript && (
                  <div className="w-full bg-gray-700/50 rounded-lg p-3 border border-gray-600" data-testid="live-transcript">
                    <p className="text-sm text-gray-400 mb-1">You're saying:</p>
                    <p className="text-white">{transcript}</p>
                  </div>
                )}

                <div className="flex gap-4 text-sm h-6">
                  {isProcessing && (
                    <span className="flex items-center text-yellow-400">
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Getting AI response...
                    </span>
                  )}
                  {isSpeaking && !isProcessing && (
                    <span className="flex items-center text-blue-400">
                      <Volume2 className="h-4 w-4 mr-2 animate-pulse" />
                      AI is speaking...
                    </span>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gray-800 border-gray-700">
            <CardHeader>
              <CardTitle className="text-white flex items-center justify-between">
                <span>Conversation</span>
                {conversation.length > 0 && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setConversation([])}
                    className="text-gray-400 hover:text-white"
                  >
                    Clear
                  </Button>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div 
                className="h-[400px] overflow-y-auto space-y-3 pr-2"
                data-testid="conversation-history"
              >
                {conversation.length === 0 ? (
                  <div className="text-gray-500 text-center py-12">
                    <Mic className="h-16 w-16 mx-auto mb-4 opacity-30" />
                    <p className="text-lg mb-2">Ready to practice!</p>
                    <p className="text-sm">Click "Speak" and say something like:</p>
                    <p className="text-sm mt-2 italic text-gray-400">"Hello, I'd like to practice giving feedback"</p>
                  </div>
                ) : (
                  conversation.map((msg, idx) => (
                    <div
                      key={idx}
                      className={`p-3 rounded-lg ${
                        msg.role === "user"
                          ? "bg-blue-600/20 border border-blue-500/30 ml-8"
                          : "bg-gray-700/70 border border-gray-600/30 mr-8"
                      }`}
                      data-testid={`message-${msg.role}-${idx}`}
                    >
                      <p className="text-xs text-gray-400 mb-1 font-medium">
                        {msg.role === "user" ? "You" : "AI Practice Partner"}
                      </p>
                      <p className="text-white text-sm leading-relaxed">{msg.text}</p>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="mt-8 p-4 bg-gray-800/50 rounded-lg border border-gray-700">
          <h3 className="text-lg font-semibold mb-2 text-gray-200">Test Status</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div className="flex items-center gap-2">
              <span className={`w-3 h-3 rounded-full ${speechSupported ? 'bg-green-500' : 'bg-red-500'}`} />
              <span className="text-gray-400">Speech Recognition</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-green-500" />
              <span className="text-gray-400">OpenAI API</span>
            </div>
            <div className="flex items-center gap-2">
              <span className={`w-3 h-3 rounded-full ${'speechSynthesis' in window ? 'bg-green-500' : 'bg-red-500'}`} />
              <span className="text-gray-400">Text-to-Speech</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-yellow-500" />
              <span className="text-gray-400">3D Avatar (pending)</span>
            </div>
          </div>
          <p className="text-xs text-gray-500 mt-3">
            This tests the core voice conversation flow. 3D avatar integration requires additional setup.
          </p>
        </div>
      </div>
    </div>
  );
}
