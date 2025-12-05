import { useRef, useState, useCallback, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Mic, MicOff, Volume2, Loader2, MessageSquare, StopCircle, AlertCircle, Settings } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

declare global {
  interface Window {
    webkitSpeechRecognition: any;
    SpeechRecognition: any;
  }
}

const SIMLI_FACES = [
  { id: "tmp9i8bbq7c", name: "Professional Woman", preview: "https://www.simli.com/_next/image?url=%2Ffaces%2Ftmp9i8bbq7c.webp&w=256&q=75" },
  { id: "tmp4f4pd1kb", name: "Professional Man", preview: "https://www.simli.com/_next/image?url=%2Ffaces%2Ftmp4f4pd1kb.webp&w=256&q=75" },
  { id: "tmppn6lz8jh", name: "Business Woman", preview: "https://www.simli.com/_next/image?url=%2Ffaces%2Ftmppn6lz8jh.webp&w=256&q=75" },
];

function SimliAvatar({ 
  apiKey,
  faceId,
  onSpeakingChange,
  speakRef
}: { 
  apiKey: string;
  faceId: string;
  onSpeakingChange: (speaking: boolean) => void;
  speakRef: React.MutableRefObject<((text: string) => Promise<void>) | null>;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const simliClientRef = useRef<any>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const dcRef = useRef<RTCDataChannel | null>(null);

  useEffect(() => {
    if (!apiKey) {
      setIsLoading(false);
      return;
    }

    let mounted = true;

    async function initSimli() {
      try {
        setIsLoading(true);
        setError(null);

        const response = await fetch("https://api.simli.ai/startE2ESession", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            apiKey: apiKey,
            faceId: faceId,
            voiceId: "21m00Tcm4TlvDq8ikWAM",
            voiceProvider: "ElevenLabs",
            firstMessage: "Hello! I'm ready to practice with you.",
            systemPrompt: "You are a professional coach helping someone practice workplace communication scenarios. Be supportive, provide constructive feedback, and help them improve their skills. Keep responses concise and conversational."
          })
        });

        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(`Failed to start Simli session: ${errorText}`);
        }

        const data = await response.json();
        
        if (!mounted) return;

        const pc = new RTCPeerConnection();
        pcRef.current = pc;

        pc.ontrack = (event) => {
          if (event.track.kind === "video" && videoRef.current) {
            videoRef.current.srcObject = new MediaStream([event.track]);
            videoRef.current.play().catch(console.error);
          }
          if (event.track.kind === "audio" && audioRef.current) {
            audioRef.current.srcObject = new MediaStream([event.track]);
            audioRef.current.play().catch(console.error);
          }
        };

        pc.ondatachannel = (event) => {
          const dc = event.channel;
          dcRef.current = dc;
          
          dc.onopen = () => {
            console.log("Simli data channel open");
            setIsConnected(true);
            setIsLoading(false);
          };

          dc.onmessage = (event) => {
            try {
              const msg = JSON.parse(event.data);
              if (msg.type === "speaking_start") {
                onSpeakingChange(true);
              } else if (msg.type === "speaking_end") {
                onSpeakingChange(false);
              }
            } catch (e) {}
          };
        };

        await pc.setRemoteDescription(new RTCSessionDescription({
          type: "offer",
          sdp: data.sdp
        }));

        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);

        await fetch("https://api.simli.ai/answerE2ESession", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sessionId: data.sessionId,
            sdp: answer.sdp
          })
        });

        speakRef.current = async (text: string) => {
          if (dcRef.current?.readyState === "open") {
            dcRef.current.send(JSON.stringify({
              type: "user_message",
              text: text
            }));
          }
        };

      } catch (err: any) {
        console.error("Simli init error:", err);
        if (mounted) {
          setError(err.message || "Failed to initialize avatar");
          setIsLoading(false);
        }
      }
    }

    initSimli();

    return () => {
      mounted = false;
      pcRef.current?.close();
      dcRef.current?.close();
    };
  }, [apiKey, faceId, onSpeakingChange, speakRef]);

  if (!apiKey) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-b from-slate-800 to-slate-900 text-gray-400 p-6">
        <AlertCircle className="h-12 w-12 mb-4 text-yellow-500" />
        <p className="text-center mb-2">Simli API Key Required</p>
        <p className="text-sm text-center text-gray-500">Enter your API key above to enable the realistic avatar</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-gray-900 text-red-400 p-4">
        <AlertCircle className="h-8 w-8 mb-2" />
        <p className="text-center text-sm">{error}</p>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full bg-black">
      {isLoading && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-900 z-10">
          <Loader2 className="h-10 w-10 animate-spin text-blue-500 mb-3" />
          <p className="text-gray-300">Connecting to AI Avatar...</p>
        </div>
      )}
      <video 
        ref={videoRef} 
        className="w-full h-full object-cover"
        autoPlay 
        playsInline 
        muted={false}
      />
      <audio ref={audioRef} autoPlay />
      {isConnected && (
        <div className="absolute bottom-2 right-2 flex items-center gap-1 bg-green-500/20 px-2 py-1 rounded text-xs text-green-400">
          <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
          Live
        </div>
      )}
    </div>
  );
}

function FallbackAvatar({ isSpeaking }: { isSpeaking: boolean }) {
  return (
    <div className="relative w-full h-full bg-gradient-to-b from-slate-800 to-slate-900 flex items-center justify-center">
      <div className="text-center p-6">
        <div className={`
          relative w-32 h-32 mx-auto mb-4 rounded-full overflow-hidden
          shadow-2xl shadow-blue-500/30
          ${isSpeaking ? 'ring-4 ring-blue-400/50 animate-pulse' : ''}
        `}>
          <img 
            src="https://www.simli.com/_next/image?url=%2Ffaces%2Ftmp9i8bbq7c.webp&w=256&q=75"
            alt="AI Avatar Preview"
            className="w-full h-full object-cover"
          />
        </div>
        <p className="text-gray-400 text-sm mb-2">Realistic Avatar Demo</p>
        <p className="text-gray-500 text-xs">Add Simli API key for live video</p>
      </div>
    </div>
  );
}

export default function AvatarTestPage() {
  const recognitionRef = useRef<any>(null);
  const speakRef = useRef<((text: string) => Promise<void>) | null>(null);
  
  const [apiKey, setApiKey] = useState("");
  const [tempApiKey, setTempApiKey] = useState("");
  const [selectedFace, setSelectedFace] = useState(SIMLI_FACES[0].id);
  const [showSettings, setShowSettings] = useState(true);
  
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [conversation, setConversation] = useState<Array<{role: string, text: string}>>([]);
  const [error, setError] = useState<string | null>(null);
  const [speechSupported, setSpeechSupported] = useState(true);

  useEffect(() => {
    const saved = localStorage.getItem("simli_api_key");
    if (saved) {
      setApiKey(saved);
      setTempApiKey(saved);
      setShowSettings(false);
    }
  }, []);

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

    return () => {
      recognitionRef.current?.abort();
    };
  }, []);

  const handleUserInput = async (userText: string) => {
    if (!userText.trim()) return;
    
    setConversation(prev => [...prev, { role: "user", text: userText }]);
    setTranscript("");
    setIsProcessing(true);
    setError(null);

    try {
      if (apiKey && speakRef.current) {
        await speakRef.current(userText);
        setConversation(prev => [...prev, { role: "assistant", text: "(AI is responding via video...)" }]);
      } else {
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

        if ('speechSynthesis' in window) {
          const utterance = new SpeechSynthesisUtterance(data.response);
          utterance.onstart = () => setIsSpeaking(true);
          utterance.onend = () => setIsSpeaking(false);
          window.speechSynthesis.speak(utterance);
        }
      }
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

  const handleSaveApiKey = () => {
    setApiKey(tempApiKey);
    localStorage.setItem("simli_api_key", tempApiKey);
    setShowSettings(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-900 to-gray-800 text-white p-4">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-3xl font-bold text-center mb-2">AI Avatar Practice Lab</h1>
        <p className="text-gray-400 text-center mb-6">Real-time conversation with realistic AI avatar</p>

        {error && (
          <div className="bg-red-500/20 border border-red-500 text-red-200 px-4 py-3 rounded-lg mb-4">
            {error}
            <button onClick={() => setError(null)} className="ml-4 hover:text-white">×</button>
          </div>
        )}

        {showSettings && (
          <Card className="bg-gray-800 border-gray-700 mb-6">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Settings className="h-5 w-5" />
                Avatar Setup
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label className="text-gray-300">Simli API Key</Label>
                <p className="text-xs text-gray-500 mb-2">
                  Get your free API key from <a href="https://www.simli.com" target="_blank" rel="noopener" className="text-blue-400 hover:underline">simli.com</a> ($10 free credit)
                </p>
                <div className="flex gap-2">
                  <Input 
                    type="password"
                    value={tempApiKey}
                    onChange={(e) => setTempApiKey(e.target.value)}
                    placeholder="Enter Simli API key..."
                    className="bg-gray-700 border-gray-600"
                  />
                  <Button onClick={handleSaveApiKey} disabled={!tempApiKey}>
                    Save
                  </Button>
                </div>
              </div>

              <div>
                <Label className="text-gray-300 mb-2 block">Select Avatar</Label>
                <div className="flex gap-3 flex-wrap">
                  {SIMLI_FACES.map((face) => (
                    <button
                      key={face.id}
                      onClick={() => setSelectedFace(face.id)}
                      className={`
                        relative rounded-lg overflow-hidden border-2 transition-all
                        ${selectedFace === face.id ? 'border-blue-500 ring-2 ring-blue-500/50' : 'border-gray-600 hover:border-gray-500'}
                      `}
                    >
                      <img src={face.preview} alt={face.name} className="w-20 h-20 object-cover" />
                      <p className="text-xs text-center py-1 bg-gray-900/80">{face.name}</p>
                    </button>
                  ))}
                </div>
              </div>

              {!tempApiKey && (
                <Button variant="outline" onClick={() => setShowSettings(false)} className="w-full">
                  Skip (Use Demo Mode)
                </Button>
              )}
            </CardContent>
          </Card>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="bg-gray-800 border-gray-700">
            <CardHeader className="pb-2">
              <CardTitle className="text-white flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <MessageSquare className="h-5 w-5" />
                  AI Avatar
                </span>
                <Button 
                  size="sm" 
                  variant="ghost" 
                  onClick={() => setShowSettings(true)}
                  className="text-gray-400"
                >
                  <Settings className="h-4 w-4" />
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="relative w-full rounded-lg overflow-hidden bg-gray-900" style={{ height: '400px' }}>
                {apiKey ? (
                  <SimliAvatar 
                    apiKey={apiKey}
                    faceId={selectedFace}
                    onSpeakingChange={setIsSpeaking}
                    speakRef={speakRef}
                  />
                ) : (
                  <FallbackAvatar isSpeaking={isSpeaking} />
                )}
              </div>

              <div className="mt-4 flex flex-col items-center gap-3">
                <div className="flex gap-2">
                  <Button
                    size="lg"
                    variant={isListening ? "destructive" : "default"}
                    onClick={toggleListening}
                    disabled={isProcessing || !speechSupported}
                    className={`min-w-[130px] ${isListening ? 'animate-pulse' : ''}`}
                    data-testid="button-speak"
                  >
                    {isListening ? <><MicOff className="h-5 w-5 mr-2"/>Stop</> : <><Mic className="h-5 w-5 mr-2"/>Speak</>}
                  </Button>
                  
                  {isSpeaking && (
                    <Button 
                      size="lg" 
                      variant="outline" 
                      onClick={() => window.speechSynthesis?.cancel()}
                      data-testid="button-stop"
                    >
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
                  {isProcessing && <span className="text-yellow-400 flex items-center"><Loader2 className="h-4 w-4 mr-2 animate-spin"/>Processing...</span>}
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
                  <Button size="sm" variant="ghost" onClick={() => setConversation([])} className="text-gray-400 text-xs">
                    Clear
                  </Button>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[400px] overflow-y-auto space-y-3 pr-2">
                {conversation.length === 0 ? (
                  <div className="text-gray-500 text-center py-12">
                    <Mic className="h-12 w-12 mx-auto mb-4 opacity-30" />
                    <p>Click "Speak" to start practicing</p>
                    <p className="text-sm mt-2 text-gray-600">Try: "I need to give feedback to a team member"</p>
                  </div>
                ) : (
                  conversation.map((msg, idx) => (
                    <div 
                      key={idx} 
                      className={`p-3 rounded-lg ${msg.role === "user" ? "bg-blue-600/20 border border-blue-500/30 ml-6" : "bg-gray-700/70 mr-6"}`}
                    >
                      <p className="text-xs text-gray-400 mb-1">{msg.role === "user" ? "You" : "AI Coach"}</p>
                      <p className="text-white text-sm">{msg.text}</p>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
