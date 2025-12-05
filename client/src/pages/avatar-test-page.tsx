import { useRef, useState, useCallback, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Mic, MicOff, Volume2, Loader2, MessageSquare, StopCircle, AlertCircle } from "lucide-react";

declare global {
  interface Window {
    webkitSpeechRecognition: any;
    SpeechRecognition: any;
  }
}

function VideoAvatar({ isSpeaking }: { isSpeaking: boolean }) {
  return (
    <div className="relative w-full h-full bg-gradient-to-b from-slate-800 to-slate-900 flex items-center justify-center overflow-hidden">
      <div className="absolute inset-0 bg-gradient-radial from-blue-900/20 via-transparent to-transparent" />
      
      <div className="relative">
        <div className={`
          relative w-48 h-48 rounded-full overflow-hidden
          shadow-2xl shadow-blue-500/30
          transition-all duration-300
          ${isSpeaking ? 'scale-105 ring-4 ring-blue-400/50' : ''}
        `}>
          <img 
            src="https://models.readyplayer.me/64bfa15f0e72c63d7c3934a6.png?quality=high&size=512"
            alt="AI Avatar"
            className="w-full h-full object-cover"
          />
          
          {isSpeaking && (
            <div className="absolute inset-0 bg-gradient-to-t from-blue-500/20 to-transparent animate-pulse" />
          )}
        </div>
        
        {isSpeaking && (
          <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-1">
            {[...Array(5)].map((_, i) => (
              <div
                key={i}
                className="w-1.5 bg-blue-400 rounded-full animate-bounce"
                style={{
                  height: `${12 + Math.random() * 12}px`,
                  animationDelay: `${i * 0.1}s`,
                  animationDuration: '0.6s'
                }}
              />
            ))}
          </div>
        )}
      </div>
      
      <div className="absolute bottom-4 left-4 right-4">
        <div className="bg-black/40 backdrop-blur-sm rounded-lg p-3 text-center">
          <p className="text-white text-sm font-medium">AI Practice Partner</p>
          <p className="text-gray-400 text-xs">Ready Player Me Avatar</p>
        </div>
      </div>
    </div>
  );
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
      setError("Speech recognition not supported. Please use Chrome.");
      setSpeechSupported(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    recognition.onresult = (event: any) => {
      const result = event.results[event.resultIndex];
      setTranscript(result[0].transcript);
      if (result.isFinal) handleUserInput(result[0].transcript);
    };

    recognition.onerror = (event: any) => {
      setIsListening(false);
      if (event.error !== "no-speech" && event.error !== "aborted") {
        setError(`Mic error: ${event.error}`);
      }
    };

    recognition.onend = () => setIsListening(false);
    recognitionRef.current = recognition;

    if ('speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
    }

    return () => {
      recognitionRef.current?.abort();
      window.speechSynthesis?.cancel();
    };
  }, []);

  const speakText = useCallback((text: string) => {
    if (!('speechSynthesis' in window)) return;
    
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    
    const voices = window.speechSynthesis.getVoices();
    const voice = voices.find(v => 
      v.name.includes('Samantha') || v.name.includes('Google') || v.lang === 'en-US'
    );
    if (voice) utterance.voice = voice;
    
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    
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

      if (!response.ok) throw new Error(`Error: ${response.status}`);

      const data = await response.json();
      setConversation(prev => [...prev, { role: "assistant", text: data.response }]);
      speakText(data.response);
      
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsProcessing(false);
    }
  };

  const toggleListening = useCallback(() => {
    if (!recognitionRef.current) return;

    if (isListening) {
      recognitionRef.current.stop();
    } else {
      window.speechSynthesis?.cancel();
      setIsSpeaking(false);
      setTranscript("");
      setError(null);
      
      try {
        recognitionRef.current.start();
        setIsListening(true);
      } catch (e) {
        setError("Microphone access failed");
      }
    }
  }, [isListening]);

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-900 to-gray-800 text-white p-4">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-3xl font-bold text-center mb-2">Avatar Practice Lab Test</h1>
        <p className="text-gray-400 text-center mb-4">Voice conversation with AI-powered avatar</p>
        
        <div className="bg-amber-900/30 border border-amber-600/50 rounded-lg p-4 mb-6 flex items-start gap-3">
          <AlertCircle className="h-5 w-5 text-amber-400 mt-0.5 flex-shrink-0" />
          <div>
            <p className="text-amber-200 text-sm font-medium">3D Avatar Note</p>
            <p className="text-amber-100/70 text-sm mt-1">
              Full 3D avatar with lip-sync requires additional setup. This test uses a static avatar image with voice interaction to demonstrate the conversation flow. 
              The production implementation will use either HeyGen streaming or a custom Three.js solution.
            </p>
          </div>
        </div>

        {error && (
          <div className="bg-red-500/20 border border-red-500 text-red-200 px-4 py-3 rounded-lg mb-4">
            {error}
            <button onClick={() => setError(null)} className="ml-4 hover:text-white">×</button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="bg-gray-800 border-gray-700">
            <CardHeader className="pb-2">
              <CardTitle className="text-white flex items-center gap-2">
                <MessageSquare className="h-5 w-5" />
                Avatar
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="relative w-full rounded-lg overflow-hidden" style={{ height: '380px' }}>
                <VideoAvatar isSpeaking={isSpeaking} />
              </div>

              <div className="mt-4 flex flex-col items-center gap-3">
                <div className="flex gap-2">
                  <Button
                    size="lg"
                    variant={isListening ? "destructive" : "default"}
                    onClick={toggleListening}
                    disabled={isProcessing || !speechSupported}
                    className={`min-w-[130px] ${isListening ? 'animate-pulse' : ''}`}
                  >
                    {isListening ? <><MicOff className="h-5 w-5 mr-2"/>Stop</> : <><Mic className="h-5 w-5 mr-2"/>Speak</>}
                  </Button>
                  
                  {isSpeaking && (
                    <Button size="lg" variant="outline" onClick={() => { window.speechSynthesis?.cancel(); setIsSpeaking(false); }}>
                      <StopCircle className="h-5 w-5" />
                    </Button>
                  )}
                </div>

                {transcript && (
                  <div className="w-full bg-gray-700/50 rounded-lg p-3 border border-gray-600">
                    <p className="text-sm text-gray-400">You:</p>
                    <p className="text-white">{transcript}</p>
                  </div>
                )}

                <div className="h-5 text-sm">
                  {isListening && <span className="text-green-400 flex items-center"><span className="w-2 h-2 bg-green-400 rounded-full mr-2 animate-pulse"/>Listening...</span>}
                  {isProcessing && <span className="text-yellow-400 flex items-center"><Loader2 className="h-4 w-4 mr-2 animate-spin"/>Thinking...</span>}
                  {isSpeaking && <span className="text-blue-400 flex items-center"><Volume2 className="h-4 w-4 mr-2 animate-pulse"/>Speaking...</span>}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gray-800 border-gray-700">
            <CardHeader className="pb-2">
              <CardTitle className="text-white flex justify-between items-center">
                <span>Conversation</span>
                {conversation.length > 0 && (
                  <Button size="sm" variant="ghost" onClick={() => setConversation([])} className="text-gray-400 text-xs">Clear</Button>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[380px] overflow-y-auto space-y-3 pr-2">
                {conversation.length === 0 ? (
                  <div className="text-gray-500 text-center py-12">
                    <Mic className="h-12 w-12 mx-auto mb-4 opacity-30" />
                    <p>Click "Speak" to start practicing</p>
                    <p className="text-sm mt-2 text-gray-600">Try: "I need to give constructive feedback"</p>
                  </div>
                ) : (
                  conversation.map((msg, idx) => (
                    <div key={idx} className={`p-3 rounded-lg ${msg.role === "user" ? "bg-blue-600/20 border border-blue-500/30 ml-6" : "bg-gray-700/70 mr-6"}`}>
                      <p className="text-xs text-gray-400 mb-1">{msg.role === "user" ? "You" : "AI Partner"}</p>
                      <p className="text-white text-sm">{msg.text}</p>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="mt-6 bg-gray-800/50 rounded-lg p-4 border border-gray-700">
          <h3 className="text-lg font-semibold mb-2 text-gray-200">Technical Status</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div className="flex items-center gap-2">
              <span className={`w-3 h-3 rounded-full ${speechSupported ? 'bg-green-500' : 'bg-red-500'}`} />
              <span className="text-gray-400">Voice Input</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-green-500" />
              <span className="text-gray-400">OpenAI API</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-green-500" />
              <span className="text-gray-400">Voice Output</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-yellow-500" />
              <span className="text-gray-400">3D Avatar (setup needed)</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
